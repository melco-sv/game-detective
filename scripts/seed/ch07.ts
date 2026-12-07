#!/usr/bin/env -S npx tsx
/**
 * Generator data seed Bab 7 — "Rekening Bayangan Pinjol Gelap".
 *
 * Deterministik: PRNG mulberry32 dengan seed tetap, jadi menjalankan ulang
 * script ini menghasilkan berkas SQL yang byte-per-byte sama. Hasilnya
 * ditulis ke content/chapters/07-rekening-bayangan-pinjol-gelap/seed/*.sql
 * dan DI-COMMIT (pipeline build-content hanya membaca .sql).
 *
 * Pemakaian: `npm run content:seed:ch07` lalu `npm run content:build`.
 *
 * Malam kejadian: Selasa 21 Juli 2026, perkiraan waktu kematian 21.00-22.30 WIB.
 * Rantai bukti (data tertanam):
 * - Ratusan warga ditagih untuk pinjaman PinjamSekejap yang diajukan atas NIK
 *   mereka dari "perangkat emulator", lalu dicairkan ke 40 rekening bayangan
 *   yang dibuka dengan KTP orang lain (enam di antaranya penghuni Kos Mawar).
 * - Setiap pencairan di rekening bayangan keluar lagi dalam 1-4 menit ke satu
 *   rekening penampung (atas nama Hana Wijaya, penghuni Kos Mawar). Pola ini
 *   tidak ada di rekening lain, termasuk Toko Grosir Sinar Niaga (volume nomor 1).
 * - Akun kerja korban (fadli.ramelan) aktif lagi pukul 23.40, setelah ia
 *   meninggal, dari perangkat DV_X, lalu menghapus log aplikasi. DV_X juga
 *   perangkat yang login ke ke-40 rekening bayangan dan penampung.
 * - SIM PERTAMA yang pernah terpasang di DV_X terdaftar atas nama Reza
 *   Adiwangsa (admin sistem). Dua SIM berikutnya memakai KTP curian.
 * - Reza mengaku lembur tanpa henti, tetapi akun kerjanya diam 20.38-23.58.
 * - Pengecoh: Dodi Kusnandar (atasan, bertengkar dengan korban sore itu)
 *   aktif terus di acara kantor di Wiralaga Tengah, jeda terpanjang 14 menit.
 *
 * Semua nama, NIK, bank, aplikasi, merek, dan perusahaan FIKTIF. Semua tokoh dewasa.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const OUT_DIR = path.resolve(import.meta.dirname, "..", "..", "content", "chapters", "07-rekening-bayangan-pinjol-gelap", "seed");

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

const rand = mulberry32(20260723);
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
function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j] as T, arr[i] as T];
  }
  return arr;
}
const pad = (n: number, w = 2): string => String(n).padStart(w, "0");
const bulat = (n: number, ke: number): number => Math.round(n / ke) * ke;

/** Waktu dalam DETIK sejak 2026-07-01 00:00 WIB (boleh negatif untuk tanggal sebelum Juli). */
const MENIT = 60;
const JAM = 3600;
const HARI = 86400;
const BASE_MS = Date.UTC(2026, 6, 1);
const at = (day: number, hh: number, mm: number, ss = 0): number => (day - 1) * HARI + hh * JAM + mm * MENIT + ss;
const fmt = (t: number): string => new Date(BASE_MS + t * 1000).toISOString().slice(0, 19).replace("T", " ");
const fmtTgl = (t: number): string => fmt(t).slice(0, 10);
/** Detik untuk tanggal sembarang 'YYYY-MM-DD'. */
const tgl = (s: string): number => (Date.parse(`${s}T00:00:00Z`) - BASE_MS) / 1000;
const detik = (): number => randInt(0, 59);
/** Minggu: 5, 12, 19 Juli 2026. */
const isMinggu = (day: number): boolean => day % 7 === 5;
const AKHIR_DATA = at(22, 18, 0);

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

// ─────────────────────────── nama, NIK, HP ───────────────────────────

const NAMA_L = [
  "Adi", "Agung", "Andi", "Arif", "Bagus", "Bayu", "Benny", "Dani", "Dedi", "Eko", "Fajar",
  "Fikri", "Galih", "Hadi", "Hafiz", "Hendra", "Ilham", "Irfan", "Iwan", "Kurnia", "Lukman", "Made",
  "Markus", "Nyoman", "Putu", "Rahmat", "Rizky", "Rudi", "Sigit", "Slamet", "Teguh", "Tri",
  "Wahyu", "Wawan", "Yoga", "Yohanes", "Yusuf", "Zainal", "Daniel", "Gede", "Ketut", "Rendra",
];
const NAMA_P = [
  "Anisa", "Ayu", "Dewi", "Dian", "Eka", "Febri", "Fitri", "Gita", "Hana", "Indah", "Intan", "Kartika",
  "Lestari", "Lia", "Maya", "Mega", "Nanda", "Novi", "Nur", "Putri", "Rahma", "Rina", "Rosa",
  "Sari", "Sinta", "Siti", "Tari", "Theresia", "Veronika", "Wulan", "Yohana", "Yuni", "Ni Luh", "Kadek",
];
const NAMA_BELAKANG = [
  "Setiawan", "Saputra", "Pratama", "Hidayat", "Nugroho", "Wibowo", "Kurniawan", "Siregar", "Nasution",
  "Lubis", "Harahap", "Simanjuntak", "Sitompul", "Manurung", "Pattiasina", "Wijaya", "Gunawan", "Halim",
  "Rahman", "Hakim", "Syahputra", "Firmansyah", "Ramadhan", "Permana", "Suryadi", "Purba", "Ginting",
  "Tarigan", "Sembiring", "Mahendra", "Wardhana", "Utami", "Rahayu", "Handayani", "Wulandari",
  "Anggraini", "Puspita", "Maharani", "Damanik", "Sinaga", "Tambunan", "Mandagi", "Lontoh", "Sulaiman",
  "Ismail", "Fauzi", "Ardiansyah", "Hermawan", "Kusuma", "Pramono", "Seran", "Rumbewas",
  "Prasetya", "Wirawan", "Pamungkas", "Laksono", "Dharma", "Hutapea",
];
const PEKERJAAN = [
  "Karyawan swasta", "Wiraswasta", "Pedagang", "Guru", "Mahasiswa", "Ibu rumah tangga", "Pegawai negeri",
  "Perawat", "Sopir lepas", "Montir", "Kurir paket", "Penjahit", "Pegawai bank", "Pensiunan",
  "Buruh pabrik", "Pemilik warung", "Pengemudi ojek online", "Pegawai toko", "Desainer grafis", "Satpam",
];
/** Kode wilayah 2 digit di NIK per kelurahan. */
const KEL: Record<string, number> = {
  Niagaraya: 5, "Pasar Niaga": 5, "Sentra Niaga": 5, "Kampung Sutera": 5, "Bukit Niaga": 5,
  "Sekar Melati": 8, Kembangsari: 4, Wiyatapura: 6, Candrawati: 3, "Pesisir Baruna": 7,
  "Gerbang Timur": 1, "Kota Lama": 2,
};
const KEL_NIAGA = ["Niagaraya", "Pasar Niaga", "Sentra Niaga", "Kampung Sutera", "Bukit Niaga"];
const KEL_LAIN = ["Sekar Melati", "Kembangsari", "Wiyatapura", "Candrawati", "Pesisir Baruna", "Gerbang Timur", "Kota Lama"];
/** Distrik (untuk lokasi IP) per kelurahan. */
const DISTRIK: Record<string, string> = {
  Niagaraya: "Niagaraya", "Pasar Niaga": "Niagaraya", "Sentra Niaga": "Niagaraya", "Kampung Sutera": "Niagaraya",
  "Bukit Niaga": "Niagaraya", "Sekar Melati": "Sekar Melati", Kembangsari: "Kembangsari", Wiyatapura: "Wiyatapura",
  Candrawati: "Candrawati", "Pesisir Baruna": "Pesisir Baruna", "Gerbang Timur": "Gerbang Timur", "Kota Lama": "Kota Lama",
};
const JALAN = [
  "Jl. Niaga Raya", "Jl. Sutera", "Jl. Pasar Baru", "Jl. Saudagar", "Jl. Melati", "Jl. Kenanga", "Jl. Cempaka",
  "Jl. Bukit Niaga", "Jl. Tenun", "Jl. Seruni", "Jl. Kenari", "Jl. Flamboyan", "Gg. Sutera II", "Jl. Niaga Barat",
  "Jl. Pertokoan", "Jl. Gudang Lama", "Jl. Anggrek", "Jl. Mahoni",
];

