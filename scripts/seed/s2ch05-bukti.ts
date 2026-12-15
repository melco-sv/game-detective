/**
 * Foto bukti Season 2 Bab 5 (bab mode bukti: Daftar Bukti).
 *
 * Gambar dibuat dari angka yang SAMA dengan database bab: skrip ini memuat
 * schema + seed ke database sementara dan memeriksa setiap fakta yang
 * tergambar. Bila seed berubah dan gambar tidak lagi cocok, skrip berhenti.
 *
 * Fakta yang SENGAJA hanya ada di foto (tidak ada di database):
 * - nama pemilik nomor telepon biro jasa (papan kartu nama),
 * - jendela pemeliharaan malam PDKW 02.00–03.00 dan pembekuannya,
 * - batas pemilik tercatat untuk ganti rugi Jalan Lingkar Timur.
 *
 * Jalankan: npm run content:bukti:s2ch05
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const CHAPTER_DIR = path.resolve(import.meta.dirname, "..", "..", "content", "chapters", "s2-05-sertifikat-yang-berganti-nama");
const OUT_DIR = path.join(CHAPTER_DIR, "bukti");

// ─────────────────────────── fakta yang tergambar ───────────────────────────

const WIRYO = "Wiryo Hadisaputro";
const LAYAR = { tanggal: "2026-10-23", jam: "10.12" };

/** Kartu nama di papan lobi: [usaha, nama, telepon tercetak, telepon di database]. */
const KARTU: [string, string, string, string][] = [
  ["BIRO JASA AMANAH", "Sulastri Handoko", "0812-3345-1102", "081233451102"],
  ["CEPAT URUS SERTIFIKAT", "Robby Tanoto", "0857-4410-2296", "085744102296"],
  ["WIRASENA JASA PERTANAHAN", "Gunadi Wirasena", "0813-2290-4471", "081322904471"],
  ["MITRA TANAH WIRALAGA", "Hasan Basri", "0821-7765-0034", "082177650034"],
];
const PELAKU = "Gunadi Wirasena";

interface Sertifikat {
  nib: string;
  no_sertifikat: string;
  kelurahan: string;
  alamat: string;
  luas_m2: number;
}
interface Layar {
  nama: string;
  diubah_pada: string;
  diubah_oleh: string;
}

// ─────────────────────────── pemeriksaan terhadap seed ───────────────────────────

function openSeedDb(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(path.join(CHAPTER_DIR, "schema.sql"), "utf-8"));
  const seedDir = path.join(CHAPTER_DIR, "seed");
  for (const f of readdirSync(seedDir).sort()) db.exec(readFileSync(path.join(seedDir, f), "utf-8"));
  return db;
}

