#!/usr/bin/env -S npx tsx
/**
 * Generator data seed Bab 4 — "Bantuan Banjir yang Tak Pernah Sampai".
 *
 * Deterministik: PRNG mulberry32 dengan seed tetap, jadi menjalankan ulang
 * script ini menghasilkan berkas SQL yang byte-per-byte sama. Hasilnya
 * ditulis ke content/chapters/04-bantuan-banjir-yang-tak-pernah-sampai/seed/*.sql
 * dan DI-COMMIT (pipeline build-content hanya membaca .sql).
 *
 * Pemakaian: `npm run content:seed:ch04` lalu `npm run content:build`.
 *
 * Rantai bukti (data tertanam):
 * - Posko Induk Kembangsari (id 1, koordinator Haryo Wicaksono) menerima
 *   donasi terbanyak, tetapi warganya hanya menerima mi instan, selimut,
 *   dan air bersih. Bantuan "Tunai"-nya seluruhnya untuk penerima fiktif.
 * - 240 penerima fiktif terdaftar di EMPAT alamat saja (rumah tangga asli
 *   paling banyak 5 orang per alamat).
 * - Tunai untuk penerima fiktif bermuara ke tiga rekening kerabat Haryo
 *   (dibuka 2-3 Juli) yang nomor notifikasinya nomor HP Haryo sendiri.
 * - Bendahara Ratih Anggoro (pengecoh) juga punya nomor notifikasi di
 *   beberapa rekening, tapi itu rekening resmi posko.
 * - CV Tirta Arunika menagih "biaya distribusi" hanya ke Posko Induk;
 *   semua notanya disetujui Haryo. Nomor notifikasi rekening CV itu adalah
 *   nomor prabayar dari Bab 3 (benang lintas bab).
 *
 * Semua nama, NIK, nomor, bank, dan perusahaan FIKTIF.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const OUT_DIR = path.resolve(
  import.meta.dirname, "..", "..", "content", "chapters", "04-bantuan-banjir-yang-tak-pernah-sampai", "seed"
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

const rand = mulberry32(20260701);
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
const tgl = (day: number): string => `2026-07-${pad(day)}`;
const bulat = (n: number, ke: number): number => Math.round(n / ke) * ke;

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

// ─────────────────────────── nama, NIK, KK, HP ───────────────────────────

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
  "Sasmita", "Prasetya", "Wirawan", "Pamungkas", "Laksono", "Dharma", "Hutapea",
];
const PEKERJAAN = [
  "Karyawan swasta", "Wiraswasta", "Pedagang", "Guru", "Petani", "Nelayan", "Mahasiswa",
  "Ibu rumah tangga", "Pegawai negeri", "Perawat", "Sopir lepas", "Montir", "Kurir paket",
  "Pengemudi ojek online", "Penjahit", "Pegawai bank", "Tukang bangunan", "Pensiunan", "Buruh pabrik",
  "Pedagang sayur", "Pemilik warung",
];
// Kelurahan terdampak banjir (distrik Kembangsari) dan kelurahan lain.
const KEL_BANJIR = ["Kembangsari", "Kembang Jaya", "Sumber Kembang", "Kali Kembang", "Kembang Asri"] as const;
const KEL_LAIN = ["Candrawati", "Gerbang Timur", "Dermaga", "Pesisir Baruna", "Niagaraya", "Wiyatapura", "Sekar Melati", "Tanjung Wira"] as const;
const KEC: Record<string, number> = {
  Kembangsari: 4, "Kembang Jaya": 4, "Sumber Kembang": 4, "Kali Kembang": 4, "Kembang Asri": 4,
  Candrawati: 3, "Gerbang Timur": 1, Dermaga: 2, "Pesisir Baruna": 2, Niagaraya: 5, Wiyatapura: 6,
  "Sekar Melati": 8, "Tanjung Wira": 7,
};
const JALAN = [
  "Jl. Nangka", "Jl. Randu", "Jl. Melati", "Jl. Kenanga", "Jl. Cempaka", "Jl. Kenari", "Jl. Pala",
  "Jl. Cengkih", "Jl. Mangga", "Jl. Waru", "Jl. Flamboyan", "Jl. Kemuning", "Jl. Bougenvil", "Jl. Seruni",
  "Jl. Kembang Raya", "Jl. Kali Kembang", "Jl. Anggrek", "Jl. Dahlia", "Jl. Mawar Merah", "Jl. Tanjung",
];

function makeNik(kec: number, lahir: string, jk: "L" | "P", seq: number): string {
  const [y, m, d] = lahir.split("-").map(Number) as [number, number, number];
  const dd = jk === "P" ? d + 40 : d;
  return `9971${pad(kec)}${pad(dd)}${pad(m)}${pad(y % 100)}${pad(seq, 4)}`;
}

const usedNik = new Set<string>();
const usedKk = new Set<string>();
const usedHp = new Set<string>();
const usedAlamat = new Set<string>();

function newKk(kel: string): string {
  let kk = "";
  do kk = `9971${pad(KEC[kel] ?? 4)}${pad(randInt(1, 28))}${pad(randInt(1, 12))}${pad(randInt(10, 25))}${pad(randInt(0, 9999), 4)}`;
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
function newNik(kel: string, lahir: string, jk: "L" | "P"): string {
  let nik = makeNik(KEC[kel] ?? 4, lahir, jk, randInt(1, 9999));
  while (usedNik.has(nik)) nik = makeNik(KEC[kel] ?? 4, lahir, jk, randInt(1, 9999));
  usedNik.add(nik);
  return nik;
}
function newAlamat(): string {
  let a = "";
  do a = `${pick(JALAN)} No. ${randInt(1, 160)}`;
  while (usedAlamat.has(a));
  usedAlamat.add(a);
  return a;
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
  nama: string, jk: "L" | "P", lahir: string, pekerjaan: string, alamat: string, kel: string,
  opts: { noKk?: string; hp?: string | null } = {}
): Warga {
  usedAlamat.add(alamat);
  return {
    nik: newNik(kel, lahir, jk), nama, jk, lahir, pekerjaan, alamat, kelurahan: kel,
    noKk: opts.noKk ?? newKk(kel), hp: opts.hp === undefined ? newHp() : opts.hp,
  };
}

// ─────────────────────────── tokoh tertanam ───────────────────────────

const KK_HARYO = newKk("Kembang Jaya");
const HARYO = newWarga("Haryo Wicaksono", "L", "1977-05-19", "Wiraswasta", "Jl. Kembang Raya No. 7", "Kembang Jaya", { noKk: KK_HARYO });
const SEKAR = newWarga("Sekar Ayuningtyas", "P", "1980-10-02", "Ibu rumah tangga", "Jl. Kembang Raya No. 7", "Kembang Jaya", { noKk: KK_HARYO, hp: null });
const BAGAS = newWarga("Bagas Prayogo", "L", "1985-01-27", "Karyawan swasta", "Jl. Dahlia No. 41", "Kembang Asri", { hp: null });
const GALANG = newWarga("Galang Wicaksono", "L", "2003-08-14", "Mahasiswa", "Jl. Cempaka No. 18", "Candrawati", { hp: null });
const RATIH = newWarga("Ratih Anggoro", "P", "1989-03-08", "Pegawai bank", "Jl. Anggrek No. 22", "Kembangsari");
const ANJANI = newWarga("Anjani Rukmasari", "P", "1978-08-12", "Pemilik galeri seni", "Jl. Sekar Arum No. 1", "Sekar Melati");
const KERABAT = [SEKAR, BAGAS, GALANG];
const PLANTED: Warga[] = [HARYO, SEKAR, BAGAS, GALANG, RATIH, ANJANI];
const PLANTED_NAMES = new Set(PLANTED.map((w) => w.nama.toLowerCase()));
const PLANTED_NIKS = new Set(PLANTED.map((w) => w.nik));
/** Nomor prabayar dari Bab 3 (tidak terdaftar di penduduk). */
const PRABAYAR_LINTAS_BAB = "085300417726";
usedHp.add(PRABAYAR_LINTAS_BAB);