const usedNik = new Set<string>();
const usedKk = new Set<string>();
const usedHp = new Set<string>();

function newNik(kel: string, lahir: string, jk: "L" | "P"): string {
  const [y, m, d] = lahir.split("-").map(Number) as [number, number, number];
  let nik = "";
  do nik = `9971${pad(KEL[kel] ?? 5)}${pad(jk === "P" ? d + 40 : d)}${pad(m)}${pad(y % 100)}${pad(randInt(1, 9999), 4)}`;
  while (usedNik.has(nik));
  usedNik.add(nik);
  return nik;
}
function newKk(kel: string): string {
  let kk = "";
  do kk = `9971${pad(KEL[kel] ?? 5)}${pad(randInt(1, 28))}${pad(randInt(1, 12))}${pad(randInt(10, 25))}${pad(randInt(0, 9999), 4)}`;
  while (usedKk.has(kk));
  usedKk.add(kk);
  return kk;
}
const PREFIX_HP: [string, string][] = [
  ["0811", "Telnusa"], ["0812", "Telnusa"], ["0813", "Telnusa"], ["0821", "Telnusa"], ["0852", "Telnusa"],
  ["0853", "Telnusa"], ["0857", "Indosela"], ["0856", "Indosela"], ["0877", "Exaline"], ["0878", "Exaline"],
  ["0881", "Smartara"], ["0895", "Trisela"], ["0896", "Trisela"],
];
const operatorOf = (hp: string): string => PREFIX_HP.find(([p]) => hp.startsWith(p))?.[1] ?? "Telnusa";
function newHp(): string {
  let hp = "";
  do hp = `${pick(PREFIX_HP)[0]}${pad(randInt(0, 99999999), 8)}`;
  while (usedHp.has(hp));
  usedHp.add(hp);
  return hp;
}

interface Warga {
  nik: string;
  nama: string;
  jk: "L" | "P";
  lahir: string;
  pekerjaan: string;
  alamat: string;
  kelurahan: string;
  noKk: string;
  hp: string | null;
}
function newWarga(nama: string, jk: "L" | "P", lahir: string, pekerjaan: string, alamat: string, kel: string): Warga {
  return { nik: newNik(kel, lahir, jk), nama, jk, lahir, pekerjaan, alamat, kelurahan: kel, noKk: newKk(kel), hp: newHp() };
}
/** Penghuni Kos Mawar dari Bab 5: NIK, nama, dan data sama persis dengan seed Bab 5. */
function wargaBab5(nik: string, nama: string, jk: "L" | "P", lahir: string, pekerjaan: string, alamat: string, kel: string, kk: string, hp: string): Warga {
  usedNik.add(nik);
  usedKk.add(kk);
  usedHp.add(hp);
  return { nik, nama, jk, lahir, pekerjaan, alamat, kelurahan: kel, noKk: kk, hp };
}

// ─────────────────────────── tokoh tertanam ───────────────────────────

const FADLI = newWarga("Fadli Ramelan", "L", "1994-04-11", "Analis data", "Jl. Tenun No. 9", "Kampung Sutera");
const REZA = newWarga("Reza Adiwangsa", "L", "1991-10-23", "Admin sistem", "Jl. Saudagar No. 44", "Bukit Niaga");
const DODI = newWarga("Dodi Kusnandar", "L", "1983-01-30", "Kepala tim analitik", "Jl. Anggrek No. 2", "Sekar Melati");
const MARGARETHA = newWarga("Margaretha Sihombing", "P", "1979-08-16", "Pedagang grosir", "Jl. Pasar Baru No. 1", "Pasar Niaga");
const ROSALINA = newWarga("Rosalina Manopo", "P", "1987-06-05", "Penjahit", "Jl. Kenari No. 30", "Niagaraya");
const NURAINI = newWarga("Nuraini Batubara", "P", "1990-02-14", "Karyawan swasta", "Jl. Flamboyan No. 6", "Kampung Sutera"); // adik korban

const KOS_MAWAR: Warga[] = [
  wargaBab5("9971066712959972", "Hana Wijaya", "P", "1995-12-27", "Pengemudi ojek online", "Jl. Simpang Tiga No. 131", "Wiyatapura", "9971060807102073", "087705601421"),
  wargaBab5("9971062402006049", "Yoga Pattiasina", "L", "2000-02-24", "Montir", "Jl. Kemuning No. 155", "Wiyatapura", "9971062008184891", "087800221890"),
  wargaBab5("9971062005974576", "Rendra Wibowo", "L", "1997-05-20", "Pedagang", "Jl. Nangka No. 107", "Wiyatapura", "9971060812232246", "085352812082"),
  wargaBab5("9971064210937525", "Nanda Tarigan", "P", "1993-10-02", "Desainer grafis", "Jl. Simpang Tiga No. 40", "Wiyatapura", "9971061603207116", "085274047029"),
  wargaBab5("9971061312011864", "Markus Mahendra", "L", "2001-12-13", "Pengemudi ojek online", "Jl. Nangka No. 86", "Wiyatapura", "9971060606110513", "088143626891"),
  wargaBab5("9971040801019078", "Dedi Seran", "L", "2001-01-08", "Pegawai bank", "Jl. Seruni No. 23", "Kembangsari", "9971041801135328", "082210930589"),
];
const [HANA, YOGA] = KOS_MAWAR as [Warga, Warga];
const TERTANAM = [FADLI, REZA, DODI, MARGARETHA, ROSALINA, NURAINI, ...KOS_MAWAR];
const PLANTED_NAMES = new Set(TERTANAM.map((w) => w.nama.toLowerCase()));

// ─────────────────────────── penduduk ───────────────────────────

const penduduk: Warga[] = [...TERTANAM];
while (penduduk.length < 5000) {
  const kel = rand() < 0.62 ? pick(KEL_NIAGA) : pick(KEL_LAIN);
  const jk: "L" | "P" = rand() < 0.5 ? "L" : "P";
  const nama = `${jk === "L" ? pick(NAMA_L) : pick(NAMA_P)} ${pick(NAMA_BELAKANG)}`;
  if (PLANTED_NAMES.has(nama.toLowerCase())) continue;
  const lahir = `${randInt(1958, 2005)}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))}`;
  const w = newWarga(nama, jk, lahir, pick(PEKERJAAN), `${pick(JALAN)} No. ${randInt(1, 160)}`, kel);
  if (rand() < 0.06) w.hp = null;
  penduduk.push(w);
}
const tertanamNik = new Set(TERTANAM.map((w) => w.nik));
const wargaByNik = new Map(penduduk.map((w) => [w.nik, w]));
const umum = penduduk.filter((w) => !tertanamNik.has(w.nik));

// ─────────────────────────── perangkat ───────────────────────────

interface Perangkat { id: string; jenis: string; merek: string; model: string; pertama: number }
const perangkat: Perangkat[] = [];
const usedDev = new Set<string>();
const DEV_CHARS = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
function newDevId(): string {
  let id = "";
  do id = `DV-${Array.from({ length: 6 }, () => DEV_CHARS[randInt(0, DEV_CHARS.length - 1)]).join("")}`;
  while (usedDev.has(id));
  usedDev.add(id);
  return id;
}
const MEREK_PONSEL: [string, string[]][] = [
  ["Lumora", ["L5", "L7 Pro", "Lite 3"]], ["Vantra", ["V20", "V22 Max", "Neo"]], ["Orbita", ["O1", "O3 Plus"]],
  ["Selaras", ["S9", "S11", "Go"]], ["Teknika", ["T-One", "T-Two"]],
];
const MEREK_LAPTOP: [string, string[]][] = [["Kalpa", ["Book 14", "Book 15 Pro"]], ["Notara", ["N13", "N15"]]];
function addDev(jenis: string, merek: string, model: string, pertama: number, id = newDevId()): string {
  perangkat.push({ id, jenis, merek, model, pertama });
  return id;
}
function ponselBaru(pertama: number): string {
  const [m, models] = pick(MEREK_PONSEL);
  return addDev("ponsel", m, pick(models), pertama);
}

