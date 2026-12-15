#!/usr/bin/env -S npx tsx
/**
 * Generator data seed Season 2 · Bab 1 — "Kamera Tidak Pernah Lupa"
 * (docs/04-season-2.md §6.1). Bab mode bukti tingkat pemula: pemain hanya membaca.
 *
 * Deterministik (mulberry32, seed tetap). Hasil ditulis ke
 * content/chapters/s2-01-kamera-tidak-pernah-lupa/seed/*.sql dan DI-COMMIT.
 *
 * Pemakaian: `npm run content:seed:s2ch01` lalu `npm run content:build`.
 *
 * Rantai bukti (data tertanam):
 * - Jumat 25 September 2026 06:52:14 kamera SMG-02 (Simpang Melati, depan
 *   SD Negeri 3) memotret SUV hitam menerobos lampu merah. Rekaman itu
 *   bernomor 4471 dan DIHAPUS: nomor 4470 dan 4472 ada, 4471 tidak.
 * - Plat di foto hanya terbaca "WL 17?8 R?" → LIKE 'WL 17_8 R_' = 6 kendaraan,
 *   hanya 2 yang SUV hitam: milik Ronald Siswoyo dan Benny Halim.
 * - Rekaman 4472 (06:55:40) memotret mobil Benny di Bundaran Pelabuhan Lama,
 *   tiga menit kemudian dan jauh dari Simpang Melati: Benny tidak mungkin di sana.
 * - Stiker "Paguyuban Warga Kembang Arum" (hanya di foto): Ronald tinggal di
 *   Kembang Arum, Benny di Pelabuhan Lama.
 *
 * Semua nama, NIK, plat, dan merek FIKTIF.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const OUT_DIR = path.resolve(import.meta.dirname, "..", "..", "content", "chapters", "s2-01-kamera-tidak-pernah-lupa", "seed");
const SEED = 20260929;

// ─────────────────────────── PRNG & util ───────────────────────────

function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rand = mulberry32(SEED);
const randInt = (min: number, max: number): number => min + Math.floor(rand() * (max - min + 1));
function pick<T>(arr: readonly T[]): T {
  const v = arr[Math.floor(rand() * arr.length)];
  if (v === undefined) throw new Error("pick dari array kosong");
  return v;
}
function weighted<T>(items: readonly (readonly [T, number])[]): T {
  const total = items.reduce((s, [, w]) => s + w, 0);
  let r = rand() * total;
  for (const [v, w] of items) {
    r -= w;
    if (r < 0) return v;
  }
  const last = items[items.length - 1];
  if (!last) throw new Error("weighted dari array kosong");
  return last[0];
}

const pad = (n: number, w = 2): string => String(n).padStart(w, "0");
/** Menit sejak tengah malam → 'HH:MM'. */
const hm = (min: number): string => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;

type SqlValue = string | number | null;
function sqlLiteral(v: SqlValue): string {
  if (v === null) return "NULL";
  if (typeof v === "number") return String(v);
  return `'${v.replace(/'/g, "''")}'`;
}
function insertSql(table: string, columns: string[], rows: SqlValue[][], header: string): string {
  const out: string[] = [header];
  const CHUNK = 400;
  for (let i = 0; i < rows.length; i += CHUNK) {
    const chunk = rows.slice(i, i + CHUNK);
    out.push(`INSERT INTO ${table} (${columns.join(", ")}) VALUES`);
    out.push(chunk.map((r) => `  (${r.map(sqlLiteral).join(", ")})`).join(",\n") + ";");
  }
  return out.join("\n") + "\n";
}


// ─────────────────────────── penduduk ───────────────────────────

