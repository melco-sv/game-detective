#!/usr/bin/env -S npx tsx
/**
 * Generator data seed Bab 9 — "Lelang Terakhir di Sekar Arum".
 *
 * Deterministik: PRNG mulberry32 dengan seed tetap, jadi menjalankan ulang
 * script ini menghasilkan berkas SQL yang byte-per-byte sama. Hasilnya
 * ditulis ke content/chapters/09-lelang-terakhir-di-sekar-arum/seed/*.sql dan DI-COMMIT.
 *
 * Pemakaian: `npm run content:seed:ch09` lalu `npm run content:build`.
 *
 * Skema pencucian (data tertanam):
 * - Tujuh lelang bulanan Galeri Sekar Arum (Jan-Jul 2026). Di setiap sesi ada satu karya
 *   "R. Sasmitaloka", pelukis yang tidak pernah ada, ditaksir murah oleh kurator Benedikta
 *   Wattimena lalu terjual 15-40x taksiran. Pemenangnya "joki" yang didanai empat perusahaan
 *   cangkang Bab 8; lukisannya tidak pernah diambil.
 * - Galeri membayar "honor seniman" 85% ke rekening atas nama R. Sasmitaloka (dibuka dengan
 *   KTP Sumirah Hadiprojo, 81 th). Dari sana uang berlapis: RS -> L1 -> L2 -> L3 -> rekening
 *   akhir atas nama Melania Rahakbauw (ibu Benedikta, satu KK). L3 sesekali memutar balik ke
 *   L1 (siklus), jadi rekursi butuh pengaman jalur.
 * - Pengecoh: Hendra Kusumawijaya (kolektor sah, membeli 6x taksiran tapi mengambil karyanya),
 *   Sumirah (KTP dipakai), Melania (rekening dikendalikan putrinya), Kristoforus Wattimena
 *   (adik, satu KK, tapi bukan penaksir), Teddy Kurniadi (juru lelang semua sesi).
 *
 * Semua nama, NIK, rekening, bank, perusahaan, dan karya FIKTIF. Semua tokoh dewasa.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const OUT_DIR = path.resolve(import.meta.dirname, "..", "..", "content", "chapters", "09-lelang-terakhir-di-sekar-arum", "seed");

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

const rand = mulberry32(20260729);
const randInt = (min: number, max: number): number => min + Math.floor(rand() * (max - min + 1));
function pick<T>(arr: readonly T[]): T {
  const v = arr[Math.floor(rand() * arr.length)];
  if (v === undefined) throw new Error("pick dari array kosong");
  return v;
}
function shuffle<T>(arr: T[]): T[] {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(rand() * (i + 1));
    [arr[i], arr[j]] = [arr[j] as T, arr[i] as T];
  }
  return arr;
}
const pad = (n: number, w = 2): string => String(n).padStart(w, "0");
const JUTA = 1_000_000;
/** Bulatkan ke kelipatan `k` rupiah. */
const bulat = (n: number, k = 50_000): number => Math.round(n / k) * k;

/** Waktu dalam DETIK sejak 2026-01-01 00:00 WIB. */
const HARI = 86400;
const JAM = 3600;
const BASE_MS = Date.UTC(2026, 0, 1);
const fmt = (t: number): string => new Date(BASE_MS + t * 1000).toISOString().slice(0, 19).replace("T", " ");
const tgl = (t: number): string => fmt(t).slice(0, 10);
/** 'YYYY-MM-DD[ HH:MM[:SS]]' -> detik. */
const w = (s: string): number => {
  const full = s.length === 10 ? `${s}T00:00:00` : `${s.replace(" ", "T")}${s.length === 16 ? ":00" : ""}`;
  return (Date.parse(`${full}Z`) - BASE_MS) / 1000;
};
const AKHIR_DATA = w("2026-07-28 23:59");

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

// ─────────────────────────── wilayah & penduduk ───────────────────────────

const DISTRIK: Record<string, string[]> = {
  "Wiralaga Tengah": ["Cendana", "Alun-Alun", "Balai Kota", "Pasar Tengah"],
  "Sekar Melati": ["Sekar Melati", "Sekar Arum", "Taman Sari"],
  "Kota Lama": ["Kota Lama", "Bukit Randu", "Benteng"],
  "Gerbang Timur": ["Gerbang Timur", "Rawa Indah", "Simpang Tol"],
  Candrawati: ["Candrawati", "Candra Asri", "Pakis"],
  Kembangsari: ["Kembangsari", "Kembang Jaya", "Kali Kembang"],
  Wiyatapura: ["Wiyatapura", "Simpang Wiyata", "Wiyata Asri"],
  "Pesisir Baruna": ["Pesisir Baruna", "Dermaga", "Tanjung Baruna"],
  Niagaraya: ["Niagaraya", "Pasar Niaga", "Bukit Niaga"],
};
const KODE_DISTRIK: Record<string, number> = {
  "Gerbang Timur": 1, "Kota Lama": 2, Candrawati: 3, Kembangsari: 4, Niagaraya: 5, Wiyatapura: 6,
  "Pesisir Baruna": 7, "Sekar Melati": 8, "Wiralaga Tengah": 9,
};
const distrikOf = (kel: string): string => Object.entries(DISTRIK).find(([, ks]) => ks.includes(kel))?.[0] ?? "Wiralaga Tengah";
const SEMUA_KEL = Object.values(DISTRIK).flat();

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
  "Buruh pabrik", "Pemilik warung", "Dosen", "Pegawai toko", "Desainer grafis", "Notaris",
];
const JALAN = ["Jl. Merdeka", "Jl. Cendana", "Jl. Kenanga", "Jl. Melati", "Jl. Mahoni", "Jl. Flamboyan", "Jl. Seruni", "Jl. Anggrek", "Jl. Kenari", "Gg. Damai", "Jl. Pahlawan", "Jl. Raya Tengah"];

