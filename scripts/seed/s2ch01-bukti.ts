/**
 * Foto bukti Season 2 Bab 1 (bab mode bukti: Daftar Bukti).
 *
 * Gambar dibuat dari angka yang SAMA dengan database bab: skrip ini memuat
 * schema + seed ke database sementara dan memeriksa setiap fakta yang
 * tergambar. Bila seed berubah dan gambar tidak lagi cocok, skrip berhenti.
 *
 * Fakta yang SENGAJA hanya ada di foto (tidak ada di database):
 * - plat yang terbaca sebagian (WL 17?8 R?) dan nomor rekaman 4471,
 * - stiker Paguyuban Warga Kembang Arum di kaca belakang SUV itu.
 *
 * Jalankan: npm run content:bukti:s2ch01
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const CHAPTER_DIR = path.resolve(import.meta.dirname, "..", "..", "content", "chapters", "s2-01-kamera-tidak-pernah-lupa");
const OUT_DIR = path.join(CHAPTER_DIR, "bukti");

// ─────────────────────────── fakta yang tergambar ───────────────────────────

const REKAMAN = { id: 4471, kamera: "SMG-02", lokasi: "Simpang Melati (depan SD Negeri 3)", waktu: "25-09-2026 06:52:14", pelanggaran: "Menerobos lampu merah" };
const PLAT_TERBACA = ["WL", "17", "8", "R"]; // WL 17?8 R?
const PETUGAS = "Wawan Setiadi";
const STIKER = "Kembang Arum";

function openSeedDb(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(path.join(CHAPTER_DIR, "schema.sql"), "utf-8"));
  const seedDir = path.join(CHAPTER_DIR, "seed");
  for (const f of readdirSync(seedDir).sort()) db.exec(readFileSync(path.join(seedDir, f), "utf-8"));
  return db;
}

function periksa(db: DatabaseSync): void {
  const check = (cond: boolean, what: string) => {
    if (!cond) throw new Error(`Gambar bukti tidak cocok dengan seed: ${what}`);
  };
  const n = (sql: string, ...args: (string | number)[]) => (db.prepare(sql).get(...args) as { n: number }).n;
  check(n("SELECT count(*) AS n FROM pelanggaran_etle WHERE id = ?", REKAMAN.id) === 0, "rekaman 4471 tidak ada di sistem");
  check(n("SELECT count(*) AS n FROM pelanggaran_etle WHERE id = ? AND kamera = ?", REKAMAN.id - 1, REKAMAN.kamera) === 1, "rekaman sebelumnya di kamera yang sama");
  check(n("SELECT count(*) AS n FROM pelanggaran_etle WHERE kamera = ? AND lokasi = ?", REKAMAN.kamera, REKAMAN.lokasi) > 0, "nama lokasi kamera");
  check(n("SELECT count(*) AS n FROM kendaraan WHERE plat LIKE 'WL 17_8 R_'") === 6, "6 plat cocok");
  check(n("SELECT count(*) AS n FROM kendaraan WHERE plat LIKE 'WL 17_8 R_' AND jenis = 'SUV' AND warna = 'Hitam'") === 2, "2 SUV hitam cocok");
  check(n("SELECT count(*) AS n FROM kendaraan k JOIN penduduk p ON p.nik = k.nik_pemilik WHERE k.plat LIKE 'WL 17_8 R_' AND k.jenis = 'SUV' AND k.warna = 'Hitam' AND p.kelurahan = ?", STIKER) === 1, "satu pemilik di Kembang Arum");
}

// ─────────────────────────── utilitas ───────────────────────────

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const MONO = "'Courier New', Courier, monospace";
const SANS = "'Segoe UI', Arial, sans-serif";
const HAND = "'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive";
const BAYANG = `<filter id="bayang" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#000" flood-opacity=".5"/>
    </filter>`;

/** SUV hitam dilihat dari belakang. `plat` = isi pelat; `stiker` = gambar stiker di kaca. */
function suvBelakang(cx: number, cy: number, s: number, plat: string, stiker: boolean): string {
  const x = (v: number) => cx + v * s;
  const y = (v: number) => cy + v * s;
  return `<g>
    <ellipse cx="${x(0)}" cy="${y(118)}" rx="${150 * s}" ry="${14 * s}" fill="#000" opacity=".35"/>
    <rect x="${x(-128)}" y="${y(70)}" width="${40 * s}" height="${50 * s}" rx="${8 * s}" fill="#111"/>
    <rect x="${x(88)}" y="${y(70)}" width="${40 * s}" height="${50 * s}" rx="${8 * s}" fill="#111"/>
    <path d="M ${x(-140)} ${y(10)} L ${x(-120)} ${y(-80)} Q ${x(-112)} ${y(-100)} ${x(-90)} ${y(-100)} L ${x(90)} ${y(-100)} Q ${x(112)} ${y(-100)} ${x(120)} ${y(-80)} L ${x(140)} ${y(10)} L ${x(140)} ${y(90)} L ${x(-140)} ${y(90)} Z" fill="#1b1e23"/>
    <path d="M ${x(-104)} ${y(-84)} L ${x(104)} ${y(-84)} L ${x(118)} ${y(-10)} L ${x(-118)} ${y(-10)} Z" fill="#3a4757"/>
    <path d="M ${x(-60)} ${y(-80)} L ${x(-20)} ${y(-80)} L ${x(-70)} ${y(-14)} L ${x(-100)} ${y(-14)} Z" fill="#5a6b80" opacity=".5"/>
    ${stiker ? `<circle cx="${x(72)}" cy="${y(-46)}" r="${28 * s}" fill="#2f8f4e" stroke="#e9f5ec" stroke-width="${2 * s}"/>
    <text x="${x(72)}" y="${y(-54)}" text-anchor="middle" font-family="${SANS}" font-size="${8 * s}" font-weight="700" fill="#fff">WARGA</text>
    <text x="${x(72)}" y="${y(-44)}" text-anchor="middle" font-family="${SANS}" font-size="${7.4 * s}" font-weight="700" fill="#fff">KEMBANG</text>
    <text x="${x(72)}" y="${y(-34)}" text-anchor="middle" font-family="${SANS}" font-size="${7.4 * s}" font-weight="700" fill="#fff">ARUM</text>` : ""}
    <rect x="${x(-136)}" y="${y(4)}" width="${44 * s}" height="${20 * s}" rx="${4 * s}" fill="#b3261e"/>
    <rect x="${x(92)}" y="${y(4)}" width="${44 * s}" height="${20 * s}" rx="${4 * s}" fill="#b3261e"/>
    <text x="${x(0)}" y="${y(22)}" text-anchor="middle" font-family="${SANS}" font-size="${11 * s}" font-weight="800" letter-spacing="${3 * s}" fill="#8f96a1">KALINGGA</text>
    <rect x="${x(-62)}" y="${y(36)}" width="${124 * s}" height="${34 * s}" rx="${3 * s}" fill="#111" stroke="#e8e8e8" stroke-width="${2 * s}"/>
    <text x="${x(0)}" y="${y(60)}" text-anchor="middle" font-family="${MONO}" font-size="${20 * s}" font-weight="700" fill="#f2f2f2">${esc(plat)}</text>
    <rect x="${x(-150)}" y="${y(84)}" width="${300 * s}" height="${16 * s}" rx="${6 * s}" fill="#0d0f12"/>
  </g>`;
}

