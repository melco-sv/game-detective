/**
 * Foto bukti Season 2 Bab 2 (bab mode bukti: Daftar Bukti).
 *
 * Gambar dibuat dari angka yang SAMA dengan database bab: skrip ini memuat
 * schema + seed ke database sementara dan memeriksa setiap fakta yang
 * tergambar. Bila seed berubah dan gambar tidak lagi cocok, skrip berhenti.
 *
 * Fakta yang SENGAJA hanya ada di foto (tidak ada di database):
 * - angka asli di meteran RM Dapur Sari Rasa dan Laundry Kilat Bersih
 *   (dari scripts/seed/s2ch02.ts: angka meter sebenarnya akhir September),
 * - pengecualian banjir di Kali Jernih (memo PDAM).
 *
 * Jalankan: npm run content:bukti:s2ch02
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const CHAPTER_DIR = path.resolve(import.meta.dirname, "..", "..", "content", "chapters", "s2-02-meteran-yang-berjalan-mundur");
const OUT_DIR = path.join(CHAPTER_DIR, "bukti");

// ─────────────────────────── fakta yang tergambar ───────────────────────────

const RM = { no: "P-0312", nama: "RM Dapur Sari Rasa", meter: 4370 };
const LAUNDRY = { no: "P-0302", nama: "Laundry Kilat Bersih", meter: 4129 };
const TARIF_NIAGA = 12_500;

interface Tagihan {
  awal: number;
  akhir: number;
  pakai: number;
  kode: string;
}

function openSeedDb(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(path.join(CHAPTER_DIR, "schema.sql"), "utf-8"));
  const seedDir = path.join(CHAPTER_DIR, "seed");
  for (const f of readdirSync(seedDir).sort()) db.exec(readFileSync(path.join(seedDir, f), "utf-8"));
  return db;
}

function bacaFakta(db: DatabaseSync): { tagihan: Tagihan; turun: number } {
  const check = (cond: boolean, what: string) => {
    if (!cond) throw new Error(`Gambar bukti tidak cocok dengan seed: ${what}`);
  };
  for (const p of [RM, LAUNDRY]) {
    const row = db.prepare("SELECT nama, jenis FROM pelanggan WHERE no_pelanggan = ?").get(p.no) as { nama: string; jenis: string } | undefined;
    check(row?.nama === p.nama && row.jenis === "niaga", `pelanggan ${p.no}`);
    const sep = db.prepare("SELECT angka_meter AS a FROM catat_meter WHERE no_pelanggan = ? AND bulan = '2026-09'").get(p.no) as { a: number };
    check(p.meter - sep.a > 300, `meter asli ${p.nama} jauh di atas tagihan`);
  }
  const ags = db.prepare("SELECT angka_meter AS a FROM catat_meter WHERE no_pelanggan = ? AND bulan = '2026-08'").get(RM.no) as { a: number };
  const sep = db.prepare("SELECT angka_meter AS a, pemakaian_m3 AS p, kode FROM catat_meter WHERE no_pelanggan = ? AND bulan = '2026-09'").get(RM.no) as { a: number; p: number; kode: string };
  check(sep.kode === "T" && sep.a - ags.a === sep.p, "tagihan RM: kode T, angka awal/akhir");
  const sum = (bulan: string) => (db.prepare("SELECT SUM(c.pemakaian_m3) AS s FROM catat_meter c JOIN pelanggan p ON p.no_pelanggan = c.no_pelanggan WHERE p.jenis = 'niaga' AND c.bulan = ?").get(bulan) as { s: number }).s;
  const turun = Math.round((1 - sum("2026-09") / sum("2026-06")) * 100);
  check(turun >= 10, "pemakaian niaga turun");
  check((db.prepare("SELECT count(*) AS n FROM pelanggan WHERE kelurahan = 'Kali Jernih'").get() as { n: number }).n > 0, "Kali Jernih ada");
  return { tagihan: { awal: ags.a, akhir: sep.a, pakai: sep.p, kode: sep.kode }, turun };
}

// ─────────────────────────── utilitas ───────────────────────────

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const rupiah = (n: number) => `Rp${n.toLocaleString("id-ID")}`;
const MONO = "'Courier New', Courier, monospace";
const SANS = "'Segoe UI', Arial, sans-serif";
const HAND = "'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive";
const BAYANG = `<filter id="bayang" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#000" flood-opacity=".5"/>
    </filter>`;

function meteran(p: { no: string; nama: string; meter: number }, keterangan: string, latar: string): string {
  const digit = String(p.meter).padStart(5, "0").split("");
  const kotak = digit
    .map((d, i) => `<rect x="${262 + i * 48}" y="232" width="42" height="58" rx="3" fill="#111"/>
    <text x="${283 + i * 48}" y="276" text-anchor="middle" font-family="${MONO}" font-size="40" font-weight="700" fill="#fff">${d}</text>`)
    .join("\n    ");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 600" role="img">
  <rect width="760" height="600" rx="18" fill="${latar}"/>
  <rect x="80" y="420" width="600" height="40" fill="#5b6067"/>
  <rect x="150" y="405" width="80" height="30" rx="6" fill="#a7adb5"/>
  <rect x="530" y="405" width="80" height="30" rx="6" fill="#a7adb5"/>
  <circle cx="380" cy="260" r="190" fill="#2a5aa0"/>
  <circle cx="380" cy="260" r="168" fill="#f2f5f8" stroke="#1c3f72" stroke-width="6"/>
  <circle cx="380" cy="260" r="168" fill="#ffffff" opacity=".18"/>
  <text x="380" y="150" text-anchor="middle" font-family="${SANS}" font-size="16" font-weight="700" fill="#1c3f72">PDAM TIRTA WIRALAGA</text>
  <text x="380" y="210" text-anchor="middle" font-family="${SANS}" font-size="15" fill="#333">m³</text>
    ${kotak}
  <rect x="502" y="232" width="34" height="58" rx="3" fill="#b3261e"/>
  <text x="519" y="276" text-anchor="middle" font-family="${MONO}" font-size="32" font-weight="700" fill="#fff">6</text>
  <circle cx="330" cy="350" r="24" fill="none" stroke="#999" stroke-width="2"/>
  <line x1="330" y1="350" x2="344" y2="336" stroke="#b3261e" stroke-width="3"/>
  <circle cx="430" cy="350" r="24" fill="none" stroke="#999" stroke-width="2"/>
  <line x1="430" y1="350" x2="418" y2="364" stroke="#b3261e" stroke-width="3"/>
  <path d="M 260 130 Q 380 90 500 130" fill="none" stroke="#fff" stroke-width="10" opacity=".35"/>
  <rect x="250" y="472" width="260" height="34" rx="4" fill="#c9a43a"/>
  <text x="380" y="495" text-anchor="middle" font-family="${MONO}" font-size="17" font-weight="700" fill="#2a2206">No. Pel. ${p.no}</text>
  <rect x="0" y="526" width="760" height="74" fill="#2c3038"/>
  <text x="40" y="556" font-family="${SANS}" font-size="15" fill="#e4e6ea">${esc(p.nama)} · ${esc(keterangan)}</text>
  <text x="40" y="580" font-family="${SANS}" font-size="15" fill="#e4e6ea">Kaca meteran bersih dan tidak tertutup apa pun.</text>
</svg>
`;
}

function tagihanRm(t: Tagihan): string {
  const baris = (y: number, k: string, v: string, bold = false) => `<text x="70" y="${y}" font-family="${SANS}" font-size="15" fill="#444">${esc(k)}</text>
    <text x="500" y="${y}" text-anchor="end" font-family="${MONO}" font-size="16" ${bold ? 'font-weight="700"' : ""} fill="#111">${esc(v)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 570 700" role="img">
  <defs>${BAYANG}</defs>
  <rect width="570" height="700" rx="18" fill="#2b2f38"/>
  <g transform="rotate(-1 285 350)" filter="url(#bayang)">
    <rect x="36" y="34" width="498" height="630" fill="#fbfbf8"/>
    <rect x="36" y="34" width="498" height="70" fill="#2a5aa0"/>
    <text x="70" y="66" font-family="${SANS}" font-size="18" font-weight="800" fill="#fff">PDAM TIRTA WIRALAGA</text>
    <text x="70" y="90" font-family="${SANS}" font-size="13" fill="#d7e4f7">Tagihan Rekening Air · September 2026</text>
    ${baris(146, "No. pelanggan", RM.no, true)}
    ${baris(174, "Nama", RM.nama)}
    ${baris(202, "Golongan", "Niaga")}
    <line x1="70" y1="224" x2="500" y2="224" stroke="#ccc" stroke-dasharray="4 4"/>
    ${baris(256, "Angka meter awal (Agustus)", String(t.awal).padStart(5, "0"))}
    ${baris(284, "Angka meter akhir (September)", String(t.akhir).padStart(5, "0"))}
    ${baris(312, "Pemakaian", `${t.pakai} m³`, true)}
    <rect x="70" y="332" width="430" height="44" rx="4" fill="#fff4d6" stroke="#e0b84a"/>
    <text x="84" y="360" font-family="${SANS}" font-size="14" fill="#6b5310">Kode ${t.kode}: taksiran (meter tidak terbaca)</text>
    <line x1="70" y1="400" x2="500" y2="400" stroke="#ccc" stroke-dasharray="4 4"/>
    ${baris(432, `Tarif niaga (${rupiah(TARIF_NIAGA)}/m³)`, rupiah(t.pakai * TARIF_NIAGA))}
    ${baris(460, "Biaya beban", rupiah(25_000))}
    ${baris(500, "TOTAL", rupiah(t.pakai * TARIF_NIAGA + 25_000), true)}
    <text x="70" y="560" font-family="${SANS}" font-size="12" fill="#777">Bayar sebelum 20 Oktober 2026.</text>
    <g transform="rotate(-6 380 610)">
      <text x="300" y="616" font-family="${HAND}" font-size="17" fill="#b3261e">biasanya ±190 m³ sebulan</text>
    </g>
  </g>
</svg>
`;
}

function memoPdam(turun: number): string {
  const p = (y: number, t: string, opts = "") => `<text x="64" y="${y}" font-family="${SANS}" font-size="15" fill="#1d2330" ${opts}>${esc(t)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 700" role="img">
  <defs>${BAYANG}</defs>
  <rect width="560" height="700" rx="18" fill="#2b2f38"/>
  <g transform="rotate(0.7 280 350)" filter="url(#bayang)">
    <rect x="34" y="34" width="492" height="628" fill="#fbfbf8"/>
    <text x="280" y="80" text-anchor="middle" font-family="${SANS}" font-size="13" letter-spacing="3" fill="#5d6472">PDAM TIRTA WIRALAGA</text>
    <text x="280" y="108" text-anchor="middle" font-family="${SANS}" font-size="20" font-weight="800" fill="#1d2330">MEMO INTERNAL</text>
    <line x1="64" y1="126" x2="496" y2="126" stroke="#1d2330" stroke-width="2"/>
    ${p(160, "Tanggal: 29 September 2026")}
    ${p(184, "Kepada: Seluruh petugas catat meter", 'font-weight="700"')}
    <rect x="64" y="206" width="432" height="96" rx="6" fill="#eef1f5"/>
    <text x="280" y="254" text-anchor="middle" font-family="${MONO}" font-size="38" font-weight="700" fill="#b3261e">−${turun}%</text>
    <text x="280" y="284" text-anchor="middle" font-family="${SANS}" font-size="13" fill="#5d6472">pemakaian tercatat pelanggan niaga, September dibanding Juni</text>
    ${p(340, "Kode T (taksiran) HANYA boleh dipakai bila meter")}
    ${p(362, "benar-benar tidak dapat dibaca.")}
    ${p(402, "Pengecualian: Agustus–September, meteran di")}
    ${p(424, "Kelurahan Kali Jernih terendam banjir. Taksiran di")}
    ${p(446, "wilayah itu sudah disetujui.")}
    ${p(486, "Bagian Pembacaan Meter akan memeriksa ulang setiap")}
    ${p(508, "taksiran untuk pelanggan niaga.")}
    ${p(570, "Kepala Bagian Pembacaan Meter", 'font-weight="700"')}
  </g>
</svg>
`;
}

// ─────────────────────────── tulis ───────────────────────────

const db = openSeedDb();
const { tagihan, turun } = bacaFakta(db);
const files: [string, string][] = [
  ["meteran-rm.svg", meteran(RM, "dipotret Gilang, Rabu 30 September 10.20", "#8d9aa6")],
  ["tagihan-rm.svg", tagihanRm(tagihan)],
  ["meteran-laundry.svg", meteran(LAUNDRY, "dipotret Gilang, Rabu 30 September 11.05", "#9c9486")],
  ["memo-pdam.svg", memoPdam(turun)],
];
mkdirSync(OUT_DIR, { recursive: true });
for (const [name, svg] of files) writeFileSync(path.join(OUT_DIR, name), svg);
console.log(`bukti s2ch02 — ${files.length} gambar ditulis ke ${path.relative(process.cwd(), OUT_DIR)} (niaga turun ${turun}%)`);