/** Perangkat X: ponsel operator. */
const DV_X = addDev("ponsel", "Vantra", "V22 Max", tgl("2026-02-03"));
const REZA_HP_BARU = addDev("ponsel", "Lumora", "L7 Pro", tgl("2026-05-30"));
const REZA_PC = addDev("PC", "Notara", "Desk 7", tgl("2025-03-10"));
const FADLI_LAPTOP = addDev("laptop", "Kalpa", "Book 14", tgl("2025-09-01"));
const DODI_LAPTOP = addDev("laptop", "Kalpa", "Book 15 Pro", tgl("2024-11-04"));
const DODI_TABLET = addDev("tablet", "Orbita", "Tab 10", tgl("2026-03-12"));
/** Perangkat "emulator" yang mengajukan pinjaman fiktif. */
const EMULATOR: string[] = Array.from({ length: 25 }, () => addDev("ponsel", "Generik", "Emulator Android", tgl("2026-06-28") + randInt(0, 5) * HARI));

// Ponsel tiap warga yang punya nomor (dan riwayat ganti ponsel).
const ponselWarga = new Map<string, string>();
interface Sim { nomor: string; nik: string; device: string; waktu: number }
const sims: Sim[] = [];
for (const w of penduduk) {
  if (!w.hp || w === REZA) continue;
  const awal = tgl("2021-01-01") + randInt(0, 1900) * HARI + randInt(8, 20) * JAM + randInt(0, 3599);
  const dev1 = ponselBaru(awal);
  sims.push({ nomor: w.hp, nik: w.nik, device: dev1, waktu: awal });
  let dev = dev1;
  if (rand() < 0.25) {
    const ganti = awal + randInt(120, 500) * HARI;
    if (ganti < tgl("2026-07-15")) {
      dev = ponselBaru(ganti);
      sims.push({ nomor: w.hp, nik: w.nik, device: dev, waktu: ganti });
    }
  }
  ponselWarga.set(w.nik, dev);
  // Sebagian ponsel juga memuat SIM kedua milik anggota keluarga/orang lain.
  if (rand() < 0.06) {
    const lain = pick(umum);
    if (lain.hp && lain.nik !== w.nik) {
      sims.push({ nomor: newHp(), nik: lain.nik, device: dev, waktu: awal + randInt(10, 300) * HARI });
    }
  }
}
// Reza: nomornya sendiri di DV_X sejak Februari, lalu pindah ke ponsel baru 30 Mei.
// DV_X kemudian memuat dua SIM atas KTP curian.
const BURNER_1 = newHp();
const BURNER_2 = newHp();
sims.push({ nomor: REZA.hp!, nik: REZA.nik, device: DV_X, waktu: tgl("2026-02-03") + 19 * JAM + 12 * MENIT + 40 });
sims.push({ nomor: REZA.hp!, nik: REZA.nik, device: REZA_HP_BARU, waktu: tgl("2026-05-30") + 10 * JAM + 4 * MENIT + 11 });
sims.push({ nomor: BURNER_1, nik: YOGA.nik, device: DV_X, waktu: tgl("2026-06-01") + 21 * JAM + 33 * MENIT + 5 });
sims.push({ nomor: BURNER_2, nik: ROSALINA.nik, device: DV_X, waktu: tgl("2026-07-10") + 22 * JAM + 2 * MENIT + 48 });
ponselWarga.set(REZA.nik, REZA_HP_BARU);

// ─────────────────────────── pegawai PinjamSekejap ───────────────────────────

interface Pegawai { w: Warga; akun: string; divisi: string; jabatan: string; masuk: string; device: string; wfh: boolean }
const pegawai: Pegawai[] = [];
const usedAkun = new Set<string>();
function akunDari(nama: string): string {
  const parts = nama.toLowerCase().replace(/[^a-z ]/g, "").split(" ");
  const base = `${parts[0]}.${parts[parts.length - 1]}`;
  let akun = base;
  let n = 2;
  while (usedAkun.has(akun)) akun = `${base}${n++}`;
  usedAkun.add(akun);
  return akun;
}
function addPegawai(w: Warga, divisi: string, jabatan: string, masuk: string, device: string, wfh = false): Pegawai {
  const p = { w, akun: akunDari(w.nama), divisi, jabatan, masuk, device, wfh };
  pegawai.push(p);
  w.pekerjaan = jabatan;
  return p;
}
const P_FADLI = addPegawai(FADLI, "Analitik", "Analis data", "2024-02-05", FADLI_LAPTOP);
const P_REZA = addPegawai(REZA, "Teknologi", "Admin sistem", "2023-08-14", REZA_PC);
const P_DODI = addPegawai(DODI, "Analitik", "Kepala tim analitik", "2022-06-01", DODI_LAPTOP);
const DIVISI: [string, string, number][] = [
  ["Penagihan", "Staf penagihan", 46], ["Analitik", "Analis data", 14], ["Teknologi", "Pengembang aplikasi", 16],
  ["Layanan Nasabah", "Staf layanan nasabah", 26], ["Keuangan", "Staf keuangan", 12],
];
{
  const calon = shuffle(umum.filter((w) => w.lahir >= "1976" && w.lahir <= "2003" && w.hp));
  let k = 0;
  for (const [divisi, jabatan, n] of DIVISI) {
    for (let i = 0; i < n; i++) {
      const w = calon[k++]!;
      const [merek, models] = pick(MEREK_LAPTOP);
      const kantor = addDev(rand() < 0.5 ? "PC" : "laptop", merek, pick(models), tgl("2023-01-01") + randInt(0, 1200) * HARI);
      addPegawai(w, divisi, i === 0 ? `Kepala ${divisi.toLowerCase()}` : jabatan, `${randInt(2021, 2026)}-${pad(randInt(1, 6))}-${pad(randInt(1, 28))}`, kantor, rand() < 0.2);
    }
  }
}
const pegawaiNik = new Set(pegawai.map((p) => p.w.nik));
// Empat staf lain yang memberi keterangan (aktif malam 21 Juli).
const P_PENAGIHAN = pegawai.find((p) => p.divisi === "Penagihan" && p.jabatan === "Staf penagihan")!;
const P_ANALIS = pegawai.find((p) => p.divisi === "Analitik" && p.w !== FADLI && p.w !== DODI && p.jabatan === "Analis data")!;
const P_CS = pegawai.find((p) => p.divisi === "Layanan Nasabah" && p.jabatan === "Staf layanan nasabah")!;
const P_DEV = pegawai.find((p) => p.divisi === "Teknologi" && p.jabatan === "Pengembang aplikasi")!;
const SAKSI_STAF = [P_REZA, P_DODI, P_PENAGIHAN, P_ANALIS, P_CS, P_DEV];
const saksiStafSet = new Set(SAKSI_STAF);

// ─────────────────────────── log login (staf) ───────────────────────────

interface Log { waktu: number; akun: string; jenis: "staf" | "rekening"; device: string; lokasi: string; aksi: string; baris: number | null }
const logs: Log[] = [];
const AKSI_STAF: [string, number][] = [["lihat data", 66], ["ubah data", 18], ["ekspor data", 8], ["kirim pesan", 8]];
function aksiStaf(): [string, number | null] {
  const a = weighted(AKSI_STAF);
  return [a, a === "ekspor data" ? randInt(20, 900) : null];
}
/** Satu hari kerja: login, aktivitas berjeda acak, logout. */
function hariKerja(p: Pegawai, mulai: number, selesai: number, jedaMin: number, jedaMax: number, lokasi: string, device = p.device): void {
  let t = mulai;
  logs.push({ waktu: t, akun: p.akun, jenis: "staf", device, lokasi, aksi: "login", baris: null });
  for (;;) {
    t += randInt(jedaMin, jedaMax) * MENIT + randInt(0, 59);
    if (t >= selesai) break;
    const [aksi, baris] = aksiStaf();
    logs.push({ waktu: t, akun: p.akun, jenis: "staf", device, lokasi, aksi, baris });
  }
  logs.push({ waktu: selesai, akun: p.akun, jenis: "staf", device, lokasi, aksi: "logout", baris: null });
}
/** Aktivitas tertanam: daftar [waktu, aksi, baris?]. */
function tanam(p: Pegawai, device: string, lokasi: string, rows: [number, string, number?][]): void {
  for (const [waktu, aksi, baris] of rows) logs.push({ waktu, akun: p.akun, jenis: "staf", device, lokasi, aksi, baris: baris ?? null });
}
/** Rangkaian aktivitas rapat dari `mulai` sampai `selesai`, jeda tepat sesuai daftar (menit:detik). */
function rangkaian(mulai: number, jeda: number[]): number[] {
  const out = [mulai];
  let t = mulai;
  for (const j of jeda) {
    t += j;
    out.push(t);
  }
  return out;
}

