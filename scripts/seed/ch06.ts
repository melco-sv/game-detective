#!/usr/bin/env -S npx tsx
/**
 * Generator data seed Bab 6 — "Selisih Satu Jam di Pelabuhan".
 *
 * Deterministik: PRNG mulberry32 dengan seed tetap, jadi menjalankan ulang
 * script ini menghasilkan berkas SQL yang byte-per-byte sama. Hasilnya
 * ditulis ke content/chapters/06-selisih-satu-jam-di-pelabuhan/seed/*.sql
 * dan DI-COMMIT (pipeline build-content hanya membaca .sql).
 *
 * Pemakaian: `npm run content:seed:ch06` lalu `npm run content:build`.
 *
 * Malam kejadian: Selasa 21 Juli 2026, perkiraan waktu kematian 21.30-22.00 WIB.
 * Rantai bukti (data tertanam):
 * - Kontainer LBLU 418207-3 (kopi, forwarder PT Lintas Baruna Logistik) ditahan
 *   Hasan Wiradinata pada 20 Juli, tetapi keluar pelabuhan 22 Juli 06.15. Satu-
 *   satunya kontainer berstatus 'ditahan' yang punya waktu_keluar.
 * - Kartu akses Hasan: masuk Gudang C 21.22, lalu 'buka segel' kontainer itu
 *   pukul 22.20 dan keluar 22.24, 20 menit setelah batas perkiraan kematian.
 * - Ardian Saputro (agen forwarder) mengaku masih di KM Lunggara Jaya yang
 *   "sandar 22.05". Jadwal kapal mencatat waktu setempat pelabuhan asal (Teluk
 *   Sirih, WITA): dalam WIB kapal itu sandar 21.05. CCTV menempatkannya di
 *   Lorong Gudang C pukul 21.36 dan 22.17.
 * - Pengecoh: Sutrisno Adiwijaya bertengkar dengan Hasan di Gudang C sore itu,
 *   tetapi shift siangnya (tanpa jam keluar) dan CCTV menempatkannya di
 *   Terminal Penumpang sepanjang malam.
 *
 * Semua nama, NIK, pelabuhan, pulau, kapal, dan perusahaan FIKTIF. Semua tokoh dewasa.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const OUT_DIR = path.resolve(import.meta.dirname, "..", "..", "content", "chapters", "06-selisih-satu-jam-di-pelabuhan", "seed");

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

const rand = mulberry32(20260721);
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

/** Waktu dalam DETIK sejak 2026-07-01 00:00 WIB. */
const MENIT = 60;
const JAM = 3600;
const HARI = 86400;
const at = (day: number, hh: number, mm: number, ss = 0): number => (day - 1) * HARI + hh * JAM + mm * MENIT + ss;
function fmt(t: number): string {
  const day = Math.floor(t / HARI) + 1;
  const mod = t % HARI;
  return `2026-07-${pad(day)} ${pad(Math.floor(mod / JAM))}:${pad(Math.floor((mod % JAM) / MENIT))}:${pad(mod % MENIT)}`;
}
const hariKe = (t: number): number => Math.floor(t / HARI) + 1;
const jamKe = (t: number): number => Math.floor((t % HARI) / JAM);
const detik = (): number => randInt(0, 59);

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
  "Perawat", "Sopir lepas", "Montir", "Kurir paket", "Nelayan", "Pelaut", "Penjahit", "Pegawai bank",
  "Pensiunan", "Buruh pabrik", "Pemilik warung", "Pedagang ikan", "Sopir truk",
];
const KEL: Record<string, number> = {
  "Pesisir Baruna": 7, "Tanjung Baruna": 7, "Kampung Bahari": 7, Dermaga: 2, Niagaraya: 5, "Sekar Melati": 8,
  Kembangsari: 4, Wiyatapura: 6, "Gerbang Timur": 1, Candrawati: 3,
};
const KEL_PESISIR = ["Pesisir Baruna", "Tanjung Baruna", "Kampung Bahari", "Dermaga"];
const KEL_LAIN = ["Niagaraya", "Sekar Melati", "Kembangsari", "Wiyatapura", "Gerbang Timur", "Candrawati"];
const JALAN = [
  "Jl. Bahari", "Jl. Teluk", "Jl. Mercusuar", "Jl. Nelayan", "Jl. Dermaga Raya", "Jl. Camar", "Jl. Kerapu",
  "Jl. Tongkol", "Jl. Pelabuhan Lama", "Jl. Pasir Putih", "Jl. Karang", "Jl. Melati", "Jl. Kenanga",
  "Jl. Cempaka", "Jl. Niaga Raya", "Jl. Seruni", "Gg. Nelayan II", "Jl. Pantai Baruna",
];

const usedNik = new Set<string>();
const usedKk = new Set<string>();
const usedHp = new Set<string>();

