"use client";

import Link from "next/link";
import { useSelectedLayoutSegment } from "next/navigation";
import { useEffect, useState } from "react";
import {
  computeChapterCardStatus,
  isOpenForNewPlayer,
  lockedReason,
  ownStatusForCard,
  solvedChapterIdsFrom,
  type ChapterForStatus,
} from "@/engine/progress/chapter-status";
import { boardHref } from "@/engine/content/season";
import { progressRepository } from "@/infra/storage/progress-repository";

// Penjaga akses halaman bab (briefing, investigasi, penangkapan, ringkasan):
// bab yang masih terkunci di Papan Kasus juga tidak bisa dibuka lewat alamat
// langsung. Halaman bab baru dirender SETELAH pemeriksaan selesai, karena
// halaman investigasi langsung membuat progres "in-progress" saat dimuat,
// dan progres itu sendiri akan membuka kunci bab. Kecuali briefing bab yang
// selalu terbuka: langsung dirender supaya isinya ada di HTML statis (mesin
// pencari, pratinjau tautan) dan pemain baru tidak melihat "Memuat…" dulu.

export interface ChapterAccessGuardProps {
  chapterId: string;
  chapterTitle: string;
  chapters: ChapterForStatus[];
  children: React.ReactNode;
}

type Access = { kind: "checking" } | { kind: "open" } | { kind: "locked"; reason: string };

export function ChapterAccessGuard({ chapterId, chapterTitle, chapters, children }: ChapterAccessGuardProps) {
  const isBriefing = useSelectedLayoutSegment() === null;
  const [access, setAccess] = useState<Access>(() => {
    const chapter = chapters.find((c) => c.id === chapterId);
    return isBriefing && chapter && isOpenForNewPlayer(chapter, chapters) ? { kind: "open" } : { kind: "checking" };
  });

  useEffect(() => {
    let cancelled = false;
    const chapter = chapters.find((c) => c.id === chapterId);
    progressRepository
      .list()
      .then((progressList) => {
        if (cancelled) return;
        if (!chapter) {
          setAccess({ kind: "open" });
          return;
        }
        const solvedIds = solvedChapterIdsFrom(progressList);
        const own = progressList.find((p) => p.chapterId === chapterId);
        const status = computeChapterCardStatus(chapter, chapters, ownStatusForCard(own), solvedIds);
        setAccess(status === "locked" ? { kind: "locked", reason: lockedReason(chapter, chapters, solvedIds) } : { kind: "open" });
      })
      // Penyimpanan lokal tidak tersedia (mis. mode privat yang memblokir
      // IndexedDB): jangan halangi pemain.
      .catch(() => {
        if (!cancelled) setAccess({ kind: "open" });
      });
    return () => {
      cancelled = true;
    };
  }, [chapterId, chapters]);

  if (access.kind === "open") return <>{children}</>;

  if (access.kind === "checking") {
    return <div className="flex min-h-screen items-center justify-center bg-bg-base text-text-secondary">Memuat…</div>;
  }

  return (
    <main className="relative isolate flex min-h-screen items-center justify-center bg-bg-base px-6">
      <div className="g-lamp absolute inset-x-0 top-0 -z-10 h-[420px] opacity-60" aria-hidden="true" />
      <div className="g-folder g-folder-locked w-full max-w-md p-7 text-center shadow-[0_20px_50px_rgba(0,0,0,.6)]">
        <p className="text-4xl" aria-hidden="true">
          🔒
        </p>
        <p className="mt-3 font-mono text-xs uppercase tracking-[0.16em] text-paper-muted">Berkas terkunci</p>
        <h1 className="mt-2 font-display text-3xl font-extrabold uppercase leading-none">{chapterTitle}</h1>
        <p className="mt-4 text-sm">{access.reason}.</p>
        <Link
          href={boardHref(chapters.find((c) => c.id === chapterId) ?? {})}
          className="mt-6 inline-block rounded-md bg-bg-base px-5 py-2.5 font-display text-lg font-extrabold uppercase tracking-[0.06em] text-text-primary transition-colors hover:bg-surface-2"
        >
          &#9666; Kembali ke Papan Kasus
        </Link>
      </div>
    </main>
  );
}