// ─────────────────────────── penduduk (berkeluarga) ───────────────────────────

const penduduk: Warga[] = [...PLANTED];
const keluargaBanjir: Warga[][] = [];
while (penduduk.length < 5000) {
  const banjir = rand() < 0.62;
  const kel = banjir ? pick(KEL_BANJIR) : pick(KEL_LAIN);
  const kk = newKk(kel);
  const alamat = newAlamat();
  const anggota = weighted([[1, 18], [2, 24], [3, 26], [4, 20], [5, 12]] as const);
  const belakang = pick(NAMA_BELAKANG);
  const fam: Warga[] = [];
  for (let i = 0; i < anggota && penduduk.length < 5000; i++) {
    const jk: "L" | "P" = rand() < 0.5 ? "L" : "P";
    const nama = `${jk === "L" ? pick(NAMA_L) : pick(NAMA_P)} ${belakang}`;
    if (PLANTED_NAMES.has(nama.toLowerCase())) continue;
    const lahir = i < 2 ? `${randInt(1950, 1992)}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))}` : `${randInt(1993, 2012)}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))}`;
    const w: Warga = {
      nik: newNik(kel, lahir, jk), nama, jk, lahir, pekerjaan: pick(PEKERJAAN), alamat, kelurahan: kel,
      noKk: kk, hp: rand() < 0.12 ? null : newHp(),
    };
    penduduk.push(w);
    fam.push(w);
  }
  if (banjir && fam.length > 0) keluargaBanjir.push(fam);
}
shuffle(penduduk);
if (penduduk.filter((w) => w.nama === HARYO.nama).length !== 1) throw new Error("nama pelaku tidak unik");
const acak = penduduk.filter((w) => !PLANTED_NIKS.has(w.nik));