for (const p of pegawai) {
  for (let day = 1; day <= 22; day++) {
    if (isMinggu(day)) continue;
    if (day === 21 && (p === P_FADLI || saksiStafSet.has(p))) continue;
    if (day === 22 && p === P_FADLI) continue;
    if (rand() < 0.05) continue; // cuti/sakit
    const lokasi = p.wfh && rand() < 0.5 ? DISTRIK[p.w.kelurahan]! : "Niagaraya";
    const malam = p.divisi === "Penagihan" && rand() < 0.3;
    const mulai = malam ? at(day, 13, randInt(30, 59), detik()) : at(day, 7, randInt(30, 59), detik());
    const selesai = malam ? at(day, 21, randInt(30, 59), detik()) : at(day, 16, randInt(30, 59), detik()) + randInt(0, 50) * MENIT;
    if (day === 22 && selesai > AKHIR_DATA) continue;
    hariKerja(p, mulai, selesai, 15, 70, lokasi);
  }
}
// Fadli mengumpulkan data sebelum menyerahkannya ke DID: ekspor besar 18-20 Juli.
for (const [day, hh, mm, n] of [[18, 16, 12, 12840], [20, 15, 47, 9316], [20, 16, 2, 7150]] as const) {
  logs.push({ waktu: at(day, hh, mm, 31), akun: P_FADLI.akun, jenis: "staf", device: FADLI_LAPTOP, lokasi: "Niagaraya", aksi: "ekspor data", baris: n });
}

// 21 Juli — Fadli: kantor sampai 20.52, lalu "sesi hantu" dari DV_X pukul 23.40.
{
  const pagi = rangkaian(at(21, 7, 52, 18), Array.from({ length: 22 }, () => randInt(18, 40) * MENIT + detik()));
  tanam(P_FADLI, FADLI_LAPTOP, "Niagaraya", pagi.filter((x) => x < at(21, 16, 30)).map((t, i) => [t, i === 0 ? "login" : pick(["lihat data", "lihat data", "ubah data"])]));
  // Sore-malam rapat: jeda 5-25 menit sejak 16.55 sampai 20.52.
  let t = at(21, 16, 55, 3);
  const sore: [number, string, number?][] = [];
  while (t < at(21, 20, 40, 0)) {
    sore.push([t, pick(["lihat data", "lihat data", "ekspor data", "kirim pesan"])]);
    t += randInt(5, 25) * MENIT + detik();
  }
  sore.push([at(21, 20, 52, 9), "logout"]);
  tanam(P_FADLI, FADLI_LAPTOP, "Niagaraya", sore.map(([w, a]) => (a === "ekspor data" ? [w, a, randInt(200, 1400)] : [w, a])));
  tanam(P_FADLI, DV_X, "Niagaraya", [
    [at(21, 23, 40, 12), "login"],
    [at(21, 23, 41, 30), "lihat data"],
    [at(21, 23, 43, 5), "ekspor data", 1920],
    [at(21, 23, 46, 40), "hapus log", 4812],
    [at(21, 23, 49, 18), "hapus log", 2233],
    [at(21, 23, 51, 2), "logout"],
  ]);
}
// 21 Juli — Reza: aktif di PC kantor sampai 20.38, diam, lalu muncul lagi 23.58 (mengaku lembur tanpa henti).
{
  const siang = rangkaian(at(21, 7, 48, 2), Array.from({ length: 24 }, () => randInt(15, 35) * MENIT + detik()));
  tanam(P_REZA, REZA_PC, "Niagaraya", siang.filter((x) => x < at(21, 18, 0)).map((x, i) => [x, i === 0 ? "login" : pick(["lihat data", "ubah data"])]));
  tanam(P_REZA, REZA_PC, "Niagaraya", [
    [at(21, 18, 4, 40), "ubah data"], [at(21, 18, 22, 15), "lihat data"], [at(21, 18, 47, 51), "ubah data"],
    [at(21, 19, 6, 33), "lihat data"], [at(21, 19, 29, 2), "ubah data"], [at(21, 19, 51, 47), "lihat data"],
    [at(21, 20, 13, 20), "ubah data"], [at(21, 20, 38, 10), "lihat data"],
    [at(21, 23, 58, 20), "login"], [at(22, 0, 4, 55), "ubah data"], [at(22, 0, 19, 31), "lihat data"], [at(22, 0, 31, 6), "logout"],
  ]);
}
// 21 Juli — Dodi: kantor sampai 17.30, lalu acara "Malam Mitra" di Wiralaga Tengah dengan tablet.
{
  const siang = rangkaian(at(21, 7, 41, 55), Array.from({ length: 30 }, () => randInt(15, 35) * MENIT + detik()));
  tanam(P_DODI, DODI_LAPTOP, "Niagaraya", siang.filter((x) => x < at(21, 15, 30)).map((x, i) => [x, i === 0 ? "login" : pick(["lihat data", "ubah data", "kirim pesan"])]));
  tanam(P_DODI, DODI_LAPTOP, "Niagaraya", [[at(21, 15, 52, 0), "kirim pesan"], [at(21, 16, 40, 31), "lihat data"], [at(21, 17, 29, 4), "logout"]]);
  // Jeda tepat (detik). Jeda terpanjang 14:00 (21.12.05 -> 21.26.05).
  const malam: number[] = [];
  let t = at(21, 18, 41, 20);
  malam.push(t);
  while (t < at(21, 21, 0, 0)) {
    t += randInt(4, 11) * MENIT + randInt(0, 50);
    malam.push(t);
  }
  t = at(21, 21, 12, 5);
  malam.push(t, (t += 14 * MENIT));
  while (t < at(21, 23, 22, 0)) {
    t += randInt(4, 12) * MENIT + randInt(0, 30);
    malam.push(t);
  }
  tanam(P_DODI, DODI_TABLET, "Wiralaga Tengah", malam.map((x, i) => [x, i === 0 ? "login" : i === malam.length - 1 ? "logout" : pick(["lihat data", "lihat data", "kirim pesan"])]));
}
/** Saksi staf lain: aktivitas rapat dengan SATU jeda terpanjang `jedaMaks` menit sesudah `posisiJeda`. */
function malamRapat(p: Pegawai, lokasi: string, mulai: number, selesai: number, jedaMaks: number, posisiJeda: number): void {
  const rows: [number, string][] = [[mulai, "login"]];
  let t = mulai;
  let sudah = false;
  while (t < selesai) {
    if (!sudah && t >= posisiJeda) {
      t += jedaMaks * MENIT;
      sudah = true;
    } else {
      t += randInt(3, Math.min(jedaMaks - 4, 18)) * MENIT + randInt(0, 50);
    }
    rows.push([t, pick(["lihat data", "ubah data", "kirim pesan"])]);
  }
  rows.push([t + randInt(2, 6) * MENIT, "logout"]);
  tanam(p, p.device, lokasi, rows);
}
malamRapat(P_PENAGIHAN, "Niagaraya", at(21, 13, 50, 12), at(22, 0, 20, 0), 31, at(21, 21, 40, 0));
malamRapat(P_ANALIS, DISTRIK[P_ANALIS.w.kelurahan]!, at(21, 18, 20, 40), at(21, 23, 50, 0), 44, at(21, 22, 5, 0));
malamRapat(P_CS, "Niagaraya", at(21, 15, 2, 9), at(22, 0, 10, 0), 22, at(21, 20, 15, 0));
malamRapat(P_DEV, "Wiralaga Tengah", at(21, 18, 35, 25), at(21, 23, 40, 0), 37, at(21, 19, 50, 0));
// Hari-hari lain untuk saksi staf ditangani loop umum di atas; 21 Juli pagi sebagian dari mereka di kantor.
hariKerja(P_ANALIS, at(21, 7, 45, 10), at(21, 16, 10, 0), 15, 50, "Niagaraya");
hariKerja(P_DEV, at(21, 7, 50, 41), at(21, 16, 5, 0), 15, 50, "Niagaraya");
hariKerja(P_CS, at(21, 7, 55, 0), at(21, 12, 0, 0), 15, 50, "Niagaraya");

