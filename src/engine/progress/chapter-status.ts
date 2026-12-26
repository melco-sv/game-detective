/**
 * Status kartu bab di Papan Kasus (docs/03-design.md §4.2, B4: "Bab N+1
 * terbuka setelah Bab N selesai"). Fungsi murni: menggabungkan metadata
 * statis bab (urutan, `unlock`) dengan `ChapterProgress` tersimpan (Dexie)
 * untuk memutuskan apakah kartu terkunci/terbuka/berjalan/selesai.
 */
import { chapterLabel, compareChapters, levelOf, seasonOf } from "../content/season";
import type { ChapterId } from "../content/types";
import type { ChapterProgress, ChapterStatus } from "./types";

export type ChapterCardStatus = "locked" | "available" | "in-progress" | "solved";

export interface ChapterForStatus {
  id: ChapterId;
  /** Tidak ada = Season 1. */
  season?: number;
  order: number; // nomor bab di dalam season
  unlock?: { afterChapters?: ChapterId[] };
}

const sameSeason = (a: ChapterForStatus, b: ChapterForStatus) => seasonOf(a) === seasonOf(b);

/**
 * Season terdekat sebelum season `chapter` yang punya bab terbit, atau
 * `undefined` untuk season paling awal.
 */
export function previousSeasonOf(chapter: ChapterForStatus, allChapters: readonly ChapterForStatus[]): number | undefined {
  const season = seasonOf(chapter);
  const earlier = allChapters.map(seasonOf).filter((s) => s < season);
  return earlier.length > 0 ? Math.max(...earlier) : undefined;
}

/**
 * Bab lain yang harus SELESAI sebelum `chapter` terbuka. Tanpa `unlock`
 * eksplisit, defaultnya bab dengan `order` tepat satu sebelumnya DI SEASON
 * YANG SAMA (komentar `unlock` di content/types.ts: "default: bab
 * sebelumnya"). Bab 1 sebuah season baru terbuka setelah SEMUA bab season
 * sebelumnya ditutup; Bab 1 Season 1 dan Bab 1 tiap jalur level (Mudah,
 * Sedang, Sulit) tidak butuh syarat apa pun.
 */
export function requiredChaptersFor(chapter: ChapterForStatus, allChapters: readonly ChapterForStatus[]): ChapterId[] {
  if (chapter.unlock?.afterChapters) return chapter.unlock.afterChapters;
  if (chapter.order === 1) {
    if (levelOf(chapter)) return [];
    const previousSeason = previousSeasonOf(chapter, allChapters);
    if (previousSeason === undefined) return [];
    return [...allChapters]
      .filter((c) => seasonOf(c) === previousSeason)
      .sort(compareChapters)
      .map((c) => c.id);
  }
  return allChapters.filter((c) => sameSeason(c, chapter) && c.order === chapter.order - 1).map((c) => c.id);
}

/**
 * `ownStatus`: `ChapterProgress.status` milik bab ini sendiri bila sudah
 * pernah disentuh (tidak pernah benar-benar "locked" dalam praktik — itu
 * murni turunan lintas-bab di sini — tapi diterima apa adanya supaya
 * pemanggil tidak perlu menyempitkan tipe secara manual).
 * `solvedChapterIds`: id bab lain yang `ChapterProgress.status === "solved"`.
 */
export function computeChapterCardStatus(
  chapter: ChapterForStatus,
  allChapters: readonly ChapterForStatus[],
  ownStatus: ChapterStatus | undefined,
  solvedChapterIds: ReadonlySet<ChapterId>
): ChapterCardStatus {
  if (ownStatus === "solved") return "solved";
  if (ownStatus === "in-progress") return "in-progress";

  const required = requiredChaptersFor(chapter, allChapters);
  const unlocked = required.every((id) => solvedChapterIds.has(id));
  return unlocked ? "available" : "locked";
}

/**
 * Bab bisa langsung dibuka tanpa progres apa pun (Bab 1 cerita utama dan Bab 1
 * tiap level). Progres hanya pernah MEMBUKA bab, jadi bab seperti ini tidak
 * mungkin terkunci untuk siapa pun.
 */