function bacaFakta(db: DatabaseSync): { sertifikat: Sertifikat; layar: Layar } {
  const check = (cond: boolean, what: string) => {
    if (!cond) throw new Error(`Gambar bukti tidak cocok dengan seed: ${what}`);
  };
  const sertifikat = db
    .prepare(
      `SELECT c.nib, c.no_sertifikat, c.kelurahan, c.alamat, c.luas_m2 FROM cadangan_bidang_tanah c
       JOIN penduduk p ON p.nik = c.nik_pemilik WHERE p.nama = ? AND c.tanggal_cadangan = '2026-10-01'`
    )
    .get(WIRYO) as Sertifikat | undefined;
  check(sertifikat !== undefined, "bidang Pak Wiryo di cadangan 1 Oktober");
  if (!sertifikat) throw new Error("unreachable");
  const layar = db
    .prepare(
      `SELECT p.nama, b.diubah_pada, b.diubah_oleh FROM bidang_tanah b JOIN penduduk p ON p.nik = b.nik_pemilik WHERE b.nib = ?`
    )
    .get(sertifikat.nib) as unknown as Layar;
  check(layar.nama !== WIRYO && layar.diubah_oleh === "svc_arsip", "pemilik aktif bidang Pak Wiryo sudah berganti, oleh svc_arsip");
  const aktif = db.prepare("SELECT no_sertifikat, luas_m2 FROM bidang_tanah WHERE nib = ?").get(sertifikat.nib) as { no_sertifikat: string; luas_m2: number };
  check(aktif.no_sertifikat === sertifikat.no_sertifikat && aktif.luas_m2 === sertifikat.luas_m2, "nomor & luas sertifikat tidak berubah");
  const cek = db.prepare("SELECT count(*) AS n FROM permohonan p JOIN penduduk w ON w.nik = p.nik_pemohon WHERE w.nama = ? AND p.tanggal = ? AND p.jenis = 'pengecekan sertifikat'").get(WIRYO, LAYAR.tanggal) as { n: number };
  check(cek.n === 1, "Pak Wiryo mengecek sertifikat pada tanggal layar");
  const tanpaAkta = db.prepare("SELECT count(*) AS n FROM akta_peralihan WHERE nib = ?").get(sertifikat.nib) as { n: number };
  check(tanpaAkta.n === 0, "tidak ada akta untuk bidang Pak Wiryo");
  for (const [, nama, , tel] of KARTU) {
    const ada = db.prepare("SELECT count(*) AS n FROM penduduk WHERE nama = ?").get(nama) as { n: number };
    check(ada.n === 1, `pemilik kartu ${nama} ada di penduduk`);
    const n = (db.prepare("SELECT count(*) AS n FROM permohonan WHERE telepon = ?").get(tel) as { n: number }).n;
    check(n > 0, `nomor ${tel} muncul di permohonan`);
  }
  const telPelaku = KARTU.find(([, n]) => n === PELAKU)?.[3];
  const korbanPelaku = db
    .prepare(
      `SELECT count(DISTINCT p.nib) AS n FROM permohonan p WHERE p.telepon = ?
       AND p.nib IN (SELECT nib FROM bidang_tanah WHERE diubah_oleh = 'svc_arsip' AND substr(diubah_pada, 12) BETWEEN '02:00' AND '02:59')`
    )
    .get(telPelaku ?? "") as { n: number };
  check(korbanPelaku.n === 6, "nomor pelaku ada di keenam bidang yang berganti dini hari");
  return { sertifikat, layar };
}

// ─────────────────────────── utilitas ───────────────────────────

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const MONO = "'Courier New', Courier, monospace";
const SANS = "'Segoe UI', Arial, sans-serif";
const SERIF = "Georgia, 'Times New Roman', serif";
const HAND = "'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive";
const BAYANG = `<filter id="bayang" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#000" flood-opacity=".5"/>
    </filter>`;

// ─────────────────────────── 1 · sertifikat Pak Wiryo ───────────────────────────

