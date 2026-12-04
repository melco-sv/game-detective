#!/usr/bin/env -S npx tsx
/**
 * Generator data seed Bab 2 — "Kurir Hantu di Gerbang Tol".
 *
 * Deterministik: PRNG mulberry32 dengan seed tetap, jadi menjalankan ulang
 * script ini menghasilkan berkas SQL yang byte-per-byte sama. Hasilnya
 * ditulis ke content/chapters/02-kurir-hantu-di-gerbang-tol/seed/*.sql dan
 * DI-COMMIT (pipeline build-content hanya membaca .sql, tidak menjalankan
 * generator).
 *
 * Pemakaian: `npm run content:seed:ch02` lalu `npm run content:build`.
 *
 * Data dibagi dua:
 * 1. Data "tertanam" (planted): semua baris yang membentuk rantai bukti,
 *    jebakan, dan pengecoh. Ditulis eksplisit di bawah supaya bisa dibaca
 *    penulis kasus. Jangan ubah tanpa memperbarui chapter.yaml & tests.yaml.
 * 2. Data latar acak: warga, kendaraan, lalu lintas tol, parkir, dan kiriman
 *    ekspedisi. Generator menolak plat acak yang angkanya memuat "73" supaya
 *    pola LIKE di step 3 tidak pernah menangkap kendaraan acak secara
 *    kebetulan.
 *
 * Semua nama, NIK, plat, merek, dan perusahaan FIKTIF. NIK berawalan 99.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const OUT_DIR = path.resolve(
  import.meta.dirname,
  "..",
  "..",
  "content",
  "chapters",
  "02-kurir-hantu-di-gerbang-tol",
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

const rand = mulberry32(20260709);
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

/** Menit sejak 2026-07-01 00:00 → 'YYYY-MM-DD HH:MM' (Juli 2026). */
function fmtJuli(minutes: number): string {
  const day = 1 + Math.floor(minutes / 1440);
  const m = minutes % 1440;
  return `2026-07-${pad(day)} ${pad(Math.floor(m / 60))}:${pad(m % 60)}`;
}
/** 'YYYY-MM-DD HH:MM' (Juli 2026) → menit sejak 2026-07-01 00:00. */
function juli(ts: string): number {
  const match = /^2026-07-(\d{2}) (\d{2}):(\d{2})$/.exec(ts);
  if (!match) throw new Error(`format waktu tidak dikenal: ${ts}`);
  return (Number(match[1]) - 1) * 1440 + Number(match[2]) * 60 + Number(match[3]);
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

// ─────────────────────────── nama & NIK ───────────────────────────

const NAMA_L = [
  "Adi", "Agung", "Andi", "Arif", "Bagus", "Bayu", "Benny", "Dani", "Dedi", "Dimas", "Eko", "Fajar",
  "Fikri", "Galih", "Hadi", "Hafiz", "Hendra", "Ilham", "Irfan", "Iwan", "Kurnia", "Lukman", "Made",
  "Markus", "Nyoman", "Putu", "Rahmat", "Rangga", "Rizky", "Rudi", "Sigit", "Slamet", "Teguh", "Tri",
  "Wahyu", "Wawan", "Yoga", "Yohanes", "Yusuf", "Zainal", "Daniel", "Gede", "Ketut", "Rendra", "Satya",
];
const NAMA_P = [
  "Anisa", "Ayu", "Dewi", "Dian", "Eka", "Febri", "Fitri", "Gita", "Hana", "Indah", "Intan", "Kartika",
  "Lestari", "Lia", "Maya", "Mega", "Nanda", "Novi", "Nur", "Putri", "Rahma", "Ratna", "Rina", "Rosa",
  "Sari", "Sinta", "Siti", "Tari", "Theresia", "Veronika", "Wulan", "Yohana", "Yuni", "Ni Luh", "Kadek",
];
const NAMA_BELAKANG = [
  "Setiawan", "Saputra", "Pratama", "Hidayat", "Nugroho", "Wibowo", "Kurniawan", "Siregar", "Nasution",
  "Lubis", "Harahap", "Simanjuntak", "Sitompul", "Manurung", "Pattiasina", "Wijaya", "Gunawan", "Halim",
  "Rahman", "Hakim", "Syahputra", "Firmansyah", "Ramadhan", "Permana", "Suryadi", "Purba", "Ginting",
  "Tarigan", "Sembiring", "Mahendra", "Wardhana", "Utami", "Rahayu", "Handayani", "Wulandari",
  "Anggraini", "Puspita", "Maharani", "Damanik", "Sinaga", "Tambunan", "Mandagi", "Lontoh", "Sulaiman",
  "Ismail", "Fauzi", "Ardiansyah", "Hermawan", "Kusuma", "Pramono", "Seran", "Tanamal", "Rumbewas",
  "Sasmita", "Prasetya", "Wirawan", "Pamungkas", "Laksono", "Dharma", "Hutapea",
];
const PEKERJAAN = [
  "Karyawan swasta", "Wiraswasta", "Pedagang", "Guru", "Petani", "Nelayan", "Buruh pelabuhan",
  "Mahasiswa", "Ibu rumah tangga", "Pegawai negeri", "Perawat", "Sopir lepas", "Montir", "Kurir paket",
  "Pengemudi ojek online", "Penjahit", "Pegawai bank", "Tukang bangunan", "Pensiunan", "Pedagang sayur",
];
const KELURAHAN = [
  ["Gerbang Timur", 1], ["Sawah Timur", 1], ["Dermaga", 2], ["Pesisir Baruna", 2], ["Candrawati", 3],
  ["Kembangsari", 4], ["Niagaraya", 5], ["Wiyatapura", 6], ["Tanjung Wira", 7], ["Bukit Randu", 7],
  ["Sekar Melati", 8], ["Kembang Arum", 8], ["Pasir Luhur", 7],
] as const;
const JALAN = [
  "Jl. Nangka", "Jl. Randu", "Jl. Melati", "Jl. Kenanga", "Jl. Cempaka", "Jl. Pasir", "Jl. Kenari",
  "Jl. Bakau", "Jl. Sawah Timur", "Jl. Dermaga", "Jl. Pala", "Jl. Cengkih", "Jl. Mangga", "Jl. Waru",
  "Jl. Flamboyan", "Jl. Teratai", "Jl. Gerbang Timur", "Jl. Lintas Timur", "Jl. Tambak", "Jl. Pelita",
];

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
function newWarga(nama: string, jk: "L" | "P", lahir: string, pekerjaan: string, alamat: string, kel: string): Warga {
  const kec = KELURAHAN.find(([k]) => k === kel)?.[1] ?? 1;
  // Nomor urut acak (bukan berurutan) supaya NIK tokoh tertanam tidak bisa
  // dikenali dari pola nomor urutnya.
  let nik = makeNik(kec, lahir, jk, randInt(1, 9999));
  while (usedNik.has(nik)) nik = makeNik(kec, lahir, jk, randInt(1, 9999));
  usedNik.add(nik);
  return { nik, nama, jk, lahir, pekerjaan, alamat, kelurahan: kel };
}

// ─────────────────────────── tokoh tertanam ───────────────────────────
// Pelaku: Rangga Pramudya (nama UNIK di seluruh dataset). Pengecoh: pemilik
// van (Agustinus Seran), sopir truk (Wawan Setiadi), kurir van BE (Ratna
// Kusumawati), pemilik sedan (Lestari Handayani). Benang merah: Anjani
// Rukmasari (pemilik Galeri Sekar Arum) hanya muncul sebagai pengirim.

const PELAKU = newWarga("Rangga Pramudya", "L", "1991-03-17", "Sopir lepas", "Jl. Bakau Indah No. 21", "Dermaga");
const PEMILIK_VAN = newWarga("Agustinus Seran", "L", "1979-11-02", "Pedagang sayur", "Jl. Pasar Timur No. 5", "Gerbang Timur");
const SOPIR_TRUK = newWarga("Wawan Setiadi", "L", "1984-05-23", "Sopir Wiralaga Lintas Ekspres", "Jl. Lintas Timur No. 88", "Sawah Timur");
const KURIR_BE = newWarga("Ratna Kusumawati", "P", "1993-09-08", "Kurir Kargo Pesisir Wiralaga", "Jl. Tambak No. 14", "Pesisir Baruna");
const PEMILIK_SEDAN = newWarga("Lestari Handayani", "P", "1988-01-30", "Guru", "Jl. Flamboyan No. 3", "Kembangsari");
const ANJANI = newWarga("Anjani Rukmasari", "P", "1978-08-12", "Pemilik galeri seni", "Jl. Sekar Arum No. 1", "Sekar Melati");
const PEMILIK_DECOY = [
  newWarga("Bambang Wirayuda", "L", "1975-06-14", "Wiraswasta", "Jl. Kenari No. 40", "Candrawati"), // B 735 KRT
  newWarga("Sri Wahyuningsih", "P", "1982-12-01", "Pegawai negeri", "Jl. Mangga No. 2", "Niagaraya"), // B 7341 TKR
  newWarga("Yosef Larantuka", "L", "1990-04-19", "Montir", "Jl. Waru No. 17", "Gerbang Timur"), // B 1373 KAD
];
const SOPIR_WLE: Warga[] = [
  SOPIR_TRUK,
  newWarga("Dedi Mulyadi Saputra", "L", "1986-02-11", "Sopir Wiralaga Lintas Ekspres", "Jl. Pala No. 9", "Sawah Timur"),
  newWarga("Hasan Basri Lubis", "L", "1980-07-07", "Sopir Wiralaga Lintas Ekspres", "Jl. Cengkih No. 31", "Gerbang Timur"),
  newWarga("Komang Ardana", "L", "1989-10-25", "Sopir Wiralaga Lintas Ekspres", "Jl. Teratai No. 6", "Candrawati"),
  newWarga("Yulius Tanamal", "L", "1983-03-03", "Sopir Wiralaga Lintas Ekspres", "Jl. Dermaga No. 12", "Dermaga"),
  newWarga("Supriyadi Hartono", "L", "1978-08-29", "Sopir Wiralaga Lintas Ekspres", "Jl. Melati No. 50", "Sekar Melati"),
  newWarga("Nur Aini Fadhilah", "P", "1992-06-16", "Sopir Wiralaga Lintas Ekspres", "Jl. Pelita No. 4", "Kembangsari"),
  newWarga("Ahmad Jaelani", "L", "1985-12-20", "Sopir Wiralaga Lintas Ekspres", "Jl. Nangka No. 77", "Tanjung Wira"),
  newWarga("Marthen Lewier", "L", "1987-01-09", "Sopir Wiralaga Lintas Ekspres", "Jl. Bakau No. 3", "Pesisir Baruna"),
  newWarga("Joni Iskandar", "L", "1981-09-14", "Sopir Wiralaga Lintas Ekspres", "Jl. Randu No. 22", "Bukit Randu"),
];

const PLANTED_NAMES = new Set(
  [PELAKU, PEMILIK_VAN, SOPIR_TRUK, KURIR_BE, PEMILIK_SEDAN, ANJANI, ...PEMILIK_DECOY, ...SOPIR_WLE].map((w) =>
    w.nama.toLowerCase()
  )
);

// ─────────────────────────── penduduk acak ───────────────────────────

const penduduk: Warga[] = [PELAKU, PEMILIK_VAN, KURIR_BE, PEMILIK_SEDAN, ANJANI, ...PEMILIK_DECOY, ...SOPIR_WLE];
const JUMLAH_PENDUDUK = 2400;
while (penduduk.length < JUMLAH_PENDUDUK) {
  const jk: "L" | "P" = rand() < 0.5 ? "L" : "P";
  const depan = jk === "L" ? pick(NAMA_L) : pick(NAMA_P);
  const nama = rand() < 0.12 ? depan + " " + pick(NAMA_BELAKANG) + " " + pick(NAMA_BELAKANG) : depan + " " + pick(NAMA_BELAKANG);
  if (PLANTED_NAMES.has(nama.toLowerCase())) continue;
  if (nama.split(" ").some((part, i, all) => all.indexOf(part) !== i)) continue; // "Ayu Utami Utami"
  const lahir = `${randInt(1955, 2005)}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))}`;
  const [kel] = pick(KELURAHAN);
  const alamat = `${pick(JALAN)} No. ${randInt(1, 120)}`;
  penduduk.push(newWarga(nama, jk, lahir, pick(PEKERJAAN), alamat, kel));
}
// Urutan baris tidak boleh membocorkan siapa yang "tertanam": acak urutannya.
shuffle(penduduk);
// Pastikan nama pelaku unik (B2).
if (penduduk.filter((w) => w.nama === PELAKU.nama).length !== 1) throw new Error("nama pelaku tidak unik");

// ─────────────────────────── plat & kendaraan ───────────────────────────

const KODE_WILAYAH = [
  ["B", 60], ["D", 7], ["F", 7], ["E", 4], ["T", 4], ["A", 4], ["BE", 3], ["G", 3], ["H", 3], ["AB", 2], ["L", 3],
] as const;
const HURUF = "ABCDEFGHIJKLMNOPRSTUVWXYZ";

/** Plat kanonik 'B 1234 XYZ' (format kamera tol). */
function randomPlat(): string {
  const kode = weighted(KODE_WILAYAH);
  const digitLen = weighted([[4, 70], [3, 20], [2, 7], [1, 3]] as const);
  let angka = String(randInt(1, 9));
  for (let i = 1; i < digitLen; i++) angka += String(randInt(0, 9));
  const nHuruf = weighted([[3, 55], [2, 40], [1, 5]] as const);
  let huruf = "";
  for (let i = 0; i < nHuruf; i++) huruf += HURUF[randInt(0, HURUF.length - 1)];
  return `${kode} ${angka} ${huruf}`;
}

/** Tulisan tangan/ketik manual: spasi hilang, huruf kecil, tanda hubung. */
type GayaPlat = "rapi" | "rapat" | "kecil" | "kecil-rapat" | "strip" | "campur";
function tulisPlat(kanonik: string, gaya: GayaPlat): string {
  const [kode, angka, huruf] = kanonik.split(" ") as [string, string, string];
  switch (gaya) {
    case "rapi":
      return kanonik;
    case "rapat":
      return `${kode}${angka}${huruf}`;
    case "kecil":
      return kanonik.toLowerCase();
    case "kecil-rapat":
      return `${kode}${angka}${huruf}`.toLowerCase();
    case "strip":
      return `${kode}-${angka}-${huruf}`;
    case "campur":
      return `${kode}${angka} ${huruf}`.toLowerCase();
  }
}
function gayaAcak(): GayaPlat {
  return weighted([["rapi", 50], ["rapat", 15], ["kecil", 10], ["kecil-rapat", 8], ["strip", 12], ["campur", 5]] as const);
}

const MEREK = ["Arkana", "Sembada", "Lintang", "Garda", "Nuraga", "Kencana", "Parama"] as const;
const JENIS = [["MPV", 30], ["Sedan", 14], ["SUV", 14], ["Van", 10], ["Pikap", 12], ["Minibus", 6], ["Truk", 8], ["Hatchback", 12]] as const;
const WARNA = [["Putih", 30], ["Hitam", 22], ["Silver", 20], ["Abu-abu", 12], ["Merah", 8], ["Biru", 8]] as const;

interface Kendaraan {
  id: number;
  kanonik: string;
  plat: string; // sebagaimana tercatat di data Samsat (tidak seragam)
  merek: string;
  jenis: string;
  warna: string;
  tahun: number;
  nikPemilik: string | null;
  status: string;
  tanggalStatus: string | null;
}

const PLAT_VAN = "B 7341 KRT";
const PLAT_VAN_BE = "BE 7341 KRT";
const PLAT_SEDAN = "B 7308 KLA";
const PLAT_DECOY_3DIGIT = "B 735 KRT";
const PLAT_DECOY_TKR = "B 7341 TKR";
const PLAT_DECOY_1373 = "B 1373 KAD";
const ARMADA_WLE = ["B 9046 KXE", "B 9112 KXE", "B 9187 KXF", "B 9203 KXF", "B 9255 KXG", "B 9318 KXG", "B 9370 KXH", "B 9421 KXH"];
const PLAT_TRUK_DIBAJAK = "B 9046 KXE";

const plantedKendaraan: Omit<Kendaraan, "id">[] = [
  { kanonik: PLAT_VAN, plat: "b7341krt", merek: "Arkana", jenis: "Van", warna: "Putih", tahun: 2019, nikPemilik: PEMILIK_VAN.nik, status: "Dilaporkan hilang", tanggalStatus: "2026-07-02" },
  { kanonik: PLAT_SEDAN, plat: "B-7308-KLA", merek: "Sembada", jenis: "Sedan", warna: "Hitam", tahun: 2021, nikPemilik: PEMILIK_SEDAN.nik, status: "Aktif", tanggalStatus: null },
  // Kendaraan perusahaan (Kargo Pesisir Wiralaga): tanpa pemilik perorangan.
  { kanonik: PLAT_VAN_BE, plat: "BE 7341 KRT", merek: "Arkana", jenis: "Van", warna: "Putih", tahun: 2020, nikPemilik: null, status: "Aktif", tanggalStatus: null },
  { kanonik: PLAT_DECOY_3DIGIT, plat: "B 735 KRT", merek: "Lintang", jenis: "MPV", warna: "Silver", tahun: 2016, nikPemilik: PEMILIK_DECOY[0]!.nik, status: "Aktif", tanggalStatus: null },
  { kanonik: PLAT_DECOY_TKR, plat: "B7341TKR", merek: "Garda", jenis: "Van", warna: "Putih", tahun: 2018, nikPemilik: PEMILIK_DECOY[1]!.nik, status: "Aktif", tanggalStatus: null },
  { kanonik: PLAT_DECOY_1373, plat: "b 1373 kad", merek: "Nuraga", jenis: "Pikap", warna: "Hitam", tahun: 2015, nikPemilik: PEMILIK_DECOY[2]!.nik, status: "Aktif", tanggalStatus: null },
  // Cocok pola plat saksi, tapi lewat tol di luar jendela waktu step 2.
  { kanonik: "B 7391 KAR", plat: "B 7391 KAR", merek: "Kencana", jenis: "SUV", warna: "Merah", tahun: 2022, nikPemilik: null, status: "Aktif", tanggalStatus: null },
  { kanonik: "B 7322 KBN", plat: "B-7322-KBN", merek: "Parama", jenis: "Hatchback", warna: "Biru", tahun: 2017, nikPemilik: null, status: "Aktif", tanggalStatus: null },
  ...ARMADA_WLE.map((p, i) => ({
    kanonik: p, plat: p, merek: "Garda", jenis: "Truk", warna: "Kuning", tahun: 2017 + (i % 5),
    nikPemilik: null, status: "Aktif", tanggalStatus: null,
  })),
];
const PLANTED_PLATS = new Set(plantedKendaraan.map((k) => k.kanonik));
const norm = (p: string): string => p.replace(/[\s-]/g, "").toUpperCase();

// Pemilik kendaraan acak: hanya warga non-tertanam (supaya NIK tokoh
// tertanam tidak muncul di tempat yang tidak dirancang).
const PLANTED_NIK = new Set([PELAKU, PEMILIK_VAN, SOPIR_TRUK, KURIR_BE, PEMILIK_SEDAN, ANJANI, ...PEMILIK_DECOY, ...SOPIR_WLE].map((w) => w.nik));
const wargaBiasa = penduduk.filter((w) => !PLANTED_NIK.has(w.nik));

const kendaraanAcak: Omit<Kendaraan, "id">[] = [];
const usedNorm = new Set([...PLANTED_PLATS].map(norm));
const JUMLAH_KENDARAAN = 1900;
while (kendaraanAcak.length < JUMLAH_KENDARAAN - plantedKendaraan.length) {
  const kanonik = randomPlat();
  const angka = kanonik.split(" ")[1] ?? "";
  if (angka.includes("73")) continue; // jaga pola LIKE step 3 tetap terkendali
  if (usedNorm.has(norm(kanonik))) continue;
  usedNorm.add(norm(kanonik));
  const jenis = weighted(JENIS);
  const r = rand();
  const status = r < 0.012 ? "Dilaporkan hilang" : r < 0.05 ? "Diblokir" : "Aktif";
  const tanggalStatus =
    status === "Aktif" ? null : `2026-${pad(randInt(1, 6))}-${pad(randInt(1, 28))}`;
  kendaraanAcak.push({
    kanonik,
    plat: tulisPlat(kanonik, gayaAcak()),
    merek: pick(MEREK),
    jenis,
    warna: jenis === "Truk" ? pick(["Kuning", "Hijau", "Biru", "Putih"]) : weighted(WARNA),
    tahun: randInt(2008, 2025),
    nikPemilik: rand() < 0.04 ? null : pick(wargaBiasa).nik,
    status,
    tanggalStatus,
  });
}
const kendaraanAll: Kendaraan[] = [...kendaraanAcak, ...plantedKendaraan]
  .map((k) => ({ k, sort: rand() }))
  .sort((a, b) => a.sort - b.sort)
  .map(({ k }, i) => ({ ...k, id: i + 1 }));

const kendaraanAcakAktif = kendaraanAll.filter((k) => !PLANTED_PLATS.has(k.kanonik) && k.status !== "Dilaporkan hilang");

// ─────────────────────────── log gerbang tol ───────────────────────────

const GERBANG = [
  ["Timur Utama", 22], ["Timur Selatan", 20], ["Baruna", 16], ["Kota Lama", 16], ["Candrawati", 12], ["Niagaraya", 9], ["Kembangsari", 5],
] as const;
type Gerbang = (typeof GERBANG)[number][0];

interface TolRow {
  t: number; // menit sejak 2026-07-01 00:00
  gerbang: Gerbang;
  arah: "masuk" | "keluar";
  plat: string | null;
  golongan: string;
}
const tol: TolRow[] = [];
const AKHIR_DATA = juli("2026-07-09 23:59");

function golonganOf(jenis: string): string {
  return jenis === "Truk" ? pick(["II", "III"]) : "I";
}
function bacaKamera(kanonik: string): string | null {
  return rand() < 0.015 ? null : kanonik; // ±1,5% plat tidak terbaca kamera
}
function addTrip(kanonik: string, golongan: string, masuk: Gerbang, tMasuk: number, keluar: Gerbang, tKeluar: number, exact = false): void {
  tol.push({ t: tMasuk, gerbang: masuk, arah: "masuk", plat: exact ? kanonik : bacaKamera(kanonik), golongan });
  if (tKeluar <= AKHIR_DATA) {
    tol.push({ t: tKeluar, gerbang: keluar, arah: "keluar", plat: exact ? kanonik : bacaKamera(kanonik), golongan });
  }
}
// Pola jam: sepi dini hari, ramai pagi & sore.
const JAM_BOBOT = [1, 1, 1, 1, 2, 4, 7, 9, 8, 6, 5, 5, 6, 5, 5, 6, 8, 9, 8, 6, 5, 4, 3, 2].map((w, h) => [h, w] as const);

function randomTrip(tMasuk: number, masukGate?: Gerbang): void {
  const k = pick(kendaraanAcakAktif);
  const masuk = masukGate ?? weighted(GERBANG);
  let keluar = weighted(GERBANG);
  while (keluar === masuk) keluar = weighted(GERBANG);
  addTrip(k.kanonik, golonganOf(k.jenis), masuk, tMasuk, keluar, tMasuk + randInt(14, 65));
}

const TRIP_PER_HARI = 380;
for (let day = 0; day < 9; day++) {
  for (let i = 0; i < TRIP_PER_HARI; i++) {
    const jam = weighted(JAM_BOBOT);
    randomTrip(day * 1440 + jam * 60 + randInt(0, 59));
  }
}
// Kamis malam 9 Juli: konser di Lapangan Gerbang Timur bubar 21.30, antrean
// ke dua gerbang terdekat (dicatat di laporan_kejadian).
const JAM_KONSER_AWAL = juli("2026-07-09 21:20");
for (let i = 0; i < 64; i++) {
  const t = JAM_KONSER_AWAL + randInt(0, 85);
  randomTrip(t, rand() < 0.55 ? "Timur Utama" : "Timur Selatan");
}
// Batas jendela waktu step 2 (BETWEEN inklusif): ada kendaraan masuk tepat
// pukul 21:30 dan 22:30.
{
  const a = kendaraanAcakAktif[11]!;
  const b = kendaraanAcakAktif[29]!;
  const c = kendaraanAcakAktif[47]!;
  addTrip(a.kanonik, golonganOf(a.jenis), "Timur Utama", juli("2026-07-09 21:30"), "Kota Lama", juli("2026-07-09 21:58"), true);
  addTrip(b.kanonik, golonganOf(b.jenis), "Timur Selatan", juli("2026-07-09 22:30"), "Candrawati", juli("2026-07-09 23:02"), true);
  addTrip(c.kanonik, golonganOf(c.jenis), "Timur Utama", juli("2026-07-09 22:30"), "Niagaraya", juli("2026-07-09 23:15"), true);
}

// Perjalanan tertanam (kamera membaca plat dengan sempurna: exact = true).
const tripTertanam: [string, string, Gerbang, string, Gerbang, string][] = [
  // Van Agustinus sebelum dicuri (1 Juli) — dipakai jebakan "lupa filter tanggal" di step 5.
  [PLAT_VAN, "I", "Timur Utama", "2026-07-01 13:05", "Kota Lama", "2026-07-01 13:33"],
  [PLAT_VAN, "I", "Kota Lama", "2026-07-01 16:10", "Timur Utama", "2026-07-01 16:38"],
  // Setelah dicuri (2 Juli ±14.00): bolak-balik Gerbang Timur <-> Baruna.
  [PLAT_VAN, "I", "Timur Selatan", "2026-07-02 22:50", "Baruna", "2026-07-02 23:31"],
  [PLAT_VAN, "I", "Baruna", "2026-07-05 08:10", "Timur Selatan", "2026-07-05 08:52"],
  [PLAT_VAN, "I", "Timur Selatan", "2026-07-05 12:30", "Baruna", "2026-07-05 13:11"],
  [PLAT_VAN, "I", "Baruna", "2026-07-08 10:15", "Timur Selatan", "2026-07-08 10:57"],
  [PLAT_VAN, "I", "Timur Selatan", "2026-07-08 14:20", "Baruna", "2026-07-08 15:02"],
  [PLAT_VAN, "I", "Baruna", "2026-07-09 19:45", "Timur Selatan", "2026-07-09 20:27"],
  // Malam pembajakan: van penuh kardus ponsel masuk tol pukul 21:52.
  [PLAT_VAN, "I", "Timur Selatan", "2026-07-09 21:52", "Baruna", "2026-07-09 22:41"],
  // Sedan hitam (kandidat kedua di step 3).
  [PLAT_SEDAN, "I", "Timur Utama", "2026-07-09 22:14", "Kota Lama", "2026-07-09 22:40"],
  [PLAT_SEDAN, "I", "Kota Lama", "2026-07-06 07:20", "Timur Utama", "2026-07-06 07:47"],
  // Pengecoh di jendela waktu.
  [PLAT_VAN_BE, "I", "Timur Utama", "2026-07-09 21:49", "Baruna", "2026-07-09 22:33"],
  [PLAT_VAN_BE, "I", "Baruna", "2026-07-06 06:40", "Kota Lama", "2026-07-06 07:15"],
  [PLAT_VAN_BE, "I", "Kota Lama", "2026-07-06 15:05", "Baruna", "2026-07-06 15:44"],
  [PLAT_DECOY_3DIGIT, "I", "Timur Selatan", "2026-07-09 21:58", "Kota Lama", "2026-07-09 22:25"],
  [PLAT_DECOY_TKR, "I", "Timur Utama", "2026-07-09 22:07", "Candrawati", "2026-07-09 22:46"],
  [PLAT_DECOY_1373, "I", "Timur Selatan", "2026-07-09 21:41", "Niagaraya", "2026-07-09 22:20"],
  // Cocok pola plat, tapi di luar jendela waktu (jebakan "lupa filter langkah 2").
  ["B 7391 KAR", "I", "Timur Utama", "2026-07-06 09:12", "Kota Lama", "2026-07-06 09:40"],
  ["B 7322 KBN", "I", "Timur Selatan", "2026-07-09 20:15", "Candrawati", "2026-07-09 20:52"],
  // Truk ekspedisi yang dibajak lewat tol pagi harinya.
  [PLAT_TRUK_DIBAJAK, "II", "Kota Lama", "2026-07-09 15:20", "Timur Selatan", "2026-07-09 16:05"],
];
for (const [plat, gol, g1, t1, g2, t2] of tripTertanam) addTrip(plat, gol, g1, juli(t1), g2, juli(t2), true);

tol.sort((a, b) => a.t - b.t || a.gerbang.localeCompare(b.gerbang) || (a.plat ?? "").localeCompare(b.plat ?? ""));

// ─────────────────────────── log parkir ───────────────────────────

type LokasiParkir = "Dermaga Baruna" | "Pasar Gerbang Timur" | "Terminal Candrawati";
interface ParkirRow {
  lokasi: LokasiParkir;
  plat: string;
  jenis: "harian" | "inap";
  masuk: number;
  keluar: number | null;
  nik: string | null;
}
const SNAPSHOT = juli("2026-07-10 00:30"); // data ditarik DID pukul 00.30
const parkir: ParkirRow[] = [];

for (let i = 0; i < 1750; i++) {
  const k = pick(kendaraanAcakAktif.filter((x) => x.jenis !== "Truk"));
  const lokasi = weighted([["Dermaga Baruna", 40], ["Pasar Gerbang Timur", 35], ["Terminal Candrawati", 25]] as const);
  const inap = lokasi !== "Pasar Gerbang Timur" && rand() < 0.3;
  const masuk = randInt(0, SNAPSHOT - 20);
  const durasi = inap ? randInt(14 * 60, 72 * 60) : randInt(40, 11 * 60);
  const keluar = masuk + durasi > SNAPSHOT ? null : masuk + durasi;
  parkir.push({
    lokasi,
    plat: tulisPlat(k.kanonik, gayaAcak()),
    jenis: inap ? "inap" : "harian",
    masuk,
    keluar,
    nik: inap ? (k.nikPemilik ?? pick(wargaBiasa).nik) : null,
  });
}
// Parkir tertanam. Plat ditulis tangan petugas dengan gaya berbeda-beda.
const parkirTertanam: [LokasiParkir, string, "harian" | "inap", string, string | null, string | null][] = [
  // Agustinus parkir harian di pasar; 2 Juli van dibawa keluar pukul 13:52 (pencurian).
  ["Pasar Gerbang Timur", "B 7341 KRT", "harian", "2026-07-01 05:30", "2026-07-01 12:20", null],
  ["Pasar Gerbang Timur", "B7341KRT", "harian", "2026-07-02 06:30", "2026-07-02 13:52", null],
  // Setelah dicuri: disembunyikan di Parkir Inap Dermaga Baruna.
  ["Dermaga Baruna", "B 7341 KRT", "inap", "2026-07-02 23:44", "2026-07-05 07:58", PELAKU.nik],
  ["Dermaga Baruna", "B7341KRT", "harian", "2026-07-05 13:25", "2026-07-05 19:50", null],
  ["Dermaga Baruna", "b 7341 krt", "inap", "2026-07-05 20:05", "2026-07-08 10:00", PELAKU.nik],
  // Sejak 8 Juli pelaku menitipkan KTP pemilik van yang ia temukan di laci dasbor.
  ["Dermaga Baruna", "B-7341-KRT", "inap", "2026-07-08 15:15", "2026-07-09 19:35", PEMILIK_VAN.nik],
  ["Dermaga Baruna", "b7341 krt", "inap", "2026-07-09 22:58", null, PEMILIK_VAN.nik],
  // Van kurir BE (pengecoh "beda kode wilayah"): juga masih parkir malam itu.
  ["Dermaga Baruna", "BE7341KRT", "harian", "2026-07-06 15:55", "2026-07-06 21:30", null],
  ["Dermaga Baruna", "BE 7341 KRT", "inap", "2026-07-09 22:47", null, KURIR_BE.nik],
  // Pengecoh plat mirip yang sudah keluar.
  ["Terminal Candrawati", "b7341tkr", "harian", "2026-07-09 22:55", "2026-07-10 00:10", null],
  ["Pasar Gerbang Timur", "B 7308 KLA", "harian", "2026-07-07 07:10", "2026-07-07 09:45", null],
];
for (const [lokasi, plat, jenis, m, k, nik] of parkirTertanam) {
  parkir.push({ lokasi, plat, jenis, masuk: juli(m), keluar: k === null ? null : juli(k), nik });
}
parkir.sort((a, b) => a.masuk - b.masuk || a.lokasi.localeCompare(b.lokasi) || a.plat.localeCompare(b.plat));
// Jaga: tidak ada plat acak di parkir yang memuat "7341" atau "7308".
for (const p of parkir) {
  if (/7341|7308/.test(p.plat) && !parkirTertanam.some(([, plat]) => plat === p.plat)) {
    throw new Error(`plat acak bertabrakan dengan pola tertanam: ${p.plat}`);
  }
}

// ─────────────────────────── laporan ekspedisi (Wiralaga Lintas Ekspres) ───────────────────────────

interface Kiriman {
  noResi: string;
  tanggal: string;
  pengirim: string;
  penerima: string;
  tujuan: string;
  isi: string;
  nilai: number | null;
  plat: string;
  sopir: Warga;
  status: string;
  klaim: string | null;
}
const PENGIRIM = [
  "PT Cakrawala Seluler Wiralaga", "CV Tani Makmur Sawah Timur", "Toko Elektronik Sinar Dermaga", "UD Kopi Candrawati",
  "Koperasi Nelayan Baruna", "PT Niaga Rempah Wiralaga", "CV Mebel Jati Kembangsari", "Toko Bangunan Sumber Rejeki",
  "UD Sembako Lintas Timur", "PT Farmasi Pesisir Sehat",
] as const;
const PENERIMA = [
  "Toko Ponsel Gemilang Niagaraya", "Gerai Seluler Candrawati Plaza", "Toko Bangunan Wiyatapura", "Pasar Induk Kota Lama",
  "Minimarket Kembangsari Jaya", "Gudang Dermaga Baruna", "Apotek Sehat Niagaraya", "Kedai Kopi Tanjung Wira",
  "Toko Mebel Sekar Melati", "Gudang Distribusi Kota Lama",
] as const;
const ISI: Record<string, [string, number, number][]> = {
  "PT Cakrawala Seluler Wiralaga": [["Ponsel Cakrawala C9 (200 unit)", 560_000_000, 600_000_000], ["Aksesori ponsel (40 dus)", 30_000_000, 60_000_000]],
  "CV Tani Makmur Sawah Timur": [["Beras (2 ton)", 26_000_000, 30_000_000], ["Pupuk organik (60 karung)", 9_000_000, 12_000_000]],
  "Toko Elektronik Sinar Dermaga": [["Kipas angin (50 dus)", 15_000_000, 20_000_000], ["Televisi (12 unit)", 40_000_000, 55_000_000]],
  "UD Kopi Candrawati": [["Kopi bubuk (80 dus)", 18_000_000, 24_000_000]],
  "Koperasi Nelayan Baruna": [["Ikan asin (40 dus)", 8_000_000, 11_000_000], ["Jaring ikan (30 gulung)", 12_000_000, 16_000_000]],
  "PT Niaga Rempah Wiralaga": [["Cengkih kering (900 kg)", 90_000_000, 110_000_000], ["Pala (600 kg)", 70_000_000, 85_000_000]],
  "CV Mebel Jati Kembangsari": [["Lemari jati (6 unit)", 30_000_000, 42_000_000], ["Kursi tamu (4 set)", 20_000_000, 28_000_000]],
  "Toko Bangunan Sumber Rejeki": [["Semen (100 sak)", 6_500_000, 7_500_000], ["Keramik lantai (80 dus)", 9_000_000, 12_000_000]],
  "UD Sembako Lintas Timur": [["Minyak goreng (120 dus)", 22_000_000, 26_000_000], ["Gula pasir (1 ton)", 16_000_000, 18_000_000]],
  "PT Farmasi Pesisir Sehat": [["Obat bebas (35 dus)", 45_000_000, 60_000_000]],
};
const GALERI = "Galeri Sekar Arum (a.n. Anjani Rukmasari)";

const ekspedisi: Kiriman[] = [];
const sopirAktif = SOPIR_WLE; // semua sopir tetap
const resiPerHari = new Map<string, number>();
function addKiriman(k: Omit<Kiriman, "noResi">): void {
  const n = (resiPerHari.get(k.tanggal) ?? 0) + 1;
  resiPerHari.set(k.tanggal, n);
  const [, mm, dd] = k.tanggal.split("-");
  ekspedisi.push({ ...k, noResi: `WLE-26${mm}${dd}-${pad(n, 3)}` });
}
function tanggalMeiJuli(i: number): string {
  // i = 0 → 2026-05-01; Mei 31 hari, Juni 30 hari.
  if (i < 31) return `2026-05-${pad(i + 1)}`;
  if (i < 61) return `2026-06-${pad(i - 30)}`;
  return `2026-07-${pad(i - 60)}`;
}
function kirimanAcak(tanggal: string, plat: string, sopir: Warga): void {
  const pengirim = pick(PENGIRIM);
  const [isi, lo, hi] = pick(ISI[pengirim] ?? [["Paket campuran", 1_000_000, 5_000_000]]);
  let penerima = pick(PENERIMA);
  if (pengirim === "PT Cakrawala Seluler Wiralaga") penerima = pick(["Toko Ponsel Gemilang Niagaraya", "Gerai Seluler Candrawati Plaza"]);
  const r = rand();
  const status = r < 0.02 ? "Rusak" : r < 0.025 ? "Hilang" : "Terkirim";
  addKiriman({
    tanggal,
    pengirim,
    penerima,
    tujuan: penerima.includes("Niagaraya") ? "Niagaraya" : penerima.includes("Candrawati") ? "Candrawati" : penerima.includes("Baruna") ? "Pesisir Baruna" : penerima.includes("Kota Lama") ? "Kota Lama" : penerima.includes("Kembangsari") ? "Kembangsari" : penerima.includes("Wiyatapura") ? "Wiyatapura" : penerima.includes("Tanjung Wira") ? "Tanjung Wira" : "Sekar Melati",
    isi,
    nilai: Math.round(randInt(lo, hi) / 100_000) * 100_000,
    plat,
    sopir,
    status,
    klaim: status === "Terkirim" ? null : "Dibayar",
  });
}

// Rangga Pramudya menyopiri truk B 9046 KXE (rute Lintas Timur, berhenti di
// Rest Area KM 14) sampai pertengahan Juni.
const JADWAL_PELAKU = new Set(["2026-05-04", "2026-05-08", "2026-05-13", "2026-05-18", "2026-05-22", "2026-05-27", "2026-06-02", "2026-06-05", "2026-06-10", "2026-06-16"]);

for (let i = 0; i < 70; i++) {
  const tanggal = tanggalMeiJuli(i);
  if (tanggal === "2026-07-09") continue; // hari kejadian ditulis manual di bawah
  const nTruk = randInt(1, 3);
  const trukHariIni = shuffle([...ARMADA_WLE]).slice(0, nTruk);
  if (JADWAL_PELAKU.has(tanggal) && !trukHariIni.includes(PLAT_TRUK_DIBAJAK)) trukHariIni[0] = PLAT_TRUK_DIBAJAK;
  for (const plat of trukHariIni) {
    let sopir = pick(sopirAktif);
    if (plat === PLAT_TRUK_DIBAJAK) sopir = JADWAL_PELAKU.has(tanggal) ? PELAKU : tanggal >= "2026-06-17" ? SOPIR_TRUK : pick(sopirAktif);
    const nKiriman = randInt(1, 3);
    for (let k = 0; k < nKiriman; k++) {
      if (sopir === PELAKU && tanggal === "2026-06-16" && k === 0) {
        // Kiriman galeri ke Dermaga Baruna, tiga hari setelah batik Bab 1 hilang.
        addKiriman({ tanggal, pengirim: GALERI, penerima: "Gudang Dermaga Baruna", tujuan: "Pesisir Baruna", isi: "Kain koleksi (1 peti kayu)", nilai: null, plat, sopir, status: "Terkirim", klaim: null });
        continue;
      }
      kirimanAcak(tanggal, plat, sopir);
    }
  }
  if (tanggal === "2026-05-20") {
    addKiriman({ tanggal, pengirim: GALERI, penerima: "Gudang Dermaga Baruna", tujuan: "Pesisir Baruna", isi: "Kain koleksi (2 peti kayu)", nilai: null, plat: "B 9203 KXF", sopir: SOPIR_WLE[3]!, status: "Terkirim", klaim: null });
  }
}
// 9 Juli: truk B 9046 KXE (sopir Wawan Setiadi) dibajak. Semua pengirim
// mengajukan klaim, kecuali satu (benang merah ke Bab 8).
{
  const t = "2026-07-09";
  const p = PLAT_TRUK_DIBAJAK;
  addKiriman({ tanggal: t, pengirim: "PT Cakrawala Seluler Wiralaga", penerima: "Toko Ponsel Gemilang Niagaraya", tujuan: "Niagaraya", isi: "Ponsel Cakrawala C9 (300 unit)", nilai: 870_000_000, plat: p, sopir: SOPIR_TRUK, status: "Hilang", klaim: "Diajukan" });
  addKiriman({ tanggal: t, pengirim: "PT Cakrawala Seluler Wiralaga", penerima: "Gerai Seluler Candrawati Plaza", tujuan: "Candrawati", isi: "Ponsel Cakrawala C9 (300 unit)", nilai: 870_000_000, plat: p, sopir: SOPIR_TRUK, status: "Hilang", klaim: "Diajukan" });
  addKiriman({ tanggal: t, pengirim: "PT Cakrawala Seluler Wiralaga", penerima: "Toko Ponsel Gemilang Niagaraya", tujuan: "Niagaraya", isi: "Ponsel Cakrawala C9 (300 unit)", nilai: 870_000_000, plat: p, sopir: SOPIR_TRUK, status: "Hilang", klaim: "Diajukan" });
  addKiriman({ tanggal: t, pengirim: "PT Cakrawala Seluler Wiralaga", penerima: "Gerai Seluler Candrawati Plaza", tujuan: "Candrawati", isi: "Ponsel Cakrawala C9 (300 unit)", nilai: 870_000_000, plat: p, sopir: SOPIR_TRUK, status: "Hilang", klaim: "Diajukan" });
  addKiriman({ tanggal: t, pengirim: "UD Kopi Candrawati", penerima: "Kedai Kopi Tanjung Wira", tujuan: "Tanjung Wira", isi: "Kopi bubuk (20 dus)", nilai: 5_400_000, plat: p, sopir: SOPIR_TRUK, status: "Hilang", klaim: "Diajukan" });
  addKiriman({ tanggal: t, pengirim: GALERI, penerima: "Gudang Dermaga Baruna", tujuan: "Pesisir Baruna", isi: "Kain koleksi (3 peti kayu)", nilai: null, plat: p, sopir: SOPIR_TRUK, status: "Hilang", klaim: null });
  addKiriman({ tanggal: t, pengirim: "CV Tani Makmur Sawah Timur", penerima: "Pasar Induk Kota Lama", tujuan: "Kota Lama", isi: "Beras (2 ton)", nilai: 28_000_000, plat: "B 9318 KXG", sopir: SOPIR_WLE[1]!, status: "Terkirim", klaim: null });
  addKiriman({ tanggal: t, pengirim: "Toko Bangunan Sumber Rejeki", penerima: "Toko Bangunan Wiyatapura", tujuan: "Wiyatapura", isi: "Semen (100 sak)", nilai: 7_000_000, plat: "B 9370 KXH", sopir: SOPIR_WLE[4]!, status: "Terkirim", klaim: null });
}

// ─────────────────────────── laporan kejadian ───────────────────────────

interface Laporan { tanggal: string; distrik: string; lokasi: string; jenis: string; keterangan: string }
const laporanTertanam: Laporan[] = [
  {
    tanggal: "2026-07-02", distrik: "Gerbang Timur", lokasi: "Parkir Pasar Gerbang Timur", jenis: "Pencurian Kendaraan",
    keterangan: "Van putih milik seorang pedagang sayur hilang dari parkir pasar sekitar pukul 14.00. Pemilik mengaku dompet berisi KTP-nya tertinggal di laci dasbor.",
  },
  {
    tanggal: "2026-07-09", distrik: "Gerbang Timur", lokasi: "Rest Area KM 14 Jalan Lintas Timur", jenis: "Pencurian Muatan",
    keterangan: "Truk boks Wiralaga Lintas Ekspres bermuatan 1.200 ponsel dibawa pergi saat sopir makan di warung rest area, antara pukul 20.45 dan 20.55. Tidak ada korban luka. Truk ditemukan kosong di Jalan Sawah Timur pukul 23.10.",
  },
  {
    tanggal: "2026-07-09", distrik: "Gerbang Timur", lokasi: "Jalan Sawah Timur", jenis: "Keterangan Saksi",
    keterangan: "Penjaga gudang gabah melihat truk boks dan van putih berstiker Wiralaga Lintas Ekspres berhenti berdampingan sekitar pukul 21.10-21.35. Kardus dipindahkan ke van. Van melaju ke arah gerbang tol. Saksi ingat plat van berkode wilayah B, angkanya empat digit diawali 73, dan huruf belakangnya diawali K.",
  },
  {
    tanggal: "2026-07-09", distrik: "Gerbang Timur", lokasi: "Lapangan Gerbang Timur", jenis: "Keramaian",
    keterangan: "Konser musik bubar pukul 21.30. Antrean kendaraan mengular ke gerbang tol Timur Utama dan Timur Selatan sampai lewat pukul 22.30.",
  },
  {
    tanggal: "2026-07-09", distrik: "Gerbang Timur", lokasi: "Jl. Lintas Timur", jenis: "Kecelakaan",
    keterangan: "Dua motor bersenggolan pagi hari. Tidak ada korban luka.",
  },
];
const DISTRIK = ["Gerbang Timur", "Candrawati", "Kembangsari", "Wiyatapura", "Pesisir Baruna", "Niagaraya", "Wiralaga Tengah", "Kota Lama"] as const;
const LAPORAN_ACAK: [string, string, string][] = [
  ["Pencopetan", "Pasar malam", "Dompet pengunjung hilang di tengah keramaian."],
  ["Kecelakaan", "Persimpangan jalan", "Mobil menyerempet pagar. Tidak ada korban luka."],
  ["Kehilangan", "Terminal", "Penumpang kehilangan tas berisi pakaian."],
  ["Pencurian", "Rumah warga", "Sepeda motor hilang dari teras rumah."],
  ["Keramaian", "Balai warga", "Hajatan warga menutup sebagian jalan."],
  ["Kebakaran", "Warung makan", "Api dari kompor cepat dipadamkan warga. Tidak ada korban."],
  ["Penipuan", "Toko daring", "Pembeli tidak menerima barang setelah transfer."],
  ["Kehilangan", "Pelabuhan", "Koper penumpang tertukar di area bongkar muat."],
  ["Pencurian", "Toko kelontong", "Kotak uang hilang dari meja kasir."],
  ["Kecelakaan", "Jalan tol", "Pikap pecah ban dan menepi. Tidak ada korban luka."],
];
const laporan: Laporan[] = [...laporanTertanam];
for (let i = 0; i < 40; i++) {
  const tanggal = `2026-07-${pad(randInt(1, 10))}`;
  const distrik = pick(DISTRIK);
  // Hari kejadian di Gerbang Timur ditulis manual (agar step 1 terkendali).
  if (tanggal === "2026-07-09" && distrik === "Gerbang Timur") continue;
  const [jenis, lokasi, keterangan] = pick(LAPORAN_ACAK);
  laporan.push({ tanggal, distrik, lokasi: `${lokasi} ${distrik}`, jenis, keterangan });
}
laporan.sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.distrik.localeCompare(b.distrik) || a.lokasi.localeCompare(b.lokasi));

