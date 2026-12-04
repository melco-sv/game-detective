import { describe, expect, it } from "vitest";
import {
  computeChapterCardStatus,
  hasBeenSolved,
  nextUnlockedChapter,
  ownStatusForCard,
  requiredChaptersFor,
  solvedChapterIdsFrom,
  type ChapterForStatus,
} from "@/engine/progress/chapter-status";

const ch01: ChapterForStatus = { id: "ch01", order: 1 };
const ch02: ChapterForStatus = { id: "ch02", order: 2 };
const ch03: ChapterForStatus = { id: "ch03", order: 3, unlock: { afterChapters: ["ch01"] } };
const all = [ch01, ch02, ch03];

describe("requiredChaptersFor", () => {
  it("bab pertama tidak butuh syarat apa pun", () => {
    expect(requiredChaptersFor(ch01, all)).toEqual([]);
  });

  it("default: bab dengan order tepat satu sebelumnya", () => {
    expect(requiredChaptersFor(ch02, all)).toEqual(["ch01"]);
  });

  it("unlock eksplisit menang atas default urutan", () => {
    expect(requiredChaptersFor(ch03, all)).toEqual(["ch01"]); // bukan ch02
  });
});

describe("computeChapterCardStatus", () => {
  it("'solved' menang atas segalanya, termasuk syarat unlock", () => {
    expect(computeChapterCardStatus(ch02, all, "solved", new Set())).toBe("solved");
  });

  it("'in-progress' dipakai apa adanya dari progress sendiri", () => {
    expect(computeChapterCardStatus(ch02, all, "in-progress", new Set())).toBe("in-progress");
  });

  it("bab pertama selalu 'available' bila belum pernah disentuh", () => {
    expect(computeChapterCardStatus(ch01, all, undefined, new Set())).toBe("available");
  });

  it("'locked' bila bab syarat belum selesai", () => {
    expect(computeChapterCardStatus(ch02, all, undefined, new Set())).toBe("locked");
    expect(computeChapterCardStatus(ch02, all, undefined, new Set(["ch03"]))).toBe("locked");
  });

  it("'available' begitu semua bab syarat sudah 'solved'", () => {
    expect(computeChapterCardStatus(ch02, all, undefined, new Set(["ch01"]))).toBe("available");
  });

  it("unlock eksplisit dipakai untuk menentukan status juga", () => {
    expect(computeChapterCardStatus(ch03, all, undefined, new Set())).toBe("locked");
    expect(computeChapterCardStatus(ch03, all, undefined, new Set(["ch02"]))).toBe("locked"); // ch02 bukan syarat ch03
    expect(computeChapterCardStatus(ch03, all, undefined, new Set(["ch01"]))).toBe("available");
  });
});

describe("hasBeenSolved / solvedChapterIdsFrom", () => {
  it("bab yang sedang dimainkan ulang (firstSolvedAt ada) tetap terhitung selesai", () => {
    expect(hasBeenSolved({ status: "solved" })).toBe(true);
    expect(hasBeenSolved({ status: "in-progress", firstSolvedAt: 10 })).toBe(true);
    expect(hasBeenSolved({ status: "in-progress" })).toBe(false);
    const ids = solvedChapterIdsFrom([
      { chapterId: "ch01", status: "in-progress", firstSolvedAt: 10 },
      { chapterId: "ch02", status: "in-progress" },
    ]);
    expect([...ids]).toEqual(["ch01"]);
    // ... sehingga Bab 2 tidak terkunci lagi selama Bab 1 dimainkan ulang.
    expect(computeChapterCardStatus(ch02, all, undefined, ids)).toBe("available");
  });
});

describe("ownStatusForCard", () => {
  it("replay yang baru di-reset tampil 'solved'; replay berjalan tampil 'in-progress'", () => {
    expect(ownStatusForCard(undefined)).toBeUndefined();
    expect(ownStatusForCard({ status: "available", firstSolvedAt: 10 })).toBe("solved");
    expect(ownStatusForCard({ status: "in-progress", firstSolvedAt: 10 })).toBe("in-progress");
    expect(ownStatusForCard({ status: "available" })).toBe("available");
  });
});

describe("nextUnlockedChapter", () => {
  it("bab berikutnya (order + 1) bila sudah terbuka", () => {
    expect(nextUnlockedChapter(ch01, all, new Set(["ch01"]))).toBe(ch02);
  });

  it("undefined bila bab berikutnya tidak ada", () => {
    expect(nextUnlockedChapter(ch03, all, new Set(["ch01", "ch02", "ch03"]))).toBeUndefined();
  });

  it("undefined bila bab berikutnya masih terkunci (unlock eksplisit)", () => {
    const ch2b: ChapterForStatus = { id: "ch2b", order: 2, unlock: { afterChapters: ["chX"] } };
    expect(nextUnlockedChapter(ch01, [ch01, ch2b], new Set(["ch01"]))).toBeUndefined();
  });
});