// ─────────────────────────── posko ───────────────────────────

interface Posko {
  id: number;
  nama: string;
  kelurahan: string;
  nikKoordinator: string;
  nikBendahara: string;
}

const posko: Posko[] = [
  { id: 1, nama: "Posko Induk Kembangsari", kelurahan: "Kembangsari", nikKoordinator: HARYO.nik, nikBendahara: RATIH.nik },
];
const calonPengurus = shuffle(acak.filter((w) => w.lahir < "1995").slice());
let pi = 0;
const namaPoskoDipakai = new Set<string>(["Posko Induk Kembangsari"]);
const TEMPAT = ["Masjid", "Balai RW", "Gereja", "SD Negeri", "Lapangan", "Pura", "Gedung Serbaguna", "Kantor Kelurahan", "Pos Ronda", "Klenteng"];
for (let id = 2; id <= 40; id++) {
  const kel = KEL_BANJIR[(id - 2) % KEL_BANJIR.length] as string;
  let nama = "";
  do nama = `Posko ${pick(TEMPAT)} ${kel} ${randInt(1, 12)}`;
  while (namaPoskoDipakai.has(nama));
  namaPoskoDipakai.add(nama);
  const k = calonPengurus[pi++]!;
  const b = calonPengurus[pi++]!;
  posko.push({ id, nama, kelurahan: kel, nikKoordinator: k.nik, nikBendahara: b.nik });
}
const pengurusNik = new Set(posko.flatMap((p) => [p.nikKoordinator, p.nikBendahara]));

// ─────────────────────────── rekening ───────────────────────────

interface Rekening {
  no: string;
  bank: string;
  nik: string | null;
  nama: string;
  hp: string | null;
  buka: string;
}
const BANK = ["Bank Nusa Wiralaga", "Bank Pesisir Sejahtera", "Bank Samudra Arta", "Bank Kembang Arta", "Bank Rakyat Pesisir"];
const usedRek = new Set<string>();
function noRek(): string {
  let n = "";
  do n = `${randInt(1, 9)}${pad(randInt(0, 999999999), 9)}`;
  while (usedRek.has(n));
  usedRek.add(n);
  return n;
}
function tglBukaLama(): string {
  return `${randInt(2008, 2025)}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))}`;
}

const rekening: Rekening[] = [];
const rekeningMilik = new Map<string, string>(); // nik -> no rekening utama
function bukaRek(w: Warga, buka = tglBukaLama(), hp: string | null = w.hp): Rekening {
  const r: Rekening = { no: noRek(), bank: pick(BANK), nik: w.nik, nama: w.nama, hp, buka };
  rekening.push(r);
  if (!rekeningMilik.has(w.nik)) rekeningMilik.set(w.nik, r.no);
  return r;
}

// Tertanam: rekening pribadi Haryo & Ratih, tiga rekening kerabat (notif = HP Haryo), tiga rekening posko (notif = HP Ratih).
bukaRek(HARYO, "2012-04-16");
bukaRek(RATIH, "2014-09-03");
const REK_KERABAT = [
  bukaRek(SEKAR, "2026-07-02", HARYO.hp),
  bukaRek(BAGAS, "2026-07-02", HARYO.hp),
  bukaRek(GALANG, "2026-07-03", HARYO.hp),
];
for (const nama of ["Posko Induk Kembangsari", "Posko Induk Kembangsari - Logistik", "Dapur Umum Kembangsari"]) {
  rekening.push({ no: noRek(), bank: "Bank Nusa Wiralaga", nik: null, nama, hp: RATIH.hp, buka: "2026-07-01" });
}
bukaRek(ANJANI, "2009-11-20");