const KELURAHAN: readonly (readonly [string, number])[] = [
  ["Tirtamaya", 7],
  ["Banyu Asri", 7],
  ["Sendang Mulyo", 7],
  ["Kali Jernih", 8],
  ["Sekar Melati", 2],
  ["Kembang Arum", 2],
  ["Niagaraya", 4],
  ["Candrawati", 3],
  ["Gerbang Timur", 5],
  ["Pelabuhan Lama", 6],
];
const JALAN = [
  "Jl. Kenanga", "Jl. Melati", "Jl. Tirta Kencana", "Jl. Sendang", "Jl. Banyu Urip", "Jl. Mawar",
  "Jl. Kali Jernih", "Jl. Pahlawan", "Jl. Merdeka", "Jl. Cempaka", "Jl. Anggrek", "Jl. Nangka",
  "Jl. Sawo", "Jl. Delima", "Jl. Pelabuhan", "Jl. Niaga Raya", "Jl. Gerbang Timur", "Jl. Seroja",
];

const NAMA_L = [
  "Adi", "Agung", "Ahmad", "Andi", "Arif", "Bambang", "Budi", "Dedi", "Dimas", "Eko", "Hadi", "Hari",
  "Imam", "Joko", "Kevin", "Lukman", "Made", "Nyoman", "Oki", "Putu", "Rizky", "Rudi", "Sigit", "Slamet",
  "Taufik", "Wahyu", "Yoga", "Yusuf", "Zainal", "Iwan", "Hendro", "Gede", "Ketut", "Yohanes", "Stefanus",
  "Marthen", "Rahmat", "Anton", "Irfan", "Dodi",
];
const NAMA_P = [
  "Ani", "Ayu", "Citra", "Dian", "Eka", "Fitri", "Gita", "Indah", "Intan", "Kartika", "Lia", "Maya",
  "Mega", "Novi", "Nur", "Putri", "Rina", "Sari", "Tika", "Umi", "Vina", "Wati", "Yuni", "Ika", "Desi",
  "Melati", "Nanik", "Sumiati", "Suryani", "Tuti", "Yohana", "Maria", "Ningsih", "Lusi", "Hesti",
];
const MARGA = [
  "Santoso", "Wijaya", "Saputra", "Hidayat", "Pratama", "Kusuma", "Setiawan", "Nugraha", "Siregar",
  "Nasution", "Harahap", "Simanjuntak", "Wibowo", "Gunawan", "Halim", "Lubis", "Rahman", "Hakim",
  "Ramadhan", "Utomo", "Susanto", "Hartono", "Purnomo", "Suryadi", "Manurung", "Sinaga", "Tambunan",
  "Mahendra", "Permana", "Sitompul", "Situmorang", "Pangestu", "Wardhana", "Prasetya", "Hasibuan",
];
const PEKERJAAN = [
  "Karyawan swasta", "Wiraswasta", "Guru", "Pedagang", "Ibu rumah tangga", "Pensiunan", "Buruh",
  "Mahasiswa", "Pegawai negeri", "Sopir", "Perawat", "Petani", "Nelayan", "Penjahit",
];

function kecOf(kel: string): number {
  return KELURAHAN.find(([k]) => k === kel)?.[1] ?? 7;
}
/** NIK fiktif 16 digit: 99 | 71 | kecamatan | DDMMYY (perempuan: DD+40) | urut 4 digit. */
function makeNik(kec: number, lahir: string, jk: "L" | "P", seq: number): string {
  const [y, m, d] = lahir.split("-").map(Number) as [number, number, number];
  const dd = jk === "P" ? d + 40 : d;
  return `9971${pad(kec)}${pad(dd)}${pad(m)}${pad(y % 100)}${pad(seq, 4)}`;
}

interface Warga {
  nik: string;
  nama: string;
  jk: "L" | "P";
  lahir: string;
  pekerjaan: string;
  alamat: string;
  kelurahan: string;
}

const usedNik = new Set<string>();
const usedNama = new Set<string>();
const penduduk: Warga[] = [];

function newWarga(nama: string, jk: "L" | "P", lahir: string, pekerjaan: string, alamat: string, kel: string): Warga {
  if (usedNama.has(nama)) throw new Error(`Nama ganda: ${nama}`);
  usedNama.add(nama);
  let nik = makeNik(kecOf(kel), lahir, jk, randInt(1, 9999));
  while (usedNik.has(nik)) nik = makeNik(kecOf(kel), lahir, jk, randInt(1, 9999));
  usedNik.add(nik);
  const w: Warga = { nik, nama, jk, lahir, pekerjaan, alamat, kelurahan: kel };
  penduduk.push(w);
  return w;
}

