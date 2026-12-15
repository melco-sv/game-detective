/**
 * Foto bukti Season 2 Bab 6 (bab mode bukti: Daftar Bukti).
 *
 * Gambar dibuat dari angka yang SAMA dengan database bab: skrip ini memuat
 * schema + seed ke database sementara dan memeriksa setiap fakta yang
 * tergambar. Bila seed berubah dan gambar tidak lagi cocok, skrip berhenti.
 *
 * Fakta yang SENGAJA hanya ada di foto (tidak ada di database):
 * - ketiga formulir memakai pas foto yang sama,
 * - pengurus Yayasan Pelita Ilmu Wiralaga,
 * - pasangan setiap pegawai Dinas Pendidikan (daftar tunjangan keluarga).
 *
 * Jalankan: npm run content:bukti:s2ch06
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const CHAPTER_DIR = path.resolve(import.meta.dirname, "..", "..", "content", "chapters", "s2-06-satu-wajah-tujuh-beasiswa");
const OUT_DIR = path.join(CHAPTER_DIR, "bukti");

// ─────────────────────────── fakta yang tergambar ───────────────────────────

const MEMO = { pencairan: 412, terkonfirmasi: 405, tanggal: "2026-11-06" };
const FORMULIR_NAMA = ["Dimas Prasetyo", "DIMAS PRASETYO", "Dimas Prasetya"];
const YAYASAN = { nama: "Yayasan Pelita Ilmu Wiralaga", rekening: "7710045231", tertulis: "771-004-5231", bank: "Bank Wiralaga" };
const SETORAN = { dari: "Gunadi Wirasena", jumlah: 15_000_000, waktu: "2026-09-08 11:40", berita: "DONASI PENDIDIKAN" };
const PENGURUS: [string, string][] = [
  ["Ketua", "Wahono Prabowo"],
  ["Sekretaris", "Indah Permatasari"],
  ["Bendahara", "Lilis Suryani"],
];
/** [pegawai, jabatan, pasangan|null, jumlah anak] */
const TUNJANGAN: [string, string, string | null, number][] = [
  ["Purnama Sidi", "Kepala Bidang Kesejahteraan Siswa", "Sri Wahyuni Purnama", 3],
  ["Hendro Susilo", "Kepala Seksi Beasiswa", "Ratna Dewi Anggraini", 2],
  ["Anita Rahman", "Verifikator Beasiswa", "Dedi Kurnia", 1],
  ["Yusuf Effendi", "Verifikator Beasiswa", "Lilis Suryani", 2],
  ["Tari Melinda", "Operator Data", null, 0],
];

interface Formulir {
  nama: string;
  nik: string;
  tanggal_lahir: string;
  sekolah: string;
  rekening: string;
  tanggal_daftar: string;
}

// ─────────────────────────── pemeriksaan terhadap seed ───────────────────────────

function openSeedDb(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(path.join(CHAPTER_DIR, "schema.sql"), "utf-8"));
  const seedDir = path.join(CHAPTER_DIR, "seed");
  for (const f of readdirSync(seedDir).sort()) db.exec(readFileSync(path.join(seedDir, f), "utf-8"));
  return db;
}