function sertifikatWiryo(s: Sertifikat): string {
  const row = (y: number, label: string, value: string) =>
    `<text x="80" y="${y}" font-family="${SERIF}" font-size="15" fill="#5b4a2e">${esc(label)}</text>
    <text x="250" y="${y}" font-family="${SERIF}" font-size="17" font-weight="700" fill="#2a2116">${esc(value)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 800" role="img">
  <defs>${BAYANG}
    <linearGradient id="hijau" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f4f1df"/>
      <stop offset="1" stop-color="#e6e4c8"/>
    </linearGradient>
  </defs>
  <rect width="560" height="800" rx="18" fill="#2b2f38"/>
  <g transform="rotate(-1.4 280 400)" filter="url(#bayang)">
    <rect x="40" y="40" width="480" height="720" fill="url(#hijau)"/>
    <rect x="54" y="54" width="452" height="692" fill="none" stroke="#3e6b3a" stroke-width="3"/>
    <rect x="62" y="62" width="436" height="676" fill="none" stroke="#3e6b3a" stroke-width="1"/>
    <circle cx="280" cy="122" r="30" fill="none" stroke="#3e6b3a" stroke-width="2"/>
    <text x="280" y="128" text-anchor="middle" font-family="${SERIF}" font-size="14" font-weight="700" fill="#3e6b3a">KOTA</text>
    <text x="280" y="188" text-anchor="middle" font-family="${SERIF}" font-size="13" letter-spacing="3" fill="#5b4a2e">KANTOR PERTANAHAN KOTA WIRALAGA</text>
    <text x="280" y="226" text-anchor="middle" font-family="${SERIF}" font-size="26" font-weight="700" letter-spacing="2" fill="#2a2116">SERTIFIKAT</text>
    <text x="280" y="254" text-anchor="middle" font-family="${SERIF}" font-size="17" letter-spacing="4" fill="#2a2116">HAK MILIK</text>
    <line x1="100" y1="276" x2="460" y2="276" stroke="#3e6b3a" stroke-width="1.5"/>
    ${row(320, "Nomor", s.no_sertifikat)}
    ${row(356, "NIB", s.nib)}
    ${row(392, "Kelurahan", s.kelurahan)}
    ${row(428, "Letak", s.alamat)}
    ${row(464, "Luas", `${s.luas_m2} m²`)}
    <line x1="80" y1="492" x2="480" y2="492" stroke="#b9b089" stroke-width="1" stroke-dasharray="5 4"/>
    <text x="80" y="528" font-family="${SERIF}" font-size="15" fill="#5b4a2e">Nama pemegang hak</text>
    <text x="80" y="562" font-family="${SERIF}" font-size="24" font-weight="700" fill="#2a2116">${esc(WIRYO.toUpperCase())}</text>
    <text x="80" y="620" font-family="${SERIF}" font-size="13" fill="#5b4a2e">Asli. Disimpan pemegang hak sejak 1998.</text>
    <g transform="rotate(-8 400 660)" opacity=".7">
      <circle cx="400" cy="660" r="46" fill="none" stroke="#7a2f8f" stroke-width="3"/>
      <text x="400" y="655" text-anchor="middle" font-family="${SANS}" font-size="9" font-weight="700" letter-spacing="1" fill="#7a2f8f">KANTOR PERTANAHAN</text>
      <text x="400" y="674" text-anchor="middle" font-family="${SANS}" font-size="13" font-weight="900" fill="#7a2f8f">WIRALAGA</text>
    </g>
  </g>
</svg>
`;
}

// ─────────────────────────── 2 · layar sistem pertanahan ───────────────────────────