function randomLahir(minYear: number, maxYear: number): string {
  return `${randInt(minYear, maxYear)}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))}`;
}

/** Nama latar yang tidak pernah sama dengan tokoh tertanam (dicek `usedNama`). */
function newLatar(): Warga {
  for (;;) {
    const jk = rand() < 0.5 ? "L" : "P";
    const nama = `${pick(jk === "L" ? NAMA_L : NAMA_P)} ${pick(MARGA)}`;
    if (usedNama.has(nama)) continue;
    const kel = pick(KELURAHAN)[0];
    return newWarga(nama, jk, randomLahir(1950, 2005), pick(PEKERJAAN), `${pick(JALAN)} No. ${randInt(1, 120)}`, kel);
  }
}
// ─────────────────────────── tokoh ───────────────────────────

const PELAKU = newWarga("Ronald Siswoyo", "L", "1979-06-18", "Wiraswasta", "Jl. Seroja No. 14", "Kembang Arum");
const BENNY = newWarga("Benny Halim", "L", "1983-02-09", "Karyawan swasta", "Jl. Pelabuhan No. 52", "Pelabuhan Lama");
newWarga("Wawan Setiadi", "L", "1986-11-03", "Pegawai negeri", "Jl. Cempaka No. 40", "Candrawati");
newWarga("Sri Rahayu", "P", "1972-04-21", "Guru", "Jl. Melati No. 9", "Sekar Melati");
for (let i = 0; i < 150; i++) newLatar();
const latar = penduduk.filter((w) => w !== PELAKU && w !== BENNY);

// ─────────────────────────── kendaraan ───────────────────────────

type Jenis = "Sedan" | "SUV" | "Minibus" | "Pikap" | "Sepeda motor";
interface Kendaraan {
  plat: string;
  merek: string;
  jenis: Jenis;
  warna: string;
  tahun: number;
  pemilik: Warga;
}
const MEREK_MOBIL = ["Kalingga", "Arunika", "Saka", "Bimasena", "Nayaka", "Lintas"];
const MEREK_MOTOR = ["Saka", "Garuda Motor", "Kelana", "Lintas"];
const WARNA = ["Hitam", "Putih", "Silver", "Abu-abu", "Merah", "Biru"];
const PLAT_PELAKU = "WL 1798 RK";
const PLAT_BENNY = "WL 1758 RA";
const POLA = /^WL 17\d8 R[A-Z]$/;

const kendaraan: Kendaraan[] = [];
const usedPlat = new Set<string>();
function addKendaraan(k: Kendaraan): Kendaraan {
  if (usedPlat.has(k.plat)) throw new Error(`Plat ganda: ${k.plat}`);
  usedPlat.add(k.plat);
  kendaraan.push(k);
  return k;
}
addKendaraan({ plat: PLAT_PELAKU, merek: "Kalingga", jenis: "SUV", warna: "Hitam", tahun: 2021, pemilik: PELAKU });
addKendaraan({ plat: PLAT_BENNY, merek: "Kalingga", jenis: "SUV", warna: "Hitam", tahun: 2019, pemilik: BENNY });
// Plat lain yang juga cocok dengan "WL 17?8 R?" tapi bukan SUV hitam.
const MIRIP: [string, string, Jenis, string][] = [
  ["WL 1728 RD", "Arunika", "SUV", "Putih"],
  ["WL 1708 RS", "Nayaka", "Sedan", "Hitam"],
  ["WL 1788 RT", "Bimasena", "Minibus", "Hitam"],
  ["WL 1768 RB", "Garuda Motor", "Sepeda motor", "Hitam"],
];
for (const [plat, merek, jenis, warna] of MIRIP) addKendaraan({ plat, merek, jenis, warna, tahun: randInt(2012, 2024), pemilik: pick(latar) });

