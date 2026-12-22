"use client";

import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import type { ChapterSummary, SeasonSummary } from "@/engine/content/manifest";
import { LEVELS, levelOf } from "@/engine/content/season";
import { solvedChapterIdsFrom } from "@/engine/progress/chapter-status";
import type { ChapterProgress } from "@/engine/progress/types";
import { db } from "@/infra/storage/db";

// Pemilih jalur (docs/05-level.md): Mudah, Sedang, Sulit, atau Cerita Utama.
// Dipakai di beranda dan di atas Papan Kasus. Semua jalur terbuka
// sejak awal; level yang belum punya bab tampil sebagai "Segera hadir".

const SKILLS: Record<string, string> = {
  mudah: "SELECT, WHERE, ORDER BY, COUNT, JOIN pertama",
  sedang: "JOIN, GROUP BY, HAVING, subquery, waktu",
  sulit: "CTE, window, rekursif, EXISTS",
};

interface Track {
  key: string;
  href: string;
  season: number;
  title: string;
  story: string;
  skills: string;
  dots: string;
  chapters: ChapterSummary[];
}

function buildTracks(chapters: ChapterSummary[], seasons: SeasonSummary[]): Track[] {
  const levels = LEVELS.map((l, i) => ({
    key: l.slug as string,
    href: `/level/${l.slug}`,
    season: l.season as number,
    title: l.label as string,
    story: seasons.find((s) => s.season === l.season)?.title ?? "",
    skills: SKILLS[l.slug] ?? "",
    dots: "●".repeat(i + 1) + "○".repeat(LEVELS.length - i - 1),
    chapters: chapters.filter((c) => levelOf(c)?.slug === l.slug),
  }));
  const main: Track = {
    key: "cerita",
    href: "/kasus",
    season: 1,
    title: "Cerita Utama",
    story: "Season 1 dan 2",
    skills: "Dari mudah ke sulit, berurutan",
    dots: "●→●●●",
    chapters: chapters.filter((c) => !levelOf(c)),
  };
  return [...levels, main];
}

function TrackText({ track }: { track: Track }) {
  return (
    <>
      <span className="font-mono text-xs tracking-[0.1em] text-primary" aria-hidden="true">
        {track.dots}
      </span>
      <span className="mt-2 font-display text-3xl font-black uppercase leading-none text-text-primary">{track.title}</span>
      <span className="mt-2 text-sm font-semibold text-text-secondary">{track.story}</span>
      <span className="mt-1 flex-1 text-xs leading-relaxed text-text-muted">{track.skills}</span>
    </>
  );
}

export interface LevelPickerProps {
  chapters: ChapterSummary[];
  seasons: SeasonSummary[];
  /** Jalur yang sedang dibuka: slug level atau "cerita". */
  active?: string;
  className?: string;
}

export function LevelPicker({ chapters, seasons, active, className = "" }: LevelPickerProps) {
  const progressList = useLiveQuery(() => db.progress.toArray(), [], [] as ChapterProgress[]);
  const solved = solvedChapterIdsFrom(progressList);

  return (
    <nav aria-label="Pilih level" className={className}>
      <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {buildTracks(chapters, seasons).map((t) => {
          const done = t.chapters.filter((c) => solved.has(c.id)).length;
          const current = t.key === active;
          return (
            <li key={t.key} data-season={t.season}>
              {t.chapters.length > 0 ? (
                <Link
                  href={t.href}
                  aria-current={current ? "page" : undefined}
                  className={`flex h-full flex-col rounded-xl border-2 p-5 transition-[transform,border-color,background-color] duration-200 hover:-translate-y-1 hover:border-primary ${
                    current ? "border-primary bg-primary/10" : "border-border-subtle bg-surface-1"
                  }`}
                >
                  <TrackText track={t} />
                  <span className="mt-4 h-1.5 overflow-hidden rounded-full bg-border-subtle" aria-hidden="true">
                    <i className="block h-full bg-primary" style={{ width: `${(done / t.chapters.length) * 100}%` }} />
                  </span>
                  <span className="mt-2 font-mono text-[11px] text-text-muted">
                    {done}/{t.chapters.length} bab ditutup
                  </span>
                </Link>
              ) : (
                <div className="flex h-full flex-col rounded-xl border-2 border-dashed border-border-subtle p-5 opacity-70">
                  <TrackText track={t} />
                  <span className="mt-4 font-mono text-[11px] uppercase tracking-[0.1em] text-text-secondary">Segera hadir</span>
                </div>
              )}
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
