/**
 * Foto bukti Season 2 Bab 3 (bab mode bukti: Daftar Bukti).
 *
 * Gambar dibuat dari angka yang SAMA dengan database bab: sebelum menulis,
 * skrip ini memuat schema + seed ke database sementara dan memeriksa setiap
 * fakta yang tergambar (nama, alamat, tanggal cuti, akun). Bila seed berubah
 * dan gambar tidak lagi cocok, skrip berhenti dengan galat.
 *
 * Jalankan: npm run content:bukti:s2ch03
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const CHAPTER_DIR = path.resolve(import.meta.dirname, "..", "..", "content", "chapters", "s2-03-berkas-yang-tak-pernah-tercatat");
const OUT_DIR = path.join(CHAPTER_DIR, "bukti");

// ─────────────────────────── fakta yang tergambar ───────────────────────────

const TANDA_TERIMA = {
  nomor: "TT-L3-0923-02",
  tanggal: "2026-09-23",
  jam: "14.35",
  loket: 3,
  pelapor: "Wartini Sukmono",
  alamat: ["Perum. Griya Tirtamaya", "Blok D No. 9"],
  alamatDb: "Perumahan Griya Tirtamaya Blok D No. 9",
  kategori: "bangunan",
  isi: ["Dinding dapur retak sampai tembus,", "genteng melorot. Rumah tidak aman", "ditinggali."],
};

const CUTI = {
  nama: "Wulan Pertiwi",
  jabatan: "Petugas Loket 3",
  akun: "wulan.p",
  mulai: "2026-09-14",
  sampai: "2026-09-25",
  penyetuju: "Darmaji Sutopo",
  jabatanPenyetuju: "Koordinator Loket",
};

const KATEGORI = ["jalan", "sampah", "air", "bangunan", "kebisingan", "lainnya"] as const;

// ─────────────────────────── pemeriksaan terhadap seed ───────────────────────────

function openSeedDb(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(path.join(CHAPTER_DIR, "schema.sql"), "utf-8"));
  const seedDir = path.join(CHAPTER_DIR, "seed");
  for (const f of readdirSync(seedDir).sort()) db.exec(readFileSync(path.join(seedDir, f), "utf-8"));
  return db;
}

/** Baris register Loket 3 yang tergambar di halaman sobek: diambil LANGSUNG dari seed. */
interface RegisterRow {
  nomor_tanda_terima: string;
  tanggal: string;
  jam: string;
  nama_pelapor: string;
  kategori: string;
}
const REGISTER_HALAMAN = { dari: "2026-09-17", sampai: "2026-09-23" };

function verifyAgainstSeed(db: DatabaseSync): void {

  const check = (cond: boolean, what: string) => {
    if (!cond) throw new Error(`Gambar bukti tidak cocok dengan seed: ${what}`);
  };

  const warga = db.prepare("SELECT alamat FROM penduduk WHERE nama = ?").all(TANDA_TERIMA.pelapor) as { alamat: string }[];
  check(warga.length === 1 && warga[0]?.alamat === TANDA_TERIMA.alamatDb, "alamat Bu Wartini");
  const sudahAda = db.prepare("SELECT count(*) AS n FROM register_loket WHERE nomor_tanda_terima = ?").get(TANDA_TERIMA.nomor) as { n: number };
  check(sudahAda.n === 0, "tanda terima Bu Wartini harus TIDAK ada di register (halamannya sobek)");
  const sesiLoket = db
    .prepare("SELECT count(*) AS n FROM log_sesi WHERE loket = ? AND ? BETWEEN masuk AND keluar")
    .get(TANDA_TERIMA.loket, `${TANDA_TERIMA.tanggal} ${TANDA_TERIMA.jam.replace(".", ":")}`) as { n: number };
  check(sesiLoket.n === 1, "ada sesi Loket 3 yang terbuka saat tanda terima diberikan");

  const cuti = db
    .prepare(
      `SELECT min(a.tanggal) AS mulai, max(a.tanggal) AS sampai FROM absensi a JOIN pegawai p ON p.id = a.id_pegawai
       WHERE p.nama = ? AND a.status = 'cuti' AND a.tanggal BETWEEN '2026-09-01' AND '2026-09-30'`
    )
    .get(CUTI.nama) as { mulai: string; sampai: string };
  check(cuti.mulai === CUTI.mulai && cuti.sampai === CUTI.sampai, "tanggal cuti Wulan");
  const akun = db.prepare("SELECT akun FROM pegawai WHERE nama = ?").get(CUTI.nama) as { akun: string };
  check(akun.akun === CUTI.akun, "akun Wulan");
  const penyetuju = db.prepare("SELECT jabatan FROM pegawai WHERE nama = ?").get(CUTI.penyetuju) as { jabatan: string };
  check(penyetuju.jabatan === CUTI.jabatanPenyetuju, "jabatan penyetuju cuti");
  const pintu = db.prepare("SELECT count(*) AS n FROM akses_ruang WHERE pintu = 'Area Loket'").get() as { n: number };
  check(pintu.n > 0, "pintu 'Area Loket' di akses_ruang");
  const diSistem = db.prepare("SELECT count(*) AS n FROM aduan WHERE nomor_tanda_terima = ?").get(TANDA_TERIMA.nomor) as { n: number };
  check(diSistem.n === 0, "tanda terima Bu Wartini TIDAK ada di sistem aduan (layar pencarian)");
  const halaman = registerRows(db);
  check(halaman.length >= 4 && halaman.at(-1)?.nomor_tanda_terima === "TT-L3-0923-01", "halaman register berakhir tepat sebelum tanda terima Bu Wartini");
}

