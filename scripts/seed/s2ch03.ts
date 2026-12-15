#!/usr/bin/env -S npx tsx
/**
 * Generator data seed Season 2 · Bab 3 — "Berkas yang Tak Pernah Tercatat"
 * (docs/04-season-2.md §6.3).
 *
 * Deterministik: PRNG mulberry32 dengan seed tetap, jadi menjalankan ulang
 * script ini menghasilkan berkas SQL yang byte-per-byte sama. Hasilnya
 * ditulis ke content/chapters/s2-03-berkas-yang-tak-pernah-tercatat/seed/*.sql
 * dan DI-COMMIT (pipeline build-content hanya membaca .sql).
 *
 * Pemakaian: `npm run content:seed:s2ch03` lalu `npm run content:build`.
 *
 * Rantai bukti (data tertanam, ditulis eksplisit di bawah):
 * - Wulan Pertiwi (petugas Loket 3, akun `wulan.p`) cuti 14–25 September.
 *   Loket 3 tutup selama ia cuti, KECUALI empat sesi akun `wulan.p` pada
 *   15, 17, 21, dan 23 September (SESI_GELAP).
 * - Di sesi-sesi itu tujuh warga Perumahan Griya Tirtamaya menerima tanda
 *   terima (ada di `register_loket`) yang tidak pernah diketik ke `aduan`.
 *   Tanda terima kedelapan (Bu Wartini Sukmono, 23 September 14:35)
 *   halamannya sobek: hanya ada di cerita langkah 3.
 * - Kartu Bastian Kurniawan (staf arsip, tanpa akun sistem) tap di Area
 *   Loket 4–9 menit sebelum KEEMPAT login itu. Darmaji Sutopo (2 jendela),
 *   Yanto Sugiharto (1), dan Teguh Santoso (1) sengaja ikut muncul sebagai
 *   pengecoh; tap acak lain di jendela itu digeser keluar.
 *
 * Data latar acak tidak pernah menyentuh kunci-kunci di atas. Semua nama,
 * NIK, perusahaan, dan nomor FIKTIF.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const OUT_DIR = path.resolve(
  import.meta.dirname,
  "..",
  "..",
  "content",
  "chapters",
  "s2-03-berkas-yang-tak-pernah-tercatat",
  "seed"
);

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

const rand = mulberry32(20261005);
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
/** 'HH:MM' → menit sejak tengah malam. */
function mins(t: string): number {
  const [h, m] = t.split(":").map(Number) as [number, number];
  return h * 60 + m;
}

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

// ─────────────────────────── kalender ───────────────────────────

function daysBetween(from: string, to: string, weekdaysOnly: boolean): string[] {
  const out: string[] = [];
  const end = new Date(`${to}T00:00:00Z`);
  for (const d = new Date(`${from}T00:00:00Z`); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    const dow = d.getUTCDay();
    if (weekdaysOnly && (dow === 0 || dow === 6)) continue;
    out.push(d.toISOString().slice(0, 10));
  }
  return out;
}

/** Hari kerja Graha Layanan dalam data: Selasa 1 September – Jumat 2 Oktober 2026. */
const HARI_KERJA = daysBetween("2026-09-01", "2026-10-02", true);
/** Aduan lewat aplikasi masuk setiap hari, sampai Minggu 4 Oktober. */
const SEMUA_HARI = daysBetween("2026-09-01", "2026-10-04", false);
const mmdd = (tanggal: string): string => tanggal.slice(5, 7) + tanggal.slice(8, 10);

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

// ─────────────────────────── pegawai Graha Layanan ───────────────────────────

type Peran = "kepala" | "koordinator" | "loket" | "cadangan" | "arsip" | "ti" | "informasi" | "kebersihan" | "satpam" | "keuangan";

interface Pegawai {
  id: number;
  warga: Warga;
  jabatan: string;
  akun: string | null;
  peran: Peran;
  loket?: number;
}

