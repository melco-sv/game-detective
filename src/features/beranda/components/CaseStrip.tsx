"use client";

import Link from "next/link";
import { useLiveQuery } from "dexie-react-hooks";
import type { ChapterSummary } from "@/engine/content/manifest";
import {
  computeChapterCardStatus,
  ownStatusForCard,
  solvedChapterIdsFrom,
} from "@/engine/progress/chapter-status";
import type { ChapterProgress } from "@/engine/progress/types";
import { db } from "@/infra/storage/db";
import { chapterBadge } from "@/engine/content/season";

// "Pilih level" di beranda: enam map berkas pertama, status dari progres
// lokal. Map terkunci tampil gelap dengan judul diburamkan.

const DIFFICULTY_DOTS: Record<string, number> = { pemula: 1, menengah: 2, mahir: 3 };
const SHOWN = 6;

export function CaseStrip({ chapters }: { chapters: ChapterSummary[] }) {
  const progressList = useLiveQuery(() => db.progress.toArray(), [], [] as ChapterProgress[]);
  const byId = new Map(progressList.map((p) => [p.chapterId, p]));
  const solved = solvedChapterIdsFrom(progressList);
  const rest = chapters.length - SHOWN;

  return (
    <ul className="mt-12 grid grid-cols-2 gap-x-[18px] gap-y-8 sm:grid-cols-3 lg:grid-cols-6">
      {chapters.slice(0, SHOWN).map((c, i) => {
        const status = computeChapterCardStatus(c, chapters, ownStatusForCard(byId.get(c.id)), solved);
        const locked = status === "locked";
        const dots = DIFFICULTY_DOTS[c.difficulty] ?? 1;
        const isLastWithMore = i === SHOWN - 1 && rest > 0;
        const card = (
          <div
            className={`g-folder g-lift relative flex aspect-[3/3.6] flex-col p-4 pt-[18px] shadow-[0_12px_30px_rgba(0,0,0,.5)] ${
              locked
                ? "g-folder-locked"
                : "hover:-translate-y-2.5 hover:-rotate-2 hover:shadow-[0_24px_40px_rgba(0,0,0,.6),0_0_0_2px_var(--primary)]"
            }`}
          >
            <span className="font-mono text-[10px] tracking-[0.08em] text-paper-muted">
              {chapterBadge(c)}
              {isLastWithMore ? ` + ${rest} LAGI` : ""}
            </span>
            <h3 className={`mt-1.5 font-display text-[21px] font-extrabold uppercase leading-none ${locked ? "blur-[3px]" : ""}`}>
              {c.title}
            </h3>
            {locked ? (
              <span className="absolute inset-0 grid place-items-center text-[34px]" aria-label="Terkunci">
                🔒
              </span>
            ) : (
              <p className="mt-2.5 text-xs leading-snug text-paper-muted">{c.tagline}</p>
            )}
            {status === "solved" ? (
              <span className="absolute right-2.5 top-[56%] -rotate-12">
                <span className="g-stamp text-[15px] text-stamp-green">Selesai</span>
              </span>
            ) : null}
            {!locked ? (
              <span className="mt-auto font-mono text-[10px] font-semibold">
                TINGKAT <span className="text-stamp-red">{"●".repeat(dots)}</span>
                {"○".repeat(3 - dots)}
              </span>
            ) : null}
          </div>
        );
        return (
          <li key={c.id}>
            {locked ? (
              <div title="Selesaikan bab sebelumnya untuk membuka">{card}</div>
            ) : (
              <Link href={`/kasus/${c.slug}`} className="block rounded-[4px]">
                {card}
              </Link>
            )}
          </li>
        );
      })}
    </ul>
  );
}