// Rekening posko lain: notif = HP koordinatornya. Koordinator & bendahara acak hanya punya 1 rekening pribadi.
for (const p of posko.slice(1)) {
  const k = penduduk.find((w) => w.nik === p.nikKoordinator)!;
  rekening.push({ no: noRek(), bank: pick(BANK), nik: null, nama: p.nama, hp: k.hp, buka: "2026-07-01" });
}
for (const w of acak) {
  const r = rand();
  if (r < 0.62) bukaRek(w);
  if (r < 0.08 && !pengurusNik.has(w.nik)) bukaRek(w);
}

// Pemasok.
const PEMASOK_BESAR = [
  "UD Sumber Pangan", "Toko Grosir Arta Jaya", "CV Bahari Logistik", "UD Beras Makmur", "PT Air Jernih Wiralaga",
  "Toko Selimut Hangat", "CV Medika Pesisir", "UD Terpal Kuat", "Toko Sandang Murah", "CV Sinar Genset",
  "UD Mi Sedap Rasa", "Toko Perahu Karet Nusa", "CV Tenda Prima", "UD Gas Elpiji Kembang", "Toko Popok Bayi Ceria",
];
const PEMASOK_LOKAL = [
  "Warung Bu Darsih", "Warung Pak Kumis", "Toko Kelontong Barokah", "Warung Makan Sederhana Kembang",
  "Toko Plastik Jaya", "Warung Kopi Kali Kembang", "Toko Bangunan Sumber Rejeki", "Depot Air Isi Ulang Segar",
  "Warung Nasi Uduk Mpok Yati", "Toko Obat Sehat Kembang",
];
const TIRTA = "CV Tirta Arunika";
const rekPemasok = new Map<string, string>();
for (const nama of [...PEMASOK_BESAR, ...PEMASOK_LOKAL]) {
  const r: Rekening = { no: noRek(), bank: pick(BANK), nik: null, nama, hp: newHp(), buka: tglBukaLama() };
  rekening.push(r);
  rekPemasok.set(nama, r.no);
}
const REK_TIRTA: Rekening = { no: noRek(), bank: "Bank Samudra Arta", nik: null, nama: TIRTA, hp: PRABAYAR_LINTAS_BAB, buka: "2026-06-29" };
rekening.push(REK_TIRTA);

// ─────────────────────────── penerima bantuan ───────────────────────────

interface Penerima {
  id: number;
  nik: string;
  nama: string;
  alamat: string;
  kelurahan: string;
  idPosko: number;
  daftar: string;
  rek: string | null;
  fiktif: boolean;
}

const poskoPerKel = new Map<string, Posko[]>();
for (const p of posko.slice(1)) poskoPerKel.set(p.kelurahan, [...(poskoPerKel.get(p.kelurahan) ?? []), p]);

const penerimaDraft: Omit<Penerima, "id">[] = [];
for (const fam of keluargaBanjir) {
  // Keluarga di Kembangsari kadang terdaftar di Posko Induk.
  const kel = fam[0]!.kelurahan;
  const p = kel === "Kembangsari" && rand() < 0.45 ? posko[0]! : pick(poskoPerKel.get(kel) ?? [posko[1]!]);
  const daftar = tgl(randInt(1, 6));
  const rekKepala = rekeningMilik.get(fam[0]!.nik) ?? null;
  fam.forEach((w, i) => {
    let rek: string | null;
    if (i === 0) rek = rekKepala;
    else if (rekKepala && rand() < 0.5) rek = rekKepala; // rekening keluarga dipakai bersama
    else rek = rekeningMilik.get(w.nik) ?? null;
    penerimaDraft.push({ nik: w.nik, nama: w.nama, alamat: w.alamat, kelurahan: w.kelurahan, idPosko: p.id, daftar, rek, fiktif: false });
  });
}

