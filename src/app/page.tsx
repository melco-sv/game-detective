import { readFileSync } from "node:fs";
import path from "node:path";
import Link from "next/link";
import type { CSSProperties } from "react";
import type { ChapterManifest, ChapterSummary } from "@/engine/content/manifest";
import { caseFileNumber, compareChapters, levelOf } from "@/engine/content/season";
import { loadSeasons } from "@/features/papan-kasus/katalog";
import { LevelPicker } from "@/features/papan-kasus/components/LevelPicker";
import { JsonLd } from "@/components/json-ld";
import { SiteHeader } from "@/components/site-header";
import { Reveal } from "@/components/reveal";
import { NewsTicker } from "@/features/beranda/components/NewsTicker";
import { EvidenceBoard } from "@/features/beranda/components/EvidenceBoard";
import { StartButton } from "@/features/beranda/components/StartButton";
import { CaseStrip } from "@/features/beranda/components/CaseStrip";
import { SITE_DESCRIPTION, gameJsonLd, pageMetadata } from "@/lib/seo";

// Beranda / Landing (docs/03-design.md §4.1), redesign "layar judul game"
// (design/redesign/beranda.html): ticker kabar kota, judul besar dengan menu
// ala game, papan bukti beranimasi, lalu tutorial, pilih level, dan Tentang.

export const metadata = pageMetadata({ description: SITE_DESCRIPTION, path: "/" });

const CARA_MAIN = [
  {
    title: "Baca Berkas",
    body: "Pelajari kronologi, keterangan saksi, dan arahan Bu Laras, Kepala Unit DID.",
    icon: "▤",
    reward: "+ cerita & petunjuk",
  },
  {
    title: "Tulis Query",
    body: "Bongkar data warga, buku tamu, kamera, dan log telepon dengan SQL sungguhan.",
    icon: ">_",
    reward: "+ poin tiap langkah",
  },
  {
    title: "Tangkap Pelaku",
    body: "Ajukan nama tersangka di laporan polisi. Salah tuduh ada harganya.",
    icon: "⌖",
    reward: "+ bintang & stempel DITANGKAP",
  },
] as const;

const FITUR = [
  {
    title: "SQL Sungguhan",
    body: "Query yang kamu tulis adalah SQL standar, bukan bahasa buatan.",
  },
  {
    title: "Satu Kota, Banyak Kasus",
    body: "Wiralaga, kota pesisir fiktif dengan festival kuliner, posko banjir, kos-kosan, pinjol gelap, ruang lelang, apartemen berkunci pintar, ruang sidang, dan perusahaan berlapis.",
  },
  {
    title: "Bantuan Bertingkat",
    body: "Dari arah umum sampai query lengkap. Setiap petunjuk jelas biayanya.",
  },
  {
    title: "Siap Dunia Kerja",
    body: "Buku Saku menjelaskan beda SQLite, PostgreSQL, dan MySQL.",
  },
] as const;

const TANYA_JAWAB: { q: string; a: React.ReactNode }[] = [
  {
    q: "Apa itu Detektif SQL?",
    a: "Game detektif (detective game) berbahasa Indonesia yang dimainkan dengan SQL. Kamu menerima berkas kasus, memeriksa databasenya lewat query, lalu menyebut nama pelakunya di laporan.",
  },
  {
    q: "Belum pernah belajar SQL, bisa ikut main?",
    a: (
      <>
        Bisa. Mulai dari{" "}
        <Link href="/level/mudah" className="text-primary underline underline-offset-2">
          latihan SQL Level Mudah
        </Link>
        , yang memperkenalkan SELECT, WHERE, dan ORDER BY lewat kasus pendek. Kalau buntu, buka Bantuan.
      </>
    ),
  },
  {
    q: "Materi SQL apa saja yang dilatih?",
    a: (
      <>
        Dari SELECT dan WHERE sampai{" "}
        <Link href="/level/sedang" className="text-primary underline underline-offset-2">
          JOIN, GROUP BY, HAVING, dan subquery
        </Link>
        . Cerita utama berlanjut ke CTE, window function, dan query rekursif.
      </>
    ),
  },
  {
    q: "Apakah gratis? Perlu instal atau daftar akun?",
    a: "Gratis dan tanpa iklan. Tidak perlu instal atau daftar akun: databasenya berjalan di browser, dan progresmu tersimpan di perangkat yang kamu pakai.",
  },
  {
    q: "Bisa dimainkan di HP?",
    a: "Paling nyaman di laptop atau PC, karena kamu akan banyak mengetik query dan membaca tabel.",
  },
];

interface Katalog {
  chapters: ChapterSummary[];
  /** Jumlah step semua bab ("tantangan query"; laporan polisi tidak dihitung). */
  steps: number;
}