function registerRows(db: DatabaseSync): RegisterRow[] {
  return db
    .prepare(
      `SELECT nomor_tanda_terima, tanggal, jam, nama_pelapor, kategori FROM register_loket
       WHERE loket = 3 AND tanggal BETWEEN ? AND ? ORDER BY tanggal, jam`
    )
    .all(REGISTER_HALAMAN.dari, REGISTER_HALAMAN.sampai) as unknown as RegisterRow[];
}

// ─────────────────────────── utilitas ───────────────────────────

const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];

function tanggalPanjang(iso: string): string {
  const d = new Date(`${iso}T00:00:00Z`);
  return `${HARI[d.getUTCDay()]}, ${d.getUTCDate()} ${BULAN[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
}

function hariKerja(mulai: string, sampai: string): number {
  let n = 0;
  for (let t = Date.parse(`${mulai}T00:00:00Z`); t <= Date.parse(`${sampai}T00:00:00Z`); t += 86_400_000) {
    const day = new Date(t).getUTCDay();
    if (day !== 0 && day !== 6) n++;
  }
  return n;
}

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");

const MONO = "'Courier New', Courier, monospace";
const SANS = "'Segoe UI', Arial, sans-serif";
const HAND = "'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive";

// ─────────────────────────── 1 · tanda terima Bu Wartini ───────────────────────────

function tandaTerima(): string {
  const t = TANDA_TERIMA;
  const [y, m, d] = t.tanggal.split("-");
  const hari = tanggalPanjang(t.tanggal).split(",")[0];
  const field = (yy: number, label: string, value: string, size = 19) =>
    `<text x="56" y="${yy}" font-family="${MONO}" font-size="15" fill="#6b6457">${esc(label)}</text>
     <text x="196" y="${yy}" font-family="${MONO}" font-size="${size}" font-weight="700" fill="#24211c">${esc(value)}</text>`;
  const kotak = KATEGORI.map((k, i) => {
    const x = 56 + (i % 3) * 150;
    const yy = 470 + Math.floor(i / 3) * 30;
    const dicentang = k === t.kategori;
    return `<rect x="${x}" y="${yy - 14}" width="16" height="16" fill="none" stroke="#6b6457" stroke-width="1.5"/>
      ${dicentang ? `<path d="M${x - 2} ${yy - 8} l7 9 l14 -20" fill="none" stroke="#1f4fa8" stroke-width="3.2" stroke-linecap="round" stroke-linejoin="round"/>` : ""}
      <text x="${x + 24}" y="${yy}" font-family="${MONO}" font-size="15" fill="#24211c">${k.toUpperCase()}</text>`;
  }).join("\n");
  const isi = t.isi
    .map((line, i) => `<text x="60" y="${598 + i * 30}" font-family="${HAND}" font-size="19" fill="#1f4fa8">${esc(line)}</text>`)
    .join("\n");

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 800" role="img">
  <defs>
    <filter id="bayang" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#000" flood-opacity=".5"/>
    </filter>
    <linearGradient id="kertas" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#f6f0e1"/>
      <stop offset="1" stop-color="#e8dfc8"/>
    </linearGradient>
  </defs>
  <rect width="560" height="800" rx="18" fill="#2b2f38"/>
  <rect width="560" height="800" rx="18" fill="none" stroke="#3a4050" stroke-width="2"/>
  <g transform="rotate(-1.6 280 400)" filter="url(#bayang)">
    <path d="M30 34 H530 V748 l-12 10 l-12 -10 l-12 10 l-12 -10 l-12 10 l-12 -10 l-12 10 l-12 -10 l-12 10 l-12 -10 l-12 10 l-12 -10 l-12 10 l-12 -10 l-12 10 l-12 -10 l-12 10 l-12 -10 l-12 10 l-12 -10 l-12 10 l-12 -10 l-12 10 l-12 -10 l-12 10 l-12 -10 l-12 10 l-12 -10 l-12 10 l-12 -10 l-12 10 l-12 -10 l-12 10 l-12 -10 l-12 10 l-12 -10 l-12 10 l-12 -10 l-12 10 l-12 -10 l-12 10 l-8 -6 Z" fill="url(#kertas)"/>
    <!-- lipatan kertas -->
    <path d="M30 288 L530 280" stroke="#cfc4a8" stroke-width="2" opacity=".8"/>
    <path d="M30 290 L530 282" stroke="#fffaf0" stroke-width="1.5" opacity=".8"/>
    <path d="M30 546 L530 552" stroke="#cfc4a8" stroke-width="2" opacity=".8"/>
    <path d="M30 548 L530 554" stroke="#fffaf0" stroke-width="1.5" opacity=".8"/>
    <path d="M270 34 L282 748" stroke="#d9cfb5" stroke-width="1.5" opacity=".6"/>

    <text x="280" y="80" text-anchor="middle" font-family="${SANS}" font-size="15" letter-spacing="3" fill="#6b6457">PEMERINTAH KOTA WIRALAGA</text>
    <text x="280" y="110" text-anchor="middle" font-family="${SANS}" font-size="24" font-weight="800" fill="#24211c">GRAHA LAYANAN WIRALAGA</text>
    <text x="280" y="140" text-anchor="middle" font-family="${MONO}" font-size="17" font-weight="700" letter-spacing="2" fill="#24211c">TANDA TERIMA ADUAN WARGA</text>
    <line x1="56" y1="160" x2="504" y2="160" stroke="#24211c" stroke-width="2"/>
    <line x1="56" y1="165" x2="504" y2="165" stroke="#24211c" stroke-width="1"/>

    ${field(200, "Nomor", t.nomor)}
    ${field(236, "Hari/Tgl", `${hari}, ${d}-${m}-${y}`)}
    ${field(272, "Jam", t.jam)}
    ${field(308, "Loket", String(t.loket))}
    <line x1="56" y1="330" x2="504" y2="330" stroke="#9c937f" stroke-width="1" stroke-dasharray="6 5"/>
    ${field(366, "Pelapor", t.pelapor)}
    ${field(398, "Alamat", t.alamat[0] ?? "", 17)}
    <text x="196" y="420" font-family="${MONO}" font-size="17" font-weight="700" fill="#24211c">${esc(t.alamat[1] ?? "")}</text>
    <text x="56" y="440" font-family="${MONO}" font-size="15" fill="#6b6457">Kategori aduan:</text>
    ${kotak}
    <text x="56" y="566" font-family="${MONO}" font-size="15" fill="#6b6457">Isi aduan:</text>
    ${isi}
    <line x1="56" y1="700" x2="504" y2="700" stroke="#9c937f" stroke-width="1" stroke-dasharray="6 5"/>
    <text x="56" y="726" font-family="${SANS}" font-size="12.5" fill="#6b6457">Simpan tanda terima ini. Nomor aduan dapat dicek di aplikasi Layanan Aduan.</text>

    <!-- cap loket -->
    <g transform="rotate(-14 446 262)" opacity=".72">
      <circle cx="446" cy="262" r="52" fill="none" stroke="#7a2f8f" stroke-width="4"/>
      <circle cx="446" cy="262" r="41" fill="none" stroke="#7a2f8f" stroke-width="1.5"/>
      <text x="446" y="249" text-anchor="middle" font-family="${SANS}" font-size="10" font-weight="700" letter-spacing="1.2" fill="#7a2f8f">GRAHA LAYANAN</text>
      <text x="446" y="275" text-anchor="middle" font-family="${SANS}" font-size="21" font-weight="900" fill="#7a2f8f">LOKET 3</text>
      <text x="446" y="292" text-anchor="middle" font-family="${SANS}" font-size="9" font-weight="700" letter-spacing="1.2" fill="#7a2f8f">WIRALAGA</text>
    </g>
    <!-- paraf petugas -->
    <text x="380" y="684" font-family="${MONO}" font-size="12" fill="#6b6457">Petugas,</text>
    <path d="M382 660 c14 -26 26 -4 34 -14 s10 -18 22 -2 s18 4 28 -10" fill="none" stroke="#1f4fa8" stroke-width="2.2" stroke-linecap="round"/>
  </g>
</svg>
`;
}