const pegawai: Pegawai[] = [];
function newPegawai(
  nama: string,
  jk: "L" | "P",
  lahir: string,
  alamat: string,
  kel: string,
  jabatan: string,
  akun: string | null,
  peran: Peran,
  loket?: number
): Pegawai {
  const warga = newWarga(nama, jk, lahir, "Pegawai negeri", alamat, kel);
  const p: Pegawai = { id: pegawai.length + 1, warga, jabatan, akun, peran, loket };
  pegawai.push(p);
  return p;
}

const KURNIASIH = newPegawai("Kurniasih Wardani", "P", "1971-03-14", "Jl. Cempaka No. 9", "Sekar Melati", "Kepala Graha Layanan", "kurniasih.w", "kepala");
const DARMAJI = newPegawai("Darmaji Sutopo", "L", "1976-11-02", "Jl. Sendang No. 41", "Sendang Mulyo", "Koordinator Loket", "darmaji.s", "koordinator");
const SINTA = newPegawai("Sinta Rahmadani", "P", "1998-05-21", "Jl. Melati No. 17", "Banyu Asri", "Petugas Loket", "sinta.r", "loket", 1);
const AGUS = newPegawai("Agus Firmansyah", "L", "1990-08-30", "Jl. Pahlawan No. 3", "Kali Jernih", "Petugas Loket", "agus.f", "loket", 2);
const WULAN = newPegawai("Wulan Pertiwi", "P", "1992-02-11", "Jl. Kenanga No. 28", "Banyu Asri", "Petugas Loket", "wulan.p", "loket", 3);
const RINI = newPegawai("Rini Astuti", "P", "1987-12-05", "Jl. Nangka No. 6", "Kali Jernih", "Petugas Loket", "rini.a", "loket", 4);
const HENDRA = newPegawai("Hendra Wiguna", "L", "1994-07-19", "Jl. Merdeka No. 55", "Niagaraya", "Petugas Loket", "hendra.w", "loket", 5);
const LINA = newPegawai("Lina Kristiani", "P", "1996-09-09", "Jl. Seroja No. 12", "Sendang Mulyo", "Petugas Loket Cadangan", "lina.m", "cadangan");
const BASTIAN = newPegawai("Bastian Kurniawan", "L", "1995-04-27", "Jl. Banyu Urip No. 71", "Banyu Asri", "Staf Arsip", null, "arsip");
const DEWI = newPegawai("Dewi Kusumaningrum", "P", "1983-01-16", "Jl. Delima No. 4", "Candrawati", "Staf Arsip", null, "arsip");
const TEGUH = newPegawai("Teguh Santoso", "L", "1989-10-08", "Jl. Anggrek No. 22", "Kali Jernih", "Staf TI", "teguh.s", "ti");
const RATNA = newPegawai("Ratna Juwita", "P", "1999-06-25", "Jl. Mawar No. 30", "Tirtamaya", "Petugas Informasi", null, "informasi");
const YANTO = newPegawai("Yanto Sugiharto", "L", "1974-02-03", "Jl. Kali Jernih No. 90", "Kali Jernih", "Petugas Kebersihan", null, "kebersihan");
const FAJAR = newPegawai("Fajar Nugroho", "L", "1985-05-12", "Jl. Gerbang Timur No. 8", "Gerbang Timur", "Satpam", null, "satpam");
const BAYU = newPegawai("Bayu Saputra", "L", "1991-03-29", "Jl. Pelabuhan No. 15", "Pelabuhan Lama", "Satpam", null, "satpam");
const ENDAH = newPegawai("Endah Puspitasari", "P", "1986-08-18", "Jl. Sawo No. 11", "Sendang Mulyo", "Staf Keuangan", null, "keuangan");
void KURNIASIH;
void RATNA;
void FAJAR;
void BAYU;
void ENDAH;

// ─────────────────────────── warga Griya Tirtamaya & tokoh lain ───────────────────────────

const ALAMAT_GRIYA = (blok: string, no: number) => `Perumahan Griya Tirtamaya Blok ${blok} No. ${no}`;

