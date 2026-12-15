/**
 * Foto bukti Season 2 Bab 8 (bab mode bukti: Daftar Bukti).
 *
 * Gambar dibuat dari angka yang SAMA dengan database bab: skrip ini memuat
 * schema + seed ke database sementara dan memeriksa setiap fakta yang
 * tergambar. Bila seed berubah dan gambar tidak lagi cocok, skrip berhenti.
 *
 * Fakta yang SENGAJA hanya ada di foto (tidak ada di database):
 * - rencana umpan (nomor 7731, siapa yang tahu),
 * - alibi Nadia di ruang DID dan kartu K-0412 yang dipegang Gilang,
 * - formulir kehilangan kartu: K-0388 "sudah dinonaktifkan" oleh Bramantyo,
 * - gantungan kunci mobil merek Arunika di rekaman ATM,
 * - jadwal jaga malam (siapa yang wajar ada di gedung).
 *
 * Jalankan: npm run content:bukti:s2ch08
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const CHAPTER_DIR = path.resolve(import.meta.dirname, "..", "..", "content", "chapters", "s2-08-jebakan-untuk-tukang-hapus");
const OUT_DIR = path.join(CHAPTER_DIR, "bukti");

// ─────────────────────────── fakta yang tergambar ───────────────────────────

const UMPAN = { id: 7731, rekening: "7710045231", jumlah: "Rp10.000.000" };
const KARTU = { lama: "K-0388", baru: "K-0412" };
const ATM = { waktu: "2026-12-01 02:47", merekKunci: "ARUNIKA" };
const MALAM_JAGA = ["2026-11-16", "2026-11-17", "2026-11-18", "2026-11-27", "2026-11-28", "2026-11-29", "2026-11-30"];

function openSeedDb(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(path.join(CHAPTER_DIR, "schema.sql"), "utf-8"));
  const seedDir = path.join(CHAPTER_DIR, "seed");
  for (const f of readdirSync(seedDir).sort()) db.exec(readFileSync(path.join(seedDir, f), "utf-8"));
  return db;
}

function bacaFakta(db: DatabaseSync): [string, string, string][] {
  const check = (cond: boolean, what: string) => {
    if (!cond) throw new Error(`Gambar bukti tidak cocok dengan seed: ${what}`);
  };
  const get = <T>(sql: string, ...a: string[]) => db.prepare(sql).get(...a) as T | undefined;
  check(get<{ n: number }>("SELECT count(*) AS n FROM log_basis_data WHERE perintah LIKE ?", `%id = ${UMPAN.id}%`)?.n === 1, "umpan dihapus");
  const lama = get<{ nama: string; status: string }>("SELECT p.nama, k.status FROM kartu_akses k JOIN penduduk p ON p.nik = k.nik_pemegang WHERE k.no_kartu = ?", KARTU.lama);
  check(lama?.nama === "Nadia Pramesti" && lama.status === "aktif", "K-0388 milik Nadia, masih aktif");
  const baru = get<{ nama: string; terbit: string }>("SELECT p.nama, k.terbit FROM kartu_akses k JOIN penduduk p ON p.nik = k.nik_pemegang WHERE k.no_kartu = ?", KARTU.baru);
  check(baru?.nama === "Nadia Pramesti" && baru.terbit === "2026-07-03", "K-0412 terbit 3 Juli");
  check(get<{ n: number }>("SELECT count(*) AS n FROM atm_lobi WHERE waktu = ? AND no_rekening = ?", ATM.waktu, UMPAN.rekening)?.n === 1, "tarik tunai 02:47");
  check(get<{ n: number }>("SELECT count(*) AS n FROM kendaraan k JOIN penduduk p ON p.nik = k.nik_pemilik WHERE p.nama = 'Bramantyo Setiaji' AND upper(k.merek) = ?", ATM.merekKunci)?.n === 1, "mobil Bramantyo Arunika");
  check(get<{ n: number }>("SELECT count(*) AS n FROM pegawai_pdkw WHERE nama = 'Bramantyo Setiaji' AND jabatan LIKE '%Sistem Akses%'")?.n === 1, "Bramantyo pengelola sistem akses");
  const nama = (sql: string, tgl: string) => get<{ nama: string }>(sql, `${tgl} 21:00`, `${tgl} 23:59`)?.nama ?? "?";
  return MALAM_JAGA.map((tgl) => {
    const op = nama("SELECT p.nama FROM akses_gedung a JOIN kartu_akses k ON k.no_kartu = a.no_kartu JOIN penduduk p ON p.nik = k.nik_pemegang WHERE a.pintu = 'NOC' AND a.waktu BETWEEN ? AND ?", tgl);
    const sp = nama("SELECT p.nama FROM akses_gedung a JOIN kartu_akses k ON k.no_kartu = a.no_kartu JOIN penduduk p ON p.nik = k.nik_pemegang JOIN pegawai_pdkw g ON g.nik = p.nik WHERE g.jabatan = 'Satpam' AND a.waktu BETWEEN ? AND ?", tgl);
    check(op !== "?" && sp !== "?", `jadwal jaga ${tgl}`);
    return [tgl, op, sp];
  });
}

// ─────────────────────────── utilitas ───────────────────────────

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const MONO = "'Courier New', Courier, monospace";
const SANS = "'Segoe UI', Arial, sans-serif";
const HAND = "'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive";
const BAYANG = `<filter id="bayang" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="8" stdDeviation="10" flood-color="#000" flood-opacity=".5"/>
    </filter>`;
const HARI = ["Minggu", "Senin", "Selasa", "Rabu", "Kamis", "Jumat", "Sabtu"];
const hariTgl = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  return `${HARI[d.getUTCDay()]} ${d.getUTCDate()}/${d.getUTCMonth() + 1}`;
};

// ─────────────────────────── 1 · rencana umpan ───────────────────────────

function rencanaUmpan(): string {
  const t = (y: number, s: string, size = 17, color = "#1d2330") => `<text x="70" y="${y}" font-family="${HAND}" font-size="${size}" fill="${color}">${esc(s)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 580 700" role="img">
  <defs>${BAYANG}</defs>
  <rect width="580" height="700" rx="18" fill="#2b2f38"/>
  <g transform="rotate(-1.2 290 350)" filter="url(#bayang)">
    <rect x="40" y="40" width="500" height="620" fill="#fffbe8"/>
    ${Array.from({ length: 18 }, (_, i) => `<line x1="40" y1="${110 + i * 30}" x2="540" y2="${110 + i * 30}" stroke="#c9d8ef" stroke-width="1"/>`).join("\n    ")}
    <line x1="90" y1="40" x2="90" y2="660" stroke="#e9a3a3" stroke-width="2"/>
    <text x="290" y="88" text-anchor="middle" font-family="${HAND}" font-size="22" font-weight="700" fill="#b3261e">JEBAKAN · RAHASIA</text>
    ${t(134, `Umpan: temuan pemeriksaan no. ${UMPAN.id}`)}
    ${t(164, "(fiktif, dimasukkan DID Senin 30/11 16.00)")}
    ${t(214, "19.12 · Rudianto kirim pesan ke nomor \"Hapus\":")}
    ${t(244, `        minta no. ${UMPAN.id} dihilangkan`)}
    ${t(274, `19.30 · Rudianto transfer ${UMPAN.jumlah}`)}
    ${t(304, `        ke rek. yayasan ${UMPAN.rekening}`)}
    ${t(354, "Yang tahu HANYA: saya, Gilang, Rudianto.")}
    ${t(384, "Pusat Data TIDAK diberi tahu.")}
    ${t(414, "Termasuk Nadia.", 17, "#b3261e")}
    ${t(464, "Nadia diundang ke DID malam ini")}
    ${t(494, "(\"rapat persiapan audit\"). Jangan biarkan")}
    ${t(524, "ia sendirian. Kartunya dipegang Gilang.")}
    ${t(604, "— L.W.", 18)}
  </g>
</svg>
`;
}

// ─────────────────────────── 2 · catatan jaga DID ───────────────────────────

function catatanJaga(): string {
  const r = (y: number, w: string, s: string) => `<text x="70" y="${y}" font-family="${MONO}" font-size="15" fill="#1d2330">${w}</text>
    <text x="150" y="${y}" font-family="${SANS}" font-size="15" fill="#1d2330">${esc(s)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 580 640" role="img">
  <defs>${BAYANG}</defs>
  <rect width="580" height="640" rx="18" fill="#2b2f38"/>
  <g transform="rotate(0.9 290 320)" filter="url(#bayang)">
    <rect x="40" y="36" width="500" height="568" fill="#fbfbf8"/>
    <text x="290" y="78" text-anchor="middle" font-family="${SANS}" font-size="12" letter-spacing="2" fill="#5d6472">DIVISI INVESTIGASI DATA</text>
    <text x="290" y="104" text-anchor="middle" font-family="${SANS}" font-size="19" font-weight="800" fill="#1d2330">Catatan Jaga Malam</text>
    <text x="290" y="126" text-anchor="middle" font-family="${SANS}" font-size="13" fill="#5d6472">Senin 30 November → Selasa 1 Desember 2026</text>
    <line x1="70" y1="142" x2="510" y2="142" stroke="#1d2330" stroke-width="2"/>
    ${r(176, "21.30", "Nadia Pramesti tiba di ruang DID.")}
    ${r(204, "21.32", `Kartu akses Nadia (${KARTU.baru}) diserahkan ke Gilang.`)}
    ${r(232, "23.10", "Rapat persiapan audit. Hadir: Bu Laras,")}
    ${r(254, "", "Gilang, Nadia.")}
    ${r(288, "01.30", "Kopi. Semua di ruangan.")}
    ${r(322, "02.40", "Nadia tertidur di sofa ruang rapat.")}
    ${r(356, "04.15", `Nadia pulang. Kartu ${KARTU.baru} dikembalikan.`)}
    <rect x="70" y="390" width="440" height="66" rx="6" fill="#eef3fb" stroke="#9ab3d9"/>
    <text x="290" y="420" text-anchor="middle" font-family="${SANS}" font-size="15" font-weight="700" fill="#1d3b6b">Nadia tidak meninggalkan ruang DID</text>
    <text x="290" y="442" text-anchor="middle" font-family="${SANS}" font-size="14" fill="#1d3b6b">sepanjang malam. Pintu DID dikunci dari dalam.</text>
    <path d="M 84 520 q 18 -24 36 0 t 34 -4" fill="none" stroke="#1f4fbf" stroke-width="2"/>
    <text x="84" y="556" font-family="${SANS}" font-size="14" font-weight="700" fill="#1d2330">Gilang</text>
    <path d="M 330 520 q 18 -24 36 0 t 34 -4" fill="none" stroke="#1f4fbf" stroke-width="2"/>
    <text x="330" y="556" font-family="${SANS}" font-size="14" font-weight="700" fill="#1d2330">Laras Wibisono</text>
  </g>
</svg>
`;
}

// ─────────────────────────── 3 · formulir kehilangan kartu ───────────────────────────

function formulirKartu(): string {
  const r = (y: number, k: string, v: string, bold = false) => `<text x="70" y="${y}" font-family="${SANS}" font-size="14" fill="#5d6472">${esc(k)}</text>
    <text x="270" y="${y}" font-family="${MONO}" font-size="15" ${bold ? 'font-weight="700"' : ""} fill="#1d2330">${esc(v)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 580 680" role="img">
  <defs>${BAYANG}</defs>
  <rect width="580" height="680" rx="18" fill="#2b2f38"/>
  <g transform="rotate(-0.7 290 340)" filter="url(#bayang)">
    <rect x="40" y="36" width="500" height="608" fill="#f7f9fb"/>
    <rect x="40" y="36" width="500" height="64" fill="#24526b"/>
    <text x="70" y="64" font-family="${SANS}" font-size="13" letter-spacing="2" fill="#cfe3ee">PUSAT DATA KOTA WIRALAGA</text>
    <text x="70" y="88" font-family="${SANS}" font-size="18" font-weight="800" fill="#fff">Formulir Kehilangan Kartu Akses</text>
    ${r(140, "Tanggal lapor", "02-07-2026")}
    ${r(170, "Pemegang", "Nadia Pramesti")}
    ${r(200, "Jabatan", "Kasi Integritas Data")}
    ${r(240, "Kartu hilang", KARTU.lama, true)}
    ${r(270, "Kartu pengganti", `${KARTU.baru} (terbit 03-07-2026)`, true)}
    <text x="70" y="316" font-family="${SANS}" font-size="14" fill="#1d2330">Keterangan: hilang di area parkir gedung.</text>
    <line x1="70" y1="340" x2="510" y2="340" stroke="#c4ccd6"/>
    <text x="70" y="372" font-family="${SANS}" font-size="14" font-weight="700" fill="#1d2330">DIISI PENGELOLA SISTEM AKSES GEDUNG</text>
    <rect x="70" y="392" width="22" height="22" fill="#fff" stroke="#1d2330"/>
    <path d="M 74 402 l 6 7 l 12 -16" fill="none" stroke="#1f4fbf" stroke-width="3"/>
    <text x="104" y="409" font-family="${SANS}" font-size="15" fill="#1d2330">Kartu lama ${KARTU.lama} sudah dinonaktifkan</text>
    ${r(450, "Tanggal", "03-07-2026")}
    <path d="M 270 500 q 14 -26 30 -2 t 30 -6 t 34 8" fill="none" stroke="#1f4fbf" stroke-width="2"/>
    ${r(540, "Nama", "Bramantyo Setiaji", true)}
    ${r(566, "Jabatan", "Pengelola Sistem Akses")}
  </g>
</svg>
`;
}

// ─────────────────────────── 4 · CCTV ATM ───────────────────────────

function cctvAtm(): string {
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 760 560" role="img">
  <defs><filter id="abu"><feColorMatrix type="saturate" values="0.1"/></filter></defs>
  <rect width="760" height="560" rx="18" fill="#101214"/>
  <g filter="url(#abu)">
    <rect x="20" y="20" width="720" height="460" fill="#2e3438"/>
    <rect x="470" y="60" width="200" height="400" rx="6" fill="#4b5359"/>
    <rect x="495" y="95" width="150" height="100" fill="#6f8794"/>
    <rect x="515" y="235" width="110" height="60" fill="#3a4045"/>
    <rect x="520" y="320" width="100" height="10" fill="#1c1f22"/>
    <path d="M 210 480 L 230 250 Q 260 150 330 140 Q 400 150 420 250 L 440 480 Z" fill="#1b1d1f"/>
    <path d="M 270 210 Q 330 110 390 210 Q 380 250 330 255 Q 280 250 270 210 Z" fill="#141516"/>
    <ellipse cx="330" cy="222" rx="38" ry="30" fill="#0b0c0d"/>
    <path d="M 410 300 Q 470 300 505 310" fill="none" stroke="#1b1d1f" stroke-width="34" stroke-linecap="round"/>
    <circle cx="512" cy="312" r="18" fill="#3b3f43"/>
    <line x1="500" y1="326" x2="482" y2="380" stroke="#999" stroke-width="2"/>
    <rect x="462" y="378" width="40" height="54" rx="8" fill="#2a2c2f" stroke="#888"/>
    <text x="482" y="410" text-anchor="middle" font-family="${SANS}" font-size="8" font-weight="700" fill="#ddd">${ATM.merekKunci}</text>
  </g>
  <text x="36" y="50" font-family="${MONO}" font-size="16" fill="#f2f2f2">CAM-ATM-LOBI · PDKW</text>
  <text x="724" y="50" text-anchor="end" font-family="${MONO}" font-size="16" fill="#f2f2f2">${ATM.waktu.replace(/-/g, "/")}:13</text>
  <circle cx="44" cy="76" r="6" fill="#e33"/><text x="56" y="81" font-family="${MONO}" font-size="13" fill="#f2f2f2">REC</text>
  <rect x="440" y="360" width="90" height="90" fill="none" stroke="#f5c542" stroke-width="2" stroke-dasharray="6 4"/>
  <rect x="0" y="484" width="760" height="76" fill="#2c3038"/>
  <text x="40" y="514" font-family="${SANS}" font-size="14" fill="#e4e6ea">Tangkapan kamera ATM lobi. Wajah tertutup tudung jaket. Gilang memperbesar tangan kirinya:</text>
  <text x="40" y="538" font-family="${SANS}" font-size="14" fill="#e4e6ea">gantungan kunci mobil bertuliskan ${ATM.merekKunci}.</text>
</svg>
`;
}

// ─────────────────────────── 5 · jadwal jaga malam ───────────────────────────

function jadwalJaga(rows: [string, string, string][]): string {
  const body = rows
    .map(([tgl, op, sp], i) => {
      const y = 182 + i * 40;
      return `<rect x="60" y="${y - 26}" width="460" height="38" fill="${i % 2 ? "#ffffff" : "#f1f4f8"}"/>
    <text x="76" y="${y}" font-family="${MONO}" font-size="15" fill="#1d2330">${esc(hariTgl(tgl))}</text>
    <text x="230" y="${y}" font-family="${SANS}" font-size="15" fill="#1d2330">${esc(op)}</text>
    <text x="390" y="${y}" font-family="${SANS}" font-size="15" fill="#1d2330">${esc(sp)}</text>`;
    })
    .join("\n    ");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 580 560" role="img">
  <defs>${BAYANG}</defs>
  <rect width="580" height="560" rx="18" fill="#2b2f38"/>
  <g transform="rotate(0.5 290 280)" filter="url(#bayang)">
    <rect x="40" y="36" width="500" height="${170 + rows.length * 40}" fill="#fbfbf8"/>
    <text x="290" y="76" text-anchor="middle" font-family="${SANS}" font-size="12" letter-spacing="2" fill="#5d6472">PUSAT DATA KOTA WIRALAGA</text>
    <text x="290" y="102" text-anchor="middle" font-family="${SANS}" font-size="18" font-weight="800" fill="#1d2330">Jadwal Jaga Malam (21.30–06.30)</text>
    <text x="76" y="142" font-family="${SANS}" font-size="11" font-weight="700" fill="#5d6472">MALAM</text>
    <text x="230" y="142" font-family="${SANS}" font-size="11" font-weight="700" fill="#5d6472">OPERATOR NOC</text>
    <text x="390" y="142" font-family="${SANS}" font-size="11" font-weight="700" fill="#5d6472">SATPAM</text>
    ${body}
    <text x="70" y="${190 + rows.length * 40}" font-family="${SANS}" font-size="12" fill="#5d6472">Pemeliharaan basis data malam: DIBEKUKAN sejak 5 Oktober.</text>
  </g>
</svg>
`;
}

// ─────────────────────────── tulis ───────────────────────────

const db = openSeedDb();
const jadwal = bacaFakta(db);
const files: [string, string][] = [
  ["rencana-umpan.svg", rencanaUmpan()],
  ["catatan-jaga-did.svg", catatanJaga()],
  ["formulir-kehilangan-kartu.svg", formulirKartu()],
  ["cctv-atm-lobi.svg", cctvAtm()],
  ["jadwal-jaga-malam.svg", jadwalJaga(jadwal)],
];
mkdirSync(OUT_DIR, { recursive: true });
for (const [name, svg] of files) writeFileSync(path.join(OUT_DIR, name), svg);
console.log(`bukti s2ch08 — ${files.length} gambar ditulis ke ${path.relative(process.cwd(), OUT_DIR)}`);
