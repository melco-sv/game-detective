import type { Metadata } from "next";
import { readFileSync } from "node:fs";
import path from "node:path";
import { notFound } from "next/navigation";
import Link from "next/link";
import type { ChapterManifest, ChapterSummary, SeasonNewsItem, SeasonSummary } from "@/engine/content/manifest";
import { JsonLd } from "@/components/json-ld";
import { StoryMarkdown } from "@/components/story-markdown";
import { SiteHeader } from "@/components/site-header";
import { boardHref, caseFileNumber, chapterLabel, levelOf, seasonOf } from "@/engine/content/season";
import { isOpenForNewPlayer } from "@/engine/progress/chapter-status";
import { loadChapters } from "@/features/papan-kasus/katalog";
import { breadcrumbJsonLd, clipDescription, pageMetadata } from "@/lib/seo";

// Briefing Kasus (docs/03-design.md §4.3). Server Component: manifest dibaca
// langsung dari public/generated/ saat build (situs statis). Worker & DB
// baru mulai dimuat di /investigasi (client component).

function countChapters(): number {
  try {
    const indexPath = path.join(process.cwd(), "public", "generated", "chapters", "index.json");
    return (JSON.parse(readFileSync(indexPath, "utf-8")) as ChapterSummary[]).length;
  } catch {
    return 0;
  }
}

function loadManifestBySlug(slug: string): ChapterManifest | undefined {
  const base = path.join(process.cwd(), "public", "generated", "chapters");
  try {
    const index = JSON.parse(readFileSync(path.join(base, "index.json"), "utf-8")) as ChapterSummary[];
    const entry = index.find((c) => c.slug === slug);
    if (!entry) return undefined;
    const manifestPath = path.join(base, entry.id, path.basename(entry.manifestUrl));
    return JSON.parse(readFileSync(manifestPath, "utf-8")) as ChapterManifest;
  } catch {
    return undefined;
  }
}

function loadSeasons(): SeasonSummary[] {
  try {
    const seasonsPath = path.join(process.cwd(), "public", "generated", "chapters", "seasons.json");
    return JSON.parse(readFileSync(seasonsPath, "utf-8")) as SeasonSummary[];
  } catch {
    return [];
  }
}

/**
 * Isi kotak "Yang baru di Season N": hanya di Bab 1 season yang punya
 * `whatsNew` (content/seasons.yaml). Poin soal laporan dibuat dari
 * `report.requireSteps` bab ini supaya nomor langkahnya selalu benar.
 */
function seasonNews(manifest: ChapterManifest, requiredSteps: string | undefined): { season: SeasonSummary; items: SeasonNewsItem[] } | undefined {
  if (manifest.order !== 1) return undefined;
  const season = loadSeasons().find((s) => s.season === seasonOf(manifest));
  if (!season?.whatsNew) return undefined;
  const items = [...season.whatsNew];
  if (requiredSteps) {
    items.push({
      icon: "🔒",
      title: "Laporan menunggu data pulih.",
      body: `Laporan baru bisa diajukan setelah ${requiredSteps} selesai.`,
    });
  }
  return { season, items };
}

/** "langkah 3 dan 4" untuk bab yang laporannya baru bisa diajukan setelah langkah tertentu selesai. */
function requiredStepsLabel(manifest: ChapterManifest): string | undefined {
  const numbers = (manifest.report.requireSteps ?? [])
    .map((id) => manifest.steps.findIndex((s) => s.id === id) + 1)
    .filter((n) => n > 0)
    .sort((a, b) => a - b);
  if (numbers.length === 0) return undefined;
  if (numbers.length === 1) return `langkah ${numbers[0]}`;
  const head = numbers.slice(0, -1).join(", ");
  return `langkah ${head}${numbers.length > 2 ? "," : ""} dan ${numbers[numbers.length - 1]}`;
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params;
  const manifest = loadManifestBySlug(slug);
  if (!manifest) return {};
  return pageMetadata({
    title: `${manifest.title}: Kasus SQL`,
    description: clipDescription(manifest.synopsis),
    path: `/kasus/${manifest.slug}`,
    index: isOpenForNewPlayer(manifest, loadChapters()),
  });
}