// Penerima fiktif: 240 orang di EMPAT alamat, Posko Induk, rekening kerabat Haryo.
const ALAMAT_FIKTIF: [string, number][] = [
  ["Jl. Kali Kembang No. 3", 64],
  ["Jl. Kali Kembang No. 5", 58],
  ["Gg. Teratai II No. 1", 62],
  ["Jl. Mawar Merah No. 120", 56],
];
for (const [alamat] of ALAMAT_FIKTIF) usedAlamat.add(alamat);
let urutRek = 0;
for (const [alamat, jumlah] of ALAMAT_FIKTIF) {
  for (let i = 0; i < jumlah; i++) {
    const jk: "L" | "P" = rand() < 0.5 ? "L" : "P";
    let nama = "";
    do nama = `${jk === "L" ? pick(NAMA_L) : pick(NAMA_P)} ${pick(NAMA_BELAKANG)}`;
    while (PLANTED_NAMES.has(nama.toLowerCase()));
    const lahir = `${randInt(1955, 2004)}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))}`;
    penerimaDraft.push({
      nik: newNik("Kembangsari", lahir, jk), nama, alamat, kelurahan: "Kembangsari", idPosko: 1,
      daftar: tgl(randInt(3, 5)), rek: REK_KERABAT[urutRek++ % 3]!.no, fiktif: true,
    });
  }
}
const penerima: Penerima[] = shuffle(penerimaDraft).map((p, i) => ({ ...p, id: i + 1 }));

// ─────────────────────────── penyaluran ───────────────────────────

interface Salur {
  tanggal: string;
  idPosko: number;
  idPenerima: number;
  jenis: string;
  jumlah: number;
  rek: string | null;
}
const BARANG = [
  ["Sembako", 150000, 350000], ["Mi instan", 40000, 90000], ["Selimut", 60000, 120000],
  ["Air bersih", 20000, 60000], ["Obat-obatan", 50000, 200000], ["Pakaian", 80000, 200000],
] as const;
const BARANG_INDUK = BARANG.filter(([j]) => j === "Mi instan" || j === "Selimut" || j === "Air bersih");

const salur: Salur[] = [];
for (const p of penerima) {
  const mulai = Number(p.daftar.slice(-2));
  if (p.fiktif) {
    for (const day of [4, 8, 13]) {
      salur.push({ tanggal: tgl(day), idPosko: 1, idPenerima: p.id, jenis: "Tunai", jumlah: bulat(randInt(1500000, 2500000), 100000), rek: p.rek });
    }
    continue;
  }
  const n = randInt(2, 5);
  for (let i = 0; i < n; i++) {
    const [jenis, lo, hi] = p.idPosko === 1 ? pick(BARANG_INDUK) : pick(BARANG);
    salur.push({ tanggal: tgl(randInt(mulai, 17)), idPosko: p.idPosko, idPenerima: p.id, jenis, jumlah: bulat(randInt(lo, hi), 1000), rek: null });
  }
  // Tunai resmi hanya dari posko selain Posko Induk.
  if (p.idPosko !== 1 && p.rek && rand() < 0.4) {
    const tranche = randInt(1, 3);
    for (let i = 0; i < tranche; i++) {
      salur.push({ tanggal: tgl(randInt(Math.max(mulai, 5), 17)), idPosko: p.idPosko, idPenerima: p.id, jenis: "Tunai", jumlah: pick([300000, 500000]), rek: p.rek });
    }
  }
}
salur.sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.idPosko - b.idPosko || a.idPenerima - b.idPenerima);

// ─────────────────────────── donasi ───────────────────────────

