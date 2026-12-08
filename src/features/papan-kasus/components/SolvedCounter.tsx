"use client";

import { useLiveQuery } from "dexie-react-hooks";
import { solvedChapterIdsFrom } from "@/engine/progress/chapter-status";
import type { ChapterProgress } from "@/engine/progress/types";
import { db } from "@/infra/storage/db";

/** Chip HUD "Kasus ditutup x/N" dari progres lokal pemain (Dexie). */
export function SolvedCounter({ total }: { total: number }) {
  const progressList = useLiveQuery(() => db.progress.toArray(), [], [] as ChapterProgress[]);
  const solved = solvedChapterIdsFrom(progressList).size;
  return (
    <span className="hidden items-center gap-2 rounded-lg border border-border-subtle bg-surface-1/70 px-3 py-1.5 font-mono text-xs text-text-secondary sm:flex">
      <span aria-hidden="true" className="text-primary">★</span>
      Kasus ditutup
      <b className="font-semibold text-primary tabular-nums">
        {solved}/{total}
      </b>
    </span>
  );
}
