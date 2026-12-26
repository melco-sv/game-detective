import type { MetadataRoute } from "next";
import { LEVELS, levelOf } from "@/engine/content/season";
import { isOpenForNewPlayer } from "@/engine/progress/chapter-status";
import { loadChapters } from "@/features/papan-kasus/katalog";
import { absoluteUrl } from "@/lib/seo";

export const dynamic = "force-static";

/** Hanya halaman yang boleh diindeks (aturannya di src/lib/seo.ts). */
export default function sitemap(): MetadataRoute.Sitemap {
  const chapters = loadChapters();
  const levels = LEVELS.filter((l) => chapters.some((c) => levelOf(c)?.slug === l.slug));
  const paths = [
    "/",
    ...levels.map((l) => `/level/${l.slug}`),
    "/kasus",
    ...chapters.filter((c) => isOpenForNewPlayer(c, chapters)).map((c) => `/kasus/${c.slug}`),
  ];
  return paths.map((path) => ({ url: absoluteUrl(path) }));
}