function bacaFakta(db: DatabaseSync): Formulir[] {
  const check = (cond: boolean, what: string) => {
    if (!cond) throw new Error(`Gambar bukti tidak cocok dengan seed: ${what}`);
  };
  const n = (sql: string, ...args: (string | number)[]) => (db.prepare(sql).get(...args) as { n: number }).n;
  check(n("SELECT count(*) AS n FROM pencairan") === MEMO.pencairan, "jumlah pencairan di memo");
  check(n("SELECT count(DISTINCT p.nik) AS n FROM pendaftar_beasiswa p JOIN penduduk w ON w.nik = p.nik WHERE p.status = 'diterima'") === MEMO.terkonfirmasi, "jumlah siswa terkonfirmasi di memo");
  const formulir = FORMULIR_NAMA.map((nama) => db.prepare("SELECT nama, nik, tanggal_lahir, sekolah, rekening, tanggal_daftar FROM pendaftar_beasiswa WHERE nama = ?").get(nama) as Formulir | undefined);
  check(formulir.every((f) => f !== undefined), "ketiga formulir ada");
  const fs = formulir as Formulir[];
  check(new Set(fs.map((f) => f.tanggal_lahir)).size === 1 && new Set(fs.map((f) => f.nik)).size === 3, "tanggal lahir sama, NIK beda");
  check(fs.every((f) => f.rekening.replace(/[\s.-]/g, "") === YAYASAN.rekening), "rekening ketiga formulir = rekening yayasan");
  const rek = db.prepare("SELECT atas_nama, bank FROM rekening WHERE no_rekening = ?").get(YAYASAN.rekening) as { atas_nama: string; bank: string };
  check(rek.atas_nama === YAYASAN.nama && rek.bank === YAYASAN.bank, "pemilik rekening yayasan");
  check(YAYASAN.tertulis.replace(/[\s.-]/g, "") === YAYASAN.rekening, "nomor tertulis di slip");
  const setor = db.prepare("SELECT m.jumlah, m.keterangan FROM mutasi_yayasan m JOIN rekening r ON r.no_rekening = m.rekening_lawan WHERE r.atas_nama = ? AND m.waktu = ?").get(SETORAN.dari, SETORAN.waktu) as { jumlah: number; keterangan: string } | undefined;
  check(setor?.jumlah === SETORAN.jumlah && setor.keterangan === SETORAN.berita, "setoran Gunadi di mutasi");
  for (const [, nama] of PENGURUS) {
    check(n("SELECT count(*) AS n FROM mutasi_yayasan m JOIN rekening r ON r.no_rekening = m.rekening_lawan WHERE r.atas_nama = ? AND m.keterangan = 'HONOR PENGURUS'", nama) === 4, `honor pengurus ${nama}`);
  }
  for (const [nama, jabatan, pasangan] of TUNJANGAN) {
    check(n("SELECT count(*) AS n FROM pegawai WHERE nama = ? AND jabatan = ?", nama, jabatan) === 1, `pegawai ${nama}`);
    if (pasangan) check(n("SELECT count(*) AS n FROM penduduk WHERE nama = ?", pasangan) === 1, `pasangan ${pasangan} di penduduk`);
  }
  check(n("SELECT count(*) AS n FROM pegawai") === TUNJANGAN.length, "daftar tunjangan memuat semua pegawai");
  return fs;
}

// ─────────────────────────── utilitas ───────────────────────────