const usedNik = new Set<string>();
const usedKk = new Set<string>();
const usedHp = new Set<string>();
function newNik(kel: string, lahir: string, jk: "L" | "P"): string {
  const [y, m, d] = lahir.split("-").map(Number) as [number, number, number];
  let nik = "";
  do nik = `9971${pad(KODE_DISTRIK[distrikOf(kel)] ?? 9)}${pad(jk === "P" ? d + 40 : d)}${pad(m)}${pad(y % 100)}${pad(randInt(1, 9999), 4)}`;
  while (usedNik.has(nik));
  usedNik.add(nik);
  return nik;
}
function newKk(kel: string): string {
  let kk = "";
  do kk = `9971${pad(KODE_DISTRIK[distrikOf(kel)] ?? 9)}${pad(randInt(1, 28))}${pad(randInt(1, 12))}${pad(randInt(10, 25))}${pad(randInt(0, 9999), 4)}`;
  while (usedKk.has(kk));
  usedKk.add(kk);
  return kk;
}
const PREFIX_HP = ["0811", "0812", "0813", "0821", "0852", "0853", "0857", "0856", "0877", "0878", "0881", "0895", "0896"];
function newHp(): string {
  let hp = "";
  do hp = `${pick(PREFIX_HP)}${pad(randInt(0, 99999999), 8)}`;
  while (usedHp.has(hp));
  usedHp.add(hp);
  return hp;
}

interface Warga { nik: string; nama: string; jk: "L" | "P"; lahir: string; pekerjaan: string; alamat: string; kelurahan: string; noKk: string; hp: string | null }
function newWarga(nama: string, jk: "L" | "P", lahir: string, pekerjaan: string, alamat: string, kel: string, kk?: string): Warga {
  return { nik: newNik(kel, lahir, jk), nama, jk, lahir, pekerjaan, alamat, kelurahan: kel, noKk: kk ?? newKk(kel), hp: newHp() };
}
/** Warga dari bab sebelumnya: NIK dan data sama persis dengan seed bab itu. */
function wargaLama(nik: string, nama: string, jk: "L" | "P", lahir: string, pekerjaan: string, alamat: string, kel: string, kk: string, hp: string | null): Warga {
  usedNik.add(nik);
  usedKk.add(kk);
  if (hp) usedHp.add(hp);
  return { nik, nama, jk, lahir, pekerjaan, alamat, kelurahan: kel, noKk: kk, hp };
}

// ─────────────────────────── tokoh ───────────────────────────

const ANJANI = wargaLama("9971085208781437", "Anjani Rukmasari", "P", "1978-08-12", "Pemilik galeri seni", "Jl. Sekar Arum No. 1", "Sekar Melati", "9971082612252832", "081377136026");
const SATRIA = wargaLama("9971080702839947", "Satria Pranadipa", "L", "1983-02-07", "Konsultan acara", "Jl. Sekar Arum No. 3", "Sekar Melati", "9971082211203139", null);
const RIZAL = wargaLama("9971090411807006", "Rizal Hadinata", "L", "1980-11-04", "Konsultan keamanan", "Jl. Pahlawan No. 18", "Balai Kota", "9971090805239837", "085641891360");
const WAGINO = wargaLama("9971080903650763", "Wagino Prasetyo", "L", "1965-03-09", "Sopir galeri", "Gg. Damai No. 11", "Taman Sari", "9971082612103744", "087879437513");
const KK_WATTIMENA = newKk("Taman Sari");
const BENEDIKTA = newWarga("Benedikta Wattimena", "P", "1982-12-03", "Kurator seni", "Jl. Flamboyan No. 14", "Taman Sari", KK_WATTIMENA);
const KRISTO = newWarga("Kristoforus Wattimena", "L", "1986-05-21", "Nakhoda kapal", "Jl. Flamboyan No. 14", "Taman Sari", KK_WATTIMENA);
const MELANIA = newWarga("Melania Rahakbauw", "P", "1948-02-11", "Pensiunan", "Jl. Flamboyan No. 14", "Taman Sari", KK_WATTIMENA);
MELANIA.hp = null;
const SUMIRAH = newWarga("Sumirah Hadiprojo", "P", "1945-06-30", "Pensiunan", "Jl. Benteng No. 22", "Benteng");
SUMIRAH.hp = null;
const HENDRA = newWarga("Hendra Kusumawijaya", "L", "1969-09-08", "Pengusaha properti", "Jl. Mahoni No. 2", "Alun-Alun");
const TEDDY = newWarga("Teddy Kurniadi", "L", "1975-01-17", "Juru lelang", "Jl. Seruni No. 30", "Sekar Melati");
const GALUH = newWarga("Galuh Pertiwi", "P", "1990-04-26", "Penaksir seni", "Jl. Anggrek No. 8", "Taman Sari");
const ARMAN = newWarga("Arman Siswoyo", "L", "1979-07-13", "Penaksir seni", "Jl. Kenari No. 51", "Kota Lama");
const STAF_LAIN = [
  newWarga("Prisca Manuhutu", "P", "1996-03-02", "Staf administrasi galeri", "Jl. Melati No. 12", "Sekar Melati"),
  newWarga("Bonifasius Letlora", "L", "1992-10-10", "Staf gudang galeri", "Jl. Cendana No. 77", "Sekar Arum"),
];
const PENAKSIR = [BENEDIKTA, GALUH, ARMAN];
const TERTANAM = [ANJANI, SATRIA, RIZAL, WAGINO, BENEDIKTA, KRISTO, MELANIA, SUMIRAH, HENDRA, TEDDY, GALUH, ARMAN, ...STAF_LAIN];
const PLANTED_NAMES = new Set(TERTANAM.map((x) => x.nama.toLowerCase()));

