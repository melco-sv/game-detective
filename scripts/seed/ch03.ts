#!/usr/bin/env -S npx tsx
/**
 * Generator data seed Bab 3 — "Sambal Juara yang Dicuri".
 *
 * Deterministik: PRNG mulberry32 dengan seed tetap, jadi menjalankan ulang
 * script ini menghasilkan berkas SQL yang byte-per-byte sama. Hasilnya
 * ditulis ke content/chapters/03-sambal-juara-yang-dicuri/seed/*.sql dan
 * DI-COMMIT (pipeline build-content hanya membaca .sql).
 *
 * Pemakaian: `npm run content:seed:ch03` lalu `npm run content:build`.
 *
 * Rantai bukti (data tertanam, ditulis eksplisit di bawah):
 * - Ruang Bumbu, Jumat 17 Juli 18:00 – Sabtu 18 Juli 07:00: hanya enam tap
 *   kartu, termasuk kartu juri KJ-03 (Darmawan Kusnadi) pukul 20:47 dan tap
 *   DITOLAK kartu peserta Nadia Kusnadi (putri Darmawan, satu KK) pukul 19:50.
 * - CCTV: Darmawan dan Nadia terekam di panggung/area penonton 20:30–21:15.
 *   Kamera pintu Ruang Bumbu pada menit 20:47 merekam Ferdian Arsyad
 *   (relawan asisten juri) — peminjam kartu.
 * - Log telepon: Ferdian menelepon Gunawan Sasongko (pemilik stan pesaing)
 *   pukul 21:03 dan 21:40, serta nomor prabayar tak terdaftar pukul 22:05
 *   (hilang dari INNER JOIN — benang ke "pemberi perintah" di epilog).
 *
 * Data latar acak tidak pernah menyentuh kunci-kunci di atas (lihat
 * pengecualian di tiap generator). Semua nama, NIK, dan nomor FIKTIF.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const OUT_DIR = path.resolve(import.meta.dirname, "..", "..", "content", "chapters", "03-sambal-juara-yang-dicuri", "seed");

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

const rand = mulberry32(20260718);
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

// Jendela festival di log: Sabtu 11 Juli 00:00 – Sabtu 18 Juli 23:59.
const LOG_MULAI = juli("2026-07-11 00:00");
const LOG_SELESAI = juli("2026-07-18 23:59");
// Jendela amplop resep di Ruang Bumbu (step 2).
const AMPLOP_MULAI = juli("2026-07-17 18:00");
const AMPLOP_SELESAI = juli("2026-07-18 07:00");

/** Menit acak di jam operasional festival (07:00–23:30) pada hari 11–18 Juli. */
function waktuFestival(): number {
  const day = randInt(11, 18);
  return (day - 1) * 1440 + randInt(7 * 60, 23 * 60 + 30);
}

// ─────────────────────────── nama, NIK, KK, HP ───────────────────────────

const NAMA_L = [
  "Adi", "Agung", "Andi", "Arif", "Bagus", "Bayu", "Benny", "Dani", "Dedi", "Dimas", "Eko", "Fajar",
  "Fikri", "Galih", "Hadi", "Hafiz", "Hendra", "Ilham", "Irfan", "Iwan", "Kurnia", "Lukman", "Made",
  "Markus", "Nyoman", "Putu", "Rahmat", "Rizky", "Rudi", "Sigit", "Slamet", "Teguh", "Tri",
  "Wahyu", "Wawan", "Yoga", "Yohanes", "Yusuf", "Zainal", "Daniel", "Gede", "Ketut", "Rendra",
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
  "Ismail", "Fauzi", "Ardiansyah", "Hermawan", "Kusuma", "Pramono", "Seran", "Rumbewas",
  "Sasmita", "Prasetya", "Wirawan", "Pamungkas", "Laksono", "Dharma", "Hutapea",
];
const PEKERJAAN = [
  "Karyawan swasta", "Wiraswasta", "Pedagang", "Guru", "Petani", "Nelayan", "Mahasiswa",
  "Ibu rumah tangga", "Pegawai negeri", "Perawat", "Sopir lepas", "Montir", "Kurir paket",
  "Pengemudi ojek online", "Penjahit", "Pegawai bank", "Tukang bangunan", "Pensiunan", "Juru masak",
  "Pedagang makanan", "Pemilik warung",
];
const KELURAHAN = [
  ["Candrawati", 3], ["Candra Asri", 3], ["Gerbang Timur", 1], ["Dermaga", 2], ["Pesisir Baruna", 2],
  ["Kembangsari", 4], ["Niagaraya", 5], ["Wiyatapura", 6], ["Tanjung Wira", 7], ["Bukit Randu", 7],
  ["Sekar Melati", 8], ["Kembang Arum", 8],
] as const;
const JALAN = [
  "Jl. Nangka", "Jl. Randu", "Jl. Melati", "Jl. Kenanga", "Jl. Cempaka", "Jl. Kenari", "Jl. Pala",
  "Jl. Cengkih", "Jl. Mangga", "Jl. Waru", "Jl. Flamboyan", "Jl. Teratai", "Jl. Candrawati",
  "Jl. Pelita", "Jl. Asri", "Jl. Kemuning", "Jl. Bougenvil", "Jl. Seruni",
];

function kecOf(kel: string): number {
  return KELURAHAN.find(([k]) => k === kel)?.[1] ?? 3;
}