// ─────────────────────────── 2 · formulir cuti Wulan ───────────────────────────

function suratCuti(): string {
  const c = CUTI;
  const lama = hariKerja(c.mulai, c.sampai);
  const field = (yy: number, label: string, value: string, big = false) =>
    `<text x="64" y="${yy}" font-family="${SANS}" font-size="15" fill="#5d6472">${esc(label)}</text>
     <text x="64" y="${yy + 24}" font-family="${MONO}" font-size="${big ? 20 : 18}" font-weight="700" fill="#1d2330">${esc(value)}</text>
     <line x1="64" y1="${yy + 32}" x2="496" y2="${yy + 32}" stroke="#c9ccd3" stroke-width="1"/>`;

  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 800" role="img">
  <defs>
    <filter id="bayang" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#000" flood-opacity=".5"/>
    </filter>
  </defs>
  <rect width="560" height="800" rx="18" fill="#2b2f38"/>
  <g transform="rotate(1.2 280 400)" filter="url(#bayang)">
    <rect x="34" y="34" width="492" height="728" fill="#fbfbf8"/>
    <rect x="34" y="34" width="492" height="10" fill="#2f6f9f"/>
    <text x="280" y="84" text-anchor="middle" font-family="${SANS}" font-size="13" letter-spacing="3" fill="#5d6472">PEMERINTAH KOTA WIRALAGA</text>
    <text x="280" y="110" text-anchor="middle" font-family="${SANS}" font-size="20" font-weight="800" fill="#1d2330">GRAHA LAYANAN WIRALAGA</text>
    <line x1="64" y1="126" x2="496" y2="126" stroke="#1d2330" stroke-width="2"/>
    <text x="280" y="162" text-anchor="middle" font-family="${SANS}" font-size="22" font-weight="800" letter-spacing="2" fill="#1d2330">FORMULIR CUTI PEGAWAI</text>

    ${field(200, "Nama pegawai", c.nama)}
    ${field(262, "Jabatan", c.jabatan)}
    ${field(324, "Akun sistem layanan", c.akun)}
    ${field(386, "Jenis cuti", "Cuti tahunan")}
    ${field(448, "Mulai", tanggalPanjang(c.mulai), true)}
    ${field(510, "Sampai dengan", tanggalPanjang(c.sampai), true)}
    ${field(572, "Lama", `${lama} hari kerja`)}

    <text x="64" y="650" font-family="${SANS}" font-size="13" fill="#5d6472">Pemohon,</text>
    <text x="64" y="696" font-family="${HAND}" font-size="22" fill="#26418f">Wulan</text>
    <text x="64" y="730" font-family="${SANS}" font-size="13" font-weight="700" fill="#1d2330">${esc(c.nama)}</text>

    <text x="320" y="650" font-family="${SANS}" font-size="13" fill="#5d6472">Disetujui, ${esc(c.jabatanPenyetuju)}</text>
    <path d="M326 694 c10 -30 22 -6 30 -16 s12 -20 24 -4 s16 6 30 -12" fill="none" stroke="#26418f" stroke-width="2.2" stroke-linecap="round"/>
    <text x="320" y="730" font-family="${SANS}" font-size="13" font-weight="700" fill="#1d2330">${esc(c.penyetuju)}</text>

    <g transform="rotate(-12 400 600)" opacity=".75">
      <rect x="318" y="576" width="164" height="48" rx="6" fill="none" stroke="#b3261e" stroke-width="3.5"/>
      <text x="400" y="609" text-anchor="middle" font-family="${SANS}" font-size="24" font-weight="900" letter-spacing="3" fill="#b3261e">DISETUJUI</text>
    </g>
  </g>
</svg>
`;
}

// ─────────────────────────── 3 · meja Loket 3 & pintu Area Loket ───────────────────────────

function mejaLoket(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520" role="img">
  <defs>
    <linearGradient id="dinding" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3b4254"/>
      <stop offset="1" stop-color="#2a2f3c"/>
    </linearGradient>
    <linearGradient id="kayu" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#8a5a36"/>
      <stop offset="1" stop-color="#6b4227"/>
    </linearGradient>
    <filter id="bayang" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#000" flood-opacity=".45"/>
    </filter>
  </defs>
  <rect width="800" height="520" rx="18" fill="url(#dinding)"/>

  <!-- kiri: laci meja Loket 3, dilihat dari bawah -->
  <text x="40" y="52" font-family="${SANS}" font-size="15" font-weight="700" letter-spacing="2" fill="#a9b2c6">MEJA LOKET 3 · BAWAH LACI</text>
  <rect x="40" y="76" width="420" height="300" rx="10" fill="url(#kayu)"/>
  <rect x="40" y="76" width="420" height="300" rx="10" fill="none" stroke="#4d2f1b" stroke-width="3"/>
  <path d="M40 120 H460 M40 170 H460 M40 230 H460 M40 300 H460" stroke="#7a4d2e" stroke-width="2" opacity=".6"/>
  <rect x="64" y="96" width="372" height="20" rx="4" fill="#5a3820" opacity=".7"/>
  <text x="250" y="111" text-anchor="middle" font-family="${SANS}" font-size="11" fill="#d7b48f" letter-spacing="2">REL LACI</text>
  <!-- kertas tempel -->
  <g transform="rotate(-6 250 250)" filter="url(#bayang)">
    <rect x="150" y="160" width="210" height="180" fill="#f7e463"/>
    <rect x="150" y="160" width="210" height="26" fill="#efd94a"/>
    <rect x="205" y="146" width="100" height="26" fill="#e9eef5" opacity=".75"/>
    <text x="168" y="226" font-family="${HAND}" font-size="22" fill="#26318a">akun: wulan.p</text>
    <text x="168" y="266" font-family="${HAND}" font-size="22" fill="#26318a">sandi:</text>
    <rect x="248" y="246" width="94" height="26" fill="#1d2330"/>
    <text x="168" y="312" font-family="${HAND}" font-size="16" fill="#26318a">jgn lupa logout!</text>
  </g>
  <g transform="translate(334 330)">
    <rect width="118" height="30" rx="4" fill="#fbfbf8"/>
    <text x="59" y="20" text-anchor="middle" font-family="${MONO}" font-size="12" font-weight="700" fill="#b3261e">DIFOTO DID</text>
  </g>
  <text x="40" y="408" font-family="${SANS}" font-size="13" fill="#a9b2c6">Kata sandi ditutup oleh DID.</text>
  <text x="40" y="430" font-family="${SANS}" font-size="13" fill="#a9b2c6">Siapa pun yang duduk di Loket 3 bisa membacanya.</text>

  <!-- kanan: pintu Area Loket dengan pembaca kartu -->
  <text x="500" y="52" font-family="${SANS}" font-size="15" font-weight="700" letter-spacing="2" fill="#a9b2c6">PINTU MASUK</text>
  <rect x="500" y="76" width="260" height="410" rx="6" fill="#4a5266"/>
  <rect x="514" y="90" width="232" height="396" rx="4" fill="#5b6479"/>
  <rect x="530" y="104" width="200" height="56" rx="4" fill="#1a9a89"/>
  <text x="630" y="129" text-anchor="middle" font-family="${SANS}" font-size="20" font-weight="900" letter-spacing="2" fill="#ffffff">AREA LOKET</text>
  <text x="630" y="149" text-anchor="middle" font-family="${SANS}" font-size="11" fill="#e6fffb">KHUSUS PEGAWAI</text>
  <rect x="726" y="280" width="10" height="60" rx="5" fill="#c8ccd6"/>
  <!-- pembaca kartu -->
  <g filter="url(#bayang)">
    <rect x="556" y="212" width="96" height="140" rx="10" fill="#1d2330"/>
    <rect x="568" y="226" width="72" height="40" rx="4" fill="#0f2b28"/>
    <text x="604" y="244" text-anchor="middle" font-family="${MONO}" font-size="10" fill="#3cc8b4">TAP KARTU</text>
    <text x="604" y="259" text-anchor="middle" font-family="${MONO}" font-size="10" fill="#3cc8b4">PEGAWAI</text>
    <circle cx="604" cy="306" r="22" fill="none" stroke="#3cc8b4" stroke-width="2.5"/>
    <path d="M594 306 a10 10 0 0 1 20 0 M598 306 a6 6 0 0 1 12 0" fill="none" stroke="#3cc8b4" stroke-width="2"/>
    <circle cx="640" cy="340" r="4" fill="#4ade80"/>
  </g>
  <rect x="540" y="380" width="180" height="70" rx="4" fill="#fbfbf8"/>
  <text x="630" y="404" text-anchor="middle" font-family="${SANS}" font-size="12.5" font-weight="700" fill="#1d2330">Setiap tap kartu tercatat</text>
  <text x="630" y="422" text-anchor="middle" font-family="${SANS}" font-size="12.5" fill="#1d2330">(nama, pintu, jam)</text>
  <text x="630" y="440" text-anchor="middle" font-family="${SANS}" font-size="11" fill="#5d6472">Bagian Umum</text>
</svg>
`;
}