/**
 * Katalog beranda diturunkan dari hasil `content:build`
 * (public/generated/chapters/), bukan ditulis tangan, supaya tidak basi
 * setiap kali bab baru ditambahkan. Dibaca saat build (situs statis).
 */
function loadKatalog(): Katalog {
  const publicDir = path.join(process.cwd(), "public");
  let chapters: ChapterSummary[];
  try {
    chapters = JSON.parse(
      readFileSync(path.join(publicDir, "generated", "chapters", "index.json"), "utf-8")
    ) as ChapterSummary[];
  } catch {
    return { chapters: [], steps: 0 };
  }
  let steps = 0;
  for (const c of chapters) {
    try {
      const manifest = JSON.parse(readFileSync(path.join(publicDir, c.manifestUrl), "utf-8")) as Pick<
        ChapterManifest,
        "steps"
      >;
      steps += manifest.steps.length;
    } catch {
      // Manifest hilang: bab tetap dihitung, step-nya tidak.
    }
  }
  return { chapters: chapters.sort(compareChapters), steps };
}

const delay = (s: number): CSSProperties => ({ animationDelay: `${s}s` });

function Eyebrow({ children }: { children: React.ReactNode }) {
  return <p className="font-mono text-xs uppercase tracking-[0.16em] text-primary">{children}</p>;
}

function SectionTitle({ children }: { children: React.ReactNode }) {
  return (
    <h2 className="mt-2.5 font-display text-5xl font-extrabold uppercase leading-[0.95] text-text-primary md:text-6xl">
      {children}
    </h2>
  );
}

const DUST = [
  { left: "62%", top: "40%", at: 0 },
  { left: "70%", top: "55%", at: 2 },
  { left: "78%", top: "35%", at: 4 },
  { left: "66%", top: "62%", at: 6 },
  { left: "84%", top: "48%", at: 3 },
];