// ─────────────────────────── rekening ───────────────────────────

interface Rekening { nomor: string; bank: string; nik: string | null; nama: string; jenis: string; buka: number }
const rekening: Rekening[] = [];
const usedRek = new Set<string>();
const BANK: [string, string][] = [["Bank Nusa Wiralaga", "71"], ["Bank Niaga Pesisir", "52"], ["Bank Sentosa Raya", "38"], ["Bank Arunika", "64"]];
function newRek(bank: [string, string], nik: string | null, nama: string, jenis: string, buka: number): Rekening {
  let nomor = "";
  do nomor = `${bank[1]}${pad(randInt(0, 99999999), 8)}`;
  while (usedRek.has(nomor));
  usedRek.add(nomor);
  const r = { nomor, bank: bank[0], nik, nama, jenis, buka };
  rekening.push(r);
  return r;
}
const rekPribadi = new Map<string, Rekening>();
for (const w of penduduk) {
  if (w === HANA) continue;
  if (rand() < 0.9 || tertanamNik.has(w.nik)) {
    rekPribadi.set(w.nik, newRek(pick(BANK), w.nik, w.nama, "pribadi", tgl("2012-01-01") + randInt(0, 5000) * HARI));
    if (rand() < 0.15) newRek(pick(BANK), w.nik, w.nama, "pribadi", tgl("2016-01-01") + randInt(0, 3600) * HARI);
  }
}
const REK_PINJOL = newRek(BANK[0]!, null, "PinjamSekejap (Rekening Pencairan)", "badan usaha", tgl("2025-11-03"));
const REK_SDN = newRek(BANK[3]!, null, "PT Sekejap Dana Niaga", "badan usaha", tgl("2025-10-20"));
const USAHA_NAMA = [
  "Toko Grosir Sinar Niaga", "CV Tenun Sutera Niaga", "UD Beras Saudagar", "Toko Elektronik Bintang Niaga", "CV Bahan Bangunan Mahoni",
  "Apotek Sehat Sentra", "UD Sembako Kenari", "Toko Emas Cahaya Pasar", "CV Distribusi Minuman Segar", "Toko Tekstil Bukit Niaga",
  "UD Plastik Pertokoan", "CV Kain Flamboyan", "Toko Sepatu Saudagar", "Rumah Makan Sutera Rasa", "CV Mebel Gudang Lama",
];
const rekUsaha: Rekening[] = USAHA_NAMA.map((nama, i) =>
  newRek(pick(BANK), i === 0 ? MARGARETHA.nik : pick(umum).nik, nama, "usaha", tgl("2015-01-01") + randInt(0, 3000) * HARI),
);
const TOKO_GROSIR = rekUsaha[0]!;
// Rekening bayangan: 40, dibuka 1-14 Juli dengan KTP orang lain (6 penghuni Kos Mawar).
const korbanKtp = shuffle(umum.filter((w) => w.lahir <= "2004" && !pegawaiNik.has(w.nik))).slice(0, 35);
const pemilikBayangan = shuffle([...KOS_MAWAR.filter((w) => w !== HANA), ...korbanKtp]);
const rekBayangan: Rekening[] = pemilikBayangan.map((w, i) =>
  newRek(pick(BANK), w.nik, w.nama, "pribadi", at(1 + Math.floor(i / 3), randInt(9, 15), randInt(0, 59), detik())),
);
const REK_PENAMPUNG = newRek(BANK[1]!, HANA.nik, HANA.nama, "pribadi", at(0, 14, 12, 7)); // 30 Juni
const bayanganSet = new Set(rekBayangan.map((r) => r.nomor));
/** Rekening lawan untuk transaksi acak: bukan rekening jaringan. */
const lawanPool = rekening.filter((r) => !bayanganSet.has(r.nomor) && r !== REK_PENAMPUNG && r !== REK_SDN && r !== REK_PINJOL);

// ─────────────────────────── aduan warga & pinjaman ───────────────────────────

/** Kuota pelapor "tagihan fiktif" per kelurahan: sengaja ada nilai kembar (latihan RANK). */
const KUOTA_FIKTIF: [string, number][] = [
  ["Niagaraya", 74], ["Pasar Niaga", 61], ["Sentra Niaga", 61], ["Kampung Sutera", 55], ["Bukit Niaga", 48],
  ["Sekar Melati", 42], ["Kembangsari", 35], ["Wiyatapura", 35], ["Candrawati", 21], ["Pesisir Baruna", 18],
];
const larangKorban = new Set([...tertanamNik, ...pegawaiNik, ...pemilikBayangan.map((w) => w.nik)]);
const korbanFiktif: Warga[] = [ROSALINA];
for (const [kel, n] of KUOTA_FIKTIF) {
  const calon = shuffle(umum.filter((w) => w.kelurahan === kel && !larangKorban.has(w.nik) && w.lahir <= "2004" && rekPribadi.has(w.nik)));
  const butuh = kel === ROSALINA.kelurahan ? n - 1 : n;
  if (calon.length < butuh) throw new Error(`calon korban ${kel} kurang`);
  korbanFiktif.push(...calon.slice(0, butuh));
}
const korbanSet = new Set(korbanFiktif.map((w) => w.nik));

interface Pinjaman { nik: string; waktu: number; nominal: number; tenor: number; status: string; rek: string | null; device: string; fiktif: boolean }
const pinjaman: Pinjaman[] = [];
// Pinjaman fiktif: 1-2 per korban, 1-20 Juli, cair ke rekening bayangan.
for (const w of korbanFiktif) {
  const n = rand() < 0.3 ? 2 : 1;
  for (let i = 0; i < n; i++) {
    const day = randInt(1, 20);
    const bisa = rekBayangan.filter((r) => r.buka < at(day, 8, 0));
    if (bisa.length === 0) {
      i--;
      continue;
    }
    pinjaman.push({
      nik: w.nik, waktu: at(day, randInt(8, 21), randInt(0, 59), detik()), nominal: bulat(randInt(800_000, 4_800_000), 100_000),
      tenor: pick([14, 21, 30]), status: "cair", rek: pick(bisa).nomor, device: pick(EMULATOR), fiktif: true,
    });
  }
}
// Pinjaman sah: sebagian korban pernah meminjam sendiri sebelum Juli; warga lain sepanjang 2026.
for (const w of korbanFiktif) {
  if (rand() < 0.35) {
    const rek = rekPribadi.get(w.nik)!;
    const dev = ponselWarga.get(w.nik) ?? ponselBaru(tgl("2025-12-01"));
    pinjaman.push({
      nik: w.nik, waktu: tgl("2026-01-05") + randInt(0, 170) * HARI + randInt(8, 21) * JAM + randInt(0, 3599),
      nominal: bulat(randInt(500_000, 3_000_000), 100_000), tenor: pick([14, 30]), status: "cair", rek: rek.nomor, device: dev, fiktif: false,
    });
  }
}
{
  const peminjam = umum.filter((w) => rekPribadi.has(w.nik) && !korbanSet.has(w.nik) && ponselWarga.has(w.nik));
  while (pinjaman.length < 12000) {
    const w = pick(peminjam);
    const waktu = tgl("2026-01-02") + randInt(0, 200) * HARI + randInt(7, 23) * JAM + randInt(0, 3599);
    if (waktu > at(22, 12, 0)) continue;
    const ditolak = rand() < 0.22;
    pinjaman.push({
      nik: w.nik, waktu, nominal: bulat(randInt(500_000, 6_000_000), 100_000), tenor: pick([7, 14, 21, 30]),
      status: ditolak ? "ditolak" : "cair", rek: ditolak ? null : rekPribadi.get(w.nik)!.nomor, device: ponselWarga.get(w.nik)!, fiktif: false,
    });
  }
}
pinjaman.sort((a, b) => a.waktu - b.waktu || a.nik.localeCompare(b.nik));

