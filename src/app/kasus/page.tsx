import { readFileSync } from "node:fs";
import path from "node:path";
import type { ChapterSummary } from "@/engine/content/manifest";
import { SiteHeader } from "@/components/site-header";
import { ChapterGrid } from "@/features/papan-kasus/components/ChapterGrid";

// Pilih Chapter — "Papan Kasus" (docs/03-design.md §4.2). Server Component:
// daftar bab dari public/generated/chapters/index.json (hasil
// scripts/build-content.ts, statis pada build). Badge status progres per
// kartu (Selesai/Sedang Diselidiki/Terkunci) dibaca live dari Dexie di
// ChapterGrid ("use client") karena progres hanya ada di browser pemain.
// Peta Wiralaga, pin distrik, dan filter masih pekerjaan lanjutan.

function loadChapterIndex(): ChapterSummary[] {
  const indexPath = path.join(process.cwd(), "public", "generated", "chapters", "index.json");
  try {
    return JSON.parse(readFileSync(indexPath, "utf-8")) as ChapterSummary[];
  } catch {
    return [];
  }
}

export default function PapanKasusPage() {
  const chapters = loadChapterIndex().sort((a, b) => a.order - b.order);

  return (
    <div className="relative isolate min-h-screen">
      <div className="g-lamp absolute inset-x-0 top-0 -z-10 h-[520px] opacity-70" aria-hidden="true" />
      <SiteHeader totalChapters={chapters.length} active="/kasus" />
      <main className="mx-auto max-w-[1440px] px-6 pb-20 pt-8 md:px-12">
        <p className="g-fade-up font-mono text-xs uppercase tracking-[0.16em] text-primary">
          Divisi Investigasi Data &middot; Arsip Kasus Resmi
        </p>
        <h1 className="g-fade-up mt-2 font-display text-6xl font-black uppercase leading-none text-text-primary" style={{ animationDelay: "0.1s" }}>
          Papan Kasus
        </h1>

        {chapters.length === 0 ? (
          <p className="mt-12 rounded-lg border border-dashed border-border-strong p-8 text-center text-text-muted">
            Belum ada berkas kasus yang dibangun. Jalankan{" "}
            <code className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-sm">npm run content:build</code>.
          </p>
        ) : (
          <ChapterGrid chapters={chapters} />
        )}
      </main>
    </div>
  );
}