const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const tanggalPanjang = (iso: string) => {
  const d = new Date(`${iso.slice(0, 10)}T00:00:00Z`);
  return `${d.getUTCDate()} ${BULAN[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};
const rupiah = (n: number) => `Rp${n.toLocaleString("id-ID")}`;
const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const MONO = "'Courier New', Courier, monospace";
const SANS = "'Segoe UI', Arial, sans-serif";
const HAND = "'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive";
const BAYANG = `<filter id="bayang" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#000" flood-opacity=".5"/>
    </filter>`;

// ─────────────────────────── 1 · memo Inspektorat ───────────────────────────

function memo(): string {
  const p = (y: number, t: string, opts = "") => `<text x="64" y="${y}" font-family="${SANS}" font-size="15" fill="#1d2330" ${opts}>${esc(t)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 720" role="img">
  <defs>${BAYANG}</defs>
  <rect width="560" height="720" rx="18" fill="#2b2f38"/>
  <g transform="rotate(-0.8 280 360)" filter="url(#bayang)">
    <rect x="34" y="34" width="492" height="648" fill="#fbfbf8"/>
    <text x="280" y="80" text-anchor="middle" font-family="${SANS}" font-size="13" letter-spacing="3" fill="#5d6472">INSPEKTORAT KOTA WIRALAGA</text>
    <text x="280" y="108" text-anchor="middle" font-family="${SANS}" font-size="20" font-weight="800" fill="#1d2330">MEMO TEMUAN AUDIT</text>
    <line x1="64" y1="126" x2="496" y2="126" stroke="#1d2330" stroke-width="2"/>
    ${p(160, `Tanggal: ${tanggalPanjang(MEMO.tanggal)}`)}
    ${p(184, "Perihal: Beasiswa Wiralaga Cerdas, tahap September", 'font-weight="700"')}
    <rect x="64" y="210" width="200" height="110" rx="6" fill="#eef1f5"/>
    <text x="164" y="262" text-anchor="middle" font-family="${MONO}" font-size="40" font-weight="700" fill="#1d2330">${MEMO.pencairan}</text>
    <text x="164" y="296" text-anchor="middle" font-family="${SANS}" font-size="13" fill="#5d6472">pencairan</text>
    <rect x="296" y="210" width="200" height="110" rx="6" fill="#eef1f5"/>
    <text x="396" y="262" text-anchor="middle" font-family="${MONO}" font-size="40" font-weight="700" fill="#1d2330">${MEMO.terkonfirmasi}</text>
    <text x="396" y="296" text-anchor="middle" font-family="${SANS}" font-size="13" fill="#5d6472">siswa dikonfirmasi sekolah</text>
    ${p(362, "Sekolah hanya mengenali siswa yang NIK-nya terdaftar")}
    ${p(384, "di data kependudukan. Selisih tidak dapat dijelaskan")}
    ${p(406, "oleh Seksi Beasiswa.")}
    ${p(446, "Mohon DID memeriksa apakah ada penerima yang")}
    ${p(468, "terdaftar lebih dari sekali dengan penulisan berbeda.")}
    <text x="64" y="560" font-family="${SANS}" font-size="13" fill="#5d6472">Auditor Utama,</text>
    <path d="M70 600 c12 -26 24 -4 32 -16 s12 -16 24 -2 s14 4 28 -12" fill="none" stroke="#26418f" stroke-width="2.2" stroke-linecap="round"/>
    <text x="64" y="636" font-family="${SANS}" font-size="14" font-weight="700" fill="#1d2330">Ratih Anggraini</text>
  </g>
  <g transform="rotate(-6 470 342)">
    <text x="440" y="350" font-family="${HAND}" font-size="28" fill="#c8372d">−7 ?</text>
  </g>
</svg>
`;
}

// ─────────────────────────── 2 · tiga formulir, satu wajah ───────────────────────────

function wajah(x: number, y: number): string {
  return `<g transform="translate(${x} ${y})">
      <rect width="84" height="108" fill="#c9302c"/>
      <path d="M8 108 C 10 80, 74 80, 76 108 Z" fill="#f2f2f2"/>
      <path d="M36 82 L42 96 L48 82 Z" fill="#2a3d6b"/>
      <ellipse cx="42" cy="52" rx="20" ry="25" fill="#c98f62"/>
      <path d="M22 46 C 22 22, 62 22, 62 46 C 58 34, 30 34, 22 46 Z" fill="#1c1a19"/>
      <ellipse cx="34" cy="53" rx="2.6" ry="2" fill="#1c1a19"/>
      <ellipse cx="50" cy="53" rx="2.6" ry="2" fill="#1c1a19"/>
      <path d="M36 66 q6 4 12 0" fill="none" stroke="#7a4a2e" stroke-width="2" stroke-linecap="round"/>
      <circle cx="56" cy="62" r="1.8" fill="#7a4a2e"/>
    </g>`;
}

function tigaFormulir(fs: Formulir[]): string {
  const forms = fs.map((f, i) => {
    const x = 28 + i * 252;
    const rot = [-2.5, 1.5, -1][i] ?? 0;
    const row = (y: number, label: string, value: string, size = 13) =>
      `<text x="${x + 16}" y="${y}" font-family="${SANS}" font-size="10" fill="#6b6457">${esc(label)}</text>
      <text x="${x + 16}" y="${y + 17}" font-family="${HAND}" font-size="${size}" fill="#1f4fa8">${esc(value)}</text>`;
    return `<g transform="rotate(${rot} ${x + 118} 260)" filter="url(#bayang)">
    <rect x="${x}" y="60" width="236" height="410" fill="#fbfaf4"/>
    <rect x="${x}" y="60" width="236" height="30" fill="#2f5f8f"/>
    <text x="${x + 12}" y="80" font-family="${SANS}" font-size="11" font-weight="700" fill="#ffffff">FORMULIR BEASISWA WIRALAGA CERDAS</text>
    ${wajah(x + 140, 102)}
    <rect x="${x + 140}" y="102" width="84" height="108" fill="none" stroke="#9c937f"/>
    <text x="${x + 16}" y="112" font-family="${SANS}" font-size="10" fill="#6b6457">Tgl daftar</text>
    <text x="${x + 16}" y="128" font-family="${MONO}" font-size="12" fill="#1d2330">${esc(f.tanggal_daftar)}</text>
    ${row(222, "Nama siswa", f.nama.trim(), 14)}
    ${row(262, "NIK", f.nik, 12)}
    ${row(302, "Tanggal lahir", f.tanggal_lahir)}
    ${row(342, "Sekolah", f.sekolah, 12)}
    ${row(382, "No. rekening penerima", f.rekening.trim(), 14)}
    <text x="${x + 16}" y="446" font-family="${SANS}" font-size="9.5" fill="#6b6457">Formulir ${i + 1} dari berkas Seksi Beasiswa</text>
  </g>`;
  }).join("\n  ");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520" role="img">
  <defs>${BAYANG}</defs>
  <rect width="800" height="520" rx="18" fill="#2b2f38"/>
  <text x="400" y="38" text-anchor="middle" font-family="${SANS}" font-size="13" font-weight="700" letter-spacing="2" fill="#a9b2c6">TIGA DARI 412 BERKAS PENERIMA · DIJAJARKAN GILANG</text>
  ${forms}
</svg>
`;
}

// ─────────────────────────── 3 · slip setoran Gunadi ───────────────────────────

function slipSetoran(): string {
  const [tgl, jam] = SETORAN.waktu.split(" ") as [string, string];
  const row = (y: number, label: string, value: string, bold = false) =>
    `<text x="70" y="${y}" font-family="${MONO}" font-size="14" fill="#5d6472">${esc(label)}</text>
    <text x="250" y="${y}" font-family="${MONO}" font-size="15" ${bold ? 'font-weight="700"' : ""} fill="#1d2330">${esc(value)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 600" role="img">
  <defs>${BAYANG}</defs>
  <rect width="560" height="600" rx="18" fill="#2b2f38"/>
  <g transform="rotate(2 280 300)" filter="url(#bayang)">
    <rect x="44" y="44" width="472" height="500" fill="#f7f7f2"/>
    <rect x="44" y="44" width="472" height="52" fill="#0f5c7a"/>
    <text x="70" y="78" font-family="${SANS}" font-size="20" font-weight="800" fill="#ffffff">${esc(YAYASAN.bank)}</text>
    <text x="490" y="78" text-anchor="end" font-family="${SANS}" font-size="12" fill="#cde8f3">BUKTI TRANSFER</text>
    ${row(140, "Tanggal", `${tgl.slice(8)}-${tgl.slice(5, 7)}-${tgl.slice(0, 4)} ${jam}`)}
    ${row(176, "Dari", SETORAN.dari)}
    <line x1="70" y1="200" x2="490" y2="200" stroke="#c9ccd3" stroke-dasharray="5 4"/>
    ${row(236, "Ke rekening", YAYASAN.tertulis, true)}
    ${row(272, "Atas nama", "YYS PELITA ILMU WRLG", true)}
    ${row(308, "Berita", SETORAN.berita)}
    <line x1="70" y1="332" x2="490" y2="332" stroke="#c9ccd3" stroke-dasharray="5 4"/>
    <text x="70" y="378" font-family="${MONO}" font-size="14" fill="#5d6472">Jumlah</text>
    <text x="490" y="380" text-anchor="end" font-family="${MONO}" font-size="26" font-weight="700" fill="#1d2330">${esc(rupiah(SETORAN.jumlah))}</text>
    <text x="70" y="430" font-family="${SANS}" font-size="12" fill="#5d6472">Transaksi berhasil. Simpan bukti ini.</text>
    <rect x="70" y="456" width="200" height="56" rx="4" fill="#fff6d6"/>
    <text x="80" y="480" font-family="${SANS}" font-size="11.5" fill="#6b5a1e">Disita dari map Gunadi</text>
    <text x="80" y="498" font-family="${SANS}" font-size="11.5" fill="#6b5a1e">Wirasena, 26 Oktober.</text>
  </g>
</svg>
`;
}

// ─────────────────────────── 4 · papan nama yayasan ───────────────────────────

function papanYayasan(): string {
  const rows = PENGURUS.map(([jab, nama], i) => `<text x="250" y="${300 + i * 40}" text-anchor="end" font-family="${SANS}" font-size="17" fill="#e8f0e6">${esc(jab)}</text>
    <text x="270" y="${300 + i * 40}" font-family="${SANS}" font-size="19" font-weight="700" fill="#ffffff">${esc(nama)}</text>`).join("\n    ");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520" role="img">
  <defs>
    <linearGradient id="tembok" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#8a8f99"/><stop offset="1" stop-color="#5e636d"/></linearGradient>
  </defs>
  <rect width="800" height="520" rx="18" fill="url(#tembok)"/>
  <rect x="0" y="440" width="800" height="80" rx="0" fill="#3d3f44"/>
  <rect x="560" y="150" width="200" height="290" fill="#2e3138"/>
  <rect x="575" y="165" width="170" height="260" fill="#46505e"/>
  <text x="660" y="300" text-anchor="middle" font-family="${SANS}" font-size="13" fill="#b9c2cf">RUKO TUTUP</text>
  <g>
    <rect x="70" y="90" width="460" height="330" rx="8" fill="#1f5a3a" stroke="#d9c27a" stroke-width="5"/>
    <text x="300" y="148" text-anchor="middle" font-family="${SANS}" font-size="15" letter-spacing="3" fill="#d9c27a">YAYASAN</text>
    <text x="300" y="186" text-anchor="middle" font-family="${SANS}" font-size="30" font-weight="900" fill="#ffffff">PELITA ILMU</text>
    <text x="300" y="214" text-anchor="middle" font-family="${SANS}" font-size="18" letter-spacing="4" fill="#ffffff">WIRALAGA</text>
    <line x1="120" y1="240" x2="480" y2="240" stroke="#d9c27a" stroke-width="2"/>
    <text x="300" y="266" text-anchor="middle" font-family="${SANS}" font-size="12" letter-spacing="2" fill="#d9c27a">PENGURUS</text>
    ${rows}
    <text x="300" y="404" text-anchor="middle" font-family="${SANS}" font-size="12" fill="#cfe3d4">Ruko Niaga Square Blok B-7 · Penyalur beasiswa pelajar</text>
  </g>
  <text x="70" y="478" font-family="${SANS}" font-size="13" fill="#dfe3ea">Dipotret Gilang. Kata tetangga ruko, kantor ini hampir tidak pernah buka.</text>
</svg>
`;
}

// ─────────────────────────── 5 · daftar tunjangan keluarga ───────────────────────────

function daftarTunjangan(): string {
  const top = 168;
  const rowH = 52;
  const rows = TUNJANGAN.map(([nama, jab, pasangan, anak], i) => {
    const y = top + i * rowH;
    return `${i % 2 === 0 ? `<rect x="50" y="${y}" width="700" height="${rowH}" fill="#f1ede2"/>` : ""}
    <text x="64" y="${y + 22}" font-family="${SANS}" font-size="15" font-weight="700" fill="#1d2330">${esc(nama)}</text>
    <text x="64" y="${y + 41}" font-family="${SANS}" font-size="11.5" fill="#5d6472">${esc(jab)}</text>
    <text x="350" y="${y + 31}" font-family="${SANS}" font-size="15" fill="#1d2330">${esc(pasangan ?? "—")}</text>
    <text x="640" y="${y + 31}" font-family="${MONO}" font-size="15" fill="#1d2330">${anak}</text>`;
  }).join("\n    ");
  const end = top + TUNJANGAN.length * rowH;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 ${end + 110}" role="img">
  <defs>${BAYANG}</defs>
  <rect width="800" height="${end + 110}" rx="18" fill="#2b2f38"/>
  <g transform="rotate(0.6 400 ${(end + 110) / 2})" filter="url(#bayang)">
    <rect x="30" y="30" width="740" height="${end + 40}" fill="#fbf8ef"/>
    <text x="50" y="72" font-family="${SANS}" font-size="13" letter-spacing="2" fill="#5d6472">DINAS PENDIDIKAN KOTA WIRALAGA · SUBBAGIAN KEPEGAWAIAN</text>
    <text x="50" y="102" font-family="${SANS}" font-size="20" font-weight="800" fill="#1d2330">Daftar Tunjangan Keluarga · Bidang Kesejahteraan Siswa</text>
    <text x="64" y="152" font-family="${SANS}" font-size="12" font-weight="700" letter-spacing="1.5" fill="#5d6472">PEGAWAI</text>
    <text x="350" y="152" font-family="${SANS}" font-size="12" font-weight="700" letter-spacing="1.5" fill="#5d6472">SUAMI / ISTRI</text>
    <text x="640" y="152" font-family="${SANS}" font-size="12" font-weight="700" letter-spacing="1.5" fill="#5d6472">ANAK</text>
    <line x1="50" y1="${top}" x2="750" y2="${top}" stroke="#1d2330" stroke-width="1.5"/>
    ${rows}
    <line x1="50" y1="${end}" x2="750" y2="${end}" stroke="#1d2330" stroke-width="1.5"/>
    <text x="50" y="${end + 28}" font-family="${SANS}" font-size="12" fill="#5d6472">Per Oktober 2026. Data keluarga tidak tersimpan di basis data beasiswa.</text>
  </g>
</svg>
`;
}

// ─────────────────────────── main ───────────────────────────

const db = openSeedDb();
const formulir = bacaFakta(db);
db.close();
mkdirSync(OUT_DIR, { recursive: true });
const files: [string, string][] = [
  ["memo-inspektorat.svg", memo()],
  ["tiga-formulir.svg", tigaFormulir(formulir)],
  ["slip-setoran-gunadi.svg", slipSetoran()],
  ["papan-yayasan.svg", papanYayasan()],
  ["daftar-tunjangan-keluarga.svg", daftarTunjangan()],
];
for (const [name, svg] of files) writeFileSync(path.join(OUT_DIR, name), svg);
console.log(`bukti s2ch06 — ${files.length} gambar ditulis ke ${path.relative(process.cwd(), OUT_DIR)}`);