interface Aduan { tanggal: number; nik: string; kategori: string; rugi: number; ringkasan: string }
const aduan: Aduan[] = [];
const RINGKAS_FIKTIF = [
  "Ditagih untuk pinjaman PinjamSekejap yang tidak pernah diajukan. Penagih menghubungi atasan dan rekan kantor pelapor.",
  "Menerima tagihan beserta denda harian untuk pinjaman yang tidak pernah diterima uangnya. Takut keluar rumah sejak penagih datang.",
  "Tidak pernah mengunduh aplikasi PinjamSekejap, tetapi ditagih setiap hari. Membayar sebagian agar keluarganya berhenti dihubungi.",
  "Nama dan foto KTP pelapor tersebar di grup percakapan dengan tuduhan menunggak. Merasa malu dan cemas.",
  "Ditagih dua pinjaman sekaligus. Penagih menelepon sampai larut malam dan menghubungi orang tua pelapor.",
  "Pinjaman atas NIK pelapor cair ke rekening atas nama orang lain. Bank menolak memblokir karena bukan rekening pelapor.",
];
const RINGKAS_KONTAK = [
  "Menerima pesan berulang yang meminta pelapor menagih utang seorang kenalan. Nomornya didapat dari daftar kontak orang tersebut.",
  "Seluruh grup keluarga menerima pesan bahwa seorang kerabat menunggak pinjaman. Pelapor tidak mengenal aplikasi tersebut.",
  "Ditelepon belasan kali sehari oleh nomor berbeda yang menanyakan keberadaan rekan kerja.",
  "Kantor pelapor menerima kiriman pesan berisi data pribadi seorang karyawan yang dituduh menunggak.",
];
const RINGKAS_BOCOR = [
  "Data KTP pelapor dipakai mendaftar aplikasi pinjaman tanpa sepengetahuannya. Belum ada tagihan.",
  "Menerima kode OTP pendaftaran PinjamSekejap yang tidak pernah diminta.",
  "Foto KTP pelapor muncul di akun penjual data di media sosial.",
];
for (const w of korbanFiktif) {
  const milik = pinjaman.filter((p) => p.fiktif && p.nik === w.nik);
  const tagihan = milik.reduce((s, p) => s + p.nominal, 0);
  const awal = Math.max(...milik.map((p) => p.waktu));
  const rugi = rand() < 0.55 ? bulat(tagihan * (0.2 + rand() * 0.9), 50_000) : 0;
  aduan.push({ tanggal: Math.min(awal + randInt(2, 6) * HARI, at(22, 9, 0)), nik: w.nik, kategori: "tagihan fiktif", rugi, ringkasan: pick(RINGKAS_FIKTIF) });
}
{
  const pool = umum.filter((w) => !korbanSet.has(w.nik) && !pegawaiNik.has(w.nik));
  const sudah = new Set<string>();
  while (aduan.length < 900) {
    const w = pick(pool);
    if (sudah.has(w.nik)) continue;
    sudah.add(w.nik);
    const kontak = rand() < 0.78;
    aduan.push({
      tanggal: at(randInt(4, 22), 0, 0), nik: w.nik, kategori: kontak ? "teror kontak" : "data bocor",
      rugi: kontak && rand() < 0.1 ? bulat(randInt(100_000, 900_000), 50_000) : 0, ringkasan: kontak ? pick(RINGKAS_KONTAK) : pick(RINGKAS_BOCOR),
    });
  }
}
aduan.sort((a, b) => a.tanggal - b.tanggal || a.nik.localeCompare(b.nik));

// ─────────────────────────── transaksi ───────────────────────────

interface Trx { rek: string; waktu: number; jenis: "masuk" | "keluar"; nominal: number; lawan: string | null; ket: string }
const trx: Trx[] = [];
const MULAI_TRX = at(1, 0, 0);
const AKHIR_TRX = at(22, 12, 0);
const acakWaktu = (): number => MULAI_TRX + randInt(0, AKHIR_TRX - MULAI_TRX - 1);
// Pencairan pinjaman (sah dan fiktif) di Juli.
for (const p of pinjaman) {
  if (p.status !== "cair" || p.waktu < MULAI_TRX) continue;
  const cair = p.waktu + randInt(90, 600);
  trx.push({ rek: p.rek!, waktu: cair, jenis: "masuk", nominal: p.nominal, lawan: REK_PINJOL.nomor, ket: "Pencairan PinjamSekejap" });
  if (p.fiktif) {
    const keluar = cair + randInt(60, 270);
    trx.push({ rek: p.rek!, waktu: keluar, jenis: "keluar", nominal: p.nominal, lawan: REK_PENAMPUNG.nomor, ket: "Transfer" });
    trx.push({ rek: REK_PENAMPUNG.nomor, waktu: keluar + randInt(1, 4), jenis: "masuk", nominal: p.nominal, lawan: p.rek!, ket: "Transfer" });
    logs.push({ waktu: keluar - randInt(25, 50), akun: p.rek!, jenis: "rekening", device: DV_X, lokasi: "Niagaraya", aksi: "login", baris: null });
    logs.push({ waktu: keluar, akun: p.rek!, jenis: "rekening", device: DV_X, lokasi: "Niagaraya", aksi: "transfer", baris: null });
  }
}
// Penampung dikuras berkala ke PT Sekejap Dana Niaga; terakhir dikosongkan 21 Juli 23.52.
{
  const tarik = (waktu: number, porsi: number | "habis"): void => {
    const saldo = trx.filter((t) => t.rek === REK_PENAMPUNG.nomor && t.waktu < waktu).reduce((s, t) => s + (t.jenis === "masuk" ? t.nominal : -t.nominal), 0);
    const nominal = porsi === "habis" ? saldo : bulat(saldo * porsi, 1_000_000);
    trx.push({ rek: REK_PENAMPUNG.nomor, waktu, jenis: "keluar", nominal, lawan: REK_SDN.nomor, ket: "Transfer" });
    trx.push({ rek: REK_SDN.nomor, waktu: waktu + 3, jenis: "masuk", nominal, lawan: REK_PENAMPUNG.nomor, ket: "Transfer" });
    logs.push({ waktu: waktu - 42, akun: REK_PENAMPUNG.nomor, jenis: "rekening", device: DV_X, lokasi: "Niagaraya", aksi: "login", baris: null });
    logs.push({ waktu, akun: REK_PENAMPUNG.nomor, jenis: "rekening", device: DV_X, lokasi: "Niagaraya", aksi: "transfer", baris: null });
  };
  tarik(at(6, 23, 10, 14), 0.6);
  tarik(at(11, 23, 5, 40), 0.5);
  tarik(at(16, 23, 20, 8), 0.4);
  tarik(at(21, 23, 52, 30), "habis");
}
// Rekening usaha: volume besar, jeda wajar. Toko Grosir Sinar Niaga terbesar.
rekUsaha.forEach((r, i) => {
  const nMasuk = i === 0 ? 1500 : randInt(300, 650);
  const rata = i === 0 ? 4_100_000 : randInt(4_000_000, 8_500_000);
  for (let k = 0; k < nMasuk; k++) {
    trx.push({ rek: r.nomor, waktu: at(randInt(1, 22), randInt(7, 21), randInt(0, 59), detik()), jenis: "masuk", nominal: bulat(rata * (0.3 + rand() * 1.4), 1000), lawan: rand() < 0.6 ? pick(lawanPool).nomor : null, ket: "Penjualan" });
  }
  for (let k = 0; k < nMasuk / 6; k++) {
    trx.push({ rek: r.nomor, waktu: at(randInt(1, 22), randInt(8, 17), randInt(0, 59), detik()), jenis: "keluar", nominal: bulat(rata * 4 * (0.5 + rand()), 1000), lawan: null, ket: pick(["Bayar pemasok", "Gaji karyawan", "Sewa toko"]) });
  }
});
// Rekening pribadi warga: gaji, belanja, transfer.
{
  const daftar = [...rekPribadi.values()].filter((r) => !bayanganSet.has(r.nomor));
  while (trx.length < 60000) {
    const r = pick(daftar);
    const masuk = rand() < 0.4;
    trx.push({
      rek: r.nomor, waktu: acakWaktu(), jenis: masuk ? "masuk" : "keluar",
      nominal: masuk ? bulat(randInt(50_000, 9_000_000), 1000) : bulat(randInt(20_000, 2_500_000), 1000),
      lawan: rand() < 0.5 ? pick(lawanPool).nomor : null,
      ket: masuk ? pick(["Gaji", "Transfer", "Transfer", "Pengembalian dana"]) : pick(["Belanja", "Transfer", "Bayar tagihan", "Tarik tunai", "Isi saldo DompetRia"]),
    });
  }
}
// Rapikan: waktu unik per rekening, dan di luar rekening bayangan tidak ada "keluar < 6 menit setelah masuk".
{
  const perRek = new Map<string, Trx[]>();
  for (const t of trx) perRek.set(t.rek, [...(perRek.get(t.rek) ?? []), t]);
  const buang = new Set<Trx>();
  for (const [rek, list] of perRek) {
    list.sort((a, b) => a.waktu - b.waktu);
    for (let i = 1; i < list.length; i++) {
      const a = list[i - 1]!;
      const b = list[i]!;
      if (b.waktu <= a.waktu) b.waktu = a.waktu + 1;
      if (!bayanganSet.has(rek) && b.jenis === "keluar" && a.jenis === "masuk" && b.waktu - a.waktu < 6 * MENIT) {
        if (rek === REK_PENAMPUNG.nomor) throw new Error("penarikan penampung terlalu dekat dengan uang masuk");
        b.waktu = a.waktu + randInt(7, 40) * MENIT + detik();
        if (i + 1 < list.length && b.waktu >= list[i + 1]!.waktu) buang.add(b);
      }
    }
  }
  for (let i = trx.length - 1; i >= 0; i--) if (buang.has(trx[i]!)) trx.splice(i, 1);
}

