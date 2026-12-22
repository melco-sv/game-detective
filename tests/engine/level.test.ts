import { describe, expect, it } from "vitest";
import { boardHref, caseFileNumber, chapterLabel, levelOf } from "@/engine/content/season";
import { computeChapterCardStatus, nextUnlockedChapter, requiredChaptersFor } from "@/engine/progress/chapter-status";

const bab = (season: number, order: number) => ({ id: `s${season}-${order}`, season, order });
const ALL = [1, 2, 7, 8].flatMap((s) => [bab(s, 1), bab(s, 2)]);
const solved = (...c: { id: string }[]) => new Set(c.map((x) => x.id));

describe("jalur level", () => {
  it("memberi label level, bukan nomor season", () => {
    expect(chapterLabel(bab(7, 1))).toBe("Mudah · Bab 1");
    expect(caseFileNumber(bab(8, 3))).toBe("SD-03/DID");
    expect(levelOf(bab(2, 1))).toBeUndefined();
  });

  it("mengarahkan ke papan yang benar", () => {
    expect(boardHref(bab(7, 1))).toBe("/level/mudah");
    expect(boardHref(bab(8, 1))).toBe("/level/sedang");
    expect(boardHref({})).toBe("/kasus");
  });

  it("Bab 1 tiap level terbuka tanpa progres, Bab 2 terkunci sampai Bab 1 level itu ditutup", () => {
    for (const s of [7, 8]) {
      expect(computeChapterCardStatus(bab(s, 1), ALL, undefined, new Set())).toBe("available");
      expect(computeChapterCardStatus(bab(s, 2), ALL, undefined, solved(bab(1, 1)))).toBe("locked");
      expect(computeChapterCardStatus(bab(s, 2), ALL, undefined, solved(bab(s, 1)))).toBe("available");
    }
    expect(requiredChaptersFor(bab(2, 1), ALL)).toEqual(["s1-1", "s1-2"]);
  });

  it("akhir level lanjut ke level berikutnya, cerita utama tidak menyambung ke level", () => {
    const semua = solved(...ALL);
    expect(nextUnlockedChapter(bab(7, 2), ALL, semua)?.id).toBe("s8-1");
    expect(nextUnlockedChapter(bab(8, 2), ALL, semua)).toBeUndefined();
    expect(nextUnlockedChapter(bab(2, 2), ALL, semua)).toBeUndefined();
  });
});