const penduduk: Warga[] = [...TERTANAM];
while (penduduk.length < 4000) {
  const kel = pick(SEMUA_KEL);
  const jk: "L" | "P" = rand() < 0.5 ? "L" : "P";
  const nama = `${jk === "L" ? pick(NAMA_L) : pick(NAMA_P)} ${pick(NAMA_BELAKANG)}`;
  if (PLANTED_NAMES.has(nama.toLowerCase())) continue;
  const lahir = `${randInt(1950, 2005)}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))}`;
  const x = newWarga(nama, jk, lahir, pick(PEKERJAAN), `${pick(JALAN)} No. ${randInt(1, 160)}`, kel);
  if (rand() < 0.08) x.hp = null;
  penduduk.push(x);
}
// Sebagian warga berbagi KK (keluarga), supaya self-join no_kk punya banyak hasil wajar.
{
  const umum = penduduk.slice(TERTANAM.length);
  for (let i = 0; i + 2 < umum.length; i += randInt(3, 9)) {
    const kepala = umum[i]!;
    const anggota = umum[i + 1]!;
    anggota.noKk = kepala.noKk;
    anggota.kelurahan = kepala.kelurahan;
    anggota.alamat = kepala.alamat;
  }
}
const tertanamNik = new Set(TERTANAM.map((x) => x.nik));
const umum = penduduk.filter((x) => !tertanamNik.has(x.nik));
const dewasa = umum.filter((x) => Number(x.lahir.slice(0, 4)) <= 2004);
const pool = shuffle(dewasa.slice());
let poolIdx = 0;
const PEK_KOLEKTOR = ["Wiraswasta", "Dosen", "Notaris", "Karyawan swasta", "Pegawai bank"];
/** Warga acak untuk KTP pinjaman/joki; bukan dari kelompok pekerjaan kolektor. */
const ambilWarga = (): Warga => {
  let x = pool[poolIdx++]!;
  while (PEK_KOLEKTOR.includes(x.pekerjaan)) x = pool[poolIdx++]!;
  return x;
};

// ─────────────────────────── perusahaan & rekening ───────────────────────────

interface Perusahaan { id: string; nama: string; jenis: string }
const perusahaan: Perusahaan[] = [];
const addPr = (nama: string, jenis: string): Perusahaan => {
  const p = { id: `PR-${pad(perusahaan.length + 1, 3)}`, nama, jenis };
  perusahaan.push(p);
  return p;
};
const GALERI = addPr("CV Galeri Sekar Arum", "CV");
const CANGKANG = [
  addPr("PT Cahaya Arunika Sentosa", "PT"),
  addPr("CV Tirta Arunika", "CV"),
  addPr("PT Lintas Baruna Logistik", "PT"),
  addPr("PT Sekejap Dana Niaga", "PT"),
];
addPr("PT Kusuma Graha Properti", "PT");
{
  const KATA_A = ["Bina", "Cipta", "Karya", "Mitra", "Sinar", "Tunas", "Mega", "Prima", "Jaya", "Surya", "Bumi", "Graha", "Indah", "Sentosa", "Makmur"];
  const KATA_B = ["Abadi", "Lestari", "Sejahtera", "Mandiri", "Perkasa", "Utama", "Nusantara", "Wiralaga", "Gemilang", "Sukses", "Bersama", "Raya"];
  const BIDANG = ["Logistik", "Niaga", "Konstruksi", "Pangan", "Teknik", "Media", "Properti", "Kreasi", "Medika", "Energi"];
  const used = new Set(perusahaan.map((p) => p.nama));
  while (perusahaan.length < 60) {
    const jenis = rand() < 0.65 ? "PT" : "CV";
    const nama = `${jenis} ${pick(KATA_A)} ${pick(KATA_B)} ${pick(BIDANG)}`;
    if (used.has(nama)) continue;
    used.add(nama);
    addPr(nama, jenis);
  }
}
const pemberiKerja = perusahaan.slice(6);

const BANK: [string, string][] = [["Bank Wiralaga Raya", "11"], ["Bank Niaga Pesisir", "52"], ["Bank Sekar Nusantara", "73"], ["Bank Pesisir Timur", "84"]];
interface Rekening { nomor: string; bank: string; nik: string | null; pid: string | null; nama: string; buka: string }
const rekening: Rekening[] = [];
const usedRek = new Set<string>();
function bukaRek(pemilik: Warga | Perusahaan, buka: string, nama?: string): Rekening {
  const [bank, kode] = pick(BANK);
  let nomor = "";
  do nomor = `${kode}${pad(randInt(0, 99999999), 8)}`;
  while (usedRek.has(nomor));
  usedRek.add(nomor);
  const r: Rekening = "nik" in pemilik
    ? { nomor, bank, nik: pemilik.nik, pid: null, nama: nama ?? pemilik.nama, buka }
    : { nomor, bank, nik: null, pid: pemilik.id, nama: nama ?? pemilik.nama, buka };
  rekening.push(r);
  return r;
}
const tglAcak = (dari: string, sampai: string): string => tgl(w(dari) + randInt(0, Math.max(0, (w(sampai) - w(dari)) / HARI)) * HARI);

const rekOrang = new Map<string, Rekening>();
for (const x of penduduk) {
  if (x === SUMIRAH || x === MELANIA) continue;
  if (tertanamNik.has(x.nik) || rand() < 0.75) rekOrang.set(x.nik, bukaRek(x, tglAcak("2012-01-01", "2025-10-31")));
}
const rekPr = new Map<string, Rekening>();
for (const p of perusahaan) rekPr.set(p.id, bukaRek(p, tglAcak("2015-01-01", "2025-06-30")));
const REK_GALERI = rekPr.get(GALERI.id)!;
// Rekening jaringan pencucian.
const REK_RS = bukaRek(SUMIRAH, "2025-12-08", "R. Sasmitaloka");
const layerKtp = [ambilWarga(), ambilWarga(), ambilWarga()];
const LAYER = layerKtp.map((x, i) => bukaRek(x, `2025-12-${pad(10 + i * 3)}`));
const [L1, L2, L3] = LAYER as [Rekening, Rekening, Rekening];
const REK_AKHIR = bukaRek(MELANIA, "2025-11-24");
const JARINGAN_REK = new Set([REK_RS.nomor, L1.nomor, L2.nomor, L3.nomor, REK_AKHIR.nomor]);
// Rekening L1-L3 bukan rekening utama pemilik KTP-nya; pemilik aslinya tetap punya rekening sendiri.