export function isOpenForNewPlayer(chapter: ChapterForStatus, allChapters: readonly ChapterForStatus[]): boolean {
  return computeChapterCardStatus(chapter, allChapters, undefined, new Set()) === "available";
}

/**
 * Kalimat alasan sebuah bab terkunci, untuk kartu Papan Kasus dan layar
 * "berkas terkunci": "Selesaikan Bab 3 untuk membuka" atau, untuk Bab 1
 * season baru, "Tamatkan Season 1 untuk membuka (5/12 bab)".
 */
export function lockedReason(
  chapter: ChapterForStatus,
  allChapters: readonly ChapterForStatus[],
  solvedChapterIds: ReadonlySet<ChapterId>
): string {
  const required = requiredChaptersFor(chapter, allChapters)
    .map((id) => allChapters.find((c) => c.id === id))
    .filter((c): c is ChapterForStatus => c !== undefined);
  const first = required[0];
  if (!first) return "Belum terbuka";
  if (seasonOf(first) !== seasonOf(chapter)) {
    const done = required.filter((c) => solvedChapterIds.has(c.id)).length;
    return `Tamatkan Season ${seasonOf(first)} untuk membuka (${done}/${required.length} bab)`;
  }
  const missing = required.filter((c) => !solvedChapterIds.has(c.id));
  return `Selesaikan ${chapterLabel(missing[0] ?? first)} untuk membuka`;
}

/**
 * Bab ini sudah pernah ditutup (laporan benar)? Dipakai untuk aturan buka
 * bab berikutnya (B4). `firstSolvedAt` tetap ada saat bab dimainkan ulang
 * ("Ulangi Bab"), jadi bab berikutnya tidak terkunci lagi selama replay.
 */
export function hasBeenSolved(progress: Pick<ChapterProgress, "status" | "firstSolvedAt">): boolean {
  return progress.status === "solved" || progress.firstSolvedAt !== undefined;
}

/** Id bab yang sudah pernah ditutup, untuk argumen `solvedChapterIds`. */
export function solvedChapterIdsFrom(
  progressList: readonly Pick<ChapterProgress, "chapterId" | "status" | "firstSolvedAt">[]
): Set<ChapterId> {
  return new Set(progressList.filter(hasBeenSolved).map((p) => p.chapterId));
}

/**
 * `ownStatus` untuk `computeChapterCardStatus`: bab yang sudah pernah ditutup
 * lalu di-reset lewat "Ulangi Bab" tetapi belum dimainkan lagi tetap tampil
 * "solved" (skor terbaik + "Main Lagi"); begitu replay berjalan, "in-progress".
 */
export function ownStatusForCard(
  progress: Pick<ChapterProgress, "status" | "firstSolvedAt"> | undefined
): ChapterStatus | undefined {
  if (!progress) return undefined;
  if (progress.status === "in-progress") return "in-progress";
  return hasBeenSolved(progress) ? "solved" : progress.status;
}

/**
 * Bab sesudah `chapter` (bab berikutnya di season yang sama; setelah bab
 * terakhir sebuah season, bab pertama season berikutnya) bila ada DAN sudah
 * terbuka menurut aturan unlock; selain itu `undefined` (tombol "Lanjut ke
 * Bab Berikutnya" disembunyikan). Cerita utama tidak menyambung ke jalur level.
 */
export function nextUnlockedChapter<T extends ChapterForStatus>(
  chapter: ChapterForStatus,
  allChapters: readonly T[],
  solvedChapterIds: ReadonlySet<ChapterId>
): T | undefined {
  const next = [...allChapters].sort(compareChapters).find(
    (c) => compareChapters(c, chapter) > 0 && (levelOf(c) === undefined) === (levelOf(chapter) === undefined)
  );
  if (!next) return undefined;
  const required = requiredChaptersFor(next, allChapters);
  return required.every((id) => solvedChapterIds.has(id)) ? next : undefined;
}