export default function BerandaPage() {
  const { chapters, steps } = loadKatalog();
  const first = chapters[0];
  const story = chapters.filter((c) => !levelOf(c));
  const ticker = [
    ...chapters.slice(0, 6).map((c) => `${c.title}: ${c.tagline}`),
    "DID membuka lowongan Detektif Data. Syarat: bisa SELECT",
  ];
  const titleTop = "DETEKTIF".split("");

  return (
    <div className="flex min-h-screen flex-col overflow-x-hidden">
      <JsonLd data={gameJsonLd()} />
      {chapters.length > 0 ? <NewsTicker items={ticker} /> : null}

      <div className="relative isolate overflow-hidden">
        <div className="g-lamp absolute inset-0 -z-20" aria-hidden="true" />
        <div className="g-floor absolute inset-x-0 bottom-0 -z-10 h-[45%] opacity-35" aria-hidden="true" />
        <div className="g-grain pointer-events-none absolute inset-0 -z-10" aria-hidden="true" />
        {DUST.map((d) => (
          <span key={d.left} className="g-dust -z-10" style={{ left: d.left, top: d.top, ...delay(d.at) }} aria-hidden="true" />
        ))}

        <SiteHeader totalChapters={chapters.length} />

        <main className="mx-auto grid min-h-[calc(100vh-104px)] max-w-[1440px] items-center gap-10 px-6 pb-16 pt-8 md:px-12 lg:grid-cols-[1fr_1.05fr]">
          <div>
            <span
              className="g-fade-up inline-flex items-center gap-2.5 rounded border border-primary/35 bg-primary/5 px-3 py-1.5 font-mono text-xs uppercase tracking-[0.14em] text-primary"
              style={delay(0.2)}
            >
              <i className="g-blink h-2 w-2 rounded-full bg-danger shadow-[0_0_10px_var(--danger)]" aria-hidden="true" />
              Berkas aktif &middot; {chapters.length} kasus menunggu
            </span>
            {/* Huruf animasi dipecah per span, jadi teks H1 yang utuh ditulis terpisah. */}
            <h1 className="sr-only">Detektif SQL</h1>
            <div className="mt-5 font-display font-black uppercase leading-[0.82] tracking-[0.01em]" aria-hidden="true">
              <span className="block text-[88px] text-text-primary sm:text-[120px] xl:text-[150px]">
                {titleTop.map((ch, i) => (
                  <span key={i} className="g-drop" style={delay(0.3 + i * 0.06)}>
                    {ch}
                  </span>
                ))}
              </span>
              <span className="g-glow block text-[112px] text-primary sm:text-[150px] xl:text-[190px]">
                {["S", "Q", "L"].map((ch, i) => (
                  <span key={ch} className="g-drop" style={delay(0.9 + i * 0.1)}>
                    {ch}
                  </span>
                ))}
                <span className="g-blink ml-[0.08em] inline-block h-[0.66em] w-[0.11em] bg-primary" />
              </span>
            </div>
            <p className="g-fade-up mt-6 max-w-[520px] text-lg leading-relaxed text-text-secondary md:text-[19px]" style={delay(1.1)}>
              <b className="font-bold text-text-primary">Game detektif untuk belajar SQL.</b> Baca berkas kasus, tulis query SQL
              sungguhan, dan tangkap pelaku sebelum jejaknya hilang. Gratis, langsung di browser.
            </p>
            <div className="g-fade-up mt-8 flex max-w-[470px] flex-col gap-3" style={delay(1.3)}>
              <StartButton chapters={chapters} />
              <div className="grid grid-cols-2 gap-3">
                {[
                  { href: "#kasus", icon: "▤", label: "Pilih Level" },
                  { href: "#cara-main", icon: "?", label: "Cara Main" },
                ].map((b) => (
                  <Link
                    key={b.label}
                    href={b.href}
                    className="flex items-center gap-2.5 rounded-[10px] border-[1.5px] border-border-strong bg-surface-1/60 px-4 py-3.5 text-[15px] font-bold text-text-primary transition-all duration-200 hover:translate-x-1 hover:border-primary hover:bg-primary/10"
                  >
                    <span className="font-mono text-primary" aria-hidden="true">
                      {b.icon}
                    </span>
                    {b.label}
                  </Link>
                ))}
              </div>
            </div>
            <div className="g-fade-up mt-8 flex gap-6" style={delay(1.5)}>
              {[
                { v: chapters.length, l: "Kasus" },
                { v: steps, l: "Tantangan query" },
                { v: "0 Rp", l: "Tanpa iklan" },
              ].map((b, i) => (
                <div key={b.l} className={i > 0 ? "border-l border-border-subtle pl-6" : ""}>
                  <b className="block font-display text-[38px] font-extrabold leading-none text-text-primary tabular-nums">{b.v}</b>
                  <span className="font-mono text-[11px] uppercase tracking-[0.1em] text-text-muted">{b.l}</span>
                </div>
              ))}
            </div>
          </div>

          {first ? (
            <EvidenceBoard
              fileNo={`${caseFileNumber(first)}/2026`}
              title={first.title}
              tagline={first.tagline}
            />
          ) : null}
        </main>
      </div>

      <Reveal id="cara-main" className="mx-auto w-full max-w-[1440px] scroll-mt-8 px-6 py-24 md:px-12 md:py-28">
        <Eyebrow>Tutorial &middot; 3 langkah</Eyebrow>
        <SectionTitle>Cara Main</SectionTitle>
        <ol className="mt-12 grid gap-[22px] md:grid-cols-3">
          {CARA_MAIN.map((step, i) => (
            <li
              key={step.title}
              className="g-lift relative overflow-hidden rounded-2xl border border-border-subtle bg-gradient-to-b from-surface-1 to-bg-base p-7 hover:-translate-y-1.5 hover:border-primary"
            >
              <span className="g-outline-num absolute right-[18px] top-1.5 font-display text-[110px] font-black leading-none" aria-hidden="true">
                {String(i + 1).padStart(2, "0")}
              </span>
              <span
                className="grid h-[58px] w-[58px] place-items-center rounded-xl border border-primary/35 bg-primary/10 font-mono text-xl text-primary"
                aria-hidden="true"
              >
                {step.icon}
              </span>
              <h3 className="mt-5 font-display text-3xl font-extrabold uppercase text-text-primary">{step.title}</h3>
              <p className="relative mt-2 text-[15px] leading-relaxed text-text-secondary">{step.body}</p>
              <span className="mt-4 inline-block rounded border border-success/35 px-2 py-0.5 font-mono text-[11px] text-success">
                {step.reward}
              </span>
            </li>
          ))}
        </ol>
      </Reveal>

      {chapters.length > 0 ? (
        <Reveal id="kasus" className="mx-auto w-full max-w-[1440px] scroll-mt-8 px-6 pb-24 md:px-12 md:pb-28">
          <Eyebrow>Mudah &middot; Sedang &middot; Sulit</Eyebrow>
          <SectionTitle>Pilih Level</SectionTitle>
          <p className="mt-4 max-w-2xl text-text-secondary">
            Tiap level punya cerita sendiri dan bisa langsung dimainkan. Level Sulit menyusul. Mulai dari yang paling pas dengan kemampuanmu.
          </p>
          <LevelPicker chapters={chapters} seasons={loadSeasons()} className="mt-10" />

          <div className="mt-24 flex flex-wrap items-end justify-between gap-4">
            <div>
              <Eyebrow>Cerita utama &middot; Kota Wiralaga</Eyebrow>
              <SectionTitle>{story.length} Berkas Menunggu</SectionTitle>
            </div>
            <Link href="/kasus" className="font-semibold text-primary underline-offset-4 hover:underline">
              Lihat semua di Papan Kasus &rarr;
            </Link>
          </div>
          <CaseStrip chapters={story} />
        </Reveal>
      ) : null}

      <Reveal id="tentang" className="mx-auto w-full max-w-[1440px] scroll-mt-8 px-6 pb-24 md:px-12 md:pb-28">
        <Eyebrow>Tentang</Eyebrow>
        <SectionTitle>Kenapa Detektif SQL?</SectionTitle>
        <div className="mt-12 grid gap-[18px] sm:grid-cols-2 lg:grid-cols-4">
          {FITUR.map((f) => (
            <div key={f.title} className="border-t-2 border-primary pt-[18px]">
              <h3 className="font-display text-2xl font-extrabold uppercase text-text-primary">{f.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-text-secondary">{f.body}</p>
            </div>
          ))}
        </div>

        <div className="mt-10 grid gap-[22px] md:grid-cols-2">
          <div className="flex flex-col rounded-2xl border border-primary/45 bg-[radial-gradient(circle_at_100%_0,rgba(242,184,75,.12),transparent_60%)] bg-surface-1 p-7">
            <h3 className="font-display text-[28px] font-extrabold uppercase text-text-primary">Dukung Pengembangan</h3>
            <p className="mt-2 flex-1 text-sm leading-relaxed text-text-secondary">
              Detektif SQL gratis dan akan tetap gratis. Kalau game ini bermanfaat buatmu, kamu bisa ikut mendukung lewat
              Saweria. Setiap dukungan dipakai untuk pengembangan ke depannya: kasus baru, fitur baru, dan biaya menjaga
              situs tetap hidup.
            </p>
            <a
              href="https://saweria.co/freenextshit"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center gap-2 self-start rounded-lg bg-primary px-5 py-2.5 text-sm font-bold text-on-primary transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-primary-hover"
            >
              <span aria-hidden="true">♥</span> Dukung lewat Saweria
            </a>
          </div>
          <div className="flex flex-col rounded-2xl border border-border-subtle bg-surface-1 p-7">
            <h3 className="font-display text-[28px] font-extrabold uppercase text-text-primary">Hubungi Pembuat</h3>
            <p className="mt-2 text-sm leading-relaxed text-text-secondary">
              Punya saran, menemukan bug, atau ingin bekerja sama? Silakan hubungi saya.
            </p>
            <dl className="mt-4 space-y-2 text-sm">
              <div className="flex gap-3">
                <dt className="w-24 shrink-0 text-text-muted">Email</dt>
                <dd>
                  <a
                    href="mailto:melco05lauwento.1@gmail.com"
                    className="break-all text-primary underline-offset-2 hover:underline"
                  >
                    melco05lauwento.1@gmail.com
                  </a>
                </dd>
              </div>
              <div className="flex gap-3">
                <dt className="w-24 shrink-0 text-text-muted">Instagram</dt>
                <dd>
                  <a
                    href="https://www.instagram.com/melco_lau"
                    target="_blank"
                    rel="noopener noreferrer"
                    className="text-primary underline-offset-2 hover:underline"
                  >
                    @melco_lau
                  </a>
                </dd>
              </div>
            </dl>
          </div>
        </div>
      </Reveal>

      <Reveal id="tanya-jawab" className="mx-auto w-full max-w-[1440px] scroll-mt-8 px-6 pb-24 md:px-12 md:pb-28">
        <Eyebrow>Tanya jawab</Eyebrow>
        <SectionTitle>Sebelum Mulai</SectionTitle>
        <dl className="mt-12 grid gap-x-12 gap-y-8 md:grid-cols-2">
          {TANYA_JAWAB.map(({ q, a }) => (
            <div key={q} className="border-t border-border-subtle pt-5">
              <dt className="text-lg font-bold text-text-primary">{q}</dt>
              <dd className="mt-2 text-[15px] leading-relaxed text-text-secondary">{a}</dd>
            </div>
          ))}
        </dl>
      </Reveal>

      <Reveal
        as="div"
        className="border-t border-border-subtle bg-[radial-gradient(ellipse_50%_80%_at_50%_100%,rgba(242,184,75,.15),transparent_70%)] px-6 py-28 text-center"
      >
        <Eyebrow>Berkas pertamamu sudah di meja</Eyebrow>
        <p className="mt-2.5 font-display text-5xl font-extrabold uppercase leading-[0.95] text-text-primary md:text-[78px]">
          Siap Bertugas, Detektif?
        </p>
        <div className="mt-8">
          <StartButton chapters={chapters} compact />
        </div>
      </Reveal>

      <footer className="border-t border-border-subtle">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center justify-between gap-4 px-6 py-6 font-mono text-xs text-text-muted md:px-12">
          <span>&copy; 2026 Detektif SQL</span>
          <span>Semua kasus, tokoh, tempat, dan instansi dalam game ini fiktif.</span>
        </div>
      </footer>
    </div>
  );
}
