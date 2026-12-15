#!/usr/bin/env -S npx tsx
/**
 * Generator data seed Season 2 · Bab 2 — "Meteran yang Berjalan Mundur"
 * (docs/04-season-2.md §6.2). Bab mode bukti tingkat pemula: pemain hanya membaca.
 *
 * Deterministik (mulberry32, seed tetap). Hasil ditulis ke
 * content/chapters/s2-02-meteran-yang-berjalan-mundur/seed/*.sql dan DI-COMMIT.
 *
 * Pemakaian: `npm run content:seed:s2ch02` lalu `npm run content:build`.
 *
 * Rantai bukti (data tertanam):
 * - Juli–September 2026 petugas PC-04 (Joko Pramono) mencatat kode 'T'
 *   (taksiran, "meter tidak terbaca") dengan pemakaian sangat kecil untuk
 *   pelanggan NIAGA di wilayahnya. Foto meteran (hanya di foto) menunjukkan
 *   meternya jelas terbaca dan angkanya jauh di atas angka tagihan.
 * - Pengecoh: PC-02 (Heru Kristanto) punya kode 'T' TERBANYAK, karena meteran
 *   di Kali Jernih terendam banjir Agustus–September (disetujui, hanya di
 *   memo). Taksirannya wajar (rata-rata bulan sebelumnya) dan untuk rumah tangga.
 * - Kode 'T' untuk pelanggan niaga: PC-04 jauh di atas petugas lain.
 *
 * Semua nama, NIK, dan nomor pelanggan FIKTIF.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const OUT_DIR = path.resolve(import.meta.dirname, "..", "..", "content", "chapters", "s2-02-meteran-yang-berjalan-mundur", "seed");
const SEED = 20261001;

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
// ─────────────────────────── petugas ───────────────────────────

interface Petugas {
  kode: string;
  warga: Warga;
  wilayah: string[];
}
const PETUGAS: Petugas[] = [
  { kode: "PC-01", warga: newWarga("Siti Aminah", "P", "1984-03-11", "Pegawai BUMD", "Jl. Tirta Kencana No. 8", "Tirtamaya"), wilayah: ["Tirtamaya", "Banyu Asri"] },
  { kode: "PC-02", warga: newWarga("Heru Kristanto", "L", "1979-08-25", "Pegawai BUMD", "Jl. Kali Jernih No. 61", "Kali Jernih"), wilayah: ["Kali Jernih", "Sendang Mulyo"] },
  { kode: "PC-03", warga: newWarga("Rini Astuti", "P", "1990-12-02", "Pegawai BUMD", "Jl. Mawar No. 17", "Sekar Melati"), wilayah: ["Sekar Melati", "Kembang Arum"] },
  { kode: "PC-04", warga: newWarga("Joko Pramono", "L", "1981-05-30", "Pegawai BUMD", "Jl. Nangka No. 33", "Candrawati"), wilayah: ["Niagaraya", "Candrawati"] },
  { kode: "PC-05", warga: newWarga("Bayu Firmansyah", "L", "1993-07-14", "Pegawai BUMD", "Jl. Gerbang Timur No. 5", "Gerbang Timur"), wilayah: ["Gerbang Timur"] },
  { kode: "PC-06", warga: newWarga("Lestari Handayani", "P", "1987-01-19", "Pegawai BUMD", "Jl. Pelabuhan No. 90", "Pelabuhan Lama"), wilayah: ["Pelabuhan Lama"] },
];
const PELAKU = PETUGAS[3]!;
const BANJIR = PETUGAS[1]!;
const petugasDi = (kel: string): Petugas => PETUGAS.find((p) => p.wilayah.includes(kel)) ?? PETUGAS[0]!;
for (let i = 0; i < 130; i++) newLatar();

// ─────────────────────────── pelanggan ───────────────────────────

type JenisPel = "rumah tangga" | "niaga";
interface Pelanggan {
  no: string;
  nama: string;
  jenis: JenisPel;
  alamat: string;
  kel: string;
  dasar: number; // pemakaian sebenarnya per bulan (m³)
  awal: number; // angka meter akhir April
}
const USAHA = ["RM", "Warung Makan", "Laundry", "Toko Roti", "Bengkel Cuci", "Kedai Kopi", "Salon", "Hotel Melati", "Depot Air", "Katering"];
const NAMA_USAHA = ["Sari Rasa", "Kilat Bersih", "Mekar Jaya", "Sumber Rejeki", "Barokah", "Sinar Pagi", "Lestari", "Makmur", "Citra Rasa", "Sentosa", "Bunga Tanjung", "Harapan", "Pelangi", "Mutiara", "Wijaya Kusuma"];
const KEL_PEL: readonly (readonly [string, number])[] = [
  ["Tirtamaya", 3], ["Banyu Asri", 2], ["Kali Jernih", 8], ["Sendang Mulyo", 2], ["Sekar Melati", 2],
  ["Kembang Arum", 2], ["Niagaraya", 4], ["Candrawati", 3], ["Gerbang Timur", 3], ["Pelabuhan Lama", 3],
];
const pelanggan: Pelanggan[] = [];
const usedUsaha = new Set<string>();
function addPelanggan(nama: string, jenis: JenisPel, kel: string, dasar: number): Pelanggan {
  const p: Pelanggan = { no: "", nama, jenis, alamat: `${pick(JALAN)} No. ${randInt(1, 140)}`, kel, dasar, awal: randInt(800, jenis === "niaga" ? 6000 : 3000) };
  pelanggan.push(p);
  return p;
}
function namaUsaha(): string {
  for (;;) {
    const n = `${pick(USAHA)} ${pick(NAMA_USAHA)}`;
    if (!usedUsaha.has(n)) {
      usedUsaha.add(n);
      return n;
    }
  }
}
usedUsaha.add("RM Dapur Sari Rasa");
usedUsaha.add("Laundry Kilat Bersih");
const RM = addPelanggan("RM Dapur Sari Rasa", "niaga", "Niagaraya", 190);
const LAUNDRY = addPelanggan("Laundry Kilat Bersih", "niaga", "Candrawati", 160);
const warga = penduduk.filter((w) => !PETUGAS.some((p) => p.warga === w));
for (const w of warga) addPelanggan(w.nama, "rumah tangga", w.kelurahan, randInt(12, 34));
while (pelanggan.length < 220) {
  const kel = weighted(KEL_PEL);
  const niaga = rand() < (kel === "Niagaraya" || kel === "Candrawati" ? 0.6 : 0.25);
  addPelanggan(niaga ? namaUsaha() : `Rumah ${pick(MARGA)}`, niaga ? "niaga" : "rumah tangga", kel, niaga ? randInt(60, 220) : randInt(12, 34));
}
// Nomor pelanggan acak tapi tetap (RM dan laundry tidak di urutan teratas).
const nomor = pelanggan.map((_, i) => i).sort(() => rand() - 0.5);
pelanggan.forEach((p, i) => (p.no = `P-${pad(nomor[i]! + 101, 4)}`));

// ─────────────────────────── catat meter ───────────────────────────

const BULAN = ["2026-05", "2026-06", "2026-07", "2026-08", "2026-09"];
const FRAUD_BULAN = new Set(["2026-07", "2026-08", "2026-09"]);
const BANJIR_BULAN = new Set(["2026-08", "2026-09"]);
const niagaPelaku = pelanggan.filter((p) => p.jenis === "niaga" && PELAKU.wilayah.includes(p.kel));
const korban = new Set<Pelanggan>([RM, LAUNDRY, ...niagaPelaku.filter((p) => p !== RM && p !== LAUNDRY).slice(0, 11)]);

interface Catat {
  p: Pelanggan;
  bulan: string;
  angka: number;
  pakai: number;
  kode: "N" | "T" | "K";
  petugas: Petugas;
}
const catat: Catat[] = [];
const angkaAsli = new Map<Pelanggan, number>();
for (const p of pelanggan) {
  let tercatat = p.awal;
  let asli = p.awal;
  const riwayat: number[] = [];
  for (const bulan of BULAN) {
    const pakaiAsli = Math.max(0, p.dasar + randInt(-Math.ceil(p.dasar * 0.12), Math.ceil(p.dasar * 0.12)));
    asli += pakaiAsli;
    const rata = riwayat.length ? Math.round(riwayat.reduce((s, v) => s + v, 0) / riwayat.length) : p.dasar;
    let kode: Catat["kode"] = "N";
    let pakai = asli - tercatat;
    if (korban.has(p) && FRAUD_BULAN.has(bulan)) {
      kode = "T";
      pakai = randInt(5, 9);
    } else if (p.kel === "Kali Jernih" && BANJIR_BULAN.has(bulan) && p.jenis === "rumah tangga" && rand() < 0.9) {
      kode = "T";
      pakai = rata;
    } else if (p.jenis === "rumah tangga" && rand() < 0.015) {
      kode = "K";
      pakai = 0;
      asli -= pakaiAsli;
    } else if (rand() < 0.012 && !korban.has(p)) {
      kode = "T";
      pakai = rata;
    }
    // Setelah taksiran, pembacaan normal berikutnya menyusul selisihnya (kecuali korban penipuan).
    tercatat += pakai;
    if (kode === "N") riwayat.push(pakai);
    catat.push({ p, bulan, angka: tercatat, pakai, kode, petugas: petugasDi(p.kel) });
  }
  angkaAsli.set(p, asli);
}

// ─────────────────────────── pemeriksaan rantai bukti ───────────────────────────

function cek(cond: boolean, what: string): void {
  if (!cond) throw new Error(`Rantai bukti s2ch02 rusak: ${what}`);
}
const hitungT = (filter: (c: Catat) => boolean) => {
  const m = new Map<string, number>();
  for (const c of catat) if (c.kode === "T" && filter(c)) m.set(c.petugas.kode, (m.get(c.petugas.kode) ?? 0) + 1);
  return [...m.entries()].sort((a, b) => b[1] - a[1]);
};
const semuaT = hitungT(() => true);
const niagaT = hitungT((c) => c.p.jenis === "niaga");
cek(semuaT[0]?.[0] === BANJIR.kode, "kode T terbanyak secara keseluruhan = PC-02 (banjir)");
cek(niagaT[0]?.[0] === PELAKU.kode && niagaT[0][1] >= 30 && (niagaT[1]?.[1] ?? 0) <= 3, "kode T niaga: PC-04 jauh di atas yang lain");
cek(korban.size === 13, "13 pelanggan niaga dirugikan");
for (const p of [RM, LAUNDRY]) {
  const rows = catat.filter((c) => c.p === p);
  cek(rows.filter((c) => FRAUD_BULAN.has(c.bulan)).every((c) => c.kode === "T" && c.petugas === PELAKU), `${p.nama}: T oleh PC-04`);
  cek((angkaAsli.get(p) ?? 0) - (rows.at(-1)?.angka ?? 0) > 300, `${p.nama}: meter asli jauh di atas tagihan`);
}
cek(new Set(pelanggan.map((p) => p.no)).size === pelanggan.length, "nomor pelanggan unik");


// ─────────────────────────── tulis berkas ───────────────────────────

const HEADER = "-- Dihasilkan oleh scripts/seed/s2ch02.ts (npm run content:seed:s2ch02). Jangan diedit manual.";
const urutPel = [...pelanggan].sort((a, b) => a.no.localeCompare(b.no));
const urutCatat = [...catat].sort((a, b) => a.bulan.localeCompare(b.bulan) || a.p.no.localeCompare(b.p.no));
const files: [string, string][] = [
  ["01_penduduk.sql", insertSql("penduduk", ["nik", "nama", "jenis_kelamin", "tanggal_lahir", "pekerjaan", "alamat", "kelurahan"], [...penduduk].sort((a, b) => a.nik.localeCompare(b.nik)).map((w) => [w.nik, w.nama, w.jk, w.lahir, w.pekerjaan, w.alamat, w.kelurahan]), HEADER)],
  ["02_petugas_catat.sql", insertSql("petugas_catat", ["kode", "nik", "nama", "wilayah"], PETUGAS.map((p) => [p.kode, p.warga.nik, p.warga.nama, p.wilayah.join(", ")]), HEADER)],
  ["03_pelanggan.sql", insertSql("pelanggan", ["no_pelanggan", "nama", "jenis", "alamat", "kelurahan"], urutPel.map((p) => [p.no, p.nama, p.jenis, p.alamat, p.kel]), HEADER)],
  ["04_catat_meter.sql", insertSql("catat_meter", ["id", "no_pelanggan", "bulan", "angka_meter", "pemakaian_m3", "kode", "kode_petugas"], urutCatat.map((c, i) => [i + 1, c.p.no, c.bulan, c.angka, c.pakai, c.kode, c.petugas.kode]), HEADER)],
];
mkdirSync(OUT_DIR, { recursive: true });
for (const [name, sql] of files) writeFileSync(path.join(OUT_DIR, name), sql);

console.log("seed s2ch02 — selesai:");
console.log(`  penduduk       ${penduduk.length}`);
console.log(`  pelanggan      ${pelanggan.length}`);
console.log(`  catat_meter    ${catat.length}`);
console.log(`  T semua        ${semuaT.map(([k, n]) => `${k}:${n}`).join(" ")}`);
console.log(`  T niaga        ${niagaT.map(([k, n]) => `${k}:${n}`).join(" ")}`);
console.log(`  RM ${RM.no} asli ${angkaAsli.get(RM)} / tagihan ${catat.filter((c) => c.p === RM).at(-1)?.angka}`);
console.log(`  Laundry ${LAUNDRY.no} asli ${angkaAsli.get(LAUNDRY)} / tagihan ${catat.filter((c) => c.p === LAUNDRY).at(-1)?.angka}`);