// ─────────────────────────── seniman & karya ───────────────────────────

const SENIMAN_NAMA = [
  "Dharma Wiryanata", "Lestari Kinanti", "Bagus Purnawarman", "Yohana Rumbiak", "Made Sukarsa", "Theresia Wenda",
  "Agung Pancawara", "Kartika Sundari", "Ilham Arsalendra", "Rosa Manggala", "Hafiz Darmaputra", "Intan Prameswari",
  "Gede Wiranata", "Sinta Larasati", "Teguh Kartawijaya", "Febri Ananditya", "Daniel Kakiay", "Wulan Paramitha",
  "Slamet Rahardjo Kusno", "Ni Luh Kertiasih", "Fajar Nugraha Adi", "Veronika Tapilatu", "Rendra Abiyasa", "Kadek Sriasih",
];
const seniman: Warga[] = SENIMAN_NAMA.map((nama) => {
  const jk: "L" | "P" = ["Lestari", "Yohana", "Theresia", "Kartika", "Rosa", "Intan", "Sinta", "Febri", "Wulan", "Ni Luh", "Veronika", "Kadek"].some((p) => nama.startsWith(p)) ? "P" : "L";
  const x = newWarga(nama, jk, `${randInt(1955, 1995)}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))}`, "Pelukis", `${pick(JALAN)} No. ${randInt(1, 90)}`, pick(SEMUA_KEL));
  penduduk.push(x);
  rekOrang.set(x.nik, bukaRek(x, tglAcak("2010-01-01", "2024-12-31")));
  return x;
});
const SASMITA = "R. Sasmitaloka";

const JUDUL_A = ["Senja", "Pagi", "Hujan", "Laut", "Pasar", "Ladang", "Sungai", "Bukit", "Perahu", "Pelabuhan", "Kampung", "Jalan", "Rumah", "Hutan", "Langit"];
const JUDUL_B = ["di Dermaga", "di Kota Lama", "Merah", "Biru", "yang Sunyi", "Terakhir", "Pertama", "di Utara", "dan Angin", "Kembang", "Sore", "Lama", "Berkabut", "Emas", "di Tepi"];
const usedJudul = new Set<string>();
const judulBaru = (): string => {
  let j = "";
  do j = `${pick(JUDUL_A)} ${pick(JUDUL_B)}`;
  while (usedJudul.has(j));
  usedJudul.add(j);
  return j;
};

interface Karya { id: number; judul: string; seniman: string; tahun: number; media: string; bawah: number; atas: number; penaksir: string }
const karya: Karya[] = [];
const MEDIA = ["Cat minyak di kanvas", "Akrilik di kanvas", "Cat air di kertas", "Batik tulis", "Pastel di kertas", "Tinta di kertas"];

// ─────────────────────────── sesi lelang ───────────────────────────

interface Sesi { id: number; nama: string; tanggal: string; lokasi: string }
const SESI: Sesi[] = [
  { id: 1, nama: "Lelang Awal Tahun Sekar Arum", tanggal: "2026-01-10", lokasi: "Galeri Sekar Arum, Sekar Melati" },
  { id: 2, nama: "Lelang Kasih Sekar Arum", tanggal: "2026-02-14", lokasi: "Galeri Sekar Arum, Sekar Melati" },
  { id: 3, nama: "Lelang Karya Pesisir", tanggal: "2026-03-14", lokasi: "Gedung Kesenian Kota Lama" },
  { id: 4, nama: "Lelang Musim Semi Sekar Arum", tanggal: "2026-04-11", lokasi: "Galeri Sekar Arum, Sekar Melati" },
  { id: 5, nama: "Lelang Kolektor Wiralaga", tanggal: "2026-05-09", lokasi: "Hotel Balai Kota, Wiralaga Tengah" },
  { id: 6, nama: "Lelang Pertengahan Tahun", tanggal: "2026-06-20", lokasi: "Galeri Sekar Arum, Sekar Melati" },
  { id: 7, nama: "Lelang Amal Sekar Arum", tanggal: "2026-07-04", lokasi: "Galeri Sekar Arum, Sekar Melati" },
];
const HARGA_RS = [850, 1200, 1450, 1600, 1750, 1900, 2100].map((x) => x * JUTA);

interface Lot { id: number; sesi: number; nomor: number; karya: number; buka: number }
interface Peserta { nomor: string; sesi: number; nik: string; daftar: string; rek: string }
interface Tawar { lot: number; peserta: string; waktu: number; nominal: number }
interface Jual { lot: number; peserta: string; harga: number; bayar: number; rek: string }
interface Ambil { lot: number; waktu: number; oleh: string }
interface Transfer { waktu: number; asal: string; tujuan: string; nominal: number; berita: string }
const lots: Lot[] = [];
const peserta: Peserta[] = [];
const tawar: Tawar[] = [];
const jual: Jual[] = [];
const ambil: Ambil[] = [];
const transfer: Transfer[] = [];
const kolektor = shuffle(umum.filter((x) => rekOrang.has(x.nik) && PEK_KOLEKTOR.includes(x.pekerjaan))).slice(0, 70);
kolektor.push(HENDRA);
const joki: Warga[] = [];
const rsLots: number[] = [];
let hendraLot = -1;

