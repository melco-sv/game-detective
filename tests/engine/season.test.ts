import { describe, expect, it } from "vitest";
import {
  type ChapterPosition,
  caseFileNumber,
  chapterBadge,
  chapterCode,
  chapterLabel,
  compareChapters,
  seasonOf,
} from "@/engine/content/season";
import {
  computeChapterCardStatus,
  lockedReason,
  nextUnlockedChapter,
  requiredChaptersFor,
  type ChapterForStatus,
} from "@/engine/progress/chapter-status";

describe("label bab per season", () => {
  it("Season 1 (tanpa field season) memakai label lama", () => {
    const ch: ChapterPosition = { order: 3 };
    expect(seasonOf(ch)).toBe(1);
    expect(chapterLabel(ch)).toBe("Bab 3");
    expect(chapterCode(ch)).toBe("Bab 03");
    expect(chapterBadge(ch)).toBe("BAB 03");
    expect(caseFileNumber(ch)).toBe("03/DID");
  });

  it("Season 2 diberi awalan season", () => {
    const ch = { season: 2, order: 1 };
    expect(chapterLabel(ch)).toBe("S2 · Bab 1");
    expect(chapterCode(ch)).toBe("S2 · Bab 01");
    expect(chapterBadge(ch)).toBe("S2 · BAB 01");
    expect(caseFileNumber(ch)).toBe("S2-01/DID");
  });

  it("urut season dulu, lalu nomor bab", () => {
    const list = [
      { id: "s2-1", season: 2, order: 1 },
      { id: "s1-12", order: 12 },
      { id: "s1-2", season: 1, order: 2 },
    ];
    expect([...list].sort(compareChapters).map((c) => c.id)).toEqual(["s1-2", "s1-12", "s2-1"]);
  });
});

describe("status bab lintas season", () => {
  const s1b1: ChapterForStatus = { id: "ch01", order: 1 };
  const s1b2: ChapterForStatus = { id: "ch02", order: 2 };
  const s2b1: ChapterForStatus = { id: "s2-ch01", season: 2, order: 1 };
  const s2b2: ChapterForStatus = { id: "s2-ch02", season: 2, order: 2 };
  const all = [s1b1, s1b2, s2b1, s2b2];

  it("Bab 1 Season 1 tidak butuh syarat", () => {
    expect(requiredChaptersFor(s1b1, all)).toEqual([]);
    expect(computeChapterCardStatus(s1b1, all, undefined, new Set())).toBe("available");
  });

  it("Bab 1 Season 2 baru terbuka setelah SEMUA bab Season 1 ditutup", () => {
    expect(requiredChaptersFor(s2b1, all)).toEqual(["ch01", "ch02"]);
    expect(computeChapterCardStatus(s2b1, all, undefined, new Set())).toBe("locked");
    expect(computeChapterCardStatus(s2b1, all, undefined, new Set(["ch01"]))).toBe("locked");
    expect(computeChapterCardStatus(s2b1, all, undefined, new Set(["ch01", "ch02"]))).toBe("available");
  });

  it("bab S2 yang sudah dimainkan tetap terbuka (progres lama tidak hilang)", () => {
    expect(computeChapterCardStatus(s2b1, all, "in-progress", new Set())).toBe("in-progress");
    expect(computeChapterCardStatus(s2b1, all, "solved", new Set())).toBe("solved");
  });

  it("syarat default hanya bab sebelumnya di season yang sama", () => {
    expect(requiredChaptersFor(s2b2, all)).toEqual(["s2-ch01"]);
    expect(requiredChaptersFor(s1b2, all)).toEqual(["ch01"]);
    expect(computeChapterCardStatus(s2b2, all, undefined, new Set(["ch01", "ch02"]))).toBe("locked");
  });

  it("alasan kunci menyebut season yang harus ditamatkan beserta kemajuannya", () => {
    expect(lockedReason(s2b1, all, new Set())).toBe("Tamatkan Season 1 untuk membuka (0/2 bab)");
    expect(lockedReason(s2b1, all, new Set(["ch01"]))).toBe("Tamatkan Season 1 untuk membuka (1/2 bab)");
    expect(lockedReason(s2b2, all, new Set())).toBe("Selesaikan S2 · Bab 1 untuk membuka");
    expect(lockedReason(s1b2, all, new Set())).toBe("Selesaikan Bab 1 untuk membuka");
  });

  it("'bab berikutnya' dari bab terakhir Season 1 adalah Bab 1 Season 2", () => {
    expect(nextUnlockedChapter(s1b2, all, new Set(["ch01", "ch02"]))?.id).toBe("s2-ch01");
  });

  it("Bab 1 Season 2 tidak ditawarkan bila masih ada bab Season 1 yang belum ditutup", () => {
    // mis. pemain menamatkan bab terakhir lewat urutan unlock khusus
    expect(nextUnlockedChapter(s1b2, all, new Set(["ch02"]))).toBeUndefined();
  });

  it("'bab berikutnya' di Season 2 menunggu bab sebelumnya selesai", () => {
    expect(nextUnlockedChapter(s2b1, all, new Set())).toBeUndefined();
    expect(nextUnlockedChapter(s2b1, all, new Set(["s2-ch01"]))?.id).toBe("s2-ch02");
  });
});