interface Donasi {
  tanggal: string;
  nama: string;
  nik: string | null;
  jumlah: number;
  idPosko: number;
  metode: string;
}
const PERUSAHAAN = [
  "PT Wiralaga Semen Abadi", "PT Pelabuhan Baruna Jaya", "CV Kopi Pesisir", "PT Arta Niaga Wiralaga", "Koperasi Nelayan Baruna",
  "PT Sinar Kembang Textil", "Yayasan Peduli Pesisir", "PT Samudra Kargo", "Komunitas Motor Wiralaga", "Paguyuban Pedagang Pasar Kota",
];
const donasi: Donasi[] = [
  ...[2, 6, 11].map((d) => ({ tanggal: tgl(d), nama: ANJANI.nama, nik: ANJANI.nik, jumlah: 250000000, idPosko: 1, metode: "Transfer" })),
];
const donatur = shuffle(penduduk.filter((w) => w.nik !== ANJANI.nik && !KERABAT.includes(w) && w.nik !== HARYO.nik)).slice(0, 3200);
while (donasi.length < 15000) {
  const idPosko = rand() < 0.3 ? 1 : randInt(2, 40);
  const jenis = weighted([["orang", 82], ["perusahaan", 6], ["anonim", 12]] as const);
  let nama: string;
  let nik: string | null = null;
  let jumlah: number;
  if (jenis === "perusahaan") {
    nama = pick(PERUSAHAAN);
    jumlah = bulat(randInt(10000000, 150000000), 100000);
  } else {
    if (jenis === "orang") {
      const w = pick(donatur);
      nama = w.nama;
      nik = w.nik;
    } else nama = "Anonim";
    jumlah = weighted([
      [bulat(randInt(50000, 500000), 1000), 60], [bulat(randInt(500000, 2000000), 1000), 30],
      [bulat(randInt(2000000, 10000000), 10000), 9], [bulat(randInt(10000000, 40000000), 100000), 1],
    ] as const);
  }
  donasi.push({ tanggal: tgl(randInt(1, 17)), nama, nik, jumlah, idPosko, metode: weighted([["Transfer", 55], ["QRIS", 30], ["Tunai", 15]] as const) });
}
shuffle(donasi);
donasi.sort((a, b) => a.tanggal.localeCompare(b.tanggal));

// ─────────────────────────── nota logistik ───────────────────────────

interface Nota {
  tanggal: string;
  idPosko: number;
  pemasok: string;
  uraian: string;
  jumlah: number;
  nikPenyetuju: string;
}
const URAIAN: Record<string, string> = {
  "UD Sumber Pangan": "Paket sembako", "Toko Grosir Arta Jaya": "Paket sembako", "CV Bahari Logistik": "Sewa truk angkut bantuan",
  "UD Beras Makmur": "Beras 25 kg", "PT Air Jernih Wiralaga": "Air minum galon", "Toko Selimut Hangat": "Selimut",
  "CV Medika Pesisir": "Obat-obatan", "UD Terpal Kuat": "Terpal dan tali", "Toko Sandang Murah": "Pakaian layak pakai",
  "CV Sinar Genset": "Sewa genset", "UD Mi Sedap Rasa": "Mi instan", "Toko Perahu Karet Nusa": "Sewa perahu karet",
  "CV Tenda Prima": "Tenda pengungsi", "UD Gas Elpiji Kembang": "Gas untuk dapur umum", "Toko Popok Bayi Ceria": "Popok dan susu bayi",
};
const nota: Nota[] = [];
function penyetuju(p: Posko, tanggal: string): string {
  if (p.id === 1) return Number(tanggal.slice(-2)) <= 10 && rand() < 0.55 ? RATIH.nik : HARYO.nik;
  return rand() < 0.5 ? p.nikKoordinator : p.nikBendahara;
}
// CV Tirta Arunika: hanya Posko Induk, semua disetujui Haryo.
for (let i = 0; i < 40; i++) {
  nota.push({ tanggal: tgl(randInt(2, 17)), idPosko: 1, pemasok: TIRTA, uraian: "Biaya distribusi bantuan", jumlah: bulat(randInt(22000000, 38000000), 500000), nikPenyetuju: HARYO.nik });
}
// Pemasok lokal: masing-masing satu posko, total kecil.
PEMASOK_LOKAL.forEach((nama, i) => {
  const p = posko[2 + i * 3]!;
  for (let k = 0; k < randInt(3, 8); k++) {
    const tanggal = tgl(randInt(1, 17));
    nota.push({ tanggal, idPosko: p.id, pemasok: nama, uraian: "Belanja kebutuhan posko", jumlah: bulat(randInt(1000000, 6000000), 50000), nikPenyetuju: penyetuju(p, tanggal) });
  }
});
while (nota.length < 1500) {
  const p = rand() < 0.12 ? posko[0]! : pick(posko);
  const pemasok = pick(PEMASOK_BESAR);
  const tanggal = tgl(randInt(1, 17));
  nota.push({ tanggal, idPosko: p.id, pemasok, uraian: URAIAN[pemasok] ?? "Logistik", jumlah: bulat(randInt(2000000, 25000000), 50000), nikPenyetuju: penyetuju(p, tanggal) });
}
shuffle(nota);
nota.sort((a, b) => a.tanggal.localeCompare(b.tanggal));

// ─────────────────────────── laporan kejadian ───────────────────────────