/** NIK fiktif 16 digit: 99 | 71 | kecamatan | DDMMYY (perempuan: DD+40) | urut 4 digit. */
function makeNik(kec: number, lahir: string, jk: "L" | "P", seq: number): string {
  const [y, m, d] = lahir.split("-").map(Number) as [number, number, number];
  const dd = jk === "P" ? d + 40 : d;
  return `9971${pad(kec)}${pad(dd)}${pad(m)}${pad(y % 100)}${pad(seq, 4)}`;
}

const usedNik = new Set<string>();
const usedKk = new Set<string>();
const usedHp = new Set<string>();

function newKk(kel: string): string {
  let kk = "";
  do {
    kk = `9971${pad(kecOf(kel))}${pad(randInt(1, 28))}${pad(randInt(1, 12))}${pad(randInt(10, 25))}${pad(randInt(0, 9999), 4)}`;
  } while (usedKk.has(kk));
  usedKk.add(kk);
  return kk;
}
function newHp(): string {
  let hp = "";
  do {
    hp = `08${pick(["11", "12", "13", "21", "22", "52", "53", "57", "77", "78", "81", "95", "96"])}${pad(randInt(0, 99999999), 8)}`;
  } while (usedHp.has(hp));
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

function newWarga(
  nama: string,
  jk: "L" | "P",
  lahir: string,
  pekerjaan: string,
  alamat: string,
  kel: string,
  opts: { noKk?: string; hp?: string | null } = {}
): Warga {
  let nik = makeNik(kecOf(kel), lahir, jk, randInt(1, 9999));
  while (usedNik.has(nik)) nik = makeNik(kecOf(kel), lahir, jk, randInt(1, 9999));
  usedNik.add(nik);
  const noKk = opts.noKk ?? newKk(kel);
  const hp = opts.hp === undefined ? newHp() : opts.hp;
  return { nik, nama, jk, lahir, pekerjaan, alamat, kelurahan: kel, noKk, hp };
}

// ─────────────────────────── tokoh tertanam ───────────────────────────

// Pelaku (nama UNIK): relawan asisten juri yang meminjam kartu KJ-03.
const KK_ARSYAD = newKk("Candra Asri");
const PELAKU = newWarga("Ferdian Arsyad", "L", "2002-02-09", "Mahasiswa", "Jl. Seruni No. 12", "Candra Asri", { noKk: KK_ARSYAD });
const IBU_PELAKU = newWarga("Sumarni Arsyad", "P", "1974-10-03", "Pedagang makanan", "Jl. Seruni No. 12", "Candra Asri", { noKk: KK_ARSYAD });

// Juri pemilik kartu (pengecoh 1) dan putrinya, finalis (pengecoh 2). Satu KK.
const KK_KUSNADI = newKk("Candrawati");
const DARMAWAN = newWarga("Darmawan Kusnadi", "L", "1968-04-21", "Juru masak", "Jl. Kemuning No. 8", "Candrawati", { noKk: KK_KUSNADI });
const ISTRI_DARMAWAN = newWarga("Endang Kusumastuti", "P", "1971-09-15", "Guru", "Jl. Kemuning No. 8", "Candrawati", { noKk: KK_KUSNADI });
const NADIA = newWarga("Nadia Kusnadi", "P", "1997-06-02", "Pemilik warung", "Jl. Kemuning No. 8", "Candrawati", { noKk: KK_KUSNADI });

// Korban dan pesaing yang menerima resep (pengecoh 3).
const LASTRI = newWarga("Lastri Purnamasari", "P", "1966-12-11", "Pedagang makanan", "Jl. Candrawati No. 44", "Candrawati");
const GUNAWAN = newWarga("Gunawan Sasongko", "L", "1972-03-27", "Pemilik rumah makan", "Jl. Niaga Raya No. 101", "Niagaraya");

// Juri lain.
const JURI_LAIN = [
  newWarga("Theresia Simatupang", "P", "1975-01-19", "Juru masak", "Jl. Flamboyan No. 2", "Kembang Arum"),
  newWarga("Wayan Sudarsana", "L", "1970-08-30", "Juru masak", "Jl. Teratai No. 19", "Sekar Melati"),
  newWarga("Ahmad Fauzan Lubis", "L", "1979-05-05", "Penulis kuliner", "Jl. Pala No. 7", "Niagaraya"),
  newWarga("Yohana Mamesah", "P", "1983-11-23", "Juru masak", "Jl. Asri No. 31", "Candrawati"),
];

// Panitia logistik, satpam, koordinator, teman pelaku.
const WENING = newWarga("Wening Larasati", "P", "1990-07-14", "Panitia festival", "Jl. Cempaka No. 5", "Candrawati");
const YOSUA = newWarga("Yosua Tanamal", "L", "1988-02-28", "Panitia festival", "Jl. Waru No. 63", "Candra Asri");
const SUPARDI = newWarga("Supardi Wiyono", "L", "1976-09-09", "Satpam", "Jl. Randu No. 90", "Candrawati");
const HENDRA_KOORD = newWarga("Hendra Wirasena", "L", "1981-04-17", "Panitia festival", "Jl. Candrawati No. 2", "Candrawati");
const ALDO = newWarga("Aldo Prakoso", "L", "2001-12-30", "Mahasiswa", "Jl. Bougenvil No. 16", "Candra Asri");

// Benang lintas bab: Satria (tanpa nomor terdaftar) dan Anjani (sponsor).
const SATRIA = newWarga("Satria Pranadipa", "L", "1983-02-07", "Konsultan acara", "Jl. Sekar Arum No. 3", "Sekar Melati", { hp: null });
const ANJANI = newWarga("Anjani Rukmasari", "P", "1978-08-12", "Pemilik galeri seni", "Jl. Sekar Arum No. 1", "Sekar Melati");

/** Nomor prabayar tanpa pemilik terdaftar (tidak ada di penduduk). */
const PRABAYAR_SATRIA = "085300417726";
usedHp.add(PRABAYAR_SATRIA);

const PLANTED: Warga[] = [
  PELAKU, IBU_PELAKU, DARMAWAN, ISTRI_DARMAWAN, NADIA, LASTRI, GUNAWAN, ...JURI_LAIN,
  WENING, YOSUA, SUPARDI, HENDRA_KOORD, ALDO, SATRIA, ANJANI,
];
const PLANTED_NAMES = new Set(PLANTED.map((w) => w.nama.toLowerCase()));
const PLANTED_NIKS = new Set(PLANTED.map((w) => w.nik));

// ─────────────────────────── penduduk acak (berkeluarga) ───────────────────────────

const penduduk: Warga[] = [...PLANTED];
const JUMLAH_PENDUDUK = 2400;
while (penduduk.length < JUMLAH_PENDUDUK) {
  const [kel] = pick(KELURAHAN);
  const kk = newKk(kel);
  const alamat = `${pick(JALAN)} No. ${randInt(1, 140)}`;
  const anggota = weighted([[1, 20], [2, 25], [3, 25], [4, 20], [5, 10]] as const);
  const belakang = pick(NAMA_BELAKANG);
  for (let i = 0; i < anggota && penduduk.length < JUMLAH_PENDUDUK; i++) {
    const jk: "L" | "P" = rand() < 0.5 ? "L" : "P";
    const depan = jk === "L" ? pick(NAMA_L) : pick(NAMA_P);
    const nama = `${depan} ${belakang}`;
    if (PLANTED_NAMES.has(nama.toLowerCase())) continue;
    const lahir = i < 2 ? `${randInt(1955, 1990)}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))}` : `${randInt(1991, 2008)}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))}`;
    const hp = rand() < 0.1 ? null : newHp();
    penduduk.push(newWarga(nama, jk, lahir, pick(PEKERJAAN), alamat, kel, { noKk: kk, hp }));
  }
}
shuffle(penduduk);
if (penduduk.filter((w) => w.nama === PELAKU.nama).length !== 1) throw new Error("nama pelaku tidak unik");

const acak = penduduk.filter((w) => !PLANTED_NIKS.has(w.nik));
const acakBerHp = acak.filter((w) => w.hp !== null);

// ─────────────────────────── peserta lomba ───────────────────────────

const STAN_DEPAN = ["Sambal", "Sambal", "Sambal", "Dapur", "Warung", "Rumah Sambal", "Kedai"];
const STAN_JENIS = [
  "Bawang", "Terasi", "Matah", "Ijo", "Roa", "Tomat", "Kecombrang", "Andaliman", "Bakar", "Dabu-dabu",
  "Lado Mudo", "Colo-colo", "Tempoyak", "Teri", "Cumi", "Belimbing Wuluh", "Mangga Muda", "Pete", "Jengkol",
  "Rica", "Embe", "Goreng", "Leunca", "Cibiuk", "Kemangi", "Udang Rebon", "Petai", "Asam",
];

interface Peserta {
  id: number;
  namaStan: string;
  kategori: string;
  nikPemilik: string;
  meja: string;
  status: string;
}

const pesertaPlanted: Omit<Peserta, "id">[] = [
  { namaStan: "Sambal Bakar Nyai Lastri", kategori: "Sambal Tradisional", nikPemilik: LASTRI.nik, meja: "A-07", status: "Finalis" },
  { namaStan: "Sambal Andaliman Nadia", kategori: "Sambal Kreasi", nikPemilik: NADIA.nik, meja: "B-03", status: "Finalis" },
  { namaStan: "Dapur Sasongko", kategori: "Sambal Tradisional", nikPemilik: GUNAWAN.nik, meja: "A-12", status: "Didiskualifikasi" },
];
const pesertaAll: Omit<Peserta, "id">[] = [...pesertaPlanted];
const usedStan = new Set(pesertaPlanted.map((p) => p.namaStan));
// Pemilik stan acak: bukan tokoh tertanam, bukan anggota KK Kusnadi/Arsyad.
const calonPemilik = shuffle(acak.filter((w) => w.noKk !== KK_KUSNADI && w.noKk !== KK_ARSYAD).slice());
let ci = 0;
const usedMeja = new Set(pesertaPlanted.map((p) => p.meja));
while (pesertaAll.length < 60) {
  const pemilik = calonPemilik[ci++];
  if (!pemilik) throw new Error("calon pemilik stan habis");
  const depan = pemilik.nama.split(" ")[0] as string;
  const nama = rand() < 0.5 ? `${pick(STAN_DEPAN)} ${pick(STAN_JENIS)} ${depan}` : `${pick(STAN_DEPAN)} ${pick(STAN_JENIS)}`;
  if (usedStan.has(nama)) continue;
  usedStan.add(nama);
  let meja = "";
  do meja = `${pick(["A", "B", "C"])}-${pad(randInt(1, 25))}`;
  while (usedMeja.has(meja));
  usedMeja.add(meja);
  pesertaAll.push({
    namaStan: nama,
    kategori: rand() < 0.5 ? "Sambal Tradisional" : "Sambal Kreasi",
    nikPemilik: pemilik.nik,
    meja,
    status: "Gugur",
  });
}
// 10 finalis lain di antara peserta acak (total 12 finalis termasuk Lastri & Nadia).
for (const p of shuffle(pesertaAll.slice(3)).slice(0, 10)) p.status = "Finalis";
const peserta: Peserta[] = shuffle(pesertaAll).map((p, i) => ({ ...p, id: i + 1 }));
const PEMILIK_STAN = new Set(peserta.map((p) => p.nikPemilik));

// ─────────────────────────── kartu akses ───────────────────────────

const PINTU = ["Gerbang Dapur", "Dapur Peserta A", "Dapur Peserta B", "Ruang Bumbu", "Gudang Bahan", "Ruang Panitia"] as const;
type Pintu = (typeof PINTU)[number];

const AKSES: Record<string, { area: string; pintu: readonly Pintu[] }> = {
  Juri: { area: "Semua pintu dapur", pintu: PINTU },
  "Panitia Logistik": { area: "Semua pintu dapur", pintu: PINTU },
  Satpam: { area: "Semua pintu dapur", pintu: PINTU },
  "Panitia Acara": { area: "Gerbang Dapur, Ruang Panitia", pintu: ["Gerbang Dapur", "Ruang Panitia"] },
  Peserta: { area: "Gerbang Dapur, Dapur Peserta A dan B", pintu: ["Gerbang Dapur", "Dapur Peserta A", "Dapur Peserta B"] },
  Relawan: { area: "Gerbang Dapur, Dapur Peserta A dan B, Gudang Bahan", pintu: ["Gerbang Dapur", "Dapur Peserta A", "Dapur Peserta B", "Gudang Bahan"] },
  Kebersihan: { area: "Semua pintu kecuali Ruang Bumbu", pintu: ["Gerbang Dapur", "Dapur Peserta A", "Dapur Peserta B", "Gudang Bahan", "Ruang Panitia"] },
  Teknisi: { area: "Gerbang Dapur, Gudang Bahan, Ruang Panitia", pintu: ["Gerbang Dapur", "Gudang Bahan", "Ruang Panitia"] },
  Sponsor: { area: "Gerbang Dapur", pintu: ["Gerbang Dapur"] },
};

interface Kartu {
  id: string;
  nik: string;
  peran: string;
}

const kartu: Kartu[] = [];
const takeAcak = (() => {
  const pool = shuffle(acak.filter((w) => !PEMILIK_STAN.has(w.nik) && w.noKk !== KK_KUSNADI && w.noKk !== KK_ARSYAD).slice());
  let i = 0;
  return (): Warga => {
    const w = pool[i++];
    if (!w) throw new Error("pool pemegang kartu habis");
    return w;
  };
})();

const JURI = [JURI_LAIN[0]!, JURI_LAIN[1]!, DARMAWAN, JURI_LAIN[2]!, JURI_LAIN[3]!];
JURI.forEach((w, i) => kartu.push({ id: `KJ-${pad(i + 1)}`, nik: w.nik, peran: "Juri" }));
const KARTU_DARMAWAN = "KJ-03";

const LOGISTIK = [HENDRA_KOORD, WENING, takeAcak(), takeAcak(), YOSUA, takeAcak()];
LOGISTIK.forEach((w, i) => kartu.push({ id: `KP-${pad(i + 1)}`, nik: w.nik, peran: i === 0 ? "Panitia Acara" : "Panitia Logistik" }));
for (let i = LOGISTIK.length; i < 14; i++) kartu.push({ id: `KP-${pad(i + 1)}`, nik: takeAcak().nik, peran: "Panitia Acara" });
const KARTU_WENING = "KP-02";
const KARTU_YOSUA = "KP-05";

const SATPAM = [takeAcak(), SUPARDI, takeAcak(), takeAcak(), takeAcak(), takeAcak()];
SATPAM.forEach((w, i) => kartu.push({ id: `KS-${pad(i + 1)}`, nik: w.nik, peran: "Satpam" }));
const KARTU_SUPARDI = "KS-02";

// Kartu peserta mengikuti nomor peserta.
let kartuNadia = "";
for (const p of peserta) {
  const id = `KT-${pad(p.id)}`;
  kartu.push({ id, nik: p.nikPemilik, peran: "Peserta" });
  if (p.nikPemilik === NADIA.nik) kartuNadia = id;
}

for (let i = 1; i <= 30; i++) kartu.push({ id: `KR-${pad(i)}`, nik: i === 7 ? PELAKU.nik : i === 12 ? ALDO.nik : takeAcak().nik, peran: "Relawan" });
const KARTU_PELAKU = "KR-07";
for (let i = 1; i <= 12; i++) kartu.push({ id: `KB-${pad(i)}`, nik: takeAcak().nik, peran: "Kebersihan" });
for (let i = 1; i <= 8; i++) kartu.push({ id: `KN-${pad(i)}`, nik: takeAcak().nik, peran: "Teknisi" });
for (let i = 1; i <= 4; i++) kartu.push({ id: `KV-${pad(i)}`, nik: i === 2 ? ANJANI.nik : takeAcak().nik, peran: "Sponsor" });

// ─────────────────────────── log akses dapur ───────────────────────────

interface Tap {
  t: number;
  pintu: Pintu;
  kartu: string;
  hasil: "diterima" | "ditolak";
}

const tapPlanted: Tap[] = [
  // Jendela amplop di Ruang Bumbu (step 2-3): tepat enam baris.
  { t: juli("2026-07-17 18:04"), pintu: "Ruang Bumbu", kartu: KARTU_WENING, hasil: "diterima" },
  { t: juli("2026-07-17 18:31"), pintu: "Ruang Bumbu", kartu: KARTU_YOSUA, hasil: "diterima" },
  { t: juli("2026-07-17 19:50"), pintu: "Ruang Bumbu", kartu: "", hasil: "ditolak" }, // kartu Nadia, diisi di bawah
  { t: juli("2026-07-17 20:47"), pintu: "Ruang Bumbu", kartu: KARTU_DARMAWAN, hasil: "diterima" },
  { t: juli("2026-07-17 23:15"), pintu: "Ruang Bumbu", kartu: KARTU_SUPARDI, hasil: "diterima" },
  { t: juli("2026-07-18 06:40"), pintu: "Ruang Bumbu", kartu: KARTU_WENING, hasil: "diterima" },
  // Pemakaian wajar kartu KJ-03 oleh Darmawan sendiri (step 6).
  { t: juli("2026-07-12 09:12"), pintu: "Ruang Bumbu", kartu: KARTU_DARMAWAN, hasil: "diterima" },
  { t: juli("2026-07-14 14:40"), pintu: "Gudang Bahan", kartu: KARTU_DARMAWAN, hasil: "diterima" },
  { t: juli("2026-07-16 10:05"), pintu: "Ruang Bumbu", kartu: KARTU_DARMAWAN, hasil: "diterima" },
  { t: juli("2026-07-17 17:20"), pintu: "Ruang Panitia", kartu: KARTU_DARMAWAN, hasil: "diterima" },
  { t: juli("2026-07-18 09:30"), pintu: "Ruang Panitia", kartu: KARTU_DARMAWAN, hasil: "diterima" },
  // Ferdian memakai kartunya sendiri di pintu yang memang boleh.
  { t: juli("2026-07-17 19:58"), pintu: "Gerbang Dapur", kartu: KARTU_PELAKU, hasil: "diterima" },
];
tapPlanted[2]!.kartu = kartuNadia;
const DARMAWAN_TAPS = tapPlanted.filter((t) => t.kartu === KARTU_DARMAWAN);

const taps: Tap[] = [...tapPlanted];
const kartuAcak = kartu.filter((k) => k.id !== KARTU_DARMAWAN && k.peran !== "Sponsor");
while (taps.length < 5000) {
  const k = pick(kartuAcak);
  const akses = AKSES[k.peran];
  if (!akses) throw new Error(`peran tanpa akses: ${k.peran}`);
  const t = waktuFestival();
  const coba = rand() < 0.06;
  const pintu: Pintu = coba ? pick(PINTU) : pick(akses.pintu);
  if (pintu === "Ruang Bumbu" && t >= AMPLOP_MULAI && t <= AMPLOP_SELESAI) continue;
  if (k.id === KARTU_PELAKU && pintu === "Ruang Bumbu") continue;
  if (k.id === kartuNadia && pintu === "Ruang Bumbu") continue;
  taps.push({ t, pintu, kartu: k.id, hasil: akses.pintu.includes(pintu) ? "diterima" : "ditolak" });
}
taps.sort((a, b) => a.t - b.t || a.pintu.localeCompare(b.pintu) || a.kartu.localeCompare(b.kartu));

// ─────────────────────────── CCTV ───────────────────────────

const KAMERA = [...PINTU, "Lorong Dapur", "Belakang Panggung", "Panggung Utama", "Area Penonton", "Gerbang Festival"] as const;

interface Cctv {
  t: number;
  lokasi: string;
  nik: string | null;
}

const cctvPlanted: Cctv[] = [
  // Kamera pintu pada menit setiap tap KJ-03 (step 6).
  ...DARMAWAN_TAPS.map((tap) => ({ t: tap.t, lokasi: tap.pintu, nik: tap.t === juli("2026-07-17 20:47") ? PELAKU.nik : DARMAWAN.nik })),
  // Ferdian sekitar pencurian.
  { t: juli("2026-07-17 20:36"), lokasi: "Belakang Panggung", nik: PELAKU.nik },
  { t: juli("2026-07-17 20:44"), lokasi: "Lorong Dapur", nik: PELAKU.nik },
  { t: juli("2026-07-17 20:56"), lokasi: "Lorong Dapur", nik: PELAKU.nik },
  { t: juli("2026-07-17 21:01"), lokasi: "Belakang Panggung", nik: PELAKU.nik },
  // Alibi Darmawan (Demo Masak Juri) dan Nadia (penonton), 20:30–21:15 (step 5).
  ...["20:31", "20:38", "20:47", "20:53", "21:02", "21:12"].map((hm) => ({ t: juli(`2026-07-17 ${hm}`), lokasi: "Panggung Utama", nik: DARMAWAN.nik })),
  ...["20:35", "20:47", "21:06"].map((hm) => ({ t: juli(`2026-07-17 ${hm}`), lokasi: "Area Penonton", nik: NADIA.nik })),
  // Di luar jendela step 5: Nadia dekat Ruang Bumbu saat tapnya ditolak, Darmawan sebelum demo.
  { t: juli("2026-07-17 19:49"), lokasi: "Lorong Dapur", nik: NADIA.nik },
  { t: juli("2026-07-17 20:18"), lokasi: "Belakang Panggung", nik: DARMAWAN.nik },
  { t: juli("2026-07-17 21:22"), lokasi: "Panggung Utama", nik: DARMAWAN.nik },
  // Juri lain juga di panggung saat demo.
  ...JURI_LAIN.map((w, i) => ({ t: juli(`2026-07-17 20:${pad(33 + i * 7)}`), lokasi: "Panggung Utama", nik: w.nik })),
  // Pesaing dan sponsor terekam wajar.
  { t: juli("2026-07-17 20:47"), lokasi: "Gerbang Festival", nik: GUNAWAN.nik },
  { t: juli("2026-07-17 21:30"), lokasi: "Panggung Utama", nik: ANJANI.nik },
  { t: juli("2026-07-17 23:15"), lokasi: "Ruang Bumbu", nik: SUPARDI.nik },
  { t: juli("2026-07-17 18:04"), lokasi: "Ruang Bumbu", nik: WENING.nik },
  // Kemunculan wajar di hari lain.
  { t: juli("2026-07-13 11:20"), lokasi: "Panggung Utama", nik: DARMAWAN.nik },
  { t: juli("2026-07-15 16:02"), lokasi: "Dapur Peserta B", nik: NADIA.nik },
  { t: juli("2026-07-16 15:45"), lokasi: "Dapur Peserta A", nik: PELAKU.nik },
  { t: juli("2026-07-14 13:10"), lokasi: "Dapur Peserta A", nik: GUNAWAN.nik },
];
const KHUSUS = new Set([DARMAWAN.nik, NADIA.nik, PELAKU.nik, GUNAWAN.nik, ANJANI.nik, SATRIA.nik]);
const kunciTerlarang = new Set(DARMAWAN_TAPS.map((t) => `${t.pintu}|${t.t}`));
const orangFestival = [
  ...new Set([...kartu.map((k) => k.nik), ...shuffle(acak.slice()).slice(0, 400).map((w) => w.nik)]),
].filter((nik) => !KHUSUS.has(nik));

const cctv: Cctv[] = [...cctvPlanted];
while (cctv.length < 3000) {
  const t = waktuFestival();
  const lokasi = pick(KAMERA);
  if (kunciTerlarang.has(`${lokasi}|${t}`)) continue;
  // Di sekitar pencurian, kamera Ruang Bumbu dan Lorong Dapur hanya berisi data tertanam.
  if ((lokasi === "Ruang Bumbu" || lokasi === "Lorong Dapur") && t >= AMPLOP_MULAI && t <= AMPLOP_SELESAI) continue;
  cctv.push({ t, lokasi, nik: rand() < 0.15 ? null : pick(orangFestival) });
}
cctv.sort((a, b) => a.t - b.t || a.lokasi.localeCompare(b.lokasi));

// ─────────────────────────── log telepon ───────────────────────────

interface Telepon {
  t: number;
  asal: string;
  tujuan: string;
  durasi: number;
}

const hp = (w: Warga): string => {
  if (!w.hp) throw new Error(`${w.nama} tidak punya HP`);
  return w.hp;
};

const teleponPlanted: Telepon[] = [
  // Panggilan keluar Ferdian (step 7-8).
  { t: juli("2026-07-12 19:22"), asal: hp(PELAKU), tujuan: hp(ALDO), durasi: 214 },
  { t: juli("2026-07-14 10:05"), asal: hp(PELAKU), tujuan: hp(IBU_PELAKU), durasi: 95 },
  { t: juli("2026-07-15 21:48"), asal: hp(PELAKU), tujuan: PRABAYAR_SATRIA, durasi: 402 },
  { t: juli("2026-07-16 13:10"), asal: hp(PELAKU), tujuan: hp(HENDRA_KOORD), durasi: 63 },
  { t: juli("2026-07-17 17:02"), asal: hp(PELAKU), tujuan: hp(IBU_PELAKU), durasi: 128 },
  { t: juli("2026-07-17 21:03"), asal: hp(PELAKU), tujuan: hp(GUNAWAN), durasi: 45 },
  { t: juli("2026-07-17 21:40"), asal: hp(PELAKU), tujuan: hp(GUNAWAN), durasi: 310 },
  { t: juli("2026-07-17 22:05"), asal: hp(PELAKU), tujuan: PRABAYAR_SATRIA, durasi: 52 },
  { t: juli("2026-07-18 08:15"), asal: hp(PELAKU), tujuan: hp(HENDRA_KOORD), durasi: 71 },
  { t: juli("2026-07-18 12:30"), asal: hp(PELAKU), tujuan: hp(ALDO), durasi: 188 },
  // Panggilan masuk ke Ferdian.
  { t: juli("2026-07-15 21:30"), asal: PRABAYAR_SATRIA, tujuan: hp(PELAKU), durasi: 37 },
  { t: juli("2026-07-13 20:11"), asal: hp(IBU_PELAKU), tujuan: hp(PELAKU), durasi: 156 },
  { t: juli("2026-07-17 22:31"), asal: hp(GUNAWAN), tujuan: hp(PELAKU), durasi: 29 },
  // Prabayar yang sama menghubungi Gunawan lebih dulu.
  { t: juli("2026-07-14 16:20"), asal: PRABAYAR_SATRIA, tujuan: hp(GUNAWAN), durasi: 268 },
  // Keluarga Kusnadi saling telepon malam itu (wajar).
  { t: juli("2026-07-17 21:20"), asal: hp(NADIA), tujuan: hp(ISTRI_DARMAWAN), durasi: 84 },
  { t: juli("2026-07-17 21:25"), asal: hp(DARMAWAN), tujuan: hp(NADIA), durasi: 47 },
];

// Nomor prabayar acak (tak terdaftar) untuk latar.
const prabayarAcak: string[] = [];
for (let i = 0; i < 160; i++) prabayarAcak.push(newHp());
// Peserta Ferdian tidak boleh muncul di panggilan acak (step 7-8 hanya data tertanam).
const nomorLatar = [
  ...acakBerHp.map((w) => w.hp as string),
  ...[LASTRI, GUNAWAN, WENING, YOSUA, SUPARDI, HENDRA_KOORD, ALDO, ...JURI_LAIN, ISTRI_DARMAWAN, ANJANI].map(hp),
];
const telepon: Telepon[] = [...teleponPlanted];
while (telepon.length < 9000) {
  const asal = rand() < 0.08 ? pick(prabayarAcak) : pick(nomorLatar);
  const tujuan = rand() < 0.08 ? pick(prabayarAcak) : pick(nomorLatar);
  if (asal === tujuan) continue;
  const t = LOG_MULAI + randInt(0, LOG_SELESAI - LOG_MULAI);
  const durasi = weighted([[randInt(5, 60), 40], [randInt(61, 300), 45], [randInt(301, 1800), 15]] as const);
  telepon.push({ t, asal, tujuan, durasi });
}
telepon.sort((a, b) => a.t - b.t || a.asal.localeCompare(b.asal));

// ─────────────────────────── laporan kejadian ───────────────────────────

interface Laporan {
  tanggal: string;
  distrik: string;
  lokasi: string;
  jenis: string;
  keterangan: string;
}

const laporanPlanted: Laporan[] = [
  {
    tanggal: "2026-07-18",
    distrik: "Candrawati",
    lokasi: "Festival Kuliner Wiralaga, Ruang Bumbu",
    jenis: "Pencurian Resep",
    keterangan:
      "Amplop resep rahasia finalis disimpan panitia di Ruang Bumbu sejak Jumat 17 Juli pukul 18.00 dan dibuka kembali Sabtu pukul 07.00. Segel amplop milik Lastri Purnamasari (Sambal Bakar Nyai Lastri) ditemukan sudah dilem ulang. Pintu Ruang Bumbu hanya bisa dibuka dengan kartu akses.",
  },
  {
    tanggal: "2026-07-18",
    distrik: "Candrawati",
    lokasi: "Festival Kuliner Wiralaga, Meja Juri",
    jenis: "Pengaduan Lomba",
    keterangan:
      "Pada sesi cicip semifinal Sabtu pagi, stan Dapur Sasongko menyajikan sambal dengan racikan yang identik dengan resep rahasia Lastri Purnamasari, termasuk kecombrang bakar dan air asam jawa yang diasap. Panitia mendiskualifikasi stan tersebut sambil menunggu penyelidikan.",
  },
  {
    tanggal: "2026-07-18",
    distrik: "Candrawati",
    lokasi: "Festival Kuliner Wiralaga, Panggung Utama",
    jenis: "Keterangan Panitia",
    keterangan:
      "Jumat malam semua juri tampil di Demo Masak Juri di Panggung Utama, pukul 20.30 sampai 21.15. Jaket dan tas juri dititipkan di Belakang Panggung, dijaga relawan asisten juri.",
  },
  {
    tanggal: "2026-07-18",
    distrik: "Candrawati",
    lokasi: "Parkir Lapangan Candrawati",
    jenis: "Kehilangan",
    keterangan: "Pengunjung festival kehilangan dompet di area parkir motor. Dompet ditemukan petugas tanpa uang tunai.",
  },
];
const JENIS_LATAR = [
  ["Kehilangan", "Pengunjung melaporkan kehilangan ponsel di area keramaian."],
  ["Kehilangan", "Tas tertinggal di bangku taman, ditemukan petugas kebersihan."],
  ["Pencurian", "Kotak amal di depan musala kecil dibobol."],
  ["Pencurian", "Kabel tembaga proyek drainase hilang semalam."],
  ["Penipuan", "Warga tertipu pembelian tiket konser palsu lewat media sosial."],
  ["Penipuan", "Pedagang menerima uang palsu pecahan seratus ribu."],
  ["Gangguan Ketertiban", "Dua pengendara bersengketa soal parkir, selesai di tempat."],
  ["Kebakaran Kecil", "Gerobak gorengan terbakar, api dipadamkan warga. Tidak ada korban."],
  ["Kerusakan Fasilitas", "Lampu jalan di persimpangan dirusak orang tak dikenal."],
] as const;
const DISTRIK = ["Candrawati", "Gerbang Timur", "Kembangsari", "Niagaraya", "Pesisir Baruna", "Sekar Arum", "Wiyatapura"];
const laporan: Laporan[] = [...laporanPlanted];
while (laporan.length < 42) {
  const day = randInt(10, 18);
  const distrik = pick(DISTRIK);
  // Tanggal 18 Juli di Candrawati hanya berisi laporan tertanam.
  if (day === 18 && distrik === "Candrawati") continue;
  const [jenis, ket] = pick(JENIS_LATAR);
  laporan.push({ tanggal: `2026-07-${pad(day)}`, distrik, lokasi: `${pick(JALAN)}, ${distrik}`, jenis, keterangan: ket });
}
shuffle(laporan);

// ─────────────────────────── validasi silang ───────────────────────────

const assert = (cond: boolean, msg: string): void => {
  if (!cond) throw new Error(`seed ch03: ${msg}`);
};
const dalamJendela = taps.filter((t) => t.pintu === "Ruang Bumbu" && t.t >= AMPLOP_MULAI && t.t <= AMPLOP_SELESAI);
assert(dalamJendela.length === 6, `tap Ruang Bumbu di jendela = ${dalamJendela.length}, harus 6`);
assert(taps.filter((t) => t.kartu === KARTU_DARMAWAN).length === DARMAWAN_TAPS.length, "kartu KJ-03 muncul di tap acak");
for (const tap of DARMAWAN_TAPS) {
  const cocok = cctv.filter((c) => c.lokasi === tap.pintu && c.t === tap.t);
  assert(cocok.length === 1, `kamera ${tap.pintu} ${fmtJuli(tap.t)} berisi ${cocok.length} baris, harus 1`);
}
assert(telepon.filter((c) => c.asal === PELAKU.hp).length === 10, "panggilan keluar Ferdian harus 10 (semua tertanam)");
const kontakPelaku = new Set(telepon.filter((c) => c.asal === PELAKU.hp).map((c) => c.tujuan));
const pemilikDihubungi = peserta.filter((p) => {
  const w = penduduk.find((x) => x.nik === p.nikPemilik);
  return w?.hp && kontakPelaku.has(w.hp);
});
assert(pemilikDihubungi.length === 1 && pemilikDihubungi[0]!.nikPemilik === GUNAWAN.nik, "kontak Ferdian yang punya stan harus hanya Gunawan");
assert(peserta.filter((p) => penduduk.find((w) => w.nik === p.nikPemilik)?.noKk === KK_KUSNADI).length === 1, "satu KK Kusnadi di peserta");
assert(!penduduk.some((w) => w.hp === PRABAYAR_SATRIA), "nomor prabayar tidak boleh terdaftar");

// ─────────────────────────── tulis berkas ───────────────────────────

mkdirSync(OUT_DIR, { recursive: true });
const HEADER = "-- Dihasilkan oleh scripts/seed/ch03.ts (npm run content:seed:ch03). Jangan diedit manual.";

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
      ["nik", "nama", "jenis_kelamin", "tanggal_lahir", "pekerjaan", "alamat", "kelurahan", "no_kk", "nomor_hp"],
      penduduk.map((w) => [w.nik, w.nama, w.jk, w.lahir, w.pekerjaan, w.alamat, w.kelurahan, w.noKk, w.hp]),
      HEADER
    ),
  ],
  [
    "03_peserta_lomba.sql",
    insertSql(
      "peserta_lomba",
      ["id_peserta", "nama_stan", "kategori", "nik_pemilik", "nomor_meja", "status"],
      peserta.map((p) => [p.id, p.namaStan, p.kategori, p.nikPemilik, p.meja, p.status]),
      HEADER
    ),
  ],
  [
    "04_kartu_akses.sql",
    insertSql(
      "kartu_akses",
      ["kartu_id", "nik_pemegang", "peran", "area_akses"],
      kartu.map((k) => [k.id, k.nik, k.peran, AKSES[k.peran]!.area]),
      HEADER
    ),
  ],
  [
    "05_log_akses_dapur.sql",
    insertSql(
      "log_akses_dapur",
      ["id", "waktu", "pintu", "kartu_id", "hasil"],
      taps.map((t, i) => [i + 1, fmtJuli(t.t), t.pintu, t.kartu, t.hasil]),
      HEADER
    ),
  ],
  [
    "06_cctv_dapur.sql",
    insertSql(
      "cctv_dapur",
      ["id", "waktu", "lokasi", "nik_terlihat"],
      cctv.map((c, i) => [i + 1, fmtJuli(c.t), c.lokasi, c.nik]),
      HEADER
    ),
  ],
  [
    "07_log_telepon.sql",
    insertSql(
      "log_telepon",
      ["id", "waktu", "nomor_asal", "nomor_tujuan", "durasi_detik"],
      telepon.map((c, i) => [i + 1, fmtJuli(c.t), c.asal, c.tujuan, c.durasi]),
      HEADER
    ),
  ],
];
for (const [name, sql] of files) writeFileSync(path.join(OUT_DIR, name), sql);

console.log("seed ch03 — selesai:");
console.log(`  laporan_kejadian  ${laporan.length}`);
console.log(`  penduduk          ${penduduk.length}`);
console.log(`  peserta_lomba     ${peserta.length}`);
console.log(`  kartu_akses       ${kartu.length}`);
console.log(`  log_akses_dapur   ${taps.length}`);
console.log(`  cctv_dapur        ${cctv.length}`);
console.log(`  log_telepon       ${telepon.length}`);
console.log(`  NIK pelaku        ${PELAKU.nik}  HP ${PELAKU.hp}`);
console.log(`  NIK Darmawan      ${DARMAWAN.nik}  KK ${DARMAWAN.noKk}`);
console.log(`  NIK Nadia         ${NADIA.nik}  kartu ${kartuNadia}`);
console.log(`  NIK Gunawan       ${GUNAWAN.nik}  HP ${GUNAWAN.hp}`);