const HURUF = "ABCDEFGHJKLMNPRSTUVWXYZ";
while (kendaraan.length < 240) {
  const plat = `WL ${randInt(1000, 9999)} ${HURUF[randInt(0, HURUF.length - 1)]}${HURUF[randInt(0, HURUF.length - 1)]}`;
  if (usedPlat.has(plat) || POLA.test(plat)) continue;
  const jenis = weighted<Jenis>([["Sepeda motor", 40], ["Minibus", 20], ["Sedan", 15], ["SUV", 15], ["Pikap", 10]]);
  addKendaraan({ plat, merek: pick(jenis === "Sepeda motor" ? MEREK_MOTOR : MEREK_MOBIL), jenis, warna: pick(WARNA), tahun: randInt(2008, 2025), pemilik: pick(latar) });
}

// ─────────────────────────── pelanggaran ETLE ───────────────────────────

const KAMERA: [string, string][] = [
  ["SMG-02", "Simpang Melati (depan SD Negeri 3)"],
  ["PLB-01", "Bundaran Pelabuhan Lama"],
  ["NGR-03", "Jl. Niaga Raya"],
  ["GTM-01", "Gerbang Timur"],
  ["KJR-02", "Jembatan Kali Jernih"],
];
const PELANGGARAN_MOBIL = ["Menerobos lampu merah", "Melebihi batas kecepatan", "Melanggar marka", "Tidak memakai sabuk pengaman"];
const PELANGGARAN_MOTOR = ["Menerobos lampu merah", "Pengendara tanpa helm", "Melawan arus", "Melanggar marka"];

interface Rekaman {
  waktu: string;
  kamera: [string, string];
  k: Kendaraan;
  pelanggaran: string;
  dihapus?: boolean;
}
const kam = (kode: string): [string, string] => KAMERA.find(([k]) => k === kode) ?? KAMERA[0]!;
const umum = kendaraan.filter((k) => k.pemilik !== PELAKU && k.pemilik !== BENNY);
const detik = (min: number) => `${hm(min)}:${pad(randInt(0, 59))}`;

const rekaman: Rekaman[] = [];
for (let hari = 20; hari <= 28; hari++) {
  const n = randInt(24, 34);
  for (let i = 0; i < n; i++) {
    const min = randInt(5 * 60 + 30, 21 * 60);
    // Kosongkan 06.45–07.00 pada 25 September: diisi rekaman tertanam di bawah.
    if (hari === 25 && min >= 6 * 60 + 45 && min < 7 * 60) continue;
    const k = pick(umum);
    rekaman.push({
      waktu: `2026-09-${pad(hari)} ${detik(min)}`,
      kamera: pick(KAMERA),
      k,
      pelanggaran: pick(k.jenis === "Sepeda motor" ? PELANGGARAN_MOTOR : PELANGGARAN_MOBIL),
    });
  }
}
const mobilUmum = umum.filter((k) => k.jenis !== "Sepeda motor" && !POLA.test(k.plat));
rekaman.push({ waktu: "2026-09-25 06:49:03", kamera: kam("SMG-02"), k: pick(mobilUmum), pelanggaran: "Melebihi batas kecepatan" });
rekaman.push({ waktu: "2026-09-25 06:52:14", kamera: kam("SMG-02"), k: kendaraan[0]!, pelanggaran: "Menerobos lampu merah", dihapus: true });
rekaman.push({ waktu: "2026-09-25 06:55:40", kamera: kam("PLB-01"), k: kendaraan[1]!, pelanggaran: "Melanggar marka" });
rekaman.push({ waktu: "2026-09-25 07:03:27", kamera: kam("SMG-02"), k: pick(mobilUmum), pelanggaran: "Melanggar marka" });
rekaman.sort((a, b) => a.waktu.localeCompare(b.waktu));