interface AduanTertanam {
  warga: Warga;
  ringkasan: string;
}
const WARGA_GRIYA: AduanTertanam[] = [
  { warga: newWarga("Sutrisno Hadiwijoyo", "L", "1958-06-03", "Pensiunan", ALAMAT_GRIYA("A", 3), "Tirtamaya"), ringkasan: "Dinding ruang tamu retak memanjang sejak tiang pancang proyek Tirtamaya Residence dipasang." },
  { warga: newWarga("Endang Sulistyowati", "P", "1966-10-21", "Ibu rumah tangga", ALAMAT_GRIYA("A", 7), "Tirtamaya"), ringkasan: "Lantai keramik dapur terangkat dan retak. Getaran pemancangan terasa setiap pagi." },
  { warga: newWarga("Yosua Manuputty", "L", "1979-01-30", "Karyawan swasta", ALAMAT_GRIYA("B", 2), "Tirtamaya"), ringkasan: "Plafon kamar jebol sebagian setelah getaran pemancangan. Mohon inspeksi bangunan." },
  { warga: newWarga("Rohmah Fadilah", "P", "1984-04-12", "Guru", ALAMAT_GRIYA("B", 11), "Tirtamaya"), ringkasan: "Retak rambut di semua dinding sisi barat rumah, makin lebar tiap minggu." },
  { warga: newWarga("Paulus Nainggolan", "L", "1971-08-08", "Wiraswasta", ALAMAT_GRIYA("C", 5), "Tirtamaya"), ringkasan: "Pagar miring dan pondasi teras retak sejak pemancangan dimulai." },
  { warga: newWarga("Ni Made Sukerti", "P", "1975-12-01", "Pedagang", ALAMAT_GRIYA("C", 14), "Tirtamaya"), ringkasan: "Kusen pintu depan bergeser sampai pintu tidak bisa ditutup, dinding di sekitarnya retak." },
  { warga: newWarga("Rusdi Nasution", "L", "1963-05-27", "Pensiunan", ALAMAT_GRIYA("D", 1), "Tirtamaya"), ringkasan: "Tembok kamar anak retak tembus ke luar. Air hujan merembes ke dalam." },
];
/** Tanda terima kedelapan: halaman register sobek, nilainya hanya ada di cerita langkah 3. */
const WARTINI = newWarga("Wartini Sukmono", "P", "1961-09-17", "Pedagang", ALAMAT_GRIYA("D", 9), "Tirtamaya");
/** Pemeliharaan malam di buku akses — benang ke "Tukang Hapus" (bab-bab berikutnya). */
const BRAMANTYO = newWarga("Bramantyo Setiaji", "L", "1980-07-07", "Pegawai negeri", "Jl. Niaga Raya No. 140", "Niagaraya");
void BRAMANTYO;

// Warga latar (pelapor aduan biasa).
for (let i = 0; i < 230; i++) newLatar();
const TOKOH = new Set<string>([
  ...pegawai.map((p) => p.warga.nik),
  ...WARGA_GRIYA.map((w) => w.warga.nik),
  WARTINI.nik,
  BRAMANTYO.nik,
]);
const PELAPOR = penduduk.filter((w) => !TOKOH.has(w.nik));

// ─────────────────────────── absensi ───────────────────────────

type StatusHadir = "hadir" | "cuti" | "sakit" | "dinas";
const CUTI_WULAN = HARI_KERJA.filter((d) => d >= "2026-09-14" && d <= "2026-09-25");
const PENGECUALIAN: [Pegawai, StatusHadir, string[]][] = [
  [WULAN, "cuti", CUTI_WULAN],
  [SINTA, "sakit", ["2026-09-10"]],
  [HENDRA, "sakit", ["2026-09-16"]],
  [AGUS, "dinas", ["2026-09-29", "2026-09-30"]],
  [RINI, "cuti", ["2026-10-01", "2026-10-02"]],
  [BASTIAN, "sakit", ["2026-09-08"]],
  [DEWI, "cuti", ["2026-09-28"]],
  [DARMAJI, "dinas", ["2026-09-29"]],
  [TEGUH, "sakit", ["2026-09-03"]],
];
function statusHadir(p: Pegawai, tanggal: string): StatusHadir {
  for (const [who, status, days] of PENGECUALIAN) if (who === p && days.includes(tanggal)) return status;
  return "hadir";
}
const hadir = (p: Pegawai, tanggal: string) => statusHadir(p, tanggal) === "hadir";