// ─────────────────────────── tulis berkas ───────────────────────────

const HEADER = "-- DIHASILKAN OTOMATIS oleh scripts/seed/ch02.ts (seed 20260709). Jangan diedit manual.\n-- Semua data FIKTIF.";

mkdirSync(OUT_DIR, { recursive: true });
const files: [string, string][] = [
  [
    "01_laporan_kejadian.sql",
    insertSql(
      "laporan_kejadian",
      ["id", "tanggal", "distrik", "lokasi", "jenis", "keterangan"],
      laporan.map((l, i) => [i + 1, l.tanggal, l.distrik, l.lokasi, l.jenis, l.keterangan]),
      HEADER
    ),
  ],
  [
    "02_penduduk.sql",
    insertSql(
      "penduduk",
      ["nik", "nama", "jenis_kelamin", "tanggal_lahir", "pekerjaan", "alamat", "kelurahan"],
      penduduk.map((w) => [w.nik, w.nama, w.jk, w.lahir, w.pekerjaan, w.alamat, w.kelurahan]),
      HEADER
    ),
  ],
  [
    "03_kendaraan.sql",
    insertSql(
      "kendaraan",
      ["id", "plat", "merek", "jenis", "warna", "tahun", "nik_pemilik", "status", "tanggal_status"],
      kendaraanAll.map((k) => [k.id, k.plat, k.merek, k.jenis, k.warna, k.tahun, k.nikPemilik, k.status, k.tanggalStatus]),
      HEADER
    ),
  ],
  [
    "04_log_gerbang_tol.sql",
    insertSql(
      "log_gerbang_tol",
      ["id", "waktu", "gerbang", "arah", "plat_terbaca", "golongan"],
      tol.map((r, i) => [i + 1, fmtJuli(r.t), r.gerbang, r.arah, r.plat, r.golongan]),
      HEADER
    ),
  ],
  [
    "05_log_parkir.sql",
    insertSql(
      "log_parkir",
      ["id", "lokasi", "plat", "jenis_parkir", "waktu_masuk", "waktu_keluar", "nik_penitip"],
      parkir.map((p, i) => [i + 1, p.lokasi, p.plat, p.jenis, fmtJuli(p.masuk), p.keluar === null ? null : fmtJuli(p.keluar), p.nik]),
      HEADER
    ),
  ],
  [
    "06_laporan_ekspedisi.sql",
    insertSql(
      "laporan_ekspedisi",
      ["no_resi", "tanggal", "pengirim", "penerima", "tujuan", "isi", "nilai_barang", "plat_armada", "sopir", "nik_sopir", "status", "klaim_asuransi"],
      ekspedisi.map((e) => [e.noResi, e.tanggal, e.pengirim, e.penerima, e.tujuan, e.isi, e.nilai, e.plat, e.sopir.nama, e.sopir.nik, e.status, e.klaim]),
      HEADER
    ),
  ],
];
for (const [name, sql] of files) writeFileSync(path.join(OUT_DIR, name), sql);

console.log("seed ch02 — selesai:");
console.log(`  laporan_kejadian  ${laporan.length}`);
console.log(`  penduduk          ${penduduk.length}`);
console.log(`  kendaraan         ${kendaraanAll.length}`);
console.log(`  log_gerbang_tol   ${tol.length}`);
console.log(`  log_parkir        ${parkir.length}`);
console.log(`  laporan_ekspedisi ${ekspedisi.length}`);
console.log(`  NIK pelaku        ${PELAKU.nik}`);
console.log(`  NIK pemilik van   ${PEMILIK_VAN.nik}`);
console.log(`  NIK kurir BE      ${KURIR_BE.nik}`);
