"use client";

import { useEffect } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import type { ChapterSummary } from "@/engine/content/manifest";
import {
  computeChapterCardStatus,
  ownStatusForCard,
  solvedChapterIdsFrom,
} from "@/engine/progress/chapter-status";
import type { ChapterProgress } from "@/engine/progress/types";
import { db } from "@/infra/storage/db";
import { chapterLabel } from "@/engine/content/season";

// Tombol utama layar judul. Pemain baru: "Mulai Kasus Pertama" (briefing
// Bab 1). Pemain lama: lanjutkan bab yang sedang diselidiki, atau buka bab
// terbuka berikutnya. Enter (saat tidak ada elemen lain yang difokus) sama
// dengan menekan tombol ini, seperti "Press Start" di layar judul game.

function pickTarget(chapters: ChapterSummary[], progressList: ChapterProgress[]): { label: string; href: string } {
  const first = chapters[0];
  const fallback = { label: "Mulai Kasus Pertama", href: first ? `/kasus/${first.slug}` : "/kasus" };
  if (progressList.length === 0 || !first) return fallback;
  const byId = new Map(progressList.map((p) => [p.chapterId, p]));
  const solved = solvedChapterIdsFrom(progressList);
  const statuses = chapters.map((c) => ({
    c,
    status: computeChapterCardStatus(c, chapters, ownStatusForCard(byId.get(c.id)), solved),
  }));
  const inProgress = statuses.find((s) => s.status === "in-progress");
  if (inProgress) return { label: `Lanjutkan ${chapterLabel(inProgress.c)}`, href: `/kasus/${inProgress.c.slug}/investigasi` };
  const next = statuses.find((s) => s.status !== "locked" && s.status !== "solved");
  if (next) return { label: `Mulai ${chapterLabel(next.c)}`, href: `/kasus/${next.c.slug}` };
  return { label: "Pilih Kasus", href: "/kasus" };
}

export function StartButton({ chapters, compact = false }: { chapters: ChapterSummary[]; compact?: boolean }) {
  const router = useRouter();
  const progressList = useLiveQuery(() => db.progress.toArray(), [], [] as ChapterProgress[]);
  const target = pickTarget(chapters, progressList);

  useEffect(() => {
    if (compact) return;
    function onKey(e: KeyboardEvent) {
      if (e.key !== "Enter" || e.repeat || e.ctrlKey || e.metaKey || e.altKey || e.shiftKey) return;
      const active = document.activeElement;
      if (active && active !== document.body) return;
      router.push(target.href);
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [compact, router, target.href]);

  return (
    <Link
      href={target.href}
      className={`g-pulse g-shine flex items-center justify-between gap-6 rounded-[10px] bg-primary font-display font-extrabold uppercase tracking-[0.06em] text-on-primary transition-transform hover:-translate-y-0.5 ${
        compact ? "inline-flex px-6 py-4 text-2xl" : "px-6 py-5 text-[26px] md:text-[30px]"
      }`}
    >
      <span className="flex items-center">
        <span aria-hidden="true" className="mr-4 grid h-10 w-10 place-items-center rounded-full bg-on-primary text-base text-primary">
          ▶
        </span>
        {target.label}
      </span>
      {compact ? null : (
        <kbd className="hidden rounded-md border-[1.5px] border-on-primary/40 px-2 py-1 font-mono text-xs font-semibold tracking-normal sm:inline">
          ENTER
        </kbd>
      )}
    </Link>
  );
}