// ─────────────────────────── sesi loket & aduan ───────────────────────────

interface Sesi {
  akun: string;
  loket: number;
  tanggal: string;
  masuk: number; // menit
  keluar: number;
}
interface Aduan {
  nomor: string;
  tanggal: string;
  jam: number; // menit
  loket: number | null;
  warga: Warga;
  kategori: string; // Title Case seperti di register
  ringkasan: string;
  dicatatOleh: string | null; // null = tidak pernah diketik ke sistem
  diRegister: boolean;
}

const KATEGORI_TEKS: Record<string, readonly string[]> = {
  Jalan: [
    "Jalan berlubang di {jalan}, sudah dua pengendara motor jatuh.",
    "Lampu penerangan jalan mati sepanjang {jalan}.",
    "Aspal {jalan} amblas setelah hujan deras.",
    "Trotoar {jalan} rusak dan dipakai parkir liar.",
  ],
  Sampah: [
    "Sampah di TPS {jalan} belum diangkut tiga hari.",
    "Pembuangan sampah liar di lahan kosong dekat {jalan}.",
    "Gerobak sampah tidak lewat {jalan} sejak minggu lalu.",
  ],
  Air: [
    "Air PDAM keruh dan berbau di {jalan}.",
    "Pipa air bocor di depan rumah, {jalan}.",
    "Aliran air mati dua hari di {jalan}.",
    "Saluran air tersumbat dan meluap ke jalan di {jalan}.",
  ],
  Bangunan: [
    "Bangunan tambahan tetangga menutup saluran air di {jalan}.",
    "Ruko di {jalan} membangun tanpa papan izin.",
    "Tembok pembatas sekolah di {jalan} miring dan membahayakan.",
    "Atap pasar di {jalan} bocor di banyak titik.",
  ],
  Kebisingan: [
    "Bengkel di {jalan} bekerja sampai lewat tengah malam.",
    "Pengeras suara kafe di {jalan} terlalu keras setiap malam.",
    "Genset gedung di {jalan} menyala sepanjang malam.",
  ],
  Lainnya: [
    "Permohonan pemangkasan pohon tua di {jalan}.",
    "Anjing liar berkeliaran di sekitar {jalan}.",
    "Papan reklame roboh sebagian di {jalan}.",
    "Permohonan pemasangan cermin tikungan di {jalan}.",
  ],
};
function ringkasanAcak(kategori: string): string {
  return pick(KATEGORI_TEKS[kategori] ?? KATEGORI_TEKS.Lainnya!).replace("{jalan}", pick(JALAN));
}

const KATEGORI_UMUM: readonly (readonly [string, number])[] = [
  ["Jalan", 3], ["Sampah", 3], ["Air", 2], ["Bangunan", 1], ["Kebisingan", 1], ["Lainnya", 2],
];
const KATEGORI_LOKET3: readonly (readonly [string, number])[] = [
  ["Bangunan", 6], ["Kebisingan", 2], ["Air", 1], ["Lainnya", 1],
];
/** Selama Wulan cuti, aduan bangunan diarahkan ke Loket 1. */
const KATEGORI_LOKET1_SAAT_CUTI: readonly (readonly [string, number])[] = [
  ["Jalan", 3], ["Sampah", 2], ["Air", 2], ["Bangunan", 4], ["Kebisingan", 1], ["Lainnya", 1],
];

const sesi: Sesi[] = [];
const aduanLoket: Aduan[] = [];

/** Petugas yang membuka loket pada hari itu, atau undefined bila loket tutup. */
function petugasLoket(loket: number, tanggal: string): Pegawai | undefined {
  const pemilik = pegawai.find((p) => p.loket === loket);
  if (pemilik && hadir(pemilik, tanggal)) return pemilik;
  if (loket === 3) return undefined; // loket khusus bangunan & lingkungan: tutup selama Wulan cuti
  return hadir(LINA, tanggal) ? LINA : undefined;
}

