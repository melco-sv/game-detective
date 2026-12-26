import type { Metadata } from "next";
import { readFileSync } from "node:fs";
import path from "node:path";
import type { ChapterSummary } from "@/engine/content/manifest";
import type { ChapterForStatus } from "@/engine/progress/chapter-status";
import { ChapterAccessGuard } from "@/features/papan-kasus/components/ChapterAccessGuard";

// `output: 'export'` mem-pre-render rute [slug] lewat generateStaticParams()
// dari index.json, dengan dynamicParams = false (docs/02-arsitektur.md §11).
export const dynamicParams = false;

function readChapters(): ChapterSummary[] {
  const indexPath = path.join(process.cwd(), "public", "generated", "chapters", "index.json");
  try {
    return JSON.parse(readFileSync(indexPath, "utf-8")) as ChapterSummary[];
  } catch {
    return [];
  }
}

export function generateStaticParams(): { slug: string }[] {
  return readChapters().map((c) => ({ slug: c.slug }));
}

/**
 * Berlaku untuk investigasi, penangkapan, dan ringkasan: isinya bergantung
 * pada progres di browser pemain, jadi tidak diindeks. Halaman briefing
 * (page.tsx) menimpanya dengan metadata sendiri.
 */
export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const chapter = readChapters().find((c) => c.slug === slug);
  return { title: chapter?.title, robots: { index: false, follow: true } };
}

/**
 * Aksen warna per season (globals.css `[data-season]`) untuk SEMUA halaman
 * bab: briefing, investigasi, penangkapan, dan ringkasan. `display: contents`
 * supaya pembungkus ini tidak mengubah tata letak halaman.
 */
export default async function ChapterLayout({
  children,
  params,
}: {
  children: React.ReactNode;
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const chapters = readChapters();
  const chapter = chapters.find((c) => c.slug === slug);
  // Hanya field yang dibutuhkan aturan buka-kunci, supaya payload kecil.
  const forStatus: ChapterForStatus[] = chapters.map(({ id, season, order, unlock }) => ({ id, season, order, unlock }));
  return (
    <div data-season={chapter?.season ?? 1} className="contents">
      {chapter ? (
        <ChapterAccessGuard key={chapter.id} chapterId={chapter.id} chapterTitle={chapter.title} chapters={forStatus}>
          {children}
        </ChapterAccessGuard>
      ) : (
        children
      )}
    </div>
  );
}