function layarSistem(s: Sertifikat, l: Layar): string {
  const [tgl, jam] = l.diubah_pada.split(" ") as [string, string];
  const [y, m, d] = tgl.split("-");
  const row = (yy: number, label: string, value: string, bold = false, color = "#1d2330") =>
    `<text x="72" y="${yy}" font-family="${SANS}" font-size="14" fill="#5d6472">${esc(label)}</text>
  <text x="300" y="${yy}" font-family="${MONO}" font-size="16" ${bold ? 'font-weight="700"' : ""} fill="${color}">${esc(value)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 470" role="img">
  <rect width="800" height="470" rx="16" fill="#1b1f27"/>
  <rect x="24" y="22" width="752" height="426" rx="10" fill="#eef1f5"/>
  <rect x="24" y="22" width="752" height="44" rx="10" fill="#2f6b3a"/>
  <rect x="24" y="52" width="752" height="14" fill="#2f6b3a"/>
  <text x="48" y="51" font-family="${SANS}" font-size="17" font-weight="700" fill="#ffffff">Sistem Informasi Pertanahan Wiralaga</text>
  <text x="752" y="50" text-anchor="end" font-family="${SANS}" font-size="12" fill="#d3ecd6">Loket Pengecekan Sertifikat</text>
  <text x="56" y="104" font-family="${SANS}" font-size="15" font-weight="700" fill="#29313d">Hasil pengecekan NIB ${esc(s.nib)}</text>
  <rect x="56" y="120" width="688" height="236" rx="8" fill="#ffffff" stroke="#c9d3dd"/>
  ${row(156, "Nomor sertifikat", s.no_sertifikat)}
  ${row(190, "Letak", `${s.alamat}, ${s.kelurahan}`)}
  ${row(224, "Luas", `${s.luas_m2} m²`)}
  ${row(258, "Pemegang hak tercatat", l.nama, true, "#b3261e")}
  ${row(292, "Terakhir diubah", `${d}-${m}-${y} ${jam}`, true)}
  ${row(326, "Diubah oleh", l.diubah_oleh)}
  <rect x="56" y="372" width="688" height="34" rx="6" fill="#fff4d6"/>
  <text x="72" y="394" font-family="${SANS}" font-size="13" fill="#6b5a1e">Pemohon: ${esc(WIRYO)}. Nama pada sertifikat asli BERBEDA dengan data sistem.</text>
  <rect x="24" y="414" width="752" height="34" fill="#dde3ea"/>
  <rect x="24" y="438" width="752" height="10" rx="10" fill="#dde3ea"/>
  <text x="48" y="436" font-family="${MONO}" font-size="12" fill="#5d6472">Jumat, ${LAYAR.tanggal.slice(8)}-${LAYAR.tanggal.slice(5, 7)}-${LAYAR.tanggal.slice(0, 4)} ${LAYAR.jam} WIB</text>
  <ellipse cx="420" cy="287" rx="130" ry="20" fill="none" stroke="#c8372d" stroke-width="2.5"/>
</svg>
`;
}

// ─────────────────────────── 3 · pengumuman Seksi Data ───────────────────────────

function pengumuman(): string {
  const p = (y: number, t: string, opts = "") => `<text x="70" y="${y}" font-family="${SANS}" font-size="15" fill="#1d2330" ${opts}>${esc(t)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 800" role="img">
  <defs>${BAYANG}</defs>
  <rect width="560" height="800" rx="18" fill="#2b2f38"/>
  <g transform="rotate(1 280 400)" filter="url(#bayang)">
    <rect x="34" y="34" width="492" height="728" fill="#fbfbf8"/>
    <rect x="34" y="34" width="492" height="10" fill="#2f6b3a"/>
    <text x="280" y="84" text-anchor="middle" font-family="${SANS}" font-size="13" letter-spacing="3" fill="#5d6472">KANTOR PERTANAHAN KOTA WIRALAGA</text>
    <text x="280" y="112" text-anchor="middle" font-family="${SANS}" font-size="20" font-weight="800" fill="#1d2330">PENGUMUMAN SEKSI DATA</text>
    <line x1="64" y1="130" x2="496" y2="130" stroke="#1d2330" stroke-width="2"/>
    <text x="70" y="170" font-family="${SANS}" font-size="16" font-weight="800" fill="#2f6b3a">1. Cadangan bulanan</text>
    ${p(198, "Isi data bidang tanah disalin otomatis setiap")}
    ${p(220, "tanggal 1 pukul 00.30 ke tabel cadangan_bidang_tanah,")}
    ${p(242, "lengkap dengan tanggal cadangannya.")}
    <text x="70" y="290" font-family="${SANS}" font-size="16" font-weight="800" fill="#2f6b3a">2. Peralihan hak</text>
    ${p(318, "Pemegang hak hanya boleh diganti berdasarkan")}
    ${p(340, "akta PPAT yang tercatat di akta_peralihan.")}
    ${p(362, "Tanpa akta = tidak sah.", 'font-weight="700"')}
    <text x="70" y="410" font-family="${SANS}" font-size="16" font-weight="800" fill="#2f6b3a">3. Jam layanan sistem</text>
    ${p(438, "Perubahan data hanya oleh petugas, hari kerja")}
    ${p(460, "pukul 08.00–16.00. Pemeliharaan malam oleh Pusat")}
    ${p(482, "Data Kota Wiralaga: pukul 02.00–03.00.")}
    <text x="70" y="540" font-family="${SANS}" font-size="13" fill="#5d6472">Kepala Seksi Data dan Informasi,</text>
    <text x="70" y="566" font-family="${SANS}" font-size="14" font-weight="700" fill="#1d2330">Lestiani Putri</text>
  </g>
  <g transform="rotate(-4 380 660)" filter="url(#bayang)">
    <rect x="250" y="590" width="270" height="150" fill="#f7e463"/>
    <text x="266" y="624" font-family="${HAND}" font-size="15" fill="#26318a">Pemeliharaan malam</text>
    <text x="266" y="648" font-family="${HAND}" font-size="15" fill="#26318a">DIBEKUKAN sejak 5/10</text>
    <text x="266" y="672" font-family="${HAND}" font-size="15" fill="#26318a">(perintah pengadilan).</text>
    <text x="266" y="708" font-family="${HAND}" font-size="15" fill="#26318a">— Nadia, PDKW</text>
  </g>
</svg>
`;
}