const laporan = [
  { tanggal: "2026-07-01", distrik: "Kembangsari", lokasi: "Lima kelurahan di Distrik Kembangsari", jenis: "Bencana Banjir", keterangan: "Hujan dua hari membuat Kali Kembang meluap. Lima kelurahan terendam hingga 1,5 meter. Ribuan warga mengungsi ke posko. Tidak ada korban jiwa." },
  { tanggal: "2026-07-18", distrik: "Kembangsari", lokasi: "Posko Induk Kembangsari", jenis: "Pengaduan Warga", keterangan: "Warga yang terdaftar di Posko Induk mengaku hanya menerima mi instan, selimut, dan air bersih selama dua minggu. Tidak ada yang menerima bantuan tunai, padahal posko mengumumkan penyaluran tunai." },
  { tanggal: "2026-07-19", distrik: "Kembangsari", lokasi: "Posko Induk Kembangsari", jenis: "Laporan Penggelapan", keterangan: "Koordinator Posko Induk, Haryo Wicaksono, melaporkan bendahara posko Ratih Anggoro tidak bisa dihubungi sejak 12 Juli dan menuding ia membawa lari dana donasi." },
  { tanggal: "2026-07-19", distrik: "Kembangsari", lokasi: "Kantor Kelurahan Kembang Jaya", jenis: "Kehilangan", keterangan: "Arsip kependudukan RW 04 rusak terendam. Warga diminta melapor ulang." },
];

// ─────────────────────────── validasi silang ───────────────────────────

const assert = (cond: boolean, msg: string): void => {
  if (!cond) throw new Error(`seed ch04: ${msg}`);
};
const perAlamat = new Map<string, number>();
for (const p of penerima) perAlamat.set(p.alamat, (perAlamat.get(p.alamat) ?? 0) + 1);
assert([...perAlamat.values()].filter((n) => n > 20).length === 4, "harus tepat 4 alamat dengan > 20 penerima");
const distinctPerRek = new Map<string, Set<number>>();
for (const s of salur) if (s.jenis === "Tunai" && s.rek) distinctPerRek.set(s.rek, (distinctPerRek.get(s.rek) ?? new Set()).add(s.idPenerima));
const rekBanyak = [...distinctPerRek.entries()].filter(([, set]) => set.size > 5).map(([r]) => r);
assert(rekBanyak.length === 3 && REK_KERABAT.every((r) => rekBanyak.includes(r.no)), "hanya 3 rekening kerabat dengan > 5 penerima berbeda");
const countPerRek = new Map<string, number>();
for (const s of salur) if (s.jenis === "Tunai" && s.rek) countPerRek.set(s.rek, (countPerRek.get(s.rek) ?? 0) + 1);
assert([...countPerRek.values()].filter((n) => n > 5).length > 3, "jebakan COUNT(*) harus menghasilkan baris lebih banyak");
const hpCount = new Map<string, number>();
for (const r of rekening) if (r.hp) hpCount.set(r.hp, (hpCount.get(r.hp) ?? 0) + 1);
const hpTerdaftar = new Set(penduduk.map((w) => w.hp).filter((h): h is string => h !== null));
const hpBanyak = [...hpCount.entries()].filter(([hp, n]) => n > 2 && hpTerdaftar.has(hp)).map(([hp]) => hp).sort();
assert(JSON.stringify(hpBanyak) === JSON.stringify([HARYO.hp, RATIH.hp].sort()), `nomor notifikasi > 2 rekening: ${hpBanyak.join(",")}`);
const perPemasok = new Map<string, { posko: Set<number>; total: number }>();
for (const n of nota) {
  const e = perPemasok.get(n.pemasok) ?? { posko: new Set<number>(), total: 0 };
  e.posko.add(n.idPosko);
  e.total += n.jumlah;
  perPemasok.set(n.pemasok, e);
}
const satuPoskoBesar = [...perPemasok.entries()].filter(([, e]) => e.posko.size === 1 && e.total > 100000000).map(([k]) => k);
assert(satuPoskoBesar.length === 1 && satuPoskoBesar[0] === TIRTA, `pemasok satu posko > 100 juta: ${satuPoskoBesar.join(",")}`);
assert([...perPemasok.entries()].filter(([, e]) => e.posko.size === 1).length > 1, "jebakan: harus ada pemasok lokal satu posko");
const sumPerOrang = new Map<string, number>();
for (const d of donasi) if (d.nik) sumPerOrang.set(d.nik, (sumPerOrang.get(d.nik) ?? 0) + d.jumlah);
const terbesar = [...sumPerOrang.entries()].sort((a, b) => b[1] - a[1])[0]!;
assert(terbesar[0] === ANJANI.nik, "donatur perorangan terbesar harus Anjani");