for (const s of SESI) {
  const mulai = w(`${s.tanggal} 19:00`);
  // Peserta reguler sesi ini.
  const pesertaSesi: Peserta[] = [];
  const hadir = shuffle(kolektor.slice()).slice(0, randInt(26, 34));
  if (s.id === 5 && !hadir.includes(HENDRA)) hadir.push(HENDRA);
  hadir.forEach((x, i) => {
    const p = { nomor: `S${s.id}-${pad(i + 1, 3)}`, sesi: s.id, nik: x.nik, daftar: tgl(mulai - randInt(3, 20) * HARI), rek: rekOrang.get(x.nik)!.nomor };
    peserta.push(p);
    pesertaSesi.push(p);
  });
  // Dua joki per sesi: pemenang lot Sasmitaloka dan penawar pendamping.
  const jokiSesi = [ambilWarga(), ambilWarga()];
  joki.push(...jokiSesi);
  const pesertaJoki = jokiSesi.map((x, i) => {
    if (!rekOrang.has(x.nik)) rekOrang.set(x.nik, bukaRek(x, tglAcak("2018-01-01", "2025-06-30")));
    const p = { nomor: `S${s.id}-${pad(hadir.length + i + 1, 3)}`, sesi: s.id, nik: x.nik, daftar: tgl(mulai - randInt(1, 3) * HARI), rek: rekOrang.get(x.nik)!.nomor };
    peserta.push(p);
    return p;
  });

  const jumlahLot = randInt(26, 32);
  const posRs = randInt(8, jumlahLot - 4);
  const posHendra = s.id === 5 ? (posRs + 5 > jumlahLot ? posRs - 4 : posRs + 3) : -1;
  for (let n = 1; n <= jumlahLot; n++) {
    const lotId = lots.length + 1;
    const waktuLot = mulai + n * randInt(240, 420);
    if (n === posRs) {
      const atas = randInt(4, 12) * 5 * JUTA;
      const k: Karya = { id: karya.length + 1, judul: judulBaru(), seniman: SASMITA, tahun: randInt(2021, 2025), media: "Cat minyak di kanvas", bawah: atas - 10 * JUTA, atas, penaksir: BENEDIKTA.nik };
      karya.push(k);
      lots.push({ id: lotId, sesi: s.id, nomor: n, karya: k.id, buka: k.bawah });
      rsLots.push(lotId);
      const harga = HARGA_RS[s.id - 1]!;
      // Perang tawaran antara dua joki.
      let nominal = k.bawah;
      let t = waktuLot;
      let giliran = 1;
      const langkah = Math.ceil((harga - nominal) / 9);
      while (nominal < harga) {
        nominal = Math.min(harga, bulat(nominal + langkah * (0.6 + rand() * 0.8), 10 * JUTA));
        if (nominal >= harga) nominal = harga;
        t += randInt(8, 40);
        giliran = nominal === harga ? 0 : 1 - giliran;
        tawar.push({ lot: lotId, peserta: pesertaJoki[giliran]!.nomor, waktu: t, nominal });
      }
      const bayar = w(`${s.tanggal} 10:00`) + randInt(1, 2) * HARI + randInt(0, 5 * JAM);
      jual.push({ lot: lotId, peserta: pesertaJoki[0]!.nomor, harga, bayar, rek: pesertaJoki[0]!.rek });
      continue;
    }
    const s0 = pick(seniman);
    const atas = randInt(4, 90) * 5 * JUTA;
    const penaksir = n === posHendra ? GALUH : pick(PENAKSIR);
    const k: Karya = { id: karya.length + 1, judul: judulBaru(), seniman: s0.nama, tahun: randInt(1975, 2025), media: pick(MEDIA), bawah: Math.round(atas * 0.7 / 5e6) * 5e6 || atas, atas, penaksir: penaksir.nik };
    karya.push(k);
    lots.push({ id: lotId, sesi: s.id, nomor: n, karya: k.id, buka: k.bawah });
    if (n !== posHendra && rand() < 0.15) {
      // Tidak laku: satu-dua tawaran di bawah harga cadangan.
      for (let i = 0; i < randInt(0, 2); i++) tawar.push({ lot: lotId, peserta: pick(pesertaSesi).nomor, waktu: waktuLot + i * 30, nominal: bulat(k.bawah * 0.8) });
      continue;
    }
    const target = n === posHendra ? bulat(atas * 6.2, 5 * JUTA) : bulat(atas * (0.6 + rand() * 1.9), JUTA);
    const penawar = shuffle(pesertaSesi.filter((p) => p.nik !== HENDRA.nik)).slice(0, randInt(2, 5));
    if (n === posHendra) {
      hendraLot = lotId;
      const pH = pesertaSesi.find((p) => p.nik === HENDRA.nik)!;
      penawar.unshift(pH);
    }
    let nominal = k.bawah;
    let t = waktuLot;
    const jumlahTawar = randInt(3, 9);
    let pemenang = penawar[0]!;
    for (let i = 0; i < jumlahTawar; i++) {
      nominal = i === jumlahTawar - 1 ? Math.max(target, nominal + JUTA) : Math.max(nominal + JUTA, bulat(k.bawah + ((target - k.bawah) * (i + 1)) / jumlahTawar, JUTA));
      const p = i === jumlahTawar - 1 ? penawar[0]! : penawar[(i % (penawar.length - 1 || 1)) + (penawar.length > 1 ? 1 : 0)]!;
      t += randInt(10, 60);
      tawar.push({ lot: lotId, peserta: p.nomor, waktu: t, nominal });
      pemenang = p;
    }
    const harga = nominal;
    const bayar = w(`${s.tanggal} 09:00`) + randInt(1, 7) * HARI + randInt(0, 7 * JAM);
    jual.push({ lot: lotId, peserta: pemenang.nomor, harga, bayar, rek: pemenang.rek });
  }
}

