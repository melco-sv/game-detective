import { levelOf, type Level } from "@/engine/content/season";
import { SiteHeader } from "@/components/site-header";
import { loadChapters, loadSeasons } from "../katalog";
import { LEVEL_COPY, STORY_COPY } from "../level-copy";
import { ChapterGrid } from "./ChapterGrid";
import { LevelPicker } from "./LevelPicker";

// "Papan Kasus" (docs/03-design.md §4.2), dipakai dua rute: /kasus (cerita
// utama, semua season) dan /level/[level] (satu jalur level, docs/05-level.md).
// Server Component: daftar bab dari hasil content:build. Status per kartu
// dibaca live dari Dexie di ChapterGrid & LevelPicker ("use client").

export function PapanKasus({ level }: { level?: Level }) {
  const chapters = loadChapters();
  const seasons = loadSeasons();
  const shown = chapters.filter((c) => levelOf(c)?.slug === level?.slug);

  return (
    <div className="relative isolate min-h-screen">
      <div className="g-lamp absolute inset-x-0 top-0 -z-10 h-[520px] opacity-70" aria-hidden="true" />
      <SiteHeader totalChapters={chapters.length} active="/kasus" />
      <main className="mx-auto max-w-[1440px] px-6 pb-20 pt-8 md:px-12">
        <p className="g-fade-up font-mono text-xs uppercase tracking-[0.16em] text-primary">
          Divisi Investigasi Data &middot; Arsip Kasus Resmi
        </p>
        <h1 className="g-fade-up mt-2 font-display text-6xl font-black uppercase leading-none text-text-primary" style={{ animationDelay: "0.1s" }}>
          {level ? `Level ${level.label}` : "Papan Kasus"}
        </h1>
        <p className="g-fade-up mt-4 max-w-3xl text-text-secondary" style={{ animationDelay: "0.15s" }}>
          {(level ? LEVEL_COPY[level.slug] : STORY_COPY).intro}
        </p>

        <LevelPicker chapters={chapters} seasons={seasons} active={level?.slug ?? "cerita"} className="mt-8" />

        {shown.length === 0 && level ? (
          <p className="mt-12 rounded-lg border border-dashed border-border-strong p-8 text-center text-text-muted">
            Kasus level {level.label} sedang disiapkan. Sementara itu, pilih level lain di atas.
          </p>
        ) : shown.length === 0 ? (
          <p className="mt-12 rounded-lg border border-dashed border-border-strong p-8 text-center text-text-muted">
            Belum ada berkas kasus yang dibangun. Jalankan{" "}
            <code className="rounded bg-surface-2 px-1.5 py-0.5 font-mono text-sm">npm run content:build</code>.
          </p>
        ) : (
          <ChapterGrid chapters={shown} seasons={seasons} />
        )}
      </main>
    </div>
  );
}
