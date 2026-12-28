import { describe, expect, it } from "vitest";
import {
  FEMALE_HAIR,
  MALE_HAIR,
  MIN_PORTRAIT_DISTANCE,
  assignUniquePortrait,
  portraitDistance,
  portraitTraits,
  type PortraitTraits,
} from "@/engine/portrait/traits";

describe("portraitTraits", () => {
  it("deterministik: nama yang sama selalu berwajah sama (spasi/kapital diabaikan)", () => {
    expect(portraitTraits("Budi Santosa", "L", 36)).toEqual(portraitTraits("  budi   SANTOSA ", "L", 36));
  });

  it("potret mengikuti jenis kelamin", () => {
    for (const name of ["Anjani Rukmasari", "Benedikta Wattimena", "Sri Rejeki", "Wisnu Adinegoro", "Reza Adiwangsa"]) {
      const p = portraitTraits(name, "P", 40);
      expect(FEMALE_HAIR).toContain(p.hair);
      expect(p.facialHair).toBe("tanpa");
      const l = portraitTraits(name, "L", 40);
      expect(MALE_HAIR).toContain(l.hair);
      expect(l.earrings).toBe(false);
    }
  });

  it("uban & botak mengikuti umur", () => {
    expect(portraitTraits("A", "L", 30).gray).toBe(0);
    expect(portraitTraits("A", "L", 47).gray).toBe(1);
    expect(portraitTraits("A", "L", 60).gray).toBe(2);
    for (let i = 0; i < 50; i++) expect(portraitTraits(`Pemuda ${i}`, "L", 25).hair).not.toBe("botak-tepi");
  });
});

describe("assignUniquePortrait", () => {
  it("tidak ada dua pelaku yang mirip, dan pelaku lama tidak berubah", () => {
    const used: PortraitTraits[] = [];
    const names = Array.from({ length: 30 }, (_, i) => `Pelaku Nomor ${i}`);
    const first = assignUniquePortrait(names[0]!, "L", 35, used);
    for (const name of names.slice(1)) assignUniquePortrait(name, "L", 35, used);
    expect(used[0]).toEqual(first);
    for (let i = 0; i < used.length; i++) {
      for (let j = i + 1; j < used.length; j++) {
        expect(portraitDistance(used[i]!, used[j]!)).toBeGreaterThanOrEqual(MIN_PORTRAIT_DISTANCE);
      }
    }
  });

  it("laki-laki berambut gondrong selalu berkumis atau berjenggot", () => {
    const portraits = Array.from({ length: 200 }, (_, i) => assignUniquePortrait(`Pelaku Nomor ${i}`, "L", 60, []));
    const gondrong = portraits.filter((p) => p.hair === "gondrong");
    expect(gondrong.length).toBeGreaterThan(0);
    for (const p of gondrong) expect(p.facialHair).not.toBe("tanpa");
  });

  it("beda jenis kelamin tidak pernah dianggap mirip", () => {
    expect(portraitDistance(portraitTraits("X", "L", 30), portraitTraits("X", "P", 30))).toBe(Number.POSITIVE_INFINITY);
  });
});