// Pengambilan karya: semua yang terjual diambil 1-14 hari setelah dibayar, kecuali karya
// Sasmitaloka (tak pernah diambil) dan sebagian karya Lelang Amal yang masih menunggu.
const pesertaByNomor = new Map(peserta.map((p) => [p.nomor, p]));
const wargaByNik = new Map(penduduk.map((x) => [x.nik, x]));
for (const j of jual) {
  if (rsLots.includes(j.lot)) continue;
  const lot = lots.find((l) => l.id === j.lot)!;
  const t = j.bayar + randInt(1, 14) * HARI + randInt(0, 6 * JAM);
  if (lot.sesi === 7 && rand() < 0.3) continue;
  if (t > AKHIR_DATA) continue;
  ambil.push({ lot: j.lot, waktu: t, oleh: wargaByNik.get(pesertaByNomor.get(j.peserta)!.nik)!.nama });
}

// ─────────────────────────── aliran uang lelang ───────────────────────────

const karyaById = new Map(karya.map((k) => [k.id, k]));
const lotById = new Map(lots.map((l) => [l.id, l]));
const senimanByNama = new Map(seniman.map((x) => [x.nama, x]));
let urutCangkang = 0;
const jokiNik = new Set(joki.map((x) => x.nik));
const penerimaAcak = dewasa.filter((x) => rekOrang.has(x.nik) && !jokiNik.has(x.nik) && !layerKtp.includes(x));
const rekPenerimaAcak = (): string => rekOrang.get(pick(penerimaAcak).nik)!.nomor;
for (const j of jual) {
  const lot = lotById.get(j.lot)!;
  const k = karyaById.get(lot.karya)!;
  const kode = `S${lot.sesi}/${pad(lot.nomor)}`;
  if (k.seniman === SASMITA) {
    const cg = CANGKANG[urutCangkang++ % CANGKANG.length]!;
    transfer.push({ waktu: j.bayar - randInt(1, 2) * HARI - randInt(1, 6) * JAM, asal: rekPr.get(cg.id)!.nomor, tujuan: j.rek, nominal: j.harga + 5 * JUTA, berita: "Pinjaman pemegang saham" });
  }
  transfer.push({ waktu: j.bayar, asal: j.rek, tujuan: REK_GALERI.nomor, nominal: j.harga, berita: `Pembayaran lot ${kode}` });
  const honor = Math.round(j.harga * 0.85);
  const tHonor = j.bayar + randInt(3, 6) * HARI + randInt(1, 6) * JAM;
  if (k.seniman === SASMITA) {
    transfer.push({ waktu: tHonor, asal: REK_GALERI.nomor, tujuan: REK_RS.nomor, nominal: honor, berita: `Honor seniman lot ${kode} - ${SASMITA}` });
    // Pelapisan.
    let t = tHonor + randInt(2, 6) * JAM;
    let jumlah = bulat(honor * 0.97, JUTA);
    transfer.push({ waktu: t, asal: REK_RS.nomor, tujuan: L1.nomor, nominal: jumlah, berita: "Pembayaran jasa konsultasi" });
    transfer.push({ waktu: t + randInt(1, 3) * JAM, asal: REK_RS.nomor, tujuan: rekPenerimaAcak(), nominal: randInt(5, 20) * JUTA, berita: "Biaya bingkai" });
    for (const [asal, tujuan, berita] of [[L1, L2, "Investasi proyek"], [L2, L3, "Pelunasan kontrak"], [L3, REK_AKHIR, "Titipan keluarga"]] as [Rekening, Rekening, string][]) {
      t += randInt(18, 40) * JAM;
      jumlah = bulat(jumlah * (0.97 + rand() * 0.02), JUTA);
      transfer.push({ waktu: t, asal: asal.nomor, tujuan: tujuan.nomor, nominal: jumlah, berita });
    }
  } else {
    const s0 = senimanByNama.get(k.seniman)!;
    transfer.push({ waktu: tHonor, asal: REK_GALERI.nomor, tujuan: rekOrang.get(s0.nik)!.nomor, nominal: honor, berita: `Honor seniman lot ${kode} - ${k.seniman}` });
  }
}
// Putaran balik L3 -> L1 (siklus) dua kali.
transfer.push({ waktu: w("2026-03-02 14:12:40"), asal: L3.nomor, tujuan: L1.nomor, nominal: 150 * JUTA, berita: "Pengembalian dana" });
transfer.push({ waktu: w("2026-05-26 10:41:05"), asal: L3.nomor, tujuan: L1.nomor, nominal: 175 * JUTA, berita: "Pengembalian dana" });
// Rekening akhir hanya keluar kecil-kecil.
for (let i = 0; i < 24; i++) {
  transfer.push({ waktu: w("2026-01-20 09:00") + randInt(0, 185) * HARI + randInt(0, 10 * JAM), asal: REK_AKHIR.nomor, tujuan: rekPenerimaAcak(), nominal: randInt(3, 45) * JUTA, berita: pick(["Belanja", "Renovasi rumah", "Biaya sekolah", "Titip beli"]) });
}

