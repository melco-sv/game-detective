"use client";

import { use, useEffect, useState } from "react";
import { useRouter } from "next/navigation";
import { buildRingkasan, type RingkasanData } from "@/engine/progress/ringkasan";
import { nextUnlockedChapter, solvedChapterIdsFrom } from "@/engine/progress/chapter-status";
import { boardHref } from "@/engine/content/season";
import { resetForReplay } from "@/engine/progress/snapshot";
import { deobfuscateText } from "@/engine/content/obfuscate";
import { staticContentSource } from "@/infra/content/static-content-source";
import { progressRepository } from "@/infra/storage/progress-repository";
import { clearDraftsForChapter } from "@/infra/storage/drafts";
import { sandboxRepository } from "@/infra/storage/sandbox-repository";
import { sheetsRepository } from "@/infra/storage/sheets-repository";
import { RingkasanView } from "@/features/ringkasan/components/RingkasanView";

// Ringkasan Chapter — "Kasus Ditutup" (docs/03-design.md §4.9). Data dibaca
// langsung dari Dexie + manifest statis, bukan dari state sesi Zustand,
// supaya tautan langsung ("Lihat ringkasan" dari Papan Kasus) dan reload
// tetap berfungsi.

export default function RingkasanPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const router = useRouter();
  const [data, setData] = useState<RingkasanData>();
  const [board, setBoard] = useState("/kasus");
  const [nextChapterHref, setNextChapterHref] = useState<string>();
  const [notSolved, setNotSolved] = useState(false);
  const [chapterId, setChapterId] = useState<string>();
  const [epilogue, setEpilogue] = useState<string>();

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const [manifest, chapters] = await Promise.all([
        staticContentSource.getManifestBySlug(slug),
        staticContentSource.listChapters(),
      ]);
      const [progress, allProgress] = await Promise.all([progressRepository.get(manifest.id), progressRepository.list()]);
      if (cancelled) return;
      if (progress?.status !== "solved") {
        setNotSolved(true);
        return;
      }
      setChapterId(manifest.id);
      setBoard(boardHref(manifest));
      // Epilog disamarkan di manifest (menyebut pelaku); buka hanya setelah solved.
      const epilogueText = manifest.report.arrest.epilogue
        ? deobfuscateText(manifest.report.arrest.epilogue, manifest.build.salt).trim()
        : "";
      setEpilogue(epilogueText || undefined);
      setData(
        buildRingkasan(
          {
            season: manifest.season,
            order: manifest.order,
            title: manifest.title,
            steps: manifest.steps.map((s) => ({ id: s.id, title: s.title, points: s.points, concepts: s.concepts })),
            scoring: manifest.scoring,
          },
          progress
        )
      );
      // Tautan "Bab berikutnya" hanya bila bab itu ada DAN sudah terbuka (B4).
      const solvedIds = solvedChapterIdsFrom(allProgress);
      solvedIds.add(manifest.id);
      const next = nextUnlockedChapter(manifest, chapters, solvedIds);
      setNextChapterHref(next ? `/kasus/${next.slug}` : undefined);
    })().catch(() => {
      if (!cancelled) setNotSolved(true);
    });
    return () => {
      cancelled = true;
    };
  }, [slug]);

  useEffect(() => {
    if (notSolved) router.replace(`/kasus/${slug}/investigasi`);
  }, [notSolved, slug, router]);

  async function handleRestart() {
    if (!chapterId) return;
    // Main ulang (§9.2): reset run berjalan (step, petunjuk, laporan, skor,
    // draf) tetapi pertahankan firstSolvedAt & skor terbaik supaya bab
    // berikutnya tetap terbuka. JANGAN hapus progres.
    const progress = await progressRepository.get(chapterId);
    await Promise.all([
      progress ? progressRepository.put(resetForReplay(progress, Date.now())) : Promise.resolve(),
      clearDraftsForChapter(chapterId),
      sheetsRepository.clearForChapter(chapterId),
      sandboxRepository.clearForChapter(chapterId),
    ]);
    router.push(`/kasus/${slug}/investigasi`);
  }

  if (!data) {
    return <div className="flex min-h-screen items-center justify-center bg-bg-base text-text-secondary">Memuat ringkasan…</div>;
  }

  return <RingkasanView data={data} slug={slug} nextChapterHref={nextChapterHref} boardHref={board} epilogue={epilogue} onRestart={handleRestart} />;
}