// ─────────────────────────── 1 · cetakan ETLE ───────────────────────────

function cetakEtle(): string {
  const plat = `${PLAT_TERBACA[0]} ${PLAT_TERBACA[1]}  ${PLAT_TERBACA[2]} ${PLAT_TERBACA[3]} `;
  const baris = (y: number, k: string, v: string) => `<text x="70" y="${y}" font-family="${MONO}" font-size="15" fill="#333">${esc(k)}</text>
    <text x="250" y="${y}" font-family="${MONO}" font-size="15" font-weight="700" fill="#111">${esc(v)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 640 760" role="img">
  <defs>${BAYANG}
    <filter id="abu"><feColorMatrix type="saturate" values="0"/></filter>
  </defs>
  <rect width="640" height="760" rx="18" fill="#2b2f38"/>
  <g transform="rotate(-1 320 380)" filter="url(#bayang)">
    <rect x="40" y="36" width="560" height="690" fill="#f7f6f1"/>
    <text x="70" y="78" font-family="${SANS}" font-size="13" letter-spacing="2" fill="#555">DINAS PERHUBUNGAN KOTA WIRALAGA</text>
    <text x="70" y="104" font-family="${SANS}" font-size="20" font-weight="800" fill="#111">Rekaman Pelanggaran ETLE</text>
    <text x="570" y="104" text-anchor="end" font-family="${MONO}" font-size="18" font-weight="700" fill="#b3261e">No. ${REKAMAN.id}</text>
    <line x1="70" y1="118" x2="570" y2="118" stroke="#111" stroke-width="2"/>
    <g filter="url(#abu)">
      <rect x="70" y="134" width="500" height="300" fill="#6d7378"/>
      <rect x="70" y="330" width="500" height="104" fill="#4c5156"/>
      <rect x="70" y="372" width="500" height="6" fill="#d9d9d9" opacity=".6"/>
      ${suvBelakang(320, 262, 1.05, "", false)}
    </g>
    <text x="320" y="324" text-anchor="middle" font-family="${MONO}" font-size="21" font-weight="700" fill="#f2f2f2" xml:space="preserve">${esc(plat)}</text>
    <g filter="url(#abu)">
      <ellipse cx="326" cy="317" rx="11" ry="13" fill="#4a4036"/>
      <ellipse cx="331" cy="326" rx="9" ry="7" fill="#4a4036"/>
      <ellipse cx="388" cy="316" rx="10" ry="13" fill="#4a4036"/>
      <ellipse cx="392" cy="327" rx="8" ry="6" fill="#4a4036"/>
    </g>
    <text x="80" y="154" font-family="${MONO}" font-size="12" fill="#fff">${REKAMAN.kamera} · ${REKAMAN.waktu}</text>
    <rect x="80" y="400" width="140" height="24" fill="#b3261e"/>
    <text x="150" y="417" text-anchor="middle" font-family="${MONO}" font-size="12" font-weight="700" fill="#fff">LAMPU: MERAH</text>
    ${baris(470, "Kamera", REKAMAN.kamera)}
    ${baris(496, "Lokasi", "Simpang Melati")}
    ${baris(518, "", "(depan SD Negeri 3)")}
    ${baris(544, "Waktu", REKAMAN.waktu)}
    ${baris(570, "Pelanggaran", REKAMAN.pelanggaran)}
    ${baris(596, "Jenis kendaraan", "SUV")}
    ${baris(622, "Warna", "Hitam")}
    ${baris(648, "Plat terbaca", "WL 17?8 R?")}
    <text x="70" y="690" font-family="${SANS}" font-size="12" fill="#666">Dicetak 25-09-2026 08:10 · ${esc(PETUGAS)}, Dishub</text>
    <g transform="rotate(-8 430 680)">
      <text x="390" y="690" font-family="${HAND}" font-size="17" fill="#1f4fbf">plat ketutup lumpur</text>
    </g>
  </g>
</svg>
`;
}

