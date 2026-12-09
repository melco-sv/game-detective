/**
 * Season (docs/04-season-2.md §7.1, §7.5): `order` adalah nomor bab DI DALAM
 * season, jadi urutan dan label bab selalu lewat helper ini. Season 1 tetap
 * memakai label lamanya ("Bab 3", "03/DID") supaya tampilan yang sudah
 * beredar tidak berubah.
 */
export interface ChapterPosition {
  /** Tidak ada = Season 1 (manifest lama). */
  season?: number;
  order: number;
}

export function seasonOf(chapter: { season?: number }): number {
  return chapter.season ?? 1;
}

/** Urut season dulu, lalu nomor bab. */
export function compareChapters(a: ChapterPosition, b: ChapterPosition): number {
  return seasonOf(a) - seasonOf(b) || a.order - b.order;
}

function seasonPrefix(chapter: ChapterPosition, separator: string): string {
  const season = seasonOf(chapter);
  return season === 1 ? "" : `S${season}${separator}`;
}

const pad = (n: number) => String(n).padStart(2, "0");

/** "Bab 3" / "S2 · Bab 1" (kalimat, mis. "Selesaikan Bab 3 untuk membuka"). */
export function chapterLabel(chapter: ChapterPosition): string {
  return `${seasonPrefix(chapter, " · ")}Bab ${chapter.order}`;
}

/** "Bab 03" / "S2 · Bab 01" (kartu dan judul berkas). */
export function chapterCode(chapter: ChapterPosition): string {
  return `${seasonPrefix(chapter, " · ")}Bab ${pad(chapter.order)}`;
}

/** "BAB 03" / "S2 · BAB 01" (badge header). */
export function chapterBadge(chapter: ChapterPosition): string {
  return chapterCode(chapter).toUpperCase();
}

/** Nomor berkas kasus: "03/DID" / "S2-01/DID". */
export function caseFileNumber(chapter: ChapterPosition): string {
  return `${seasonPrefix(chapter, "-")}${pad(chapter.order)}/DID`;
}
