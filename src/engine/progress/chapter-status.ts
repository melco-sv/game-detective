/**
 * Status kartu bab di Papan Kasus (docs/03-design.md §4.2, B4: "Bab N+1
 * terbuka setelah Bab N selesai"). Fungsi murni: menggabungkan metadata
 * statis bab (urutan, `unlock`) dengan `ChapterProgress` tersimpan (Dexie)
 * untuk memutuskan apakah kartu terkunci/terbuka/berjalan/selesai.
 */
import type { ChapterId } from "../content/types";
import type { ChapterProgress, ChapterStatus } from "./types";

export type ChapterCardStatus = "locked" | "available" | "in-progress" | "solved";

export interface ChapterForStatus {
  id: ChapterId;
  order: number;
  unlock?: { afterChapters?: ChapterId[] };
}

/**
 * Bab lain yang harus SELESAI sebelum `chapter` terbuka. Tanpa `unlock`
 * eksplisit, defaultnya bab dengan `order` tepat satu sebelumnya (komentar
 * `unlock` di content/types.ts: "default: bab sebelumnya"). Bab pertama
 * (tidak ada bab dengan order lebih kecil) tidak butuh syarat apa pun.
 */
export function requiredChaptersFor(chapter: ChapterForStatus, allChapters: readonly ChapterForStatus[]): ChapterId[] {
  if (chapter.unlock?.afterChapters) return chapter.unlock.afterChapters;
  return allChapters.filter((c) => c.order === chapter.order - 1).map((c) => c.id);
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
 * Bab sesudah `chapter` (order + 1) bila ada DAN sudah terbuka menurut aturan
 * unlock; selain itu `undefined` (tombol "Lanjut ke Bab Berikutnya" disembunyikan).
 */
export function nextUnlockedChapter<T extends ChapterForStatus>(
  chapter: ChapterForStatus,
  allChapters: readonly T[],
  solvedChapterIds: ReadonlySet<ChapterId>
): T | undefined {
  const next = allChapters.find((c) => c.order === chapter.order + 1);
  if (!next) return undefined;
  const required = requiredChaptersFor(next, allChapters);
  return required.every((id) => solvedChapterIds.has(id)) ? next : undefined;
}