// ─────────────────────────── 2 · layar sistem Dishub ───────────────────────────

function layarDishub(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 520" role="img">
  <rect width="760" height="520" rx="18" fill="#1f2228"/>
  <rect x="40" y="36" width="680" height="410" rx="8" fill="#0f1115" stroke="#3a3f48" stroke-width="10"/>
  <rect x="50" y="46" width="660" height="390" fill="#eef2f7"/>
  <rect x="50" y="46" width="660" height="44" fill="#1d4e89"/>
  <text x="70" y="75" font-family="${SANS}" font-size="16" font-weight="700" fill="#fff">SI-ETLE · Sistem Tilang Elektronik Kota Wiralaga</text>
  <text x="690" y="75" text-anchor="end" font-family="${SANS}" font-size="13" fill="#cfe0f5">28-09-2026 09:15</text>
  <text x="80" y="130" font-family="${SANS}" font-size="15" fill="#333">Cari pelanggaran</text>
  <rect x="80" y="144" width="380" height="40" rx="4" fill="#fff" stroke="#9aa6b5"/>
  <text x="96" y="170" font-family="${MONO}" font-size="17" fill="#111">Nomor rekaman: ${REKAMAN.id}</text>
  <rect x="476" y="144" width="110" height="40" rx="4" fill="#1d4e89"/>
  <text x="531" y="170" text-anchor="middle" font-family="${SANS}" font-size="15" font-weight="700" fill="#fff">Cari</text>
  <rect x="80" y="214" width="600" height="110" rx="6" fill="#fdecea" stroke="#e3a29b"/>
  <text x="380" y="258" text-anchor="middle" font-family="${SANS}" font-size="22" font-weight="800" fill="#a1261b">Data tidak ditemukan</text>
  <text x="380" y="290" text-anchor="middle" font-family="${SANS}" font-size="14" fill="#6b2a24">Nomor rekaman ${REKAMAN.id} tidak ada di basis data.</text>
  <text x="80" y="372" font-family="${SANS}" font-size="13" fill="#555">Pengguna: wawan.s (Dishub)</text>
  <rect x="0" y="462" width="760" height="58" fill="#2c3038"/>
  <text x="40" y="486" font-family="${SANS}" font-size="14" fill="#e4e6ea">Dipotret ${esc(PETUGAS)}, petugas Dishub:</text>
  <text x="40" y="507" font-family="${SANS}" font-size="14" fill="#e4e6ea">"Tanggal 25 data ini masih ada. Saya sendiri yang mencetaknya."</text>
</svg>
`;
}

// ─────────────────────────── 3 · surat kepala sekolah ───────────────────────────

function suratSekolah(): string {
  const p = (y: number, t: string, opts = "") => `<text x="70" y="${y}" font-family="${SANS}" font-size="15" fill="#222" ${opts}>${esc(t)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 580 720" role="img">
  <defs>${BAYANG}</defs>
  <rect width="580" height="720" rx="18" fill="#2b2f38"/>
  <g transform="rotate(0.8 290 360)" filter="url(#bayang)">
    <rect x="36" y="34" width="508" height="650" fill="#fdfcf7"/>
    <text x="290" y="78" text-anchor="middle" font-family="${SANS}" font-size="18" font-weight="800" fill="#1d3b6b">SD NEGERI 3 WIRALAGA</text>
    <text x="290" y="100" text-anchor="middle" font-family="${SANS}" font-size="12" fill="#555">Jl. Melati No. 2, Sekar Melati, Kota Wiralaga</text>
    <line x1="70" y1="114" x2="510" y2="114" stroke="#1d3b6b" stroke-width="3"/>
    ${p(150, "Wiralaga, 28 September 2026")}
    ${p(180, "Kepada Yth. Divisi Investigasi Data")}
    ${p(200, "Perihal: Pelanggaran lampu merah di Simpang Melati", 'font-weight="700"')}
    ${p(240, "Jumat pagi, 25 September, sekitar pukul 06.50, sebuah")}
    ${p(262, "SUV hitam menerobos lampu merah saat barisan siswa")}
    ${p(284, "kami menyeberang. Guru piket sempat menarik dua anak")}
    ${p(306, "ke trotoar. Syukurlah tidak ada yang terluka.")}
    ${p(346, "Petugas Dishub sudah mencetak rekaman kameranya,")}
    ${p(368, "tetapi hari Senin rekaman itu tidak lagi ada di sistem.")}
    ${p(390, "Kami khawatir pengemudi itu akan mengulanginya.")}
    ${p(430, "Satpam kami pernah memotret mobil yang mirip, yang")}
    ${p(452, "sering lewat pada jam yang sama (terlampir).")}
    ${p(500, "Hormat kami,")}
    <path d="M 80 560 q 20 -30 40 0 t 40 -5 t 40 8" fill="none" stroke="#1f4fbf" stroke-width="2"/>
    ${p(600, "Sri Rahayu, S.Pd.", 'font-weight="700"')}
    ${p(620, "Kepala Sekolah")}
  </g>
</svg>
`;
}

// ─────────────────────────── 4 · foto satpam ───────────────────────────

function fotoSatpam(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 560" role="img">
  <rect width="760" height="560" rx="18" fill="#7d8a96"/>
  <rect x="0" y="0" width="760" height="300" rx="18" fill="#a9c3d8"/>
  <rect x="0" y="240" width="760" height="60" fill="#8f9aa4"/>
  <rect x="40" y="150" width="190" height="120" fill="#c9b79c"/>
  <rect x="64" y="180" width="54" height="90" fill="#7a5b3a"/>
  <text x="135" y="168" text-anchor="middle" font-family="${SANS}" font-size="12" font-weight="700" fill="#3e3326">SD NEGERI 3</text>
  <rect x="0" y="300" width="760" height="180" fill="#5d646b"/>
  ${suvBelakang(420, 330, 1.25, "", true)}
  <rect x="352" y="366" width="136" height="54" rx="4" fill="#2a2d31"/>
  <line x1="352" y1="380" x2="488" y2="380" stroke="#555b62" stroke-width="5"/>
  <line x1="352" y1="400" x2="488" y2="400" stroke="#555b62" stroke-width="5"/>
  <circle cx="374" cy="412" r="22" fill="none" stroke="#2a2d31" stroke-width="5"/>
  <circle cx="466" cy="412" r="22" fill="none" stroke="#2a2d31" stroke-width="5"/>
  <rect x="0" y="480" width="760" height="80" fill="#2c3038"/>
  <text x="40" y="512" font-family="${SANS}" font-size="14" fill="#e4e6ea">Dipotret satpam SD Negeri 3, Senin 21 September, 06.47. Platnya tertutup rak sepeda.</text>
  <text x="40" y="536" font-family="${SANS}" font-size="14" fill="#e4e6ea">"Mobil ini hampir tiap pagi lewat Simpang Melati, selalu ngebut."</text>
</svg>
`;
}

// ─────────────────────────── tulis ───────────────────────────

const db = openSeedDb();
periksa(db);
const files: [string, string][] = [
  ["cetak-etle.svg", cetakEtle()],
  ["layar-si-etle.svg", layarDishub()],
  ["surat-kepala-sekolah.svg", suratSekolah()],
  ["foto-satpam.svg", fotoSatpam()],
];
mkdirSync(OUT_DIR, { recursive: true });
for (const [name, svg] of files) writeFileSync(path.join(OUT_DIR, name), svg);
console.log(`bukti s2ch01 — ${files.length} gambar ditulis ke ${path.relative(process.cwd(), OUT_DIR)}`);