// Login mobile banking warga dan pemilik usaha dari ponsel masing-masing.
for (const r of rekening) {
  if (r.nik === null || bayanganSet.has(r.nomor) || r === REK_PENAMPUNG) continue;
  const dev = ponselWarga.get(r.nik);
  if (!dev) continue;
  const n = r.jenis === "usaha" ? randInt(15, 30) : randInt(0, 4);
  const w = wargaByNik.get(r.nik)!;
  for (let k = 0; k < n; k++) {
    const t = at(randInt(1, 22), randInt(6, 22), randInt(0, 59), detik());
    if (t > AKHIR_DATA) continue;
    logs.push({ waktu: t, akun: r.nomor, jenis: "rekening", device: dev, lokasi: DISTRIK[w.kelurahan]!, aksi: "login", baris: null });
    if (rand() < 0.5) logs.push({ waktu: t + randInt(20, 200), akun: r.nomor, jenis: "rekening", device: dev, lokasi: DISTRIK[w.kelurahan]!, aksi: pick(["cek saldo", "transfer"]), baris: null });
  }
}

// ─────────────────────────── keterangan & laporan ───────────────────────────

interface Ket { nik: string; peran: string; urusan: string | null; ket: string }
const PENEMU = pick(umum.filter((w) => w.kelurahan === "Niagaraya" && !pegawaiNik.has(w.nik) && !korbanSet.has(w.nik)));
const keterangan: Ket[] = [
  { nik: PENEMU.nik, peran: "Petugas kebersihan gudang", urusan: null, ket: "Menemukan mobil Pak Fadli di lahan parkir gudang eks-Pabrik Sutera Niaga pukul 07.20. Mesin mati, pintu tidak terkunci. Malam sebelumnya ia pulang pukul 20.00 dan tidak melihat mobil itu." },
  { nik: NURAINI.nik, peran: "Adik korban", urusan: null, ket: "Pukul 20.55 Fadli menelepon, bilang mau \"menitipkan berkas\" ke seorang kenalan sebelum bertemu DID hari Senin. Ia tidak menyebut nama kenalan itu. Laptop kerjanya tidak pernah pulang." },
  { nik: DODI.nik, peran: "Kepala tim analitik PinjamSekejap (atasan korban)", urusan: "Bertengkar dengan Fadli sekitar pukul 15.40 di ruang tim karena Fadli meminta akses ke data pencairan; Dodi mengancam memberhentikannya.", ket: "Pukul 17.30 berangkat ke acara Malam Mitra PinjamSekejap di Wiralaga Tengah dan memandu demo dasbor dengan tablet sampai acara selesai pukul 23.30." },
  { nik: REZA.nik, peran: "Admin sistem PinjamSekejap", urusan: null, ket: "Lembur di kantor dari sore sampai sekitar 00.30 untuk migrasi server, tidak pernah keluar gedung. Tidak terlalu mengenal Fadli di luar urusan hak akses." },
  { nik: P_PENAGIHAN.w.nik, peran: `${P_PENAGIHAN.jabatan} PinjamSekejap`, urusan: null, ket: "Shift siang sampai tengah malam di kantor, menangani antrean penagihan. Tidak melihat Fadli sesudah pukul 19.00." },
  { nik: P_ANALIS.w.nik, peran: `${P_ANALIS.jabatan} PinjamSekejap`, urusan: "Pernah dimintai Fadli membantu menarik data pencairan, tetapi menolak.", ket: "Kerja dari rumah malam itu menyelesaikan laporan mingguan." },
  { nik: P_CS.w.nik, peran: `${P_CS.jabatan} PinjamSekejap`, urusan: null, ket: "Jaga layanan nasabah sampai tengah malam. Banyak telepon dari warga yang mengaku tidak pernah meminjam." },
  { nik: P_DEV.w.nik, peran: `${P_DEV.jabatan} PinjamSekejap`, urusan: null, ket: "Ikut acara Malam Mitra di Wiralaga Tengah bersama Pak Dodi, membantu demo aplikasi." },
  { nik: MARGARETHA.nik, peran: "Pemilik Toko Grosir Sinar Niaga", urusan: "Nomor rekening tokonya ada di catatan yang ditemukan di meja Fadli.", ket: "Tidak mengenal Fadli. Malam itu menutup toko pukul 21.00 lalu pulang. Rekening toko dipakai ratusan pelanggan setiap hari." },
  { nik: HANA.nik, peran: "Pemilik rekening (penghuni Kos Mawar)", urusan: null, ket: "Tidak pernah membuka rekening di Bank Niaga Pesisir. Salinan KTP-nya disimpan di arsip Kos Mawar." },
  { nik: ROSALINA.nik, peran: "Pelapor aduan", urusan: null, ket: "Ditagih pinjaman PinjamSekejap yang tidak pernah ia ajukan. Pada 10 Juli ponselnya dicuri di pasar dan kartu identitasnya ikut hilang." },
];
for (const w of shuffle(korbanFiktif.filter((x) => x !== ROSALINA)).slice(0, 8)) {
  keterangan.push({ nik: w.nik, peran: "Pelapor aduan", urusan: null, ket: pick(["Tidak pernah meminjam di PinjamSekejap. Sejak ditagih, ia mengganti nomor ponsel.", "Mengaku tidak mengenal korban. Hanya ingin tagihan dihentikan.", "Membayar sebagian tagihan karena takut kantornya terus dihubungi."]) });
}
shuffle(keterangan);

const laporan = [
  { tanggal: "2026-07-20", distrik: "Niagaraya", lokasi: "Kantor Kelurahan Niagaraya", jenis: "Aduan Massal", keterangan: "Ratusan warga melapor ditagih aplikasi pinjaman PinjamSekejap untuk pinjaman yang tidak pernah mereka ajukan. Penagih menghubungi keluarga, atasan, dan seluruh kontak ponsel pelapor." },
  { tanggal: "2026-07-22", distrik: "Niagaraya", lokasi: "Lahan parkir gudang eks-Pabrik Sutera Niaga, Jl. Niaga Barat", jenis: "Kematian Tidak Wajar", keterangan: "Fadli Ramelan, analis data PinjamSekejap, ditemukan tewas di dalam mobilnya pukul 07.20. Perkiraan forensik: meninggal antara pukul 21.00 dan 22.30 WIB, Selasa 21 Juli. Laptop kerja dan ponselnya tidak ditemukan. Polisi menetapkan kasus ini sebagai pembunuhan." },
  { tanggal: "2026-07-22", distrik: "Niagaraya", lokasi: "Divisi Investigasi Data", jenis: "Catatan Penyidik", keterangan: "Korban dijadwalkan menyerahkan data internal PinjamSekejap kepada DID pada Senin 27 Juli. Ia mantan penagih yang pindah ke tim analitik tahun ini." },
  { tanggal: "2026-07-23", distrik: "Niagaraya", lokasi: "Divisi Investigasi Data", jenis: "Catatan Penyidik", keterangan: "Data sitaan: log_login berasal dari server audit terpisah yang tidak bisa dihapus pengguna; aktivitas 'hapus log' hanya menghapus log aplikasi. Rekening dan transaksi dari bank, kartu SIM dari operator seluler. Semua waktu WIB." },
];