for (const tanggal of HARI_KERJA) {
  for (let loket = 1; loket <= 5; loket++) {
    const petugas = petugasLoket(loket, tanggal);
    if (!petugas?.akun) continue;
    const blok: [number, number][] = [
      [mins("07:57") + randInt(0, 7), mins("11:55") + randInt(0, 9)],
      [mins("12:58") + randInt(0, 8), mins("15:27") + randInt(0, 12)],
    ];
    const jamAduan: number[] = [];
    for (const [masuk, keluar] of blok) {
      sesi.push({ akun: petugas.akun, loket, tanggal, masuk, keluar });
      const n = weighted([[0, 12], [1, 30], [2, 30], [3, 18], [4, 10]] as const);
      for (let i = 0; i < n; i++) {
        let t = randInt(masuk + 4, keluar - 4);
        while (jamAduan.includes(t)) t += 1;
        jamAduan.push(t);
      }
    }
    jamAduan.sort((a, b) => a - b);
    const kategoriSet =
      loket === 3 ? KATEGORI_LOKET3 : loket === 1 && CUTI_WULAN.includes(tanggal) ? KATEGORI_LOKET1_SAAT_CUTI : KATEGORI_UMUM;
    jamAduan.forEach((jam, i) => {
      const kategori = weighted(kategoriSet);
      aduanLoket.push({
        nomor: `TT-L${loket}-${mmdd(tanggal)}-${pad(i + 1)}`,
        tanggal,
        jam,
        loket,
        warga: pick(PELAPOR),
        kategori,
        ringkasan: ringkasanAcak(kategori),
        dicatatOleh: petugas.akun,
        diRegister: true,
      });
    });
  }
}

// Sesi gelap: akun wulan.p di Loket 3 saat pemiliknya cuti (dipakai Bastian).
const SESI_GELAP = [
  { tanggal: "2026-09-15", masuk: "10:05", keluar: "10:52", aduan: ["10:14", "10:37"] },
  { tanggal: "2026-09-17", masuk: "13:40", keluar: "14:31", aduan: ["13:52", "14:18"] },
  { tanggal: "2026-09-21", masuk: "09:20", keluar: "10:05", aduan: ["09:31", "09:49"] },
  { tanggal: "2026-09-23", masuk: "14:10", keluar: "15:02", aduan: ["14:21"] },
] as const;
let wargaKe = 0;
for (const s of SESI_GELAP) {
  if (statusHadir(WULAN, s.tanggal) !== "cuti") throw new Error(`Sesi gelap ${s.tanggal} bukan hari cuti Wulan`);
  sesi.push({ akun: "wulan.p", loket: 3, tanggal: s.tanggal, masuk: mins(s.masuk), keluar: mins(s.keluar) });
  s.aduan.forEach((jam, i) => {
    const tertanam = WARGA_GRIYA[wargaKe++];
    if (!tertanam) throw new Error("WARGA_GRIYA kurang");
    aduanLoket.push({
      nomor: `TT-L3-${mmdd(s.tanggal)}-${pad(i + 1)}`,
      tanggal: s.tanggal,
      jam: mins(jam),
      loket: 3,
      warga: tertanam.warga,
      kategori: "Bangunan",
      ringkasan: tertanam.ringkasan,
      dicatatOleh: null,
      diRegister: true,
    });
  });
}
if (wargaKe !== WARGA_GRIYA.length) throw new Error("Semua warga Griya harus dipakai di sesi gelap");
// Tanda terima Bu Wartini (TT-L3-0923-02, 14:35): halaman register sobek dan
// tidak pernah diketik. TIDAK ada di register maupun aduan; nilainya di story/langkah-3.md.

// Aduan lewat aplikasi (24 jam, termasuk akhir pekan).
const aduanAplikasi: Aduan[] = [];
for (const tanggal of SEMUA_HARI) {
  const n = randInt(2, 6);
  const jam = new Set<number>();
  while (jam.size < n) jam.add(randInt(mins("05:00"), mins("23:30")));
  [...jam]
    .sort((a, b) => a - b)
    .forEach((t, i) => {
      const kategori = weighted(KATEGORI_UMUM);
      aduanAplikasi.push({
        nomor: `APL-${mmdd(tanggal)}-${pad(i + 1)}`,
        tanggal,
        jam: t,
        loket: null,
        warga: pick(PELAPOR),
        kategori,
        ringkasan: ringkasanAcak(kategori),
        dicatatOleh: "aplikasi",
        diRegister: false,
      });
    });
}