const ID_HAPUS = 4471;
const idxHapus = rekaman.findIndex((r) => r.dihapus);
const ID_AWAL = ID_HAPUS - idxHapus;
const etle = rekaman
  .map((r, i) => {
    const tgl = Number(r.waktu.slice(8, 10));
    const status = tgl <= 23 ? (rand() < 0.6 ? "dibayar" : "terkonfirmasi") : rand() < 0.5 ? "terkonfirmasi" : "menunggu konfirmasi";
    return { ...r, id: ID_AWAL + i, status };
  })
  .filter((r) => !r.dihapus);

// ─────────────────────────── pemeriksaan rantai bukti ───────────────────────────

function cek(cond: boolean, what: string): void {
  if (!cond) throw new Error(`Rantai bukti s2ch01 rusak: ${what}`);
}
const cocok = kendaraan.filter((k) => POLA.test(k.plat));
cek(cocok.length === 6, "6 plat cocok dengan WL 17?8 R?");
const suvHitam = cocok.filter((k) => k.jenis === "SUV" && k.warna === "Hitam");
cek(suvHitam.length === 2 && suvHitam.some((k) => k.pemilik === PELAKU) && suvHitam.some((k) => k.pemilik === BENNY), "dua SUV hitam: Ronald dan Benny");
cek(suvHitam.filter((k) => k.pemilik.kelurahan === "Kembang Arum").length === 1, "hanya satu SUV hitam milik warga Kembang Arum");
cek(!etle.some((r) => r.id === ID_HAPUS), "rekaman 4471 tidak ada");
cek(etle.some((r) => r.id === ID_HAPUS - 1 && r.kamera[0] === "SMG-02"), "rekaman 4470 di SMG-02");
const r4472 = etle.find((r) => r.id === ID_HAPUS + 1);
cek(r4472?.k.plat === PLAT_BENNY && r4472.kamera[0] === "PLB-01" && r4472.waktu === "2026-09-25 06:55:40", "rekaman 4472 = mobil Benny di Pelabuhan Lama");
cek(!etle.some((r) => r.k.plat === PLAT_PELAKU), "mobil Ronald tidak punya rekaman tersisa");
cek(etle.filter((r) => r.k.plat === PLAT_BENNY).length === 1, "mobil Benny hanya sekali terekam");
cek(new Set(etle.map((r) => r.waktu)).size === etle.length, "waktu rekaman unik");

// ─────────────────────────── tulis berkas ───────────────────────────

const HEADER = "-- Dihasilkan oleh scripts/seed/s2ch01.ts (npm run content:seed:s2ch01). Jangan diedit manual.";
const files: [string, string][] = [
  ["01_penduduk.sql", insertSql("penduduk", ["nik", "nama", "jenis_kelamin", "tanggal_lahir", "pekerjaan", "alamat", "kelurahan"], [...penduduk].sort((a, b) => a.nik.localeCompare(b.nik)).map((w) => [w.nik, w.nama, w.jk, w.lahir, w.pekerjaan, w.alamat, w.kelurahan]), HEADER)],
  ["02_kendaraan.sql", insertSql("kendaraan", ["plat", "merek", "jenis", "warna", "tahun", "nik_pemilik"], [...kendaraan].sort((a, b) => a.plat.localeCompare(b.plat)).map((k) => [k.plat, k.merek, k.jenis, k.warna, k.tahun, k.pemilik.nik]), HEADER)],
  ["03_pelanggaran_etle.sql", insertSql("pelanggaran_etle", ["id", "waktu", "kamera", "lokasi", "plat", "pelanggaran", "status"], etle.map((r) => [r.id, r.waktu, r.kamera[0], r.kamera[1], r.k.plat, r.pelanggaran, r.status]), HEADER)],
];
mkdirSync(OUT_DIR, { recursive: true });
for (const [name, sql] of files) writeFileSync(path.join(OUT_DIR, name), sql);

console.log("seed s2ch01 — selesai:");
console.log(`  penduduk          ${penduduk.length}`);
console.log(`  kendaraan         ${kendaraan.length}`);
console.log(`  pelanggaran_etle  ${etle.length} (id ${etle[0]?.id}–${etle[etle.length - 1]?.id}, 4471 dihapus)`);