// ─────────────────────────── 4 · papan kartu nama ───────────────────────────

function papanKartu(): string {
  const pos: [number, number, number][] = [
    [60, 90, -4],
    [420, 80, 3],
    [90, 300, 2],
    [440, 300, -3],
  ];
  const warna = ["#fdfdf8", "#e8f1fb", "#fff6e6", "#eef7ee"];
  const kartu = KARTU.map(([usaha, nama, tel], i) => {
    const [x, y, r] = pos[i] as [number, number, number];
    return `<g transform="rotate(${r} ${x + 150} ${y + 85})" filter="url(#bayang)">
    <rect x="${x}" y="${y}" width="300" height="170" rx="6" fill="${warna[i]}"/>
    <text x="${x + 20}" y="${y + 38}" font-family="${SANS}" font-size="13" font-weight="800" letter-spacing="1.2" fill="#2f6b3a">${esc(usaha)}</text>
    <text x="${x + 20}" y="${y + 60}" font-family="${SANS}" font-size="11" fill="#5d6472">Balik nama · Sertifikat hilang · Pengecekan</text>
    <text x="${x + 20}" y="${y + 104}" font-family="${SANS}" font-size="19" font-weight="700" fill="#1d2330">${esc(nama)}</text>
    <text x="${x + 20}" y="${y + 140}" font-family="${MONO}" font-size="17" font-weight="700" fill="#1d2330">☎ ${esc(tel)}</text>
    <circle cx="${x + 150}" cy="${y + 8}" r="7" fill="#c8372d"/>
  </g>`;
  }).join("\n  ");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 540" role="img">
  <defs>
    <filter id="bayang" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="5" stdDeviation="5" flood-color="#000" flood-opacity=".45"/>
    </filter>
  </defs>
  <rect width="800" height="540" rx="18" fill="#2b2f38"/>
  <rect x="24" y="24" width="752" height="492" rx="8" fill="#a77b4f"/>
  <rect x="36" y="36" width="728" height="468" rx="4" fill="#c59a6b"/>
  <text x="400" y="66" text-anchor="middle" font-family="${SANS}" font-size="13" font-weight="700" letter-spacing="2" fill="#5a3d22">PAPAN INFORMASI LOBI · KANTOR PERTANAHAN</text>
  ${kartu}
  <rect x="250" y="486" width="300" height="24" rx="3" fill="#fbfbf8"/>
  <text x="400" y="503" text-anchor="middle" font-family="${SANS}" font-size="11.5" fill="#5d6472">Biro jasa BUKAN petugas Kantor Pertanahan.</text>
</svg>
`;
}

// ─────────────────────────── 5 · peta rencana Jalan Lingkar Timur ───────────────────────────

function petaJalan(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520" role="img">
  <defs>
    <pattern id="air" width="16" height="16" patternUnits="userSpaceOnUse">
      <path d="M0 8 q4 -4 8 0 t8 0" fill="none" stroke="#8fb7d6" stroke-width="1.5"/>
    </pattern>
  </defs>
  <rect width="800" height="520" rx="18" fill="#2b2f38"/>
  <rect x="24" y="24" width="752" height="472" rx="6" fill="#f2efe4"/>
  <text x="48" y="60" font-family="${SANS}" font-size="20" font-weight="800" fill="#1d2330">Rencana Jalan Lingkar Timur Wiralaga</text>
  <text x="48" y="82" font-family="${SANS}" font-size="13" fill="#5d6472">Lampiran pengumuman pembebasan lahan · Dinas Pekerjaan Umum</text>
  <rect x="560" y="100" width="200" height="380" fill="url(#air)"/>
  <text x="660" y="300" text-anchor="middle" font-family="${SANS}" font-size="13" font-style="italic" fill="#4a7aa0">Teluk Wiralaga</text>
  <path d="M60 140 H540 V470 H60 Z" fill="#e5e1cf" stroke="#c9c2a8"/>
  <path d="M60 300 H540" stroke="#c9c2a8" stroke-dasharray="6 5"/>
  <path d="M300 140 V470" stroke="#c9c2a8" stroke-dasharray="6 5"/>
  <text x="180" y="220" text-anchor="middle" font-family="${SANS}" font-size="14" fill="#8a8370">Niagaraya</text>
  <text x="455" y="172" text-anchor="middle" font-family="${SANS}" font-size="15" font-weight="700" fill="#1d2330">Gerbang Timur</text>
  <text x="180" y="390" text-anchor="middle" font-family="${SANS}" font-size="14" fill="#8a8370">Kali Jernih</text>
  <text x="385" y="345" text-anchor="middle" font-family="${SANS}" font-size="15" font-weight="700" fill="#1d2330">Pelabuhan Lama</text>
  <path d="M330 120 C 360 220, 470 250, 500 320 S 470 430, 520 490" fill="none" stroke="#c8372d" stroke-width="16" stroke-opacity=".3" stroke-linecap="round"/>
  <path d="M330 120 C 360 220, 470 250, 500 320 S 470 430, 520 490" fill="none" stroke="#c8372d" stroke-width="4" stroke-dasharray="14 8" stroke-linecap="round"/>
  <rect x="64" y="420" width="220" height="70" rx="4" fill="#fbfbf8" stroke="#c9c2a8"/>
  <text x="78" y="442" font-family="${SANS}" font-size="12" font-weight="700" fill="#1d2330">Ganti rugi dibayar mulai</text>
  <text x="78" y="460" font-family="${SANS}" font-size="12" font-weight="700" fill="#c8372d">2 November 2026</text>
  <text x="78" y="478" font-family="${SANS}" font-size="11" fill="#5d6472">kepada pemegang hak tercatat.</text>
</svg>
`;
}

// ─────────────────────────── main ───────────────────────────

const db = openSeedDb();
const { sertifikat, layar } = bacaFakta(db);
db.close();
mkdirSync(OUT_DIR, { recursive: true });
const files: [string, string][] = [
  ["sertifikat-wiryo.svg", sertifikatWiryo(sertifikat)],
  ["layar-pengecekan.svg", layarSistem(sertifikat, layar)],
  ["pengumuman-seksi-data.svg", pengumuman()],
  ["papan-kartu-nama.svg", papanKartu()],
  ["peta-jalan-lingkar.svg", petaJalan()],
];
for (const [name, svg] of files) writeFileSync(path.join(OUT_DIR, name), svg);
console.log(`bukti s2ch05 — ${files.length} gambar ditulis ke ${path.relative(process.cwd(), OUT_DIR)}`);