function statusAduan(tanggal: string): string {
  if (tanggal <= "2026-09-18") return weighted([["selesai", 6], ["diproses", 3], ["baru", 1]] as const);
  if (tanggal <= "2026-09-28") return weighted([["selesai", 2], ["diproses", 4], ["baru", 4]] as const);
  return weighted([["diproses", 2], ["baru", 8]] as const);
}

const semuaAduan = [...aduanLoket, ...aduanAplikasi].sort(
  (a, b) => a.tanggal.localeCompare(b.tanggal) || a.jam - b.jam || a.nomor.localeCompare(b.nomor)
);
const barisAduan = semuaAduan
  .filter((a) => a.dicatatOleh !== null)
  .map((a) => [
    a.nomor,
    `${a.tanggal} ${hm(a.jam)}`,
    a.warga.nik,
    a.kategori.toLowerCase(),
    a.ringkasan,
    a.loket,
    statusAduan(a.tanggal),
    a.dicatatOleh,
  ]);
const barisRegister = aduanLoket
  .filter((a) => a.diRegister)
  .sort((a, b) => a.tanggal.localeCompare(b.tanggal) || (a.loket ?? 0) - (b.loket ?? 0) || a.jam - b.jam)
  .map((a) => [a.nomor, a.tanggal, hm(a.jam), a.loket, a.warga.nik, a.warga.nama, a.kategori, a.ringkasan]);

sesi.sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.masuk - b.masuk || a.loket - b.loket);

// ─────────────────────────── tap kartu (akses_ruang) ───────────────────────────

interface Tap {
  tanggal: string;
  t: number;
  pegawai: Pegawai;
  pintu: string;
}
const taps: Tap[] = [];
const tap = (tanggal: string, t: number, p: Pegawai, pintu: string) => taps.push({ tanggal, t, pegawai: p, pintu });

for (const tanggal of HARI_KERJA) {
  for (const p of pegawai) {
    if (!hadir(p, tanggal)) continue;
    const datang = p.peran === "satpam" ? randInt(mins("06:38"), mins("06:55")) : randInt(mins("07:05"), mins("07:46"));
    tap(tanggal, datang, p, "Pintu Utama");
    const makan = randInt(mins("12:00"), mins("12:15"));
    switch (p.peran) {
      case "loket":
      case "cadangan":
        tap(tanggal, Math.min(datang + randInt(4, 10), mins("07:56")), p, "Area Loket");
        tap(tanggal, makan, p, "Kantin");
        tap(tanggal, randInt(mins("12:48"), mins("12:57")), p, "Area Loket");
        break;
      case "koordinator":
        tap(tanggal, datang + randInt(3, 8), p, "Area Loket");
        for (let i = randInt(2, 4); i > 0; i--) tap(tanggal, randInt(mins("08:30"), mins("15:10")), p, "Area Loket");
        tap(tanggal, makan, p, "Kantin");
        break;
      case "arsip":
        tap(tanggal, datang + randInt(5, 12), p, "Ruang Arsip");
        tap(tanggal, makan, p, "Kantin");
        tap(tanggal, randInt(mins("12:52"), mins("13:06")), p, "Ruang Arsip");
        if (rand() < 0.5) tap(tanggal, randInt(mins("09:00"), mins("15:00")), p, "Ruang Arsip");
        break;
      case "ti":
        tap(tanggal, datang + randInt(6, 14), p, "Ruang Server");
        for (let i = randInt(1, 2); i > 0; i--) tap(tanggal, randInt(mins("08:30"), mins("15:00")), p, "Ruang Server");
        if (rand() < 0.3) tap(tanggal, randInt(mins("08:30"), mins("15:00")), p, "Area Loket");
        tap(tanggal, makan, p, "Kantin");
        break;
      case "kebersihan":
        tap(tanggal, randInt(mins("06:58"), mins("07:12")), p, "Area Loket");
        tap(tanggal, randInt(mins("09:00"), mins("14:30")), p, "Area Loket");
        tap(tanggal, randInt(mins("10:00"), mins("11:30")), p, "Ruang Arsip");
        tap(tanggal, makan, p, "Kantin");
        tap(tanggal, randInt(mins("15:40"), mins("15:55")), p, "Area Loket");
        break;
      case "kepala":
        if (rand() < 0.6) tap(tanggal, randInt(mins("09:00"), mins("14:00")), p, "Area Loket");
        tap(tanggal, makan, p, "Kantin");
        break;
      case "keuangan":
        tap(tanggal, datang + randInt(3, 9), p, "Ruang Keuangan");
        tap(tanggal, makan, p, "Kantin");
        tap(tanggal, randInt(mins("12:50"), mins("13:05")), p, "Ruang Keuangan");
        break;
      case "informasi":
      case "satpam":
        tap(tanggal, makan, p, "Kantin");
        break;
    }
  }
}