// Gaji pegawai galeri & pegawai perusahaan lain.
const pegawaiGaleri = [ANJANI, BENEDIKTA, GALUH, ARMAN, TEDDY, WAGINO, ...STAF_LAIN];
const karyawan = shuffle(dewasa.filter((x) => rekOrang.has(x.nik) && !joki.includes(x) && !layerKtp.includes(x))).slice(0, 900);
for (let bln = 1; bln <= 7; bln++) {
  const tg = w(`2026-${pad(bln)}-25 08:00`);
  if (tg > AKHIR_DATA) break;
  for (const x of pegawaiGaleri) if (x !== ANJANI) transfer.push({ waktu: tg + randInt(0, 3 * JAM), asal: REK_GALERI.nomor, tujuan: rekOrang.get(x.nik)!.nomor, nominal: randInt(45, 160) * 100_000, berita: "Gaji bulanan" });
  karyawan.forEach((x, i) => {
    const pr = pemberiKerja[i % pemberiKerja.length]!;
    transfer.push({ waktu: tg + randInt(0, 6 * JAM), asal: rekPr.get(pr.id)!.nomor, tujuan: rekOrang.get(x.nik)!.nomor, nominal: randInt(35, 140) * 100_000, berita: "Gaji bulanan" });
  });
}
// Transfer acak antarwarga dan ke perusahaan.
{
  const larang = new Set([...JARINGAN_REK, REK_GALERI.nomor, ...CANGKANG.map((c) => rekPr.get(c.id)!.nomor), ...joki.map((x) => rekOrang.get(x.nik)!.nomor)]);
  const rekAcak = rekening.filter((r) => !larang.has(r.nomor) && r.nik !== null);
  const rekUsaha = pemberiKerja.map((p) => rekPr.get(p.id)!.nomor);
  const BERITA = ["Transfer", "Bayar utang", "Kiriman", "Arisan", "Belanja daring", "Patungan", "Sewa kos", "Bayar jasa", "Titip"];
  while (transfer.length < 30000) {
    const asal = pick(rekAcak).nomor;
    const tujuan = rand() < 0.2 ? pick(rekUsaha) : pick(rekAcak).nomor;
    if (asal === tujuan) continue;
    transfer.push({ waktu: randInt(0, AKHIR_DATA), asal, tujuan, nominal: bulat(randInt(50_000, 15_000_000), 10_000), berita: pick(BERITA) });
  }
  // Perusahaan juga saling transfer besar (pembayaran proyek), di luar jaringan.
  for (let i = 0; i < 400; i++) {
    const a = pick(rekUsaha);
    const b = pick(rekUsaha);
    if (a === b) continue;
    transfer.push({ waktu: randInt(0, AKHIR_DATA), asal: a, tujuan: b, nominal: randInt(10, 900) * JUTA, berita: "Pembayaran proyek" });
  }
}
transfer.sort((a, b) => a.waktu - b.waktu || a.asal.localeCompare(b.asal));

// ─────────────────────────── laporan ───────────────────────────

const laporan = [
  { tanggal: "2026-07-28", distrik: "Sekar Melati", lokasi: "Galeri Sekar Arum", jenis: "Catatan Penyidik", keterangan: "Anjani Rukmasari menolak memberi keterangan soal keuangan galeri. Rekening pribadinya, Satria Pranadipa, dan Rizal Hadinata hampir kosong. Rekening CV Galeri Sekar Arum menerima Rp 10,85 miliar dari tujuh lelang sepanjang Januari-Juli 2026." },
  { tanggal: "2026-07-28", distrik: "Sekar Melati", lokasi: "Gudang Galeri Sekar Arum", jenis: "Penggeledahan", keterangan: "Tujuh lukisan yang sudah dibayar lunas masih tersimpan di gudang, belum pernah diambil pembelinya. Semuanya bertanda tangan R. Sasmitaloka. Pegawai gudang tidak pernah bertemu pelukisnya." },
  { tanggal: "2026-07-29", distrik: "Wiralaga Tengah", lokasi: "Divisi Investigasi Data", jenis: "Catatan Penyidik", keterangan: "Data sitaan: arsip lelang galeri (sesi, karya, lot, peserta, penawaran, penjualan, pengambilan karya), daftar pegawai galeri, rekening dan mutasi empat bank (Januari-Juli 2026), serta daftar perusahaan." },
];

// ─────────────────────────── validasi ───────────────────────────

const assert = (cond: boolean, msg: string): void => {
  if (!cond) throw new Error(`seed ch09: ${msg}`);
};
for (const x of TERTANAM) assert(penduduk.filter((p) => p.nama === x.nama).length === 1, `nama ${x.nama} tidak unik`);
assert(!penduduk.some((p) => p.nama.includes("Sasmita")), "tidak ada warga bernama Sasmitaloka");
assert(rsLots.length === 7 && hendraLot > 0, "tujuh lot Sasmitaloka + satu lot Hendra");
{
  // Rasio >= 5 hanya lot Sasmitaloka + lot Hendra.
  const tinggi = jual.filter((j) => j.harga / karyaById.get(lotById.get(j.lot)!.karya)!.atas >= 5).map((j) => j.lot).sort((a, b) => a - b);
  assert(tinggi.join() === [...rsLots, hendraLot].sort((a, b) => a - b).join(), `rasio tinggi: ${tinggi.join()}`);
  assert(ambil.some((a) => a.lot === hendraLot), "Hendra mengambil karyanya");
}
{
  // Rekursi transfer >= 100 juta dari rekening RS hanya mencapai L1, L2, L3, AKHIR; AKHIR tak pernah mengirim >= 100 juta.
  const capai = new Set<string>();
  let frontier = [REK_RS.nomor];
  while (frontier.length) {
    const next: string[] = [];
    for (const n of frontier) for (const t of transfer) if (t.asal === n && t.nominal >= 100 * JUTA && !capai.has(t.tujuan)) {
      capai.add(t.tujuan);
      next.push(t.tujuan);
    }
    frontier = next;
  }
  assert([...capai].sort().join() === [L1.nomor, L2.nomor, L3.nomor, REK_AKHIR.nomor].sort().join(), `rantai: ${[...capai].join()}`);
}
{
  // Joki pemenang hanya menerima dana dari cangkang dalam 3 hari sebelum membayar.
  for (const lotId of rsLots) {
    const j = jual.find((x) => x.lot === lotId)!;
    const masuk = transfer.filter((t) => t.tujuan === j.rek && t.waktu < j.bayar && t.waktu >= j.bayar - 3 * HARI);
    assert(masuk.length === 1 && CANGKANG.some((c) => rekPr.get(c.id)!.nomor === masuk[0]!.asal), `dana joki lot ${lotId}`);
  }
}
assert(new Set(peserta.map((p) => p.nik + p.sesi)).size === peserta.length, "peserta unik per sesi");