// ─────────────────────────── validasi ───────────────────────────

const assert = (cond: boolean, msg: string): void => {
  if (!cond) throw new Error(`seed ch07: ${msg}`);
};
for (const w of TERTANAM) assert(penduduk.filter((p) => p.nama === w.nama).length === 1, `nama ${w.nama} tidak unik`);
for (const p of SAKSI_STAF) assert(penduduk.filter((x) => x.nama === p.w.nama).length >= 1, "saksi staf ada");
assert(new Set(SAKSI_STAF).size === 6, "enam saksi staf berbeda");
assert(korbanFiktif.length === 450, `korban fiktif ${korbanFiktif.length}`);
assert(rekBayangan.length === 40 && new Set(rekBayangan.map((r) => r.nik)).size === 40, "40 rekening bayangan, pemilik berbeda");
{
  // Setiap rekening bayangan menerima minimal satu pencairan fiktif.
  const dipakai = new Set(pinjaman.filter((p) => p.fiktif).map((p) => p.rek));
  assert(rekBayangan.every((r) => dipakai.has(r.nomor)), "semua rekening bayangan dipakai");
}
{
  const total = new Map<string, number>();
  for (const t of trx) if (t.jenis === "masuk") total.set(t.rek, (total.get(t.rek) ?? 0) + t.nominal);
  const urut = [...total.entries()].sort((a, b) => b[1] - a[1]);
  assert(urut[0]![0] === TOKO_GROSIR.nomor, "toko grosir peringkat 1");
  const top10 = new Set(urut.slice(0, 10).map(([r]) => r));
  assert(!top10.has(REK_PENAMPUNG.nomor) && rekBayangan.every((r) => !top10.has(r.nomor)), "penampung/bayangan di luar 10 besar");
  assert(urut[9]![1] !== urut[10]![1], "tidak ada nilai kembar di batas 10 besar");
}
{
  const saldoAkhir = trx.filter((t) => t.rek === REK_PENAMPUNG.nomor).reduce((s, t) => s + (t.jenis === "masuk" ? t.nominal : -t.nominal), 0);
  assert(saldoAkhir === 0, `saldo akhir penampung ${saldoAkhir}`);
  assert(!trx.some((t) => t.rek === REK_PENAMPUNG.nomor && t.waktu > at(21, 23, 52, 30)), "penampung diam sesudah dikosongkan");
}
assert(logs.filter((l) => l.akun === P_FADLI.akun && l.waktu >= at(21, 21, 0)).every((l) => l.device === DV_X), "sesi hantu dari DV_X");
assert(sims.filter((s) => s.device === DV_X).length === 3, "tiga SIM di DV_X");

// ─────────────────────────── tulis berkas ───────────────────────────

mkdirSync(OUT_DIR, { recursive: true });
const HEADER = "-- Dihasilkan oleh scripts/seed/ch07.ts (npm run content:seed:ch07). Jangan diedit manual.";
trx.sort((a, b) => a.waktu - b.waktu || a.rek.localeCompare(b.rek));
logs.sort((a, b) => a.waktu - b.waktu || a.akun.localeCompare(b.akun));
sims.sort((a, b) => a.waktu - b.waktu || a.nomor.localeCompare(b.nomor));
perangkat.sort((a, b) => a.pertama - b.pertama || a.id.localeCompare(b.id));
const rekeningOut = shuffle(rekening.slice());
const pendudukOut = shuffle(penduduk.slice());
const pegawaiOut = shuffle(pegawai.slice());
const files: [string, string][] = [
  ["01_laporan_kejadian.sql", insertSql("laporan_kejadian", ["id", "tanggal", "distrik", "lokasi", "jenis", "keterangan"],
    laporan.map((l, i) => [i + 1, l.tanggal, l.distrik, l.lokasi, l.jenis, l.keterangan]), HEADER)],
  ["02_penduduk.sql", insertSql("penduduk", ["nik", "nama", "jenis_kelamin", "tanggal_lahir", "pekerjaan", "alamat", "kelurahan", "no_kk", "nomor_hp"],
    pendudukOut.map((w) => [w.nik, w.nama, w.jk, w.lahir, w.pekerjaan, w.alamat, w.kelurahan, w.noKk, w.hp]), HEADER)],
  ["03_keterangan_saksi.sql", insertSql("keterangan_saksi", ["id", "nik", "peran", "urusan_dengan_korban", "keterangan"],
    keterangan.map((k, i) => [i + 1, k.nik, k.peran, k.urusan, k.ket]), HEADER)],
  ["04_aduan_warga.sql", insertSql("aduan_warga", ["id", "tanggal", "nik_pelapor", "kategori", "kerugian_rp", "ringkasan"],
    aduan.map((a, i) => [i + 1, fmtTgl(a.tanggal), a.nik, a.kategori, a.rugi, a.ringkasan]), HEADER)],
  ["05_pegawai.sql", insertSql("pegawai", ["nik", "akun_kerja", "divisi", "jabatan", "tanggal_masuk"],
    pegawaiOut.map((p) => [p.w.nik, p.akun, p.divisi, p.jabatan, p.masuk]), HEADER)],
  ["06_perangkat.sql", insertSql("perangkat", ["device_id", "jenis", "merek", "model", "pertama_terlihat"],
    perangkat.map((d) => [d.id, d.jenis, d.merek, d.model, fmtTgl(d.pertama)]), HEADER)],
  ["07_kartu_sim.sql", insertSql("kartu_sim", ["id", "nomor", "nik_terdaftar", "operator_seluler", "device_id", "waktu_pasang"],
    sims.map((s, i) => [i + 1, s.nomor, s.nik, operatorOf(s.nomor), s.device, fmt(s.waktu)]), HEADER)],
  ["08_rekening.sql", insertSql("rekening", ["nomor_rekening", "bank", "nik_pemilik", "nama_pemilik", "jenis", "tanggal_buka"],
    rekeningOut.map((r) => [r.nomor, r.bank, r.nik, r.nama, r.jenis, fmtTgl(r.buka)]), HEADER)],
  ["09_aplikasi_pinjaman.sql", insertSql("aplikasi_pinjaman", ["id", "nik_pemohon", "waktu_pengajuan", "nominal", "tenor_hari", "status", "rekening_tujuan", "device_id"],
    pinjaman.map((p, i) => [i + 1, p.nik, fmt(p.waktu), p.nominal, p.tenor, p.status, p.rek, p.device]), HEADER)],
  ["10_transaksi.sql", insertSql("transaksi", ["id", "nomor_rekening", "waktu", "jenis", "nominal", "rekening_lawan", "keterangan"],
    trx.map((t, i) => [i + 1, t.rek, fmt(t.waktu), t.jenis, t.nominal, t.lawan, t.ket]), HEADER)],
  ["11_log_login.sql", insertSql("log_login", ["id", "waktu", "akun", "jenis_akun", "device_id", "lokasi_ip", "aktivitas", "jumlah_baris"],
    logs.map((l, i) => [i + 1, fmt(l.waktu), l.akun, l.jenis, l.device, l.lokasi, l.aksi, l.baris]), HEADER)],
];
for (const [name, sql] of files) writeFileSync(path.join(OUT_DIR, name), sql);

console.log("seed ch07 — selesai:");
console.log(`  penduduk           ${penduduk.length}`);
console.log(`  keterangan_saksi   ${keterangan.length}`);
console.log(`  aduan_warga        ${aduan.length}`);
console.log(`  pegawai            ${pegawai.length}`);
console.log(`  perangkat          ${perangkat.length}`);
console.log(`  kartu_sim          ${sims.length}`);
console.log(`  rekening           ${rekening.length}`);
console.log(`  aplikasi_pinjaman  ${pinjaman.length}`);
console.log(`  transaksi          ${trx.length}`);
console.log(`  log_login          ${logs.length}`);
console.log(`  DV_X ${DV_X} · penampung ${REK_PENAMPUNG.nomor} · toko grosir ${TOKO_GROSIR.nomor}`);
console.log(`  Reza ${REZA.nik} · Fadli ${FADLI.nik} · Dodi ${DODI.nik}`);
console.log(`  saksi staf: ${SAKSI_STAF.map((p) => p.akun).join(", ")}`);
