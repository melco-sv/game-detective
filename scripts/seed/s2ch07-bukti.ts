/**
 * Foto bukti Season 2 Bab 7 (bab mode bukti: Daftar Bukti).
 *
 * Gambar dibuat dari angka yang SAMA dengan database bab: skrip ini memuat
 * schema + seed ke database sementara dan memeriksa setiap fakta yang
 * tergambar. Bila seed berubah dan gambar tidak lagi cocok, skrip berhenti.
 *
 * Fakta yang SENGAJA hanya ada di foto (tidak ada di database):
 * - batas waktu evaluasi (Selasa 17 November 2026 15.00) dan aturan pemenang,
 * - sanggahan paket 2 yang diterima,
 * - pemegang saham di akta kedua perusahaan.
 *
 * Jalankan: npm run content:bukti:s2ch07
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const CHAPTER_DIR = path.resolve(import.meta.dirname, "..", "..", "content", "chapters", "s2-07-isi-tabel-pada-hari-selasa");
const OUT_DIR = path.join(CHAPTER_DIR, "bukti");

// ─────────────────────────── fakta yang tergambar ───────────────────────────

const BATAS = "2026-11-17 15:00";
const POKJA = ["Bambang Suharto", "Fitria Anggraeni", "Dodi Kurniawan"];
const SANGGAHAN = { paket: 2, penyedia: "CV Sumber Pompa Nusantara", kriteria: "pengalaman", lama: 70, baru: 82 };
const AKTA = [
  {
    nama: "PT Tirta Daya Mekanika",
    nomor: "Akta No. 14 · 3 Maret 2025",
    baris: [["Direktur", "Agus Setiabudi", "15%"], ["Komisaris", "Rudianto Gozali", "85%"]] as [string, string, string][],
  },
  {
    nama: "CV Sumber Pompa Nusantara",
    nomor: "Akta No. 52 · 18 Juli 2019",
    baris: [["Sekutu aktif", "Melinda Kosasih", "60%"], ["Sekutu pasif", "Hendra Kosasih", "40%"]] as [string, string, string][],
  },
];

function openSeedDb(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(path.join(CHAPTER_DIR, "schema.sql"), "utf-8"));
  const seedDir = path.join(CHAPTER_DIR, "seed");
  for (const f of readdirSync(seedDir).sort()) db.exec(readFileSync(path.join(seedDir, f), "utf-8"));
  return db;
}

interface Pemenang {
  id_paket: number;
  paket: string;
  penyedia: string;
  total: number;
}

function bacaFakta(db: DatabaseSync): Pemenang[] {
  const check = (cond: boolean, what: string) => {
    if (!cond) throw new Error(`Gambar bukti tidak cocok dengan seed: ${what}`);
  };
  const n = (sql: string, ...args: (string | number)[]) => (db.prepare(sql).get(...args) as { n: number }).n;
  for (const nama of POKJA) check(n("SELECT count(*) AS n FROM pegawai WHERE nama = ?", nama) === 1, `pokja ${nama}`);
  const s = db
    .prepare(
      `SELECT l.nilai_lama AS lama, l.nilai_baru AS baru, l.akun FROM log_nilai l
       JOIN penawaran t ON t.id = l.id_penawaran JOIN penyedia p ON p.id = t.id_penyedia
       WHERE p.nama = ? AND t.id_paket = ? AND l.kriteria = ? AND l.waktu > ?`
    )
    .all(SANGGAHAN.penyedia, SANGGAHAN.paket, SANGGAHAN.kriteria, BATAS) as { lama: number; baru: number; akun: string }[];
  check(s.length === 1 && s[0]!.lama === SANGGAHAN.lama && s[0]!.baru === SANGGAHAN.baru && s[0]!.akun === "bambang.s", "sanggahan paket 2");
  for (const a of AKTA) {
    for (const [, nama] of a.baris) check(n("SELECT count(*) AS n FROM penduduk WHERE nama = ?", nama) === 1, `${nama} di penduduk`);
    check(n("SELECT count(*) AS n FROM penyedia p JOIN penduduk w ON w.nik = p.nik_direktur WHERE p.nama = ? AND w.nama = ?", a.nama, a.baris[0]![1]) === 1, `direktur ${a.nama}`);
  }
  const pemenang = db
    .prepare(
      `WITH tot AS (SELECT id_penawaran, SUM(nilai) AS total FROM nilai_teknis GROUP BY id_penawaran),
            r AS (SELECT t.id_paket, k.nama AS paket, p.nama AS penyedia, tot.total,
                         ROW_NUMBER() OVER (PARTITION BY t.id_paket ORDER BY tot.total DESC) AS rn
                  FROM penawaran t JOIN tot ON tot.id_penawaran = t.id
                  JOIN penyedia p ON p.id = t.id_penyedia JOIN paket k ON k.id = t.id_paket)
       SELECT id_paket, paket, penyedia, total FROM r WHERE rn = 1 ORDER BY id_paket`
    )
    .all() as unknown as Pemenang[];
  check(pemenang.length === 6 && pemenang[4]!.penyedia === "PT Tirta Daya Mekanika" && pemenang[1]!.penyedia === SANGGAHAN.penyedia, "pengumuman pemenang");
  return pemenang;
}

// ─────────────────────────── utilitas ───────────────────────────

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const MONO = "'Courier New', Courier, monospace";
const SANS = "'Segoe UI', Arial, sans-serif";
const SERIF = "Georgia, 'Times New Roman', serif";
const BAYANG = `<filter id="bayang" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#000" flood-opacity=".5"/>
    </filter>`;
const ttd = (x: number, y: number) => `<path d="M ${x} ${y} q 14 -22 28 0 t 28 -4 t 26 6" fill="none" stroke="#1f4fbf" stroke-width="2"/>`;

// ─────────────────────────── 1 · berita acara ───────────────────────────

function beritaAcara(): string {
  const p = (y: number, t: string, opts = "") => `<text x="64" y="${y}" font-family="${SANS}" font-size="15" fill="#1d2330" ${opts}>${esc(t)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 580 760" role="img">
  <defs>${BAYANG}</defs>
  <rect width="580" height="760" rx="18" fill="#2b2f38"/>
  <g transform="rotate(-0.6 290 380)" filter="url(#bayang)">
    <rect x="34" y="34" width="512" height="690" fill="#fbfbf8"/>
    <text x="290" y="76" text-anchor="middle" font-family="${SANS}" font-size="12" letter-spacing="2" fill="#5d6472">DINAS PEKERJAAN UMUM KOTA WIRALAGA · POKJA PEMILIHAN</text>
    <text x="290" y="106" text-anchor="middle" font-family="${SANS}" font-size="19" font-weight="800" fill="#1d2330">BERITA ACARA PENUTUPAN EVALUASI TEKNIS</text>
    <text x="290" y="128" text-anchor="middle" font-family="${SANS}" font-size="13" fill="#1d2330">Tender Pengendalian Banjir 2027 · Paket 1–6</text>
    <line x1="64" y1="144" x2="516" y2="144" stroke="#1d2330" stroke-width="2"/>
    ${p(182, "Pada hari ini, Selasa, 17 November 2026, Pokja Pemilihan")}
    ${p(204, "menutup evaluasi teknis keenam paket.")}
    <rect x="64" y="226" width="452" height="76" rx="6" fill="#fff4d6" stroke="#e0b84a"/>
    <text x="290" y="258" text-anchor="middle" font-family="${SANS}" font-size="15" fill="#6b5310">Evaluasi ditutup pukul</text>
    <text x="290" y="288" text-anchor="middle" font-family="${MONO}" font-size="24" font-weight="700" fill="#1d2330">15.00 WIB</text>
    ${p(342, "1. Pemenang tiap paket adalah penawaran dengan jumlah")}
    ${p(364, "   nilai teknis tertinggi (metode kerja, pengalaman,")}
    ${p(386, "   peralatan, personel).")}
    ${p(418, "2. Sesudah penutupan, nilai hanya boleh diubah melalui")}
    ${p(440, "   sanggahan yang diputus Pokja dalam rapat resmi.")}
    ${p(472, "3. Sistem menyimpan setiap perubahan nilai di log.")}
    ${POKJA.map((nama, i) => `${ttd(76 + i * 150, 568)}
    <text x="${90 + i * 150}" y="606" font-family="${SANS}" font-size="13" font-weight="700" fill="#1d2330">${esc(nama)}</text>
    <text x="${90 + i * 150}" y="624" font-family="${SANS}" font-size="12" fill="#5d6472">${i === 0 ? "Ketua" : "Anggota"}</text>`).join("\n    ")}
  </g>
</svg>
`;
}

// ─────────────────────────── 2 · jawaban sanggahan ───────────────────────────

function jawabanSanggahan(): string {
  const p = (y: number, t: string, opts = "") => `<text x="64" y="${y}" font-family="${SANS}" font-size="15" fill="#1d2330" ${opts}>${esc(t)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 580 680" role="img">
  <defs>${BAYANG}</defs>
  <rect width="580" height="680" rx="18" fill="#2b2f38"/>
  <g transform="rotate(0.8 290 340)" filter="url(#bayang)">
    <rect x="34" y="34" width="512" height="612" fill="#fdfcf7"/>
    <text x="290" y="76" text-anchor="middle" font-family="${SANS}" font-size="12" letter-spacing="2" fill="#5d6472">POKJA PEMILIHAN · DINAS PU KOTA WIRALAGA</text>
    <text x="290" y="106" text-anchor="middle" font-family="${SANS}" font-size="19" font-weight="800" fill="#1d2330">JAWABAN SANGGAHAN</text>
    <line x1="64" y1="122" x2="516" y2="122" stroke="#1d2330" stroke-width="2"/>
    ${p(158, "Kamis, 19 November 2026")}
    ${p(186, `Paket ${SANGGAHAN.paket}: Rehabilitasi Pintu Air Sendang Mulyo`, 'font-weight="700"')}
    ${p(214, `Penyanggah: ${SANGGAHAN.penyedia}`)}
    ${p(256, "Penyanggah menunjukkan bukti 9 kontrak sejenis. Nilai")}
    ${p(278, "pengalaman yang tercatat salah input oleh Pokja.")}
    <rect x="64" y="302" width="452" height="70" rx="6" fill="#e8f3ea" stroke="#7fb58b"/>
    <text x="290" y="332" text-anchor="middle" font-family="${SANS}" font-size="16" font-weight="700" fill="#1f5a2c">SANGGAHAN DITERIMA</text>
    <text x="290" y="358" text-anchor="middle" font-family="${MONO}" font-size="15" fill="#1d2330">Nilai ${SANGGAHAN.kriteria}: ${SANGGAHAN.lama} → ${SANGGAHAN.baru}</text>
    ${p(410, "Koreksi dimasukkan ke sistem oleh Ketua Pokja seusai")}
    ${p(432, "rapat. Tidak ada sanggahan lain untuk paket 1–6.")}
    ${ttd(76, 516)}
    ${p(556, POKJA[0]!, 'font-weight="700"')}
    ${p(576, "Ketua Pokja Pemilihan")}
  </g>
</svg>
`;
}

// ─────────────────────────── 3 · pengumuman pemenang ───────────────────────────

function pengumuman(pemenang: Pemenang[]): string {
  const rows = pemenang
    .map((w, i) => {
      const y = 196 + i * 50;
      return `<rect x="60" y="${y - 30}" width="640" height="46" fill="${i % 2 ? "#ffffff" : "#f1f4f8"}"/>
    <text x="76" y="${y}" font-family="${MONO}" font-size="15" fill="#1d2330">${w.id_paket}</text>
    <text x="110" y="${y}" font-family="${SANS}" font-size="14" fill="#1d2330">${esc(w.paket)}</text>
    <text x="684" y="${y}" text-anchor="end" font-family="${SANS}" font-size="14" font-weight="700" fill="#1d4e89">${esc(w.penyedia)}</text>`;
    })
    .join("\n    ");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 560" role="img">
  <rect width="760" height="560" rx="18" fill="#1f2228"/>
  <rect x="30" y="30" width="700" height="440" rx="8" fill="#0f1115" stroke="#3a3f48" stroke-width="8"/>
  <rect x="40" y="40" width="680" height="420" fill="#fbfcfe"/>
  <rect x="40" y="40" width="680" height="48" fill="#8b1e1e"/>
  <text x="60" y="71" font-family="${SANS}" font-size="16" font-weight="700" fill="#fff">LPSE Kota Wiralaga · Pengumuman Pemenang</text>
  <text x="700" y="71" text-anchor="end" font-family="${SANS}" font-size="13" fill="#f3d3d3">Jumat, 20-11-2026</text>
  <text x="76" y="128" font-family="${SANS}" font-size="12" font-weight="700" fill="#5d6472">PAKET</text>
  <text x="684" y="128" text-anchor="end" font-family="${SANS}" font-size="12" font-weight="700" fill="#5d6472">PEMENANG</text>
    ${rows}
  <rect x="0" y="484" width="760" height="76" fill="#2c3038"/>
  <text x="40" y="516" font-family="${SANS}" font-size="14" fill="#e4e6ea">Dipotret Gilang dari situs LPSE. Pemenang dihitung dari nilai yang tersimpan di sistem hari itu.</text>
  <text x="40" y="540" font-family="${SANS}" font-size="14" fill="#e4e6ea">Masa sanggah banding: 23–27 November.</text>
</svg>
`;
}

// ─────────────────────────── 4–5 · akta ───────────────────────────

function akta(a: (typeof AKTA)[number], miring: number): string {
  const rows = a.baris
    .map(([jab, nama, saham], i) => {
      const y = 350 + i * 48;
      return `<text x="80" y="${y}" font-family="${SERIF}" font-size="16" fill="#2a2418">${esc(jab)}</text>
    <text x="240" y="${y}" font-family="${SERIF}" font-size="16" font-weight="700" fill="#2a2418">${esc(nama)}</text>
    <text x="500" y="${y}" text-anchor="end" font-family="${MONO}" font-size="16" font-weight="700" fill="#2a2418">${saham}</text>`;
    })
    .join("\n    ");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 580 640" role="img">
  <defs>${BAYANG}</defs>
  <rect width="580" height="640" rx="18" fill="#2b2f38"/>
  <g transform="rotate(${miring} 290 320)" filter="url(#bayang)">
    <rect x="40" y="36" width="500" height="560" fill="#f4eedc"/>
    <rect x="56" y="52" width="468" height="528" fill="none" stroke="#b8a77a" stroke-width="2"/>
    <text x="290" y="100" text-anchor="middle" font-family="${SERIF}" font-size="14" letter-spacing="3" fill="#6b5d3a">SALINAN</text>
    <text x="290" y="134" text-anchor="middle" font-family="${SERIF}" font-size="21" font-weight="700" fill="#2a2418">${esc(a.nama)}</text>
    <text x="290" y="160" text-anchor="middle" font-family="${SERIF}" font-size="14" fill="#4a4030">${esc(a.nomor)}</text>
    <text x="290" y="186" text-anchor="middle" font-family="${SERIF}" font-size="13" fill="#6b5d3a">Notaris Sri Murniati, S.H., M.Kn., Wiralaga</text>
    <line x1="80" y1="214" x2="500" y2="214" stroke="#b8a77a"/>
    <text x="290" y="250" text-anchor="middle" font-family="${SERIF}" font-size="15" font-style="italic" fill="#2a2418">Susunan Pengurus dan Pemilik Modal</text>
    <text x="80" y="300" font-family="${SANS}" font-size="11" font-weight="700" fill="#6b5d3a">JABATAN</text>
    <text x="240" y="300" font-family="${SANS}" font-size="11" font-weight="700" fill="#6b5d3a">NAMA</text>
    <text x="500" y="300" text-anchor="end" font-family="${SANS}" font-size="11" font-weight="700" fill="#6b5d3a">MODAL</text>
    ${rows}
    <circle cx="430" cy="500" r="44" fill="none" stroke="#8a3b8f" stroke-width="3" opacity=".7"/>
    <text x="430" y="497" text-anchor="middle" font-family="${SANS}" font-size="10" font-weight="700" fill="#8a3b8f" opacity=".8">NOTARIS</text>
    <text x="430" y="511" text-anchor="middle" font-family="${SANS}" font-size="10" font-weight="700" fill="#8a3b8f" opacity=".8">WIRALAGA</text>
  </g>
</svg>
`;
}

// ─────────────────────────── tulis ───────────────────────────

const db = openSeedDb();
const pemenang = bacaFakta(db);
const files: [string, string][] = [
  ["berita-acara-evaluasi.svg", beritaAcara()],
  ["jawaban-sanggahan.svg", jawabanSanggahan()],
  ["pengumuman-pemenang.svg", pengumuman(pemenang)],
  ["akta-tirta-daya.svg", akta(AKTA[0]!, -0.7)],
  ["akta-sumber-pompa.svg", akta(AKTA[1]!, 0.9)],
];
mkdirSync(OUT_DIR, { recursive: true });
for (const [name, svg] of files) writeFileSync(path.join(OUT_DIR, name), svg);
console.log(`bukti s2ch07 — ${files.length} gambar ditulis ke ${path.relative(process.cwd(), OUT_DIR)}`);