// Jendela 15 menit sebelum tiap login sesi gelap: hanya tap yang ditanam di
// bawah yang boleh ada di Area Loket. Tap acak lain digeser 25 menit keluar.
const JENDELA = SESI_GELAP.map((s) => ({ tanggal: s.tanggal, dari: mins(s.masuk) - 15, sampai: mins(s.masuk) }));
for (const x of taps) {
  for (const j of JENDELA) {
    if (x.pintu === "Area Loket" && x.tanggal === j.tanggal && x.t >= j.dari - 2 && x.t <= j.sampai + 1) {
      x.t = j.sampai + 25;
    }
  }
}
SESI_GELAP.forEach((s, i) => {
  const masuk = mins(s.masuk);
  const keluar = mins(s.keluar);
  if (!hadir(BASTIAN, s.tanggal)) throw new Error(`Bastian harus hadir ${s.tanggal}`);
  tap(s.tanggal, masuk - [6, 5, 7, 4][i]!, BASTIAN, "Area Loket");
  tap(s.tanggal, keluar + [9, 7, 11, 6][i]!, BASTIAN, "Ruang Arsip");
});
// Pengecoh di jendela: koordinator (sesi 1 & 3), petugas kebersihan (sesi 2), staf TI (sesi 4).
tap("2026-09-15", mins("10:05") - 11, DARMAJI, "Area Loket");
tap("2026-09-21", mins("09:20") - 8, DARMAJI, "Area Loket");
tap("2026-09-17", mins("13:40") - 11, YANTO, "Area Loket");
tap("2026-09-23", mins("14:10") - 12, TEGUH, "Area Loket");

taps.sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.t - b.t || a.pegawai.id - b.pegawai.id);

// Pemeriksaan rantai bukti: hanya Bastian yang tap sebelum KEEMPAT login.
const hitung = new Map<number, number>();
for (const j of JENDELA) {
  const siapa = new Set(
    taps
      .filter((x) => x.pintu === "Area Loket" && x.tanggal === j.tanggal && x.t >= j.dari && x.t <= j.sampai)
      .map((x) => x.pegawai.id)
  );
  for (const id of siapa) hitung.set(id, (hitung.get(id) ?? 0) + 1);
}
const penuh = [...hitung].filter(([, n]) => n === SESI_GELAP.length).map(([id]) => id);
if (penuh.length !== 1 || penuh[0] !== BASTIAN.id) throw new Error(`Rantai bukti tap kartu rusak: ${JSON.stringify([...hitung])}`);
if (taps.some((x) => x.pegawai === WULAN && CUTI_WULAN.includes(x.tanggal))) throw new Error("Kartu Wulan tidak boleh tap saat cuti");

// ─────────────────────────── tulis berkas ───────────────────────────

const HEADER = "-- Dihasilkan oleh scripts/seed/s2ch03.ts (npm run content:seed:s2ch03). Jangan diedit manual.";

