"use client";

import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import type { ChapterSummary } from "@/engine/content/manifest";
import {
  computeChapterCardStatus,
  ownStatusForCard,
  requiredChaptersFor,
  solvedChapterIdsFrom,
  type ChapterCardStatus,
} from "@/engine/progress/chapter-status";
import type { ChapterProgress } from "@/engine/progress/types";
import { db } from "@/infra/storage/db";

// Papan Kasus (docs/03-design.md §4.2): badge status progres per kartu bab,
// dibaca live dari Dexie (IndexedDB). Peta Wiralaga dengan pin distrik dan
// filter "Semua/Sedang Diselidiki/Selesai/Belum Terbuka" masih pekerjaan
// lanjutan (band peta + interaksi hover) — di sini fokusnya status kartu.

const DIFFICULTY_LABEL: Record<string, string> = {
  pemula: "Mudah",
  menengah: "Sedang",
  mahir: "Sulit",
};

function starsText(stars: 0 | 1 | 2 | 3): string {
  return "★".repeat(stars) + "☆".repeat(3 - stars);
}

function lockedCaption(chapter: ChapterSummary, chapters: ChapterSummary[]): string {
  const requiredId = requiredChaptersFor(chapter, chapters)[0];
  const requiredChapter = chapters.find((c) => c.id === requiredId);
  return requiredChapter ? `Selesaikan Bab ${requiredChapter.order} untuk membuka` : "Belum terbuka";
}

interface CardBadge {
  status: ChapterCardStatus;
  progress?: ChapterProgress;
}

function StatusBadge({ status, progress }: CardBadge) {
  if (status === "solved" && progress) {
    return (
      <span className="mt-3 inline-flex w-fit items-center gap-1.5 rounded bg-stamp-green/15 px-2 py-0.5 font-mono text-[11px] font-bold uppercase tracking-wider text-stamp-green">
        <span className="text-primary-pressed">{starsText(progress.score.bestStars ?? progress.score.stars)}</span> &middot; Skor{" "}
        {progress.score.best}
      </span>
    );
  }
  if (status === "in-progress" && progress) {
    const total = Object.keys(progress.steps).length;
    const done = Object.values(progress.steps).filter((s) => s.status === "completed").length;
    return (
      <span className="mt-3 flex flex-col gap-1.5">
        <span className="font-mono text-[11px] font-bold uppercase tracking-wider text-paper-muted">
          Sedang diselidiki &middot; Langkah {done}/{total}
        </span>
        <span className="flex gap-1" aria-hidden="true">
          {Array.from({ length: total }, (_, i) => (
            <i key={i} className={`h-1.5 flex-1 -skew-x-[20deg] rounded-[1px] ${i < done ? "bg-stamp-green" : "bg-paper-line"}`} />
          ))}
        </span>
      </span>
    );
  }
  return null;
}

export interface ChapterGridProps {
  chapters: ChapterSummary[];
}

export function ChapterGrid({ chapters }: ChapterGridProps) {
  const progressList = useLiveQuery(() => db.progress.toArray(), [], [] as ChapterProgress[]);
  const progressById = new Map(progressList.map((p) => [p.chapterId, p]));
  // "Pernah ditutup" (termasuk yang sedang dimainkan ulang) tetap membuka bab berikutnya (B4).
  const solvedIds = solvedChapterIdsFrom(progressList);

  return (
    <>
      <p className="mt-3 text-text-secondary">
        <b className="font-semibold text-primary tabular-nums">
          {solvedIds.size}/{chapters.length}
        </b>{" "}
        bab ditutup. Bab berikutnya terbuka setelah kasus sebelumnya ditutup.
      </p>

      <ul className="mt-14 grid gap-x-6 gap-y-12 sm:grid-cols-2 lg:grid-cols-4">
        {chapters.map((c, i) => {
          const progress = progressById.get(c.id);
          const status = computeChapterCardStatus(c, chapters, ownStatusForCard(progress), solvedIds);
          const locked = status === "locked";

          return (
            <li key={c.id} className="g-fade-up" style={{ animationDelay: `${0.05 * i}s` }}>
              <article
                className={`g-folder g-lift flex h-full flex-col p-5 shadow-[0_12px_30px_rgba(0,0,0,.5)] ${
                  locked
                    ? "g-folder-locked"
                    : "hover:-translate-y-2 hover:-rotate-1 hover:shadow-[0_24px_40px_rgba(0,0,0,.6),0_0_0_2px_var(--primary)]"
                } ${status === "in-progress" ? "shadow-[0_0_0_2px_var(--primary),0_12px_30px_rgba(0,0,0,.5)]" : ""}`}
              >
                <span className="flex items-center justify-between font-mono text-xs uppercase tracking-wide text-paper-muted">
                  <span>
                    Bab {String(c.order).padStart(2, "0")} &middot; {DIFFICULTY_LABEL[c.difficulty] ?? c.difficulty}
                  </span>
                  {locked ? <span aria-hidden="true">🔒</span> : null}
                </span>
                <h2 className={`mt-2 font-display text-2xl font-extrabold uppercase leading-none ${locked ? "opacity-70" : ""}`}>
                  {c.title}
                </h2>
                <p className="mt-2 flex-1 text-sm">{c.tagline}</p>
                {c.contentWarning ? (
                  <span
                    className={`mt-3 inline-block w-fit rounded px-2 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider ${
                      locked ? "bg-paper-muted/30 text-paper-tab" : "bg-on-paper text-paper"
                    }`}
                  >
                    {c.contentWarning.label}
                  </span>
                ) : null}
                <StatusBadge status={status} progress={progress} />
                {status === "solved" ? (
                  <span className="pointer-events-none absolute right-4 top-12 -rotate-12" aria-hidden="true">
                    <span className="g-stamp text-lg text-stamp-green opacity-80 mix-blend-multiply">Ditutup</span>
                  </span>
                ) : null}

                {locked ? (
                  <span className="mt-4 inline-block rounded-md border border-dashed border-paper-muted/40 px-4 py-2 text-center text-sm font-semibold">
                    {lockedCaption(c, chapters)}
                  </span>
                ) : (
                  <Link
                    href={`/kasus/${c.slug}`}
                    className={`mt-4 inline-block rounded-md px-4 py-2 text-center font-display text-lg font-extrabold uppercase tracking-[0.06em] transition-colors ${
                      status === "in-progress"
                        ? "bg-primary text-on-primary hover:bg-primary-hover"
                        : "bg-bg-base text-text-primary hover:bg-surface-2"
                    }`}
                  >
                    {status === "solved" ? "↻ Main Lagi" : status === "in-progress" ? "▶ Lanjutkan" : "▶ Buka Berkas"}
                  </Link>
                )}
              </article>
            </li>
          );
        })}
      </ul>
    </>
  );
}
