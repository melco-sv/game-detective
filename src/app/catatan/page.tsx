import { readFileSync } from "node:fs";
import path from "node:path";
import type { ChapterSummary } from "@/engine/content/manifest";
import { compareChapters } from "@/engine/content/season";
import { SiteHeader } from "@/components/site-header";
import { NotesPageView } from "@/features/buku-catatan/components/NotesPageView";
import { pageMetadata } from "@/lib/seo";

export const metadata = pageMetadata({
  title: "Buku Catatan",
  description: "Hasil query yang kamu simpan selama menyelidiki kasus.",
  path: "/catatan",
  index: false,
});

// Halaman Buku Catatan lintas-bab — /catatan (docs/02-arsitektur.md §8.3,
// docs/03-design.md §4.5). Server Component murni untuk daftar bab (statis,
// sama seperti /kasus); NotesPageView ("use client") yang membaca catatan
// live dari Dexie, karena catatan hanya ada di browser pemain.

function loadChapterIndex(): ChapterSummary[] {
  const indexPath = path.join(process.cwd(), "public", "generated", "chapters", "index.json");
  try {
    return JSON.parse(readFileSync(indexPath, "utf-8")) as ChapterSummary[];
  } catch {
    return [];
  }
}

export default function CatatanPage() {
  const chapters = loadChapterIndex().sort(compareChapters);
  return (
    <div className="relative isolate min-h-screen">
      <div className="g-lamp absolute inset-x-0 top-0 -z-10 h-[420px] opacity-60" aria-hidden="true" />
      <SiteHeader totalChapters={chapters.length} active="/catatan" />
      <NotesPageView chapters={chapters} />
    </div>
  );
}