export default async function BriefingPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const manifest = loadManifestBySlug(slug);
  if (!manifest) notFound();
  const requiredSteps = requiredStepsLabel(manifest);
  const news = seasonNews(manifest, requiredSteps);
  const level = levelOf(manifest);

  return (
    <div className="relative isolate min-h-screen bg-bg-base">
      <JsonLd
        data={breadcrumbJsonLd([
          { name: "Beranda", path: "/" },
          { name: level ? `Level ${level.label}` : "Papan Kasus", path: boardHref(manifest) },
          { name: manifest.title, path: `/kasus/${manifest.slug}` },
        ])}
      />
      <div className="g-lamp absolute inset-x-0 top-0 -z-10 h-[520px] opacity-70" aria-hidden="true" />
      <SiteHeader totalChapters={countChapters()} />
      <div className="mx-auto grid max-w-[1440px] gap-10 px-6 pb-16 pt-10 md:px-12 lg:grid-cols-[3fr_2fr]">
        <section className="g-folder g-slide-in relative p-8 shadow-[0_24px_60px_rgba(0,0,0,.55)] before:-top-[22px] before:h-6 before:w-[180px]">
          <span className="g-pin -top-1.5 left-1/2" aria-hidden="true" />
          <span className="pointer-events-none absolute right-8 top-16 rotate-[-12deg]" aria-hidden="true">
            <span className="g-stamp g-stamp-in border-4 text-3xl text-stamp-red opacity-85 mix-blend-multiply" style={{ animationDelay: "0.7s" }}>
              Rahasia
            </span>
          </span>
          <div className="mb-4 flex items-center justify-between">
            <span className="font-mono text-xs uppercase tracking-wide text-paper-muted">
              {chapterLabel(manifest)} &middot; No. Berkas {caseFileNumber(manifest)}
            </span>
            {manifest.contentWarning ? (
              <span className="rounded bg-on-paper px-2 py-0.5 font-display text-[11px] font-bold uppercase tracking-wider text-paper">
                {manifest.contentWarning.label}
              </span>
            ) : null}
          </div>
          <h1 className="max-w-[80%] font-display text-5xl font-black uppercase leading-[0.95]">{manifest.title}</h1>
          {manifest.contentWarning ? (
            <p className="mt-1 font-mono text-xs text-paper-muted">&bull; {manifest.contentWarning.note}</p>
          ) : null}
          <dl className="mt-4 space-y-1 font-mono text-sm text-paper-muted">
            <div>
              <dt className="inline font-semibold">Lokasi: </dt>
              <dd className="inline">
                {manifest.setting.district}, {manifest.setting.city}
              </dd>
            </div>
            <div>
              <dt className="inline font-semibold">Tanggal: </dt>
              <dd className="inline">{manifest.setting.date}</dd>
            </div>
          </dl>

          <div className="prose prose-sm mt-6 max-w-none text-on-paper">
            <StoryMarkdown text={manifest.briefing} />
          </div>
        </section>

        <aside className="g-fade-up flex flex-col gap-5" style={{ animationDelay: "0.3s" }}>
          <div className="rounded-xl border border-border-subtle bg-surface-1 p-5">
            <h2 className="font-display text-lg font-extrabold uppercase tracking-[0.12em] text-text-secondary">Sheet yang Tersedia</h2>
            <p className="mt-1 text-xs text-text-muted">Semua sheet terbuka sejak awal.</p>
            <ul className="mt-3 space-y-2">
              {manifest.database.tables.map((t) => (
                <li key={t.name} className="flex items-center justify-between font-mono text-sm">
                  <span className="text-text-primary">{t.name}</span>
                  <span className="text-text-muted">{t.columns.length} kolom</span>
                </li>
              ))}
            </ul>
          </div>

          <div className="rounded-xl border border-border-subtle bg-surface-1 p-5">
            <h2 className="font-display text-lg font-extrabold uppercase tracking-[0.12em] text-text-secondary">Tokoh Terkait</h2>
            <ul className="mt-3 space-y-1 text-sm text-text-primary">
              {manifest.characters.map((c) => (
                <li key={c.id}>
                  <span className="font-semibold">{c.name}</span> &mdash; {c.role}
                </li>
              ))}
            </ul>
          </div>

          {news ? (
            <section aria-labelledby="yang-baru" className="rounded-xl border border-primary/50 bg-primary/5 p-5">
              <h2 id="yang-baru" className="font-display text-lg font-extrabold uppercase tracking-[0.12em] text-primary">
                Yang baru di Season {news.season.season}
                {news.season.mode ? <span className="text-text-secondary"> &middot; {news.season.mode}</span> : null}
              </h2>
              <ul className="mt-3 space-y-3">
                {news.items.map((item) => (
                  <li key={item.title} className="flex gap-3 text-sm">
                    <span className="mt-0.5 w-5 shrink-0 text-center text-primary" aria-hidden="true">
                      {item.icon}
                    </span>
                    <div className="min-w-0 text-text-secondary">
                      <p className="font-semibold text-text-primary">{item.title}</p>
                      <StoryMarkdown
                        text={item.body}
                        className="[&_code]:rounded [&_code]:bg-surface-2 [&_code]:px-1 [&_code]:font-mono [&_code]:text-[12px] [&_code]:text-primary [&_strong]:text-text-primary"
                      />
                    </div>
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          <div className="rounded-xl border border-border-subtle bg-surface-1 p-5 text-sm text-text-secondary">
            <p>Tekan Ctrl + Enter untuk menjalankan query.</p>
            <p className="mt-1">Query yang gagal tidak mengurangi skor. Bereksperimenlah.</p>
            <p className="mt-1">
              {manifest.mode === "bukti"
                ? "Poin penuh bila kasus ditutup tanpa bantuan berbayar dan tanpa salah tuduh."
                : requiredSteps
                ? `Laporan baru bisa diajukan setelah ${requiredSteps} selesai. Step yang belum selesai tidak memberi poin.`
                : "Laporan bisa diajukan kapan saja, tapi step yang belum selesai tidak memberi poin."}
            </p>
          </div>

          <div className="flex flex-col gap-3">
            <Link
              href={`/kasus/${manifest.slug}/investigasi`}
              className="g-pulse g-shine flex items-center justify-center gap-3 rounded-[10px] bg-primary px-6 py-4 text-center font-display text-2xl font-extrabold uppercase tracking-[0.06em] text-on-primary transition-transform hover:-translate-y-0.5"
            >
              <span aria-hidden="true">&#9654;</span> Mulai Investigasi
            </Link>
            <Link href={boardHref(manifest)} className="text-center text-sm text-text-secondary hover:text-text-primary">
              Kembali ke Papan Kasus
            </Link>
          </div>
        </aside>
      </div>
    </div>
  );
}