// ─────────────────────────── tulis berkas ───────────────────────────

mkdirSync(OUT_DIR, { recursive: true });
const HEADER = "-- Dihasilkan oleh scripts/seed/ch04.ts (npm run content:seed:ch04). Jangan diedit manual.";
const files: [string, string][] = [
  ["01_laporan_kejadian.sql", insertSql("laporan_kejadian", ["id", "tanggal", "distrik", "lokasi", "jenis", "keterangan"],
    laporan.map((l, i) => [i + 1, l.tanggal, l.distrik, l.lokasi, l.jenis, l.keterangan]), HEADER)],
  ["02_penduduk.sql", insertSql("penduduk", ["nik", "nama", "jenis_kelamin", "tanggal_lahir", "pekerjaan", "alamat", "kelurahan", "no_kk", "nomor_hp"],
    penduduk.map((w) => [w.nik, w.nama, w.jk, w.lahir, w.pekerjaan, w.alamat, w.kelurahan, w.noKk, w.hp]), HEADER)],
  ["03_posko_bantuan.sql", insertSql("posko_bantuan", ["id_posko", "nama_posko", "kelurahan", "nik_koordinator", "nik_bendahara"],
    posko.map((p) => [p.id, p.nama, p.kelurahan, p.nikKoordinator, p.nikBendahara]), HEADER)],
  ["04_donasi_masuk.sql", insertSql("donasi_masuk", ["id", "tanggal", "nama_donatur", "nik_donatur", "jumlah", "id_posko", "metode"],
    donasi.map((d, i) => [i + 1, d.tanggal, d.nama, d.nik, d.jumlah, d.idPosko, d.metode]), HEADER)],
  ["05_rekening.sql", insertSql("rekening", ["no_rekening", "bank", "nik_pemilik", "nama_pemilik", "nomor_hp_notifikasi", "tanggal_buka"],
    shuffle(rekening.slice()).map((r) => [r.no, r.bank, r.nik, r.nama, r.hp, r.buka]), HEADER)],
  ["06_penerima_bantuan.sql", insertSql("penerima_bantuan", ["id_penerima", "nik", "nama", "alamat", "kelurahan", "id_posko", "tanggal_daftar", "no_rekening"],
    penerima.map((p) => [p.id, p.nik, p.nama, p.alamat, p.kelurahan, p.idPosko, p.daftar, p.rek]), HEADER)],
  ["07_penyaluran.sql", insertSql("penyaluran", ["id", "tanggal", "id_posko", "id_penerima", "jenis", "jumlah", "no_rekening_tujuan"],
    salur.map((s, i) => [i + 1, s.tanggal, s.idPosko, s.idPenerima, s.jenis, s.jumlah, s.rek]), HEADER)],
  ["08_nota_logistik.sql", insertSql("nota_logistik", ["id", "tanggal", "id_posko", "pemasok", "uraian", "jumlah", "no_rekening_pemasok", "nik_penyetuju"],
    nota.map((n, i) => [i + 1, n.tanggal, n.idPosko, n.pemasok, n.uraian, n.jumlah, n.pemasok === TIRTA ? REK_TIRTA.no : rekPemasok.get(n.pemasok) ?? null, n.nikPenyetuju]), HEADER)],
];
for (const [name, sql] of files) writeFileSync(path.join(OUT_DIR, name), sql);

console.log("seed ch04 — selesai:");
console.log(`  penduduk          ${penduduk.length}`);
console.log(`  posko_bantuan     ${posko.length}`);
console.log(`  donasi_masuk      ${donasi.length}`);
console.log(`  rekening          ${rekening.length}`);
console.log(`  penerima_bantuan  ${penerima.length} (fiktif ${penerima.filter((p) => p.fiktif).length})`);
console.log(`  penyaluran        ${salur.length}`);
console.log(`  nota_logistik     ${nota.length}`);
console.log(`  HP Haryo          ${HARYO.hp}   HP Ratih ${RATIH.hp}`);
console.log(`  Rek kerabat       ${REK_KERABAT.map((r) => `${r.nama}:${r.no}`).join("  ")}`);
