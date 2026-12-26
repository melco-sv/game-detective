import { describe, expect, it } from "vitest";
import { isOpenForNewPlayer } from "@/engine/progress/chapter-status";
import { SITE_DESCRIPTION, SITE_TITLE, absoluteUrl, breadcrumbJsonLd, clipDescription, pageMetadata } from "@/lib/seo";

const bab = (season: number, order: number) => ({ id: `s${season}-${order}`, season, order });
const ALL = [1, 2, 7, 8].flatMap((s) => [bab(s, 1), bab(s, 2)]);

describe("seo", () => {
  it("hanya Bab 1 cerita utama dan Bab 1 tiap level yang terbuka untuk pemain baru", () => {
    expect(ALL.filter((c) => isOpenForNewPlayer(c, ALL)).map((c) => c.id)).toEqual(["s1-1", "s7-1", "s8-1"]);
  });

  it("tiap halaman punya canonical, gambar pratinjau, dan aturan indeks sendiri", () => {
    const m = pageMetadata({ title: "Level", description: "d", path: "/level/mudah" });
    expect(m.alternates?.canonical).toBe("/level/mudah");
    expect(m.openGraph).toMatchObject({ url: "/level/mudah", title: "Level · Detektif SQL", images: [{ url: "/og.png" }] });
    expect(m.robots).toEqual({ index: true, follow: true });
    expect(pageMetadata({ description: "d", path: "/catatan", index: false }).robots).toEqual({ index: false, follow: true });
  });

  it("judul dan deskripsi beranda muat di hasil pencarian", () => {
    expect(SITE_TITLE.length).toBeLessThanOrEqual(60);
    expect(SITE_DESCRIPTION.length).toBeLessThanOrEqual(160);
  });

  it("memotong deskripsi panjang di batas kata", () => {
    expect(clipDescription("satu\n  dua")).toBe("satu dua");
    const clipped = clipDescription("kata ".repeat(60));
    expect(clipped.length).toBeLessThanOrEqual(160);
    expect(clipped.endsWith("kata…")).toBe(true);
  });

  it("breadcrumb memakai alamat lengkap", () => {
    expect(absoluteUrl("/")).toMatch(/^https:\/\/[^/]+\/$/);
    expect(breadcrumbJsonLd([{ name: "Beranda", path: "/" }, { name: "Mudah", path: "/level/mudah" }]).itemListElement[1]).toMatchObject({
      position: 2,
      item: absoluteUrl("/level/mudah"),
    });
  });
});