// ─────────────────────────── 4 · layar Sistem Layanan Aduan Kota ───────────────────────────

function layarSistem(): string {
  const t = TANDA_TERIMA;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 470" role="img">
  <rect width="800" height="470" rx="16" fill="#1b1f27"/>
  <rect x="24" y="22" width="752" height="426" rx="10" fill="#eef1f5"/>
  <rect x="24" y="22" width="752" height="44" rx="10" fill="#21508f"/>
  <rect x="24" y="52" width="752" height="14" fill="#21508f"/>
  <text x="48" y="51" font-family="${SANS}" font-size="17" font-weight="700" fill="#ffffff">Sistem Layanan Aduan Kota Wiralaga</text>
  <text x="752" y="50" text-anchor="end" font-family="${SANS}" font-size="12" fill="#c9dbf3">Mode baca · Divisi Investigasi Data</text>

  <text x="56" y="108" font-family="${SANS}" font-size="15" font-weight="700" fill="#29313d">Cari aduan berdasarkan nomor tanda terima</text>
  <rect x="56" y="124" width="520" height="44" rx="6" fill="#ffffff" stroke="#8aa0bd" stroke-width="1.5"/>
  <text x="74" y="152" font-family="${MONO}" font-size="19" font-weight="700" fill="#1d2330">${esc(t.nomor)}</text>
  <rect x="590" y="124" width="150" height="44" rx="6" fill="#21508f"/>
  <text x="665" y="152" text-anchor="middle" font-family="${SANS}" font-size="15" font-weight="700" fill="#ffffff">Cari</text>

  <rect x="56" y="196" width="684" height="130" rx="8" fill="#fff4f2" stroke="#e5a39a" stroke-width="1.5"/>
  <circle cx="98" cy="246" r="20" fill="#c8372d"/>
  <text x="98" y="254" text-anchor="middle" font-family="${SANS}" font-size="24" font-weight="900" fill="#ffffff">!</text>
  <text x="134" y="240" font-family="${SANS}" font-size="19" font-weight="700" fill="#8f2219">Nomor tanda terima tidak ditemukan.</text>
  <text x="134" y="266" font-family="${SANS}" font-size="14" fill="#6b3a35">Tidak ada aduan dengan nomor ini di sistem. Aduan yang tidak tercatat</text>
  <text x="134" y="286" font-family="${SANS}" font-size="14" fill="#6b3a35">tidak masuk jadwal inspeksi.</text>
  <text x="134" y="310" font-family="${MONO}" font-size="12" fill="#9b6c66">0 hasil</text>

  <text x="56" y="366" font-family="${SANS}" font-size="13" fill="#5d6472">Aduan diketik petugas loket dari terminal masing-masing. Setiap login terminal loket</text>
  <text x="56" y="386" font-family="${SANS}" font-size="13" fill="#5d6472">tercatat (akun, loket, jam masuk, jam keluar).</text>
  <rect x="24" y="414" width="752" height="34" fill="#dde3ea"/>
  <rect x="24" y="438" width="752" height="10" rx="10" fill="#dde3ea"/>
  <text x="48" y="436" font-family="${MONO}" font-size="12" fill="#5d6472">Senin, 05-10-2026 08:41 WIB</text>
</svg>
`;
}

// ─────────────────────────── 5 · buku register Loket 3, halaman sobek ───────────────────────────

function registerSobek(rows: RegisterRow[]): string {
  const top = 196;
  const lineH = 44;
  const baris = rows
    .map((r, i) => {
      const y = top + i * lineH;
      const [, mm, dd] = r.tanggal.split("-");
      return `<text x="54" y="${y}" font-family="${HAND}" font-size="14" fill="#26318a">${esc(r.nomor_tanda_terima.replace("TT-L3-", ""))}</text>
    <text x="150" y="${y}" font-family="${HAND}" font-size="14" fill="#26318a">${dd}/${mm}</text>
    <text x="214" y="${y}" font-family="${HAND}" font-size="14" fill="#26318a">${esc(r.jam.replace(":", "."))}</text>
    <text x="276" y="${y}" font-family="${HAND}" font-size="14" fill="#26318a">${esc(r.nama_pelapor)}</text>
    <text x="440" y="${y}" font-family="${HAND}" font-size="14" fill="#26318a">${esc(r.kategori)}</text>`;
    })
    .join("\n    ");
  const sobekY = top + rows.length * lineH - 18;
  // Tepi kertas yang disobek: zig-zag acak tapi deterministik.
  const gerigi: string[] = [];
  for (let x = 24, i = 0; x <= 536; x += 16, i++) gerigi.push(`L${x} ${sobekY + ((i * 37) % 23) - 6}`);
  const height = sobekY + 150;
  const garis = Array.from({ length: rows.length }, (_, i) => top + 14 + i * lineH)
    .filter((y) => y < sobekY - 6)
    .map((y) => `<path d="M40 ${y} H520" stroke="#b9c8e0" stroke-width="1"/>`)
    .join("");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 ${height}" role="img">
  <rect width="560" height="${height}" rx="14" fill="#2b2f38"/>
  <path d="M24 24 H536 V${sobekY - 6} ${gerigi.join(" ")} L24 ${sobekY} Z" fill="#f6f1e3"/>
  <path d="M84 24 V${sobekY}" stroke="#e7a3a3" stroke-width="1.5"/>
  <text x="280" y="62" text-anchor="middle" font-family="${SANS}" font-size="15" font-weight="800" letter-spacing="2" fill="#3a352c">REGISTER TANDA TERIMA · LOKET 3</text>
  <text x="280" y="84" text-anchor="middle" font-family="${SANS}" font-size="12" fill="#6b6457">Graha Layanan Wiralaga · September 2026 · rangkap untuk arsip</text>
  <g font-family="${SANS}" font-size="11" font-weight="700" fill="#6b6457">
    <text x="54" y="134">NO. TT</text><text x="150" y="134">TGL</text><text x="214" y="134">JAM</text>
    <text x="276" y="134">PELAPOR</text><text x="440" y="134">KATEGORI</text>
  </g>
  <path d="M40 146 H520" stroke="#6b6457" stroke-width="1.5"/>
  ${garis}
    ${baris}
  <g transform="translate(316 ${sobekY + 36})">
    <rect width="220" height="96" rx="6" fill="#fbfbf8"/>
    <text x="14" y="28" font-family="${SANS}" font-size="13" font-weight="700" fill="#1d2330">Halaman berikutnya hilang.</text>
    <text x="14" y="50" font-family="${SANS}" font-size="12" fill="#3d4350">Bekas sobekan masih</text>
    <text x="14" y="68" font-family="${SANS}" font-size="12" fill="#3d4350">menempel di jilidan.</text>
    <text x="14" y="86" font-family="${MONO}" font-size="10" fill="#b3261e">DIFOTO DID</text>
  </g>
</svg>
`;
}

// ─────────────────────────── main ───────────────────────────

const db = openSeedDb();
verifyAgainstSeed(db);
const halamanRegister = registerRows(db);
db.close();
mkdirSync(OUT_DIR, { recursive: true });
const files: [string, string][] = [
  ["tanda-terima-wartini.svg", tandaTerima()],
  ["layar-sistem-aduan.svg", layarSistem()],
  ["register-loket-3.svg", registerSobek(halamanRegister)],
  ["formulir-cuti-wulan.svg", suratCuti()],
  ["meja-loket-3.svg", mejaLoket()],
];
for (const [name, svg] of files) writeFileSync(path.join(OUT_DIR, name), svg);
console.log(`bukti s2ch03 — ${files.length} gambar ditulis ke ${path.relative(process.cwd(), OUT_DIR)}`);