// ─────────────────────────── tulis berkas ───────────────────────────

mkdirSync(OUT_DIR, { recursive: true });
const HEADER = "-- Dihasilkan oleh scripts/seed/ch09.ts (npm run content:seed:ch09). Jangan diedit manual.";
const pendudukOut = shuffle(penduduk.slice());
const rekeningOut = shuffle(rekening.slice());
const JABATAN = new Map<Warga, [string, string]>([
  [ANJANI, ["Pemilik", "2006-05-12"]], [BENEDIKTA, ["Kurator senior & penaksir", "2014-08-01"]], [GALUH, ["Penaksir", "2021-02-15"]],
  [ARMAN, ["Penaksir", "2017-11-06"]], [TEDDY, ["Juru lelang", "2016-03-21"]], [WAGINO, ["Sopir", "2009-07-01"]],
  [STAF_LAIN[0]!, ["Staf administrasi", "2023-01-09"]], [STAF_LAIN[1]!, ["Staf gudang", "2022-06-13"]],
]);
const files: [string, string][] = [
  ["01_laporan_kejadian.sql", insertSql("laporan_kejadian", ["id", "tanggal", "distrik", "lokasi", "jenis", "keterangan"],
    laporan.map((l, i) => [i + 1, l.tanggal, l.distrik, l.lokasi, l.jenis, l.keterangan]), HEADER)],
  ["02_penduduk.sql", insertSql("penduduk", ["nik", "nama", "jenis_kelamin", "tanggal_lahir", "pekerjaan", "alamat", "kelurahan", "no_kk", "nomor_hp"],
    pendudukOut.map((x) => [x.nik, x.nama, x.jk, x.lahir, x.pekerjaan, x.alamat, x.kelurahan, x.noKk, x.hp]), HEADER)],
  ["03_pegawai_galeri.sql", insertSql("pegawai_galeri", ["nik", "jabatan", "tanggal_masuk"],
    [...JABATAN.entries()].map(([x, [j, t]]) => [x.nik, j, t]), HEADER)],
  ["04_perusahaan.sql", insertSql("perusahaan", ["id", "nama", "jenis"], perusahaan.map((p) => [p.id, p.nama, p.jenis]), HEADER)],
  ["05_rekening.sql", insertSql("rekening", ["nomor_rekening", "bank", "nik_pemilik", "perusahaan_id", "nama_pemilik", "tanggal_buka"],
    rekeningOut.map((r) => [r.nomor, r.bank, r.nik, r.pid, r.nama, r.buka]), HEADER)],
  ["06_sesi_lelang.sql", insertSql("sesi_lelang", ["id", "nama", "tanggal", "lokasi", "nik_juru_lelang"],
    SESI.map((s) => [s.id, s.nama, s.tanggal, s.lokasi, TEDDY.nik]), HEADER)],
  ["07_karya.sql", insertSql("karya", ["id", "judul", "seniman", "tahun_dibuat", "media", "taksiran_bawah", "taksiran_atas", "nik_penaksir"],
    karya.map((k) => [k.id, k.judul, k.seniman, k.tahun, k.media, k.bawah, k.atas, k.penaksir]), HEADER)],
  ["08_lot.sql", insertSql("lot", ["id", "sesi_id", "nomor_lot", "karya_id", "harga_pembukaan"],
    lots.map((l) => [l.id, l.sesi, l.nomor, l.karya, l.buka]), HEADER)],
  ["09_peserta_lelang.sql", insertSql("peserta_lelang", ["nomor_peserta", "sesi_id", "nik", "tanggal_daftar", "rekening_pembayaran"],
    peserta.map((p) => [p.nomor, p.sesi, p.nik, p.daftar, p.rek]), HEADER)],
  ["10_penawaran.sql", insertSql("penawaran", ["id", "lot_id", "nomor_peserta", "waktu", "nominal"],
    tawar.sort((a, b) => a.waktu - b.waktu).map((t, i) => [i + 1, t.lot, t.peserta, fmt(t.waktu), t.nominal]), HEADER)],
  ["11_penjualan.sql", insertSql("penjualan", ["lot_id", "nomor_peserta", "harga_palu", "waktu_bayar", "rekening_pembayar"],
    jual.map((j) => [j.lot, j.peserta, j.harga, fmt(j.bayar), j.rek]), HEADER)],
  ["12_pengambilan_karya.sql", insertSql("pengambilan_karya", ["id", "lot_id", "waktu_ambil", "diambil_oleh"],
    ambil.sort((a, b) => a.waktu - b.waktu).map((a, i) => [i + 1, a.lot, fmt(a.waktu), a.oleh]), HEADER)],
  ["13_transfer.sql", insertSql("transfer", ["id", "waktu", "rekening_asal", "rekening_tujuan", "nominal", "berita"],
    transfer.map((t, i) => [i + 1, fmt(t.waktu), t.asal, t.tujuan, t.nominal, t.berita]), HEADER)],
];
for (const [name, sql] of files) writeFileSync(path.join(OUT_DIR, name), sql);

console.log("seed ch09 — selesai:");
console.log(`  penduduk            ${penduduk.length}`);
console.log(`  rekening            ${rekening.length}`);
console.log(`  karya / lot         ${karya.length} / ${lots.length}`);
console.log(`  peserta / penawaran ${peserta.length} / ${tawar.length}`);
console.log(`  penjualan / ambil   ${jual.length} / ${ambil.length}`);
console.log(`  transfer            ${transfer.length}`);
console.log(`  RS ${REK_RS.nomor} · L ${L1.nomor},${L2.nomor},${L3.nomor} · akhir ${REK_AKHIR.nomor} · galeri ${REK_GALERI.nomor}`);
console.log(`  lot RS ${rsLots.join(",")} · lot Hendra ${hendraLot}`);