function newNik(kel: string, lahir: string, jk: "L" | "P"): string {
  const [y, m, d] = lahir.split("-").map(Number) as [number, number, number];
  let nik = "";
  do nik = `9971${pad(KEL[kel] ?? 7)}${pad(jk === "P" ? d + 40 : d)}${pad(m)}${pad(y % 100)}${pad(randInt(1, 9999), 4)}`;
  while (usedNik.has(nik));
  usedNik.add(nik);
  return nik;
}
function newKk(kel: string): string {
  let kk = "";
  do kk = `9971${pad(KEL[kel] ?? 7)}${pad(randInt(1, 28))}${pad(randInt(1, 12))}${pad(randInt(10, 25))}${pad(randInt(0, 9999), 4)}`;
  while (usedKk.has(kk));
  usedKk.add(kk);
  return kk;
}
function newHp(): string {
  let hp = "";
  do hp = `08${pick(["11", "12", "13", "21", "22", "52", "53", "57", "77", "78", "81", "95", "96"])}${pad(randInt(0, 99999999), 8)}`;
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

// ─────────────────────────── tokoh tertanam ───────────────────────────

const HASAN = newWarga("Hasan Wiradinata", "L", "1979-03-14", "Pemeriksa kargo", "Jl. Bahari No. 21", "Tanjung Baruna");
const ARDIAN = newWarga("Ardian Saputro", "L", "1988-09-02", "Agen forwarder", "Jl. Teluk No. 8", "Dermaga");
const SUTRISNO = newWarga("Sutrisno Adiwijaya", "L", "1975-12-19", "Buruh bongkar muat", "Gg. Nelayan II No. 5", "Kampung Bahari");
const MELINDA = newWarga("Melinda Kosasih", "P", "1990-05-27", "Wiraswasta", "Jl. Niaga Raya No. 112", "Niagaraya");
const YOSEF = newWarga("Yosef Manuhutu", "L", "1972-07-08", "Kepala regu pemeriksa kargo", "Jl. Mercusuar No. 3", "Pesisir Baruna");
const TERSANGKA = [ARDIAN, SUTRISNO, MELINDA, YOSEF];
const TERTANAM = [HASAN, ...TERSANGKA];
const PLANTED_NAMES = new Set(TERTANAM.map((w) => w.nama.toLowerCase()));

// ─────────────────────────── penduduk ───────────────────────────

const penduduk: Warga[] = [...TERTANAM];
while (penduduk.length < 3000) {
  const kel = rand() < 0.55 ? pick(KEL_PESISIR) : pick(KEL_LAIN);
  const jk: "L" | "P" = rand() < 0.5 ? "L" : "P";
  const nama = `${jk === "L" ? pick(NAMA_L) : pick(NAMA_P)} ${pick(NAMA_BELAKANG)}`;
  if (PLANTED_NAMES.has(nama.toLowerCase())) continue;
  const lahir = `${randInt(1955, 2005)}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))}`;
  const w = newWarga(nama, jk, lahir, pick(PEKERJAAN), `${pick(JALAN)} No. ${randInt(1, 160)}`, kel);
  if (rand() < 0.08) w.hp = null;
  penduduk.push(w);
}
const tertanamNik = new Set(TERTANAM.map((w) => w.nik));

// ─────────────────────────── petugas pelabuhan ───────────────────────────

type KodeShift = "P" | "S" | "M";
interface Petugas {
  w: Warga;
  jabatan: string;
  lokasiTetap: string | null; // null = lokasi diundi per hari
  rot: number;
  libur: number;
}
const GUDANG = ["Gudang A", "Gudang B", "Gudang C"];
const LOKASI_BURUH = ["Dermaga Kargo", "Lapangan Penumpukan", "Terminal Penumpang", "Area Gudang"];
const LOKASI_KEAMANAN = ["Gerbang Utama", "Area Gudang", "Terminal Penumpang"];
const calonPetugas = shuffle(penduduk.filter((w) => !tertanamNik.has(w.nik) && w.lahir >= "1968" && w.lahir <= "2002"));
const petugas: Petugas[] = [];
{
  let k = 0;
  const ambil = (n: number, jabatan: string, lokasi: () => string | null): void => {
    for (let i = 0; i < n; i++) {
      const w = calonPetugas[k++]!;
      w.pekerjaan = jabatan;
      petugas.push({ w, jabatan, lokasiTetap: lokasi(), rot: i % 3, libur: randInt(0, 6) });
    }
  };
  ambil(12, "Pemeriksa kargo", () => pick(GUDANG));
  ambil(60, "Buruh bongkar muat", () => null);
  ambil(30, "Petugas keamanan", () => null);
  ambil(30, "Petugas terminal", () => "Terminal Penumpang");
  ambil(18, "Operator crane", () => "Dermaga Kargo");
}
petugas.push(
  { w: HASAN, jabatan: "Pemeriksa kargo", lokasiTetap: "Gudang C", rot: 0, libur: 3 },
  { w: YOSEF, jabatan: "Kepala regu pemeriksa", lokasiTetap: "Kantor Pemeriksaan", rot: 0, libur: 4 },
  { w: SUTRISNO, jabatan: "Buruh bongkar muat", lokasiTetap: "Terminal Penumpang", rot: 1, libur: 2 },
);
const petugasNik = new Set(petugas.map((p) => p.w.nik));
const SATPAM = petugas.find((p) => p.jabatan === "Petugas keamanan")!;

interface Shift { nik: string; jabatan: string; lokasi: string; day: number; kode: KodeShift; masuk: number; keluar: number | null }
const MULAI: Record<KodeShift, number> = { P: 7, S: 15, M: 23 };
const shifts: Shift[] = [];
const overrideShift = new Map<string, Shift>();
const ov = (p: Petugas, day: number, kode: KodeShift, lokasi: string, masuk: number, keluar: number | null): void => {
  overrideShift.set(`${p.w.nik}|${day}`, { nik: p.w.nik, jabatan: p.jabatan, lokasi, day, kode, masuk, keluar });
};
const pHasan = petugas.find((p) => p.w === HASAN)!;
const pYosef = petugas.find((p) => p.w === YOSEF)!;
const pSutrisno = petugas.find((p) => p.w === SUTRISNO)!;
ov(pHasan, 20, "P", "Gudang C", at(20, 6, 55, 12), at(20, 15, 6, 40));
ov(pHasan, 21, "P", "Gudang C", at(21, 6, 57, 3), at(21, 15, 8, 21));
ov(pYosef, 21, "P", "Kantor Pemeriksaan", at(21, 6, 48, 30), at(21, 15, 21, 10));
ov(pSutrisno, 20, "S", "Terminal Penumpang", at(20, 14, 55, 2), at(20, 23, 9, 44));
ov(pSutrisno, 21, "S", "Terminal Penumpang", at(21, 14, 52, 30), null);
ov(SATPAM, 21, "S", "Area Gudang", at(21, 14, 50, 10), at(21, 23, 5, 30));

for (const p of petugas) {
  for (let day = 1; day <= 21; day++) {
    const o = overrideShift.get(`${p.w.nik}|${day}`);
    if (o) {
      shifts.push(o);
      continue;
    }
    if ((day + p.libur) % 7 === 0) continue;
    const minggu = Math.floor((day - 1) / 7);
    const pemeriksa = p.jabatan === "Pemeriksa kargo" || p.jabatan === "Kepala regu pemeriksa";
    let kode: KodeShift = pemeriksa ? (["P", "S"] as const)[(minggu + p.rot) % 2]! : (["P", "S", "M"] as const)[(minggu + p.rot) % 3]!;
    // Malam kejadian, Gudang C hanya dijaga satpam: pemeriksa Gudang C lain bertugas pagi.
    if (day === 21 && p.lokasiTetap === "Gudang C") kode = "P";
    const lokasi = p.lokasiTetap ?? (p.jabatan === "Petugas keamanan" ? pick(LOKASI_KEAMANAN) : pick(LOKASI_BURUH));
    const masuk = at(day, MULAI[kode], 0) - randInt(1, 15) * MENIT + detik();
    const keluar = rand() < 0.03 ? null : at(day, MULAI[kode], 0) + 8 * JAM + randInt(0, 25) * MENIT + detik();
    shifts.push({ nik: p.w.nik, jabatan: p.jabatan, lokasi, day, kode, masuk, keluar });
  }
}
// Sutrisno satu-satunya tersangka yang lupa absen pulang pada 21 Juli; pengecoh lain tidak.
const petugasByNik = new Map(petugas.map((p) => [p.w.nik, p]));

// ─────────────────────────── pelabuhan & kapal ───────────────────────────

type Zona = "WIB" | "WITA" | "WIT";
interface Pelabuhan { kode: string; nama: string; pulau: string; zona: Zona }
const PELABUHAN: Pelabuhan[] = [
  { kode: "BRN", nama: "Pelabuhan Baruna", pulau: "Wiralaga", zona: "WIB" },
  { kode: "MDR", nama: "Pelabuhan Mandira", pulau: "Pulau Mandira", zona: "WIB" },
  { kode: "SKL", nama: "Pelabuhan Sekar Laut", pulau: "Pulau Sekar Laut", zona: "WIB" },
  { kode: "PCB", nama: "Pelabuhan Pancabaya", pulau: "Pulau Pancabaya", zona: "WIB" },
  { kode: "TSR", nama: "Pelabuhan Teluk Sirih", pulau: "Pulau Lunggara", zona: "WITA" },
  { kode: "KWN", nama: "Pelabuhan Kuala Wening", pulau: "Pulau Lunggara", zona: "WITA" },
  { kode: "RTL", nama: "Pelabuhan Rantaula", pulau: "Pulau Rantaula", zona: "WITA" },
  { kode: "KRS", nama: "Pelabuhan Karangsela", pulau: "Pulau Karangsela", zona: "WITA" },
  { kode: "SRN", nama: "Pelabuhan Saranu", pulau: "Pulau Saranu", zona: "WIT" },
  { kode: "WLR", nama: "Pelabuhan Weluri", pulau: "Pulau Weluri", zona: "WIT" },
];
const OFFSET: Record<Zona, number> = { WIB: 0, WITA: JAM, WIT: 2 * JAM };
const zonaOf = (kode: string): Zona => PELABUHAN.find((p) => p.kode === kode)!.zona;
/** Lama pelayaran (menit) per pasangan pelabuhan. */
const RUTE: [string, string, number, number][] = [
  ["BRN", "MDR", 300, 14], ["BRN", "SKL", 420, 12], ["BRN", "PCB", 540, 10], ["BRN", "TSR", 750, 12],
  ["BRN", "KWN", 840, 9], ["BRN", "RTL", 960, 8], ["BRN", "KRS", 1080, 7], ["BRN", "SRN", 1680, 6],
  ["BRN", "WLR", 1920, 5], ["MDR", "SKL", 240, 3], ["TSR", "KWN", 180, 3], ["RTL", "KRS", 240, 2],
  ["SRN", "WLR", 300, 2], ["KWN", "RTL", 360, 2],
];
const KAPAL_A = ["Bahari", "Samudra", "Mutiara", "Tunas", "Cahaya", "Bintang", "Arus", "Gelombang", "Angin", "Karang", "Laut", "Pesisir", "Camar", "Lumba", "Pelangi"];
const KAPAL_B = ["Jaya", "Permai", "Lestari", "Sejati", "Mas", "Biru", "Timur", "Selatan", "Indah", "Express", "Sentosa", "Raya", "Utama", "Abadi"];
const namaKapal = shuffle(KAPAL_A.flatMap((a) => KAPAL_B.map((b) => `KM ${a} ${b}`)));

type Jenis = "Penumpang" | "Roro" | "Kargo";
interface Voyage { id: number; kapal: string; jenis: Jenis; asal: string; tujuan: string; dep: number; arr: number }
const voyages: Voyage[] = [];
const END = at(22, 6, 0);
const LJ = "KM Lunggara Jaya";
// KM Lunggara Jaya: tiap hari ganjil Teluk Sirih -> Baruna (09.35 WITA), hari genap Baruna -> Teluk Sirih (08.00 WIB).
for (let d = 1; d <= 21; d++) {
  if (d % 2 === 1) voyages.push({ id: 0, kapal: LJ, jenis: "Penumpang", asal: "TSR", tujuan: "BRN", dep: at(d, 8, 35), arr: at(d, 21, 5) });
  else voyages.push({ id: 0, kapal: LJ, jenis: "Penumpang", asal: "BRN", tujuan: "TSR", dep: at(d, 8, 0), arr: at(d, 20, 30) });
}
{
  let k = 0;
  while (voyages.length < 2000) {
    const kapal = namaKapal[k++]!;
    const jenis = weighted([["Penumpang", 45], ["Roro", 25], ["Kargo", 30]] as const);
    const [a, b, menit] = weighted(RUTE.map((r) => [r, r[3]] as const));
    let di = rand() < 0.5 ? a : b;
    let t = at(1, randInt(0, 23), pick([0, 15, 30, 45])) + randInt(0, 1) * HARI;
    for (;;) {
      const dur = (menit + randInt(-6, 9) * 5) * MENIT;
      if (t + dur > END) break;
      const ke = di === a ? b : a;
      voyages.push({ id: 0, kapal, jenis, asal: di, tujuan: ke, dep: t, arr: t + dur });
      t = t + dur + randInt(36, 144) * 5 * MENIT;
      di = ke;
    }
  }
}
voyages.sort((x, y) => x.dep - y.dep || x.kapal.localeCompare(y.kapal));
voyages.forEach((v, i) => (v.id = i + 1));
const tercatat = (v: Voyage, t: number): number => t + OFFSET[zonaOf(v.asal)];
const ljHari = (d: number): Voyage => voyages.find((v) => v.kapal === LJ && hariKe(v.dep) === d)!;
const VOY_KEJADIAN = ljHari(21);

// ─────────────────────────── manifes penumpang ───────────────────────────

interface Penumpang { idJadwal: number; nik: string; kelas: string }
const penumpang: Penumpang[] = [];
const sudahNaik = new Set<string>();
const naik = (v: Voyage, nik: string, kelas: string): boolean => {
  const key = `${v.id}|${nik}`;
  if (sudahNaik.has(key)) return false;
  sudahNaik.add(key);
  penumpang.push({ idJadwal: v.id, nik, kelas });
  return true;
};
const kelasAcak = (v: Voyage): string => (v.jenis === "Roro" ? "Ekonomi" : weighted([["Ekonomi", 75], ["Bisnis", 20], ["VIP", 5]] as const));
// Ardian: pulang-pergi Pulau Lunggara dua kali bulan ini.
for (const d of [2, 5, 18, 21]) naik(ljHari(d), ARDIAN.nik, "Bisnis");
const poolPenumpang = penduduk.filter((w) => !tertanamNik.has(w.nik) && !petugasNik.has(w.nik));
const rekanKapal: Warga[] = [];
while (rekanKapal.length < 34) {
  const w = pick(poolPenumpang);
  if (naik(VOY_KEJADIAN, w.nik, kelasAcak(VOY_KEJADIAN))) rekanKapal.push(w);
}
{
  const bisaPenumpang = voyages.filter((v) => v.jenis !== "Kargo");
  const bobot = bisaPenumpang.map((v) => [v, v.jenis === "Penumpang" ? 3 : 1] as const);
  while (penumpang.length < 30000) {
    const v = weighted(bobot);
    naik(v, pick(poolPenumpang).nik, kelasAcak(v));
  }
}

// ─────────────────────────── manifes kargo ───────────────────────────

const FORWARDER: [string, string, number][] = [
  ["PT Lintas Baruna Logistik", "LBLU", 6], ["PT Samudra Kargo Wiralaga", "SKWU", 22], ["PT Bahari Ekspres Pesisir", "BEPU", 18],
  ["PT Dermaga Jaya Logistik", "DJLU", 20], ["PT Arus Timur Forwarding", "ATFU", 16], ["PT Pesisir Mitra Kargo", "PMKU", 18],
];
const PENGIRIM: [string, string][] = [
  ["CV Hasil Laut Lunggara", "Ikan beku"], ["UD Kopra Rantaula", "Kopra"], ["PT Semen Karangsela", "Semen"],
  ["PT Pupuk Tani Mandira", "Pupuk"], ["CV Kakao Weluri", "Biji kakao"], ["UD Rumput Laut Saranu", "Rumput laut kering"],
  ["CV Mebel Sekar Laut", "Mebel kayu"], ["PT Beras Pancabaya", "Beras"], ["PT Gula Nusa Wiralaga", "Gula pasir"],
  ["CV Suku Cadang Bahari", "Suku cadang motor"], ["PT Tekstil Kuala Wening", "Kain tekstil"], ["PT Tirta Pancabaya", "Air mineral kemasan"],
  ["PT Pangan Sejahtera Wiralaga", "Mi instan"], ["CV Keramik Rantaula", "Keramik lantai"], ["UD Cengkih Lunggara", "Cengkih kering"],
  ["CV Pala Weluri", "Pala kering"], ["PT Kayu Lapis Saranu", "Kayu lapis"], ["CV Aspal Karangsela", "Aspal drum"],
];
const usedKontainer = new Set<string>();
function newKontainer(prefix: string): string {
  let no = "";
  do no = `${prefix} ${pad(randInt(100000, 999999), 6)}-${randInt(0, 9)}`;
  while (usedKontainer.has(no));
  usedKontainer.add(no);
  return no;
}
const KONTAINER_KOPI = "LBLU 418207-3";
usedKontainer.add(KONTAINER_KOPI);

interface Kargo {
  idJadwal: number; nomor: string; pengirim: string; forwarder: string; isi: string; berat: number;
  status: string; pemeriksa: string | null; periksa: number | null; keluar: number | null;
}
const SNAPSHOT = at(22, 9, 0);
const BATAS_PERIKSA = at(21, 22, 0);
const pemeriksaPada = new Map<string, string[]>(); // `${day}|${kode}` -> NIK
for (const s of shifts) {
  if (s.jabatan !== "Pemeriksa kargo") continue;
  const key = `${s.day}|${s.kode}`;
  pemeriksaPada.set(key, [...(pemeriksaPada.get(key) ?? []), s.nik]);
}
const kargo: Kargo[] = [];
{
  const keBaruna = voyages.filter((v) => v.tujuan === "BRN" && v.jenis !== "Penumpang");
  const bobot = keBaruna.map((v) => [v, v.jenis === "Kargo" ? 5 : 2] as const);
  const bobotFw = FORWARDER.map((f) => [f, f[2]] as const);
  while (kargo.length < 20000) {
    const v = weighted(bobot);
    const [fw, prefix] = weighted(bobotFw);
    const [pengirim, isi] = pick(PENGIRIM);
    let periksa = v.arr + randInt(60, 30 * 60) * MENIT + detik();
    const day = hariKe(periksa);
    if (jamKe(periksa) < 7 || (jamKe(periksa) === 7 && (periksa % JAM) < 10 * MENIT)) periksa = at(day, 7, randInt(10, 59), detik());
    else if (jamKe(periksa) >= 23) periksa = at(day + 1, 7, randInt(10, 59), detik());
    let pemeriksa: string | null = null;
    let status = "lolos";
    let keluar: number | null = null;
    if (periksa > BATAS_PERIKSA) {
      status = "menunggu";
    } else {
      const daftar = pemeriksaPada.get(`${hariKe(periksa)}|${jamKe(periksa) < 15 ? "P" : "S"}`);
      if (!daftar || daftar.length === 0) continue;
      pemeriksa = pick(daftar);
      keluar = periksa + randInt(2 * 60, 40 * 60) * MENIT + detik();
      if (keluar > SNAPSHOT) keluar = null;
    }
    kargo.push({
      idJadwal: v.id, nomor: newKontainer(prefix), pengirim, forwarder: fw, isi, berat: bulat(randInt(4000, 26000), 50),
      status, pemeriksa, periksa: status === "menunggu" ? null : periksa, keluar,
    });
  }
}
// Sembilan kontainer lain ditahan sepanjang Juli; semuanya masih di pelabuhan.
{
  const calon = shuffle(kargo.filter((k) => k.periksa !== null && hariKe(k.periksa) >= 3 && hariKe(k.periksa) <= 20 && k.forwarder !== "PT Lintas Baruna Logistik"));
  const isiTahan = new Set<string>();
  let n = 0;
  for (const k of calon) {
    if (n === 9) break;
    if (isiTahan.has(k.isi)) continue;
    isiTahan.add(k.isi);
    k.status = "ditahan";
    k.keluar = null;
    n++;
  }
}
// Kontainer kopi: tiba 19 Juli dari Pulau Lunggara, ditahan Hasan 20 Juli 10.42, keluar 22 Juli 06.15.
const VOY_KOPI = voyages.find((v) => v.tujuan === "BRN" && v.jenis === "Kargo" && zonaOf(v.asal) === "WITA" && hariKe(v.arr) === 19)!;
kargo.push({
  idJadwal: VOY_KOPI.id, nomor: KONTAINER_KOPI, pengirim: "CV Kopi Puncak Sirih", forwarder: "PT Lintas Baruna Logistik",
  isi: "Kopi bubuk spesial", berat: 18400, status: "ditahan", pemeriksa: HASAN.nik, periksa: at(20, 10, 42, 18), keluar: at(22, 6, 15, 27),
});
shuffle(kargo);
kargo.sort((a, b) => a.idJadwal - b.idJadwal);

// ─────────────────────────── akses gudang ───────────────────────────

interface Akses { waktu: number; nik: string; gudang: string; aksi: "masuk" | "keluar" | "buka segel"; kontainer: string | null }
const akses: Akses[] = [];
const gudangPemeriksa = (nik: string): string => {
  const p = petugasByNik.get(nik)!;
  return GUDANG.includes(p.lokasiTetap ?? "") ? p.lokasiTetap! : "Gudang A";
};
for (const k of kargo) {
  if (k.periksa === null || k.pemeriksa === null || k.nomor === KONTAINER_KOPI) continue;
  if (rand() < 0.08) akses.push({ waktu: k.periksa, nik: k.pemeriksa, gudang: gudangPemeriksa(k.pemeriksa), aksi: "buka segel", kontainer: k.nomor });
}
// Masuk/keluar harian pemeriksa (kecuali hari-hari tertanam Hasan).
for (const s of shifts) {
  if (s.jabatan !== "Pemeriksa kargo") continue;
  if (s.nik === HASAN.nik && (s.day === 20 || s.day === 21)) continue;
  const g = gudangPemeriksa(s.nik);
  const akhir = s.keluar ?? at(s.day, MULAI[s.kode], 0) + 8 * JAM;
  akses.push({ waktu: s.masuk + randInt(4, 12) * MENIT, nik: s.nik, gudang: g, aksi: "masuk", kontainer: null });
  if (rand() < 0.6) {
    const k1 = s.masuk + randInt(3 * 60, 4 * 60) * MENIT + detik();
    akses.push({ waktu: k1, nik: s.nik, gudang: g, aksi: "keluar", kontainer: null }, { waktu: k1 + randInt(20, 50) * MENIT, nik: s.nik, gudang: g, aksi: "masuk", kontainer: null });
  }
  akses.push({ waktu: akhir - randInt(3, 12) * MENIT, nik: s.nik, gudang: g, aksi: "keluar", kontainer: null });
}
// Hasan, 20 dan 21 Juli.
akses.push(
  { waktu: at(20, 7, 8, 41), nik: HASAN.nik, gudang: "Gudang C", aksi: "masuk", kontainer: null },
  { waktu: at(20, 10, 42, 18), nik: HASAN.nik, gudang: "Gudang C", aksi: "buka segel", kontainer: KONTAINER_KOPI },
  { waktu: at(20, 15, 1, 5), nik: HASAN.nik, gudang: "Gudang C", aksi: "keluar", kontainer: null },
  { waktu: at(21, 7, 6, 12), nik: HASAN.nik, gudang: "Gudang C", aksi: "masuk", kontainer: null },
  { waktu: at(21, 15, 2, 47), nik: HASAN.nik, gudang: "Gudang C", aksi: "keluar", kontainer: null },
  { waktu: at(21, 21, 22, 0), nik: HASAN.nik, gudang: "Gudang C", aksi: "masuk", kontainer: null },
  { waktu: at(21, 22, 20, 0), nik: HASAN.nik, gudang: "Gudang C", aksi: "buka segel", kontainer: KONTAINER_KOPI },
  { waktu: at(21, 22, 24, 0), nik: HASAN.nik, gudang: "Gudang C", aksi: "keluar", kontainer: null },
);
{
  const shiftGudang = shifts.filter((s) => (s.lokasi === "Area Gudang" || s.lokasi === "Lapangan Penumpukan") && !tertanamNik.has(s.nik) && s.nik !== SATPAM.w.nik);
  while (akses.length < 15000) {
    const s = pick(shiftGudang);
    const masuk = s.masuk + randInt(15, 7 * 60) * MENIT + detik();
    const keluar = masuk + randInt(5, 90) * MENIT + detik();
    const gudang = pick(GUDANG);
    // Malam kejadian, Gudang C hanya dibuka kartu Hasan.
    if (gudang === "Gudang C" && keluar >= at(21, 20, 0) && masuk <= at(22, 6, 0)) continue;
    if (masuk > at(21, 23, 59)) continue;
    akses.push({ waktu: masuk, nik: s.nik, gudang, aksi: "masuk", kontainer: null }, { waktu: keluar, nik: s.nik, gudang, aksi: "keluar", kontainer: null });
  }
}

// ─────────────────────────── CCTV pelabuhan ───────────────────────────

const CAM = {
  GERBANG: "Gerbang Utama", TUNGGU: "Terminal Penumpang - Ruang Tunggu", DATANG: "Terminal Penumpang - Pintu Kedatangan",
  DERMAGA: "Dermaga Kargo", LAPANGAN: "Lapangan Penumpukan", GA: "Lorong Gudang A", GB: "Lorong Gudang B", GC: "Lorong Gudang C",
  KANTOR: "Kantor Otoritas Pelabuhan", KANTIN: "Kantin Pelabuhan",
} as const;
const SEMUA_CAM = Object.values(CAM);
interface Cctv { waktu: number; lok: string; nik: string | null }
const cctv: Cctv[] = [];
const lihat = (nik: string | null, lok: string, ...ts: number[]): void => {
  for (const t of ts) cctv.push({ waktu: t, lok, nik });
};
/** Kegiatan normal tokoh tertanam (hari-hari sebelum kejadian). */
function latarPetugas(w: Warga, cams: string[], n: number): void {
  const hari = shuffle(shifts.filter((s) => s.nik === w.nik && s.day <= 17));
  for (const s of hari.slice(0, n)) lihat(w.nik, pick(cams), s.masuk + randInt(30, 7 * 60) * MENIT + detik());
}
latarPetugas(HASAN, [CAM.GC, CAM.GERBANG, CAM.KANTIN, CAM.KANTOR], 14);
latarPetugas(YOSEF, [CAM.KANTOR, CAM.GA, CAM.GB, CAM.GC, CAM.GERBANG], 12);
latarPetugas(SUTRISNO, [CAM.TUNGGU, CAM.DATANG, CAM.DERMAGA, CAM.KANTIN], 14);
for (const d of [1, 6, 7, 8, 9, 10, 11, 13, 14, 15, 16, 17]) {
  if (rand() < 0.3) continue;
  lihat(ARDIAN.nik, pick([CAM.KANTOR, CAM.GERBANG, CAM.LAPANGAN, CAM.DERMAGA]), at(d, randInt(9, 16), randInt(0, 59), detik()));
}
lihat(ARDIAN.nik, CAM.DATANG, at(5, 21, 14, 8));
lihat(ARDIAN.nik, CAM.TUNGGU, at(2, 7, 31, 50), at(18, 7, 28, 16));

// 20 Juli: Hasan menahan kontainer; Melinda datang memprotes.
lihat(HASAN.nik, CAM.GERBANG, at(20, 6, 47, 30));
lihat(HASAN.nik, CAM.GC, at(20, 7, 6, 55), at(20, 10, 39, 2));
lihat(MELINDA.nik, CAM.GERBANG, at(20, 14, 2, 10), at(20, 14, 51, 40));
lihat(MELINDA.nik, CAM.KANTOR, at(20, 14, 18, 33));
lihat(HASAN.nik, CAM.KANTOR, at(20, 14, 20, 5));
lihat(SUTRISNO.nik, CAM.TUNGGU, at(20, 16, 40, 11), at(20, 21, 2, 45));

// 21 Juli.
lihat(HASAN.nik, CAM.GERBANG, at(21, 6, 49, 20), at(21, 15, 14, 2), at(21, 21, 12, 33));
lihat(HASAN.nik, CAM.GC, at(21, 7, 4, 51), at(21, 21, 20, 47));
lihat(YOSEF.nik, CAM.KANTOR, at(21, 6, 52, 14), at(21, 11, 30, 2));
lihat(YOSEF.nik, CAM.GC, at(21, 8, 15, 40));
lihat(YOSEF.nik, CAM.GERBANG, at(21, 15, 26, 9));
lihat(SUTRISNO.nik, CAM.GC, at(21, 15, 31, 20), at(21, 15, 44, 5));
lihat(SUTRISNO.nik, CAM.TUNGGU, at(21, 16, 10, 12), at(21, 17, 5, 48), at(21, 18, 20, 31), at(21, 20, 35, 9), at(21, 22, 18, 44));
lihat(SUTRISNO.nik, CAM.DATANG, at(21, 19, 40, 27), at(21, 21, 12, 56), at(21, 21, 47, 13), at(21, 22, 55, 38));
lihat(SUTRISNO.nik, CAM.KANTIN, at(21, 18, 45, 2));
lihat(SATPAM.w.nik, CAM.GERBANG, at(21, 15, 2, 40), at(21, 23, 8, 15));
lihat(SATPAM.w.nik, CAM.GA, at(21, 20, 40, 3));
lihat(SATPAM.w.nik, CAM.GC, at(21, 21, 33, 10), at(21, 22, 26, 40));
lihat(SATPAM.w.nik, CAM.GB, at(21, 21, 58, 22));
lihat(ARDIAN.nik, CAM.DATANG, at(21, 21, 11, 42));
lihat(ARDIAN.nik, CAM.GC, at(21, 21, 36, 15), at(21, 22, 17, 50));
lihat(ARDIAN.nik, CAM.GERBANG, at(21, 22, 41, 5));
shuffle(rekanKapal.slice()).slice(0, 8).forEach((w, i) => lihat(w.nik, CAM.DATANG, at(21, 21, 8 + i * 3, detik())));

{
  const poolPetugas = petugas.filter((p) => !tertanamNik.has(p.w.nik) && p !== SATPAM).map((p) => p.w.nik);
  const poolWarga = poolPenumpang.map((w) => w.nik);
  while (cctv.length < 18000) {
    const lok = pick(SEMUA_CAM);
    const waktu = at(randInt(1, 21), randInt(5, 23), randInt(0, 59), detik());
    // Lorong Gudang C malam kejadian hanya berisi rekaman tertanam.
    if (lok === CAM.GC && waktu >= at(21, 20, 0)) continue;
    const r = rand();
    const nik = r < 0.35 ? null : r < 0.7 ? pick(poolPetugas) : pick(poolWarga);
    cctv.push({ waktu, lok, nik });
  }
}

// ─────────────────────────── keterangan saksi & laporan ───────────────────────────

const KET_BIASA = [
  "Bertugas seperti biasa, tidak melihat hal yang aneh.",
  "Shift pagi, sudah pulang sebelum pukul 16.00.",
  "Sibuk melayani antrean penumpang libur sekolah sampai larut.",
  "Bongkar muat di dermaga kargo sepanjang malam, jauh dari gudang.",
  "Libur hari itu, baru tahu kabarnya pagi tadi.",
  "Melihat Pak Hasan di Gudang C siang itu, tampak kesal tapi tidak bercerita.",
  "Mendengar Pak Hasan dan Pak Yosef berdebat soal kontainer pagi itu, tapi tidak tahu isinya.",
];
interface Ket { nik: string; peran: string; urusan: string | null; ket: string }
const pemeriksaLain = petugas.filter((p) => p.jabatan === "Pemeriksa kargo" && p.w !== HASAN);
const PENEMU = pemeriksaLain.find((p) => p.lokasiTetap === "Gudang C") ?? pemeriksaLain[0]!;
const keterangan: Ket[] = [
  { nik: PENEMU.w.nik, peran: "Pemeriksa kargo", urusan: null, ket: "Menemukan Pak Hasan pukul 06.50 di dalam Gudang C saat memulai shift pagi. Lampu gudang menyala. Slot kontainer yang ditahan Pak Hasan sudah kosong." },
  { nik: SATPAM.w.nik, peran: "Petugas keamanan", urusan: null, ket: "Patroli Area Gudang sampai akhir shift. Sekitar 21.30 dan 22.25 melewati Lorong Gudang C; lampu Gudang C menyala, pintunya tertutup." },
  { nik: ARDIAN.nik, peran: "Agen forwarder PT Lintas Baruna Logistik", urusan: "Forwarder kontainer kopi yang ditahan Hasan pada 20 Juli; menelepon Hasan berkali-kali meminta kontainer itu dilepas.", ket: "Pulang dari Pulau Lunggara dengan KM Lunggara Jaya. Menurut jadwal, kapal sandar pukul 22.05; ia turun sekitar 22.15 lalu langsung pulang. \"Waktu Pak Hasan meninggal, saya masih di laut.\"" },
  { nik: SUTRISNO.nik, peran: "Buruh bongkar muat", urusan: "Adu mulut dengan Hasan di Gudang C sekitar pukul 15.30; Hasan menuduhnya merusak segel kontainer dan mengancam melapor ke mandor.", ket: "Sesudah itu kembali bertugas di Terminal Penumpang sampai lewat pukul 23.00. Lupa absen pulang." },
  { nik: MELINDA.nik, peran: "Perwakilan pengirim CV Kopi Puncak Sirih", urusan: "Pengirim kontainer kopi yang ditahan; datang ke kantor Hasan pada 20 Juli siang untuk memprotes penahanan.", ket: "Malam 21 Juli makan malam dengan klien di Niagaraya, lalu kembali ke hotel." },
  { nik: YOSEF.nik, peran: "Kepala regu pemeriksa", urusan: "Menegur Hasan karena menahan kontainer pelanggan tetap tanpa persetujuannya; mereka berdebat di Gudang C pada 21 Juli pagi.", ket: "Pulang setelah shift pagi dan berada di rumah bersama keluarga sepanjang malam." },
];
for (const p of shuffle(petugas.filter((q) => !tertanamNik.has(q.w.nik) && q !== SATPAM && q !== PENEMU)).slice(0, 24)) {
  keterangan.push({ nik: p.w.nik, peran: p.jabatan, urusan: null, ket: pick(KET_BIASA) });
}
shuffle(keterangan);

const laporan = [
  { tanggal: "2026-07-20", distrik: "Pesisir Baruna", lokasi: "Pelabuhan Baruna, Gudang C", jenis: "Penahanan Barang", keterangan: "Petugas pemeriksa kargo menahan satu kontainer kiriman dari Pulau Lunggara karena berat isinya tidak sesuai deklarasi. Menunggu pemeriksaan lanjutan." },
  { tanggal: "2026-07-21", distrik: "Pesisir Baruna", lokasi: "Terminal Penumpang Pelabuhan Baruna", jenis: "Gangguan Ketertiban", keterangan: "Antrean penumpang arus libur sekolah meluber sampai dermaga. Tiga keberangkatan ditunda 30 menit." },
  { tanggal: "2026-07-22", distrik: "Pesisir Baruna", lokasi: "Pelabuhan Baruna, Gudang C", jenis: "Kematian Tidak Wajar", keterangan: "Pemeriksa kargo Hasan Wiradinata ditemukan meninggal di dalam Gudang C pukul 06.50 oleh rekan shift pagi. Perkiraan forensik: meninggal antara pukul 21.30 dan 22.00 WIB, Selasa 21 Juli. Kartu akses gudang miliknya tidak ditemukan." },
  { tanggal: "2026-07-22", distrik: "Pesisir Baruna", lokasi: "Pelabuhan Baruna", jenis: "Catatan Penyidik", keterangan: "Kontainer yang ditahan korban sudah tidak ada di Gudang C. CCTV, kartu akses gudang, absensi, dan manifes kargo Pelabuhan Baruna memakai WIB. Jadwal kapal antarpulau mencatat waktu setempat pelabuhan ASAL; zonanya ada di tabel pelabuhan." },
];

// ─────────────────────────── validasi ───────────────────────────

const assert = (cond: boolean, msg: string): void => {
  if (!cond) throw new Error(`seed ch06: ${msg}`);
};
for (const w of TERTANAM) assert(penduduk.filter((p) => p.nama === w.nama).length === 1, `nama ${w.nama} tidak unik`);
assert(petugas.filter((p) => p.w.nama === SATPAM.w.nama).length === 1, "nama satpam tidak unik");
assert(VOY_KEJADIAN.asal === "TSR" && fmt(tercatat(VOY_KEJADIAN, VOY_KEJADIAN.arr)) === "2026-07-21 22:05:00", "jadwal KM Lunggara Jaya 21 Juli");
const ditahanKeluar = kargo.filter((k) => k.status === "ditahan" && k.keluar !== null);
assert(ditahanKeluar.length === 1 && ditahanKeluar[0]!.nomor === KONTAINER_KOPI, "hanya kontainer kopi yang ditahan tapi keluar");
assert(kargo.filter((k) => k.status === "ditahan").length === 10, "sepuluh kontainer ditahan");
assert(akses.filter((a) => a.nik === HASAN.nik && a.waktu >= at(21, 21, 0) && a.waktu < at(22, 0, 0)).length === 3, "tiga tap kartu Hasan malam itu");
assert(akses.filter((a) => a.gudang === "Gudang C" && a.waktu >= at(21, 20, 0) && a.waktu <= at(22, 6, 0)).every((a) => a.nik === HASAN.nik), "Gudang C malam itu hanya kartu Hasan");
assert(akses.filter((a) => a.kontainer === KONTAINER_KOPI).length === 2, "dua buka segel kontainer kopi");
{
  // Penumpang kapal yang sandar (WIB) di Baruna 21 Juli s.d. 22.00 dan terekam Lorong Gudang C 21.30-22.30.
  const tibaAwal = new Set(voyages.filter((v) => v.tujuan === "BRN" && v.arr >= at(21, 0, 0) && v.arr <= at(21, 22, 0)).map((v) => v.id));
  const tibaAwalTanpaKonversi = new Set(voyages.filter((v) => v.tujuan === "BRN" && tercatat(v, v.arr) >= at(21, 0, 0) && tercatat(v, v.arr) <= at(21, 22, 0)).map((v) => v.id));
  const diGc = new Set(cctv.filter((c) => c.lok === CAM.GC && c.nik && c.waktu >= at(21, 21, 30) && c.waktu <= at(21, 22, 30)).map((c) => c.nik!));
  const hasil = new Set(penumpang.filter((p) => tibaAwal.has(p.idJadwal) && diGc.has(p.nik)).map((p) => p.nik));
  const hasilSalah = new Set(penumpang.filter((p) => tibaAwalTanpaKonversi.has(p.idJadwal) && diGc.has(p.nik)).map((p) => p.nik));
  assert(hasil.size === 1 && hasil.has(ARDIAN.nik), `penumpang di Lorong Gudang C: ${hasil.size}`);
  assert(hasilSalah.size === 0, "tanpa konversi zona hasilnya harus kosong");
}
assert(shifts.filter((s) => s.day === 21 && s.keluar === null && tertanamNik.has(s.nik)).length === 1, "hanya Sutrisno tanpa jam keluar 21 Juli");

// ─────────────────────────── tulis berkas ───────────────────────────

mkdirSync(OUT_DIR, { recursive: true });
const HEADER = "-- Dihasilkan oleh scripts/seed/ch06.ts (npm run content:seed:ch06). Jangan diedit manual.";
akses.sort((a, b) => a.waktu - b.waktu || a.nik.localeCompare(b.nik));
cctv.sort((a, b) => a.waktu - b.waktu || a.lok.localeCompare(b.lok));
shifts.sort((a, b) => a.day - b.day || a.masuk - b.masuk);
penumpang.sort((a, b) => a.idJadwal - b.idJadwal);
const pendudukOut = shuffle(penduduk.slice());
const files: [string, string][] = [
  ["01_laporan_kejadian.sql", insertSql("laporan_kejadian", ["id", "tanggal", "distrik", "lokasi", "jenis", "keterangan"],
    laporan.map((l, i) => [i + 1, l.tanggal, l.distrik, l.lokasi, l.jenis, l.keterangan]), HEADER)],
  ["02_penduduk.sql", insertSql("penduduk", ["nik", "nama", "jenis_kelamin", "tanggal_lahir", "pekerjaan", "alamat", "kelurahan", "no_kk", "nomor_hp"],
    pendudukOut.map((w) => [w.nik, w.nama, w.jk, w.lahir, w.pekerjaan, w.alamat, w.kelurahan, w.noKk, w.hp]), HEADER)],
  ["03_keterangan_saksi.sql", insertSql("keterangan_saksi", ["id", "nik", "peran", "urusan_dengan_korban", "keterangan"],
    keterangan.map((k, i) => [i + 1, k.nik, k.peran, k.urusan, k.ket]), HEADER)],
  ["04_pelabuhan.sql", insertSql("pelabuhan", ["kode", "nama", "pulau", "zona_waktu"],
    PELABUHAN.map((p) => [p.kode, p.nama, p.pulau, p.zona]), HEADER)],
  ["05_jadwal_kapal.sql", insertSql("jadwal_kapal", ["id", "nama_kapal", "jenis", "pelabuhan_asal", "pelabuhan_tujuan", "waktu_berangkat", "waktu_tiba"],
    voyages.map((v) => [v.id, v.kapal, v.jenis, v.asal, v.tujuan, fmt(tercatat(v, v.dep)), fmt(tercatat(v, v.arr))]), HEADER)],
  ["06_manifes_penumpang.sql", insertSql("manifes_penumpang", ["id", "id_jadwal", "nik", "kelas"],
    penumpang.map((p, i) => [i + 1, p.idJadwal, p.nik, p.kelas]), HEADER)],
  ["07_manifes_kargo.sql", insertSql("manifes_kargo", ["id", "id_jadwal", "nomor_kontainer", "pengirim", "forwarder", "isi_deklarasi", "berat_kg", "status_periksa", "nik_pemeriksa", "waktu_periksa", "waktu_keluar"],
    kargo.map((k, i) => [i + 1, k.idJadwal, k.nomor, k.pengirim, k.forwarder, k.isi, k.berat, k.status, k.pemeriksa, k.periksa === null ? null : fmt(k.periksa), k.keluar === null ? null : fmt(k.keluar)]), HEADER)],
  ["08_shift_petugas.sql", insertSql("shift_petugas", ["id", "nik", "jabatan", "lokasi_tugas", "tanggal", "kode_shift", "jam_masuk", "jam_keluar"],
    shifts.map((s, i) => [i + 1, s.nik, s.jabatan, s.lokasi, `2026-07-${pad(s.day)}`, s.kode, fmt(s.masuk), s.keluar === null ? null : fmt(s.keluar)]), HEADER)],
  ["09_akses_gudang.sql", insertSql("akses_gudang", ["id", "waktu", "nik", "gudang", "aksi", "nomor_kontainer"],
    akses.map((a, i) => [i + 1, fmt(a.waktu), a.nik, a.gudang, a.aksi, a.kontainer]), HEADER)],
  ["10_cctv_pelabuhan.sql", insertSql("cctv_pelabuhan", ["id", "waktu", "lokasi_kamera", "nik_terlihat"],
    cctv.map((c, i) => [i + 1, fmt(c.waktu), c.lok, c.nik]), HEADER)],
];
for (const [name, sql] of files) writeFileSync(path.join(OUT_DIR, name), sql);

console.log("seed ch06 — selesai:");
console.log(`  penduduk           ${penduduk.length}`);
console.log(`  keterangan_saksi   ${keterangan.length}`);
console.log(`  pelabuhan          ${PELABUHAN.length}`);
console.log(`  jadwal_kapal       ${voyages.length}`);
console.log(`  manifes_penumpang  ${penumpang.length}`);
console.log(`  manifes_kargo      ${kargo.length}`);
console.log(`  shift_petugas      ${shifts.length}`);
console.log(`  akses_gudang       ${akses.length}`);
console.log(`  cctv_pelabuhan     ${cctv.length}`);
console.log(`  Hasan   nik ${HASAN.nik}`);
console.log(`  Ardian  nik ${ARDIAN.nik}`);
console.log(`  Satpam  ${SATPAM.w.nama} (${SATPAM.w.nik})`);
console.log(`  Kapal kopi: ${VOY_KOPI.kapal} (id ${VOY_KOPI.id}), kapal kejadian id ${VOY_KEJADIAN.id}`);