const files: [string, string][] = [
  [
    "01_penduduk.sql",
    insertSql(
      "penduduk",
      ["nik", "nama", "jenis_kelamin", "tanggal_lahir", "pekerjaan", "alamat", "kelurahan"],
      [...penduduk]
        .sort((a, b) => a.nik.localeCompare(b.nik))
        .map((w) => [w.nik, w.nama, w.jk, w.lahir, w.pekerjaan, w.alamat, w.kelurahan]),
      HEADER
    ),
  ],
  [
    "02_pegawai.sql",
    insertSql(
      "pegawai",
      ["id", "nik", "nama", "jabatan", "akun"],
      pegawai.map((p) => [p.id, p.warga.nik, p.warga.nama, p.jabatan, p.akun]),
      HEADER
    ),
  ],
  [
    "03_buku_akses.sql",
    insertSql(
      "buku_akses",
      ["id", "petugas", "instansi", "keperluan", "waktu"],
      [
        [1, "Ratih Anggraini", "Inspektorat Kota Wiralaga", "Audit layanan triwulan II", "2026-07-14 09:10"],
        [2, "Bramantyo Setiaji", "Pusat Data Kota Wiralaga", "Pemeliharaan basis data", "2026-08-11 21:05"],
        [3, "Bramantyo Setiaji", "Pusat Data Kota Wiralaga", "Pemeliharaan basis data", "2026-09-08 21:15"],
        [4, "Bramantyo Setiaji", "Pusat Data Kota Wiralaga", "Pemeliharaan basis data", "2026-09-24 21:40"],
        [5, "Nadia Pramesti", "Pusat Data Kota Wiralaga", "Pemberian akses tulis untuk DID", "2026-10-05 08:15"],
      ],
      HEADER
    ),
  ],
  [
    "04_aduan.sql",
    insertSql(
      "aduan",
      ["nomor_tanda_terima", "waktu_terima", "nik_pelapor", "kategori", "isi", "loket", "status", "dicatat_oleh"],
      barisAduan,
      HEADER
    ),
  ],
  [
    "05_register_loket.sql",
    insertSql(
      "register_loket",
      ["nomor_tanda_terima", "tanggal", "jam", "loket", "nik_pelapor", "nama_pelapor", "kategori", "ringkasan"],
      barisRegister,
      HEADER
    ),
  ],
  [
    "06_log_sesi.sql",
    insertSql(
      "log_sesi",
      ["id", "akun", "loket", "masuk", "keluar"],
      sesi.map((s, i) => [i + 1, s.akun, s.loket, `${s.tanggal} ${hm(s.masuk)}`, `${s.tanggal} ${hm(s.keluar)}`]),
      HEADER
    ),
  ],
  [
    "07_absensi.sql",
    insertSql(
      "absensi",
      ["tanggal", "id_pegawai", "status"],
      HARI_KERJA.flatMap((tanggal) => pegawai.map((p) => [tanggal, p.id, statusHadir(p, tanggal)])),
      HEADER
    ),
  ],
  [
    "08_akses_ruang.sql",
    insertSql(
      "akses_ruang",
      ["id", "waktu", "id_pegawai", "pintu"],
      taps.map((x, i) => [i + 1, `${x.tanggal} ${hm(x.t)}`, x.pegawai.id, x.pintu]),
      HEADER
    ),
  ],
];

mkdirSync(OUT_DIR, { recursive: true });
for (const [name, sql] of files) writeFileSync(path.join(OUT_DIR, name), sql);

console.log("seed s2ch03 — selesai:");
console.log(`  penduduk        ${penduduk.length}`);
console.log(`  pegawai         ${pegawai.length}`);
console.log(`  aduan           ${barisAduan.length}`);
console.log(`  register_loket  ${barisRegister.length}`);
console.log(`  log_sesi        ${sesi.length}`);
console.log(`  akses_ruang     ${taps.length}`);
console.log(`  NIK Wartini     ${WARTINI.nik}`);
console.log(`  NIK Bastian     ${BASTIAN.warga.nik}  id ${BASTIAN.id}`);
console.log(`  id Wulan        ${WULAN.id}`);
