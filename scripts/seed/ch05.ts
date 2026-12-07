#!/usr/bin/env -S npx tsx
/**
 * Generator data seed Bab 5 — "Alibi Palsu di Kos Mawar".
 *
 * Deterministik: PRNG mulberry32 dengan seed tetap, jadi menjalankan ulang
 * script ini menghasilkan berkas SQL yang byte-per-byte sama. Hasilnya
 * ditulis ke content/chapters/05-alibi-palsu-di-kos-mawar/seed/*.sql
 * dan DI-COMMIT (pipeline build-content hanya membaca .sql).
 *
 * Pemakaian: `npm run content:seed:ch05` lalu `npm run content:build`.
 *
 * Malam kejadian: Senin 20 Juli 2026, perkiraan waktu kematian 22.00-23.30.
 * Rantai bukti (data tertanam):
 * - Lima penghuni punya urusan dengan Pak Harun malam itu (keterangan_saksi).
 * - Joko Sumantri (tunggakan terbesar) mengaku pulang naik OjekKita, tapi tidak
 *   ada ordernya. UNION semua sumber menunjukkan ia di Minimarket Simpang Wiyata
 *   sepanjang jendela waktu (ojek pangkalan). Pengecoh.
 * - Bima Arkananta: HP-nya tersambung WiFi Ruang Kerja Nusa 19.42-00.37, tetapi
 *   tidak ada CCTV maupun transaksi atas namanya di sana selama jendela waktu.
 *   Pengguna WiFi lain sepanjang jendela itu selalu punya jejak lain.
 * - Bima terekam kamera Jl. Mawar Raya pukul 21.52 dan 23.41 tanpa tap gerbang
 *   kos: ia masuk lewat pintu samping kantor.
 *
 * Semua nama, NIK, nomor, dan tempat FIKTIF. Semua penghuni berusia dewasa.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const OUT_DIR = path.resolve(import.meta.dirname, "..", "..", "content", "chapters", "05-alibi-palsu-di-kos-mawar", "seed");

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

const rand = mulberry32(20260720);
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

/** Menit sejak 2026-07-01 00:00. */
const at = (day: number, hh: number, mm: number): number => (day - 1) * 1440 + hh * 60 + mm;
function fmt(m: number): string {
  const day = Math.floor(m / 1440) + 1;
  const mod = m % 1440;
  return `2026-07-${pad(day)} ${pad(Math.floor(mod / 60))}:${pad(mod % 60)}`;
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
  "Perawat", "Sopir lepas", "Montir", "Kurir paket", "Pengemudi ojek online", "Penjahit", "Pegawai bank",
  "Pensiunan", "Buruh pabrik", "Desainer grafis", "Barista", "Programmer", "Pemilik warung",
];
const KEL: Record<string, number> = {
  Wiyatapura: 6, "Wiyata Asri": 6, "Simpang Wiyata": 6, Candrawati: 3, "Gerbang Timur": 1, Dermaga: 2,
  Niagaraya: 5, "Sekar Melati": 8, Kembangsari: 4,
};
const KEL_WIYATA = ["Wiyatapura", "Wiyata Asri", "Simpang Wiyata"];
const KEL_LAIN = ["Candrawati", "Gerbang Timur", "Dermaga", "Niagaraya", "Sekar Melati", "Kembangsari"];
const JALAN = [
  "Jl. Nangka", "Jl. Randu", "Jl. Melati", "Jl. Kenanga", "Jl. Cempaka", "Jl. Kenari", "Jl. Pala",
  "Jl. Cengkih", "Jl. Mangga", "Jl. Waru", "Jl. Flamboyan", "Jl. Kemuning", "Jl. Seruni", "Jl. Wiyata Raya",
  "Jl. Kampus", "Jl. Anggrek", "Jl. Dahlia", "Jl. Simpang Tiga",
];

const usedNik = new Set<string>();
const usedKk = new Set<string>();
const usedHp = new Set<string>();

function newNik(kel: string, lahir: string, jk: "L" | "P"): string {
  const [y, m, d] = lahir.split("-").map(Number) as [number, number, number];
  let nik = "";
  do nik = `9971${pad(KEL[kel] ?? 6)}${pad(jk === "P" ? d + 40 : d)}${pad(m)}${pad(y % 100)}${pad(randInt(1, 9999), 4)}`;
  while (usedNik.has(nik));
  usedNik.add(nik);
  return nik;
}
function newKk(kel: string): string {
  let kk = "";
  do kk = `9971${pad(KEL[kel] ?? 6)}${pad(randInt(1, 28))}${pad(randInt(1, 12))}${pad(randInt(10, 25))}${pad(randInt(0, 9999), 4)}`;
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

const HARUN = newWarga("Harun Sasmita", "L", "1961-02-11", "Pemilik kos", "Jl. Mawar Raya No. 17", "Wiyatapura");
const SUGENG = newWarga("Sugeng Riyadi", "L", "1970-06-23", "Penjaga kos", "Gg. Mawar I No. 2", "Wiyatapura");
const BIMA = newWarga("Bima Arkananta", "L", "1998-04-03", "Mahasiswa pascasarjana", "Jl. Kenari No. 40", "Dermaga");
const JOKO = newWarga("Joko Sumantri", "L", "1993-11-21", "Karyawan swasta", "Jl. Waru No. 9", "Kembangsari");
const CITRA = newWarga("Citra Lestiani", "P", "1997-08-30", "Desainer grafis", "Jl. Seruni No. 15", "Niagaraya");
const FADLI = newWarga("Fadli Rasyid", "L", "1996-01-17", "Programmer", "Jl. Pala No. 33", "Gerbang Timur");
const WINDA = newWarga("Winda Paramitha", "P", "1999-12-05", "Mahasiswa pascasarjana", "Jl. Cengkih No. 4", "Sekar Melati");
const TERSANGKA = [BIMA, JOKO, CITRA, FADLI, WINDA];
const PLANTED_NAMES = new Set([HARUN, SUGENG, ...TERSANGKA].map((w) => w.nama.toLowerCase()));

// ─────────────────────────── penduduk ───────────────────────────

const penduduk: Warga[] = [HARUN, SUGENG, ...TERSANGKA];
while (penduduk.length < 3000) {
  const wiyata = rand() < 0.55;
  const kel = wiyata ? pick(KEL_WIYATA) : pick(KEL_LAIN);
  const jk: "L" | "P" = rand() < 0.5 ? "L" : "P";
  const nama = `${jk === "L" ? pick(NAMA_L) : pick(NAMA_P)} ${pick(NAMA_BELAKANG)}`;
  if (PLANTED_NAMES.has(nama.toLowerCase())) continue;
  const lahir = `${randInt(1955, 2005)}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))}`;
  const w = newWarga(nama, jk, lahir, pick(PEKERJAAN), `${pick(JALAN)} No. ${randInt(1, 160)}`, kel);
  if (rand() < 0.08) w.hp = null;
  penduduk.push(w);
}
const tertanamNik = new Set<string>([HARUN.nik, SUGENG.nik, ...TERSANGKA.map((w) => w.nik)]);

// ─────────────────────────── penghuni kos ───────────────────────────

interface Penghuni {
  w: Warga;
  kamar: string;
  masuk: string;
  sewa: number;
  tunggakan: number;
}
const KAMAR: string[] = [];
for (const lantai of ["A", "B", "C"]) for (let i = 1; i <= 20; i++) KAMAR.push(`${lantai}${pad(i)}`);
shuffle(KAMAR);
const calonPenghuni = shuffle(
  penduduk.filter((w) => !tertanamNik.has(w.nik) && w.hp !== null && w.lahir >= "1991" && w.lahir <= "2003")
);
const penghuniWarga: Warga[] = [...TERSANGKA, ...calonPenghuni.slice(0, 55)];
const penghuni: Penghuni[] = penghuniWarga.map((w, i) => {
  const sewa = bulat(randInt(900000, 1800000), 50000);
  const bulan = weighted([[0, 70], [1, 18], [2, 8], [3, 4]] as const);
  return { w, kamar: KAMAR[i]!, masuk: `${randInt(2021, 2026)}-${pad(randInt(1, 6))}-${pad(randInt(1, 28))}`, sewa, tunggakan: sewa * bulan };
});
const pJoko = penghuni.find((p) => p.w === JOKO)!;
pJoko.sewa = 1100000;
pJoko.tunggakan = 9 * 1100000;
// Bima menempati A03, lantai dasar dekat kantor: tukar kamar dengan penghuni A03 bila perlu.
{
  const pBima = penghuni.find((p) => p.w === BIMA)!;
  const pA03 = penghuni.find((p) => p.kamar === "A03");
  if (pA03 && pA03 !== pBima) pA03.kamar = pBima.kamar;
  pBima.kamar = "A03";
}
const penghuniNik = new Set(penghuni.map((p) => p.w.nik));
const penghuniAcak = penghuni.filter((p) => !TERSANGKA.includes(p.w)).map((p) => p.w);
// Tiga penghuni biasa yang pulang lewat Jl. Mawar Raya malam itu (tap gerbang).
const PULANG_MALAM = penghuniAcak.slice(0, 3);
// Lima pengguna WiFi Ruang Kerja Nusa sepanjang malam (bukan penghuni).
const REKAN_COWORKING = shuffle(penduduk.filter((w) => !tertanamNik.has(w.nik) && !penghuniNik.has(w.nik) && w.hp !== null && w.lahir >= "1985")).slice(0, 5);
const khusus = new Set<string>([...tertanamNik, ...PULANG_MALAM.map((w) => w.nik), ...REKAN_COWORKING.map((w) => w.nik)]);

// ─────────────────────────── lokasi ───────────────────────────

const L = {
  RKN: "Ruang Kerja Nusa", KAFE: "Kafe Senja Wiyata", GYM: "Pusat Kebugaran Atlas", MINI: "Minimarket Simpang Wiyata",
  PERPUS: "Perpustakaan Kampus Wiyatapura", WARKOP: "Warung Kopi Begadang", STASIUN: "Stasiun Wiyatapura",
  PASAR: "Pasar Wiyatapura", MAWAR: "Jl. Mawar Raya", CANDRA: "Jl. Candrawati Raya", MARTABAK: "Martabak Bang Udin Candrawati",
  LAUNDRY: "Laundry Kilat Wiyata", APOTEK: "Apotek Sehat Wiyata",
} as const;
const WIFI_LOK = [L.RKN, L.KAFE, L.GYM, L.MINI, L.PERPUS, L.WARKOP, L.STASIUN];
const CCTV_LOK = [L.RKN, L.KAFE, L.GYM, L.MINI, L.PERPUS, L.WARKOP, L.STASIUN, L.PASAR, L.MAWAR, L.CANDRA];
const MERCHANT: [string, string, number, number][] = [
  ["Kopi Ruang Kerja Nusa", L.RKN, 18000, 45000], ["Kafe Senja Wiyata", L.KAFE, 25000, 120000],
  ["Pusat Kebugaran Atlas", L.GYM, 15000, 60000], ["Minimarket Simpang Wiyata", L.MINI, 8000, 150000],
  ["Kantin Perpustakaan Kampus", L.PERPUS, 10000, 35000], ["Warung Kopi Begadang", L.WARKOP, 6000, 30000],
  ["Loket Stasiun Wiyatapura", L.STASIUN, 5000, 40000], ["Los Sayur Pasar Wiyatapura", L.PASAR, 10000, 90000],
  ["Martabak Bang Udin Candrawati", L.MARTABAK, 30000, 85000], ["Laundry Kilat Wiyata", L.LAUNDRY, 20000, 70000],
  ["Apotek Sehat Wiyata", L.APOTEK, 12000, 180000],
];
const merchantDi = (lok: string): [string, string, number, number] => MERCHANT.find((m) => m[1] === lok)!;
const TITIK = ["Kos Mawar", L.RKN, L.KAFE, L.GYM, L.PERPUS, L.STASIUN, L.PASAR, "Candrawati", "Pelabuhan Baruna", "Alun-alun Wiralaga", "Kampus Wiyatapura", "Terminal Gerbang Timur", "Niagaraya Mall"];

// ─────────────────────────── tabel event ───────────────────────────

interface Wifi { hp: string; lok: string; mulai: number; selesai: number }
interface Cctv { waktu: number; lok: string; nik: string | null }
interface Trx { waktu: number; hp: string; merchant: string; lok: string; jumlah: number }
interface Ojek { waktu: number; hp: string; jemput: string; tujuan: string; status: string }
interface Gerbang { waktu: number; nik: string; arah: "masuk" | "keluar" }
const wifi: Wifi[] = [];
const cctv: Cctv[] = [];
const trx: Trx[] = [];
const ojek: Ojek[] = [];
const gerbang: Gerbang[] = [];

const W0 = at(20, 22, 0);
const W1 = at(20, 23, 30);
const MALAM_MULAI = at(20, 21, 30);
const MALAM_SELESAI = at(21, 0, 0);

function trxDi(w: Warga, waktu: number, lok: string): void {
  const [merchant, l, lo, hi] = merchantDi(lok);
  trx.push({ waktu, hp: w.hp!, merchant, lok: l, jumlah: bulat(randInt(lo, hi), 500) });
}
function gerbangHarian(w: Warga, day: number): void {
  if (rand() > 0.85) return;
  const keluar = at(day, randInt(6, 9), randInt(0, 59));
  const masuk = at(day, randInt(16, 21), randInt(0, 59));
  gerbang.push({ waktu: keluar, nik: w.nik, arah: "keluar" }, { waktu: masuk, nik: w.nik, arah: "masuk" });
  if (rand() < 0.3) {
    const k2 = masuk + randInt(20, 90);
    const m2 = k2 + randInt(30, 150);
    if (m2 < at(day, 23, 59)) gerbang.push({ waktu: k2, nik: w.nik, arah: "keluar" }, { waktu: m2, nik: w.nik, arah: "masuk" });
  }
}

/** Kegiatan normal tokoh tertanam pada 1-19 Juli (tidak menyentuh malam kejadian). */
function latar(w: Warga): void {
  if (penghuniNik.has(w.nik)) for (let d = 1; d <= 19; d++) gerbangHarian(w, d);
  for (let i = 0; i < 8; i++) {
    const mulai = at(randInt(1, 19), randInt(8, 20), randInt(0, 59));
    wifi.push({ hp: w.hp!, lok: pick(WIFI_LOK), mulai, selesai: mulai + randInt(20, 200) });
  }
  for (let i = 0; i < 6; i++) cctv.push({ waktu: at(randInt(1, 19), randInt(7, 22), randInt(0, 59)), lok: pick(CCTV_LOK), nik: w.nik });
  for (let i = 0; i < 8; i++) trxDi(w, at(randInt(1, 19), randInt(7, 22), randInt(0, 59)), pick(MERCHANT)[1]);
  for (let i = 0; i < 4; i++) {
    const jemput = pick(TITIK);
    let tujuan = pick(TITIK);
    while (tujuan === jemput) tujuan = pick(TITIK);
    ojek.push({ waktu: at(randInt(1, 19), randInt(7, 21), randInt(0, 59)), hp: w.hp!, jemput, tujuan, status: "selesai" });
  }
}
for (const w of [...TERSANGKA, ...PULANG_MALAM, ...REKAN_COWORKING]) latar(w);

// ── Malam kejadian, Senin 20 Juli ──
// Bima: HP ditinggal di Ruang Kerja Nusa, ia sendiri kembali ke kos lewat pintu samping.
gerbang.push({ waktu: at(20, 19, 31), nik: BIMA.nik, arah: "keluar" });
wifi.push({ hp: BIMA.hp!, lok: L.RKN, mulai: at(20, 19, 42), selesai: at(21, 0, 37) });
cctv.push({ waktu: at(20, 19, 44), lok: L.RKN, nik: BIMA.nik });
trxDi(BIMA, at(20, 19, 50), L.RKN);
cctv.push({ waktu: at(20, 21, 52), lok: L.MAWAR, nik: BIMA.nik }, { waktu: at(20, 23, 41), lok: L.MAWAR, nik: BIMA.nik });
cctv.push({ waktu: at(21, 0, 31), lok: L.RKN, nik: BIMA.nik });
gerbang.push({ waktu: at(21, 0, 58), nik: BIMA.nik, arah: "masuk" });

// Joko: narik ojek pangkalan di Simpang Wiyata. Tidak ada order OjekKita malam itu.
gerbang.push({ waktu: at(20, 18, 40), nik: JOKO.nik, arah: "keluar" });
wifi.push({ hp: JOKO.hp!, lok: L.MINI, mulai: at(20, 22, 3), selesai: at(20, 23, 58) });
for (const [h, m] of [[21, 46], [22, 4], [22, 31], [22, 58], [23, 24], [23, 47]] as const) cctv.push({ waktu: at(20, h, m), lok: L.MINI, nik: JOKO.nik });
trx.push({ waktu: at(20, 22, 41), hp: JOKO.hp!, merchant: "Minimarket Simpang Wiyata", lok: L.MINI, jumlah: 32000 });
gerbang.push({ waktu: at(21, 0, 10), nik: JOKO.nik, arah: "masuk" });

// Citra: di kafe bersama teman kantor.
gerbang.push({ waktu: at(20, 19, 52), nik: CITRA.nik, arah: "keluar" });
ojek.push({ waktu: at(20, 20, 5), hp: CITRA.hp!, jemput: "Kos Mawar", tujuan: L.KAFE, status: "selesai" });
wifi.push({ hp: CITRA.hp!, lok: L.KAFE, mulai: at(20, 20, 25), selesai: at(20, 23, 44) });
for (const [h, m] of [[20, 24], [22, 15], [23, 5]] as const) cctv.push({ waktu: at(20, h, m), lok: L.KAFE, nik: CITRA.nik });
trx.push({ waktu: at(20, 22, 20), hp: CITRA.hp!, merchant: "Kafe Senja Wiyata", lok: L.KAFE, jumlah: 87500 });
ojek.push({ waktu: at(20, 23, 50), hp: CITRA.hp!, jemput: L.KAFE, tujuan: "Kos Mawar", status: "selesai" });
gerbang.push({ waktu: at(21, 0, 5), nik: CITRA.nik, arah: "masuk" });

// Fadli: latihan di pusat kebugaran.
gerbang.push({ waktu: at(20, 20, 18), nik: FADLI.nik, arah: "keluar" });
ojek.push({ waktu: at(20, 20, 21), hp: FADLI.hp!, jemput: "Kos Mawar", tujuan: L.GYM, status: "selesai" });
for (const [h, m] of [[20, 40], [22, 10], [23, 20]] as const) cctv.push({ waktu: at(20, h, m), lok: L.GYM, nik: FADLI.nik });
trx.push({ waktu: at(20, 22, 5), hp: FADLI.hp!, merchant: "Pusat Kebugaran Atlas", lok: L.GYM, jumlah: 22000 });
cctv.push({ waktu: at(20, 23, 46), lok: L.MAWAR, nik: FADLI.nik });
gerbang.push({ waktu: at(20, 23, 48), nik: FADLI.nik, arah: "masuk" });

// Winda: di rumah kakaknya di Candrawati.
gerbang.push({ waktu: at(20, 20, 55), nik: WINDA.nik, arah: "keluar" });
ojek.push({ waktu: at(20, 21, 10), hp: WINDA.hp!, jemput: "Kos Mawar", tujuan: "Candrawati", status: "selesai" });
cctv.push({ waktu: at(20, 22, 25), lok: L.CANDRA, nik: WINDA.nik });
trx.push({ waktu: at(20, 22, 30), hp: WINDA.hp!, merchant: "Martabak Bang Udin Candrawati", lok: L.MARTABAK, jumlah: 65000 });
gerbang.push({ waktu: at(21, 0, 30), nik: WINDA.nik, arah: "masuk" });

// Tiga penghuni biasa pulang lewat Jl. Mawar Raya dan tap gerbang.
PULANG_MALAM.forEach((w, i) => {
  const t = [at(20, 21, 40), at(20, 22, 35), at(20, 23, 12)][i]!;
  gerbang.push({ waktu: at(20, randInt(7, 9), randInt(0, 59)), nik: w.nik, arah: "keluar" });
  cctv.push({ waktu: t, lok: L.MAWAR, nik: w.nik });
  gerbang.push({ waktu: t + 2, nik: w.nik, arah: "masuk" });
});

// Rekan coworking: sesi WiFi sepanjang jendela, dan (kecuali satu) jejak lain di sana.
const SESI_REKAN: [number, number][] = [
  [at(20, 18, 10), at(20, 23, 55)], [at(20, 19, 0), at(21, 0, 15)], [at(20, 20, 30), at(20, 23, 40)],
  [at(20, 17, 45), at(20, 23, 35)], [at(20, 21, 0), at(21, 0, 5)],
];
REKAN_COWORKING.forEach((w, i) => {
  const [mulai, selesai] = SESI_REKAN[i]!;
  wifi.push({ hp: w.hp!, lok: L.RKN, mulai, selesai });
  if (i === 4) {
    trxDi(w, at(20, 22, 40), L.RKN); // duduk di sudut tanpa kamera, tapi membeli kopi
    return;
  }
  const n = randInt(1, 3);
  for (let k = 0; k < n; k++) cctv.push({ waktu: at(20, 22, randInt(0, 59)) + (k % 2) * 30, lok: L.RKN, nik: w.nik });
  if (rand() < 0.5) trxDi(w, at(20, 22, randInt(0, 59)), L.RKN);
});

// ── Kegiatan acak warga lain ──
const acak = penduduk.filter((w) => !khusus.has(w.nik) && w.hp !== null);
const acakBukanPenghuni = acak.filter((w) => !penghuniNik.has(w.nik));
for (const w of penghuniAcak) if (!khusus.has(w.nik)) for (let d = 1; d <= 20; d++) gerbangHarian(w, d);

while (wifi.length < 20000) {
  const lok = pick(WIFI_LOK);
  const mulai = at(randInt(1, 20), randInt(7, 22), randInt(0, 59));
  let selesai = mulai + randInt(15, 240);
  // Di Ruang Kerja Nusa, tidak ada sesi acak yang menutupi seluruh jendela malam kejadian.
  if (lok === L.RKN && mulai <= W0 && selesai >= W1) selesai = W1 - randInt(5, 60);
  if (selesai - mulai < 10) continue;
  wifi.push({ hp: pick(acak).hp!, lok, mulai, selesai });
}
while (cctv.length < 10000) {
  const lok = pick(CCTV_LOK);
  const waktu = at(randInt(1, 20), randInt(6, 23), randInt(0, 59));
  let nik: string | null = rand() < 0.3 ? null : pick(acak).nik;
  // Malam kejadian di Jl. Mawar Raya: hanya tertanam penghuni yang terekam.
  if (lok === L.MAWAR && waktu >= MALAM_MULAI && waktu <= MALAM_SELESAI && nik !== null && penghuniNik.has(nik)) nik = pick(acakBukanPenghuni).nik;
  cctv.push({ waktu, lok, nik });
}
while (trx.length < 15000) {
  const [merchant, lok, lo, hi] = pick(MERCHANT);
  trx.push({ waktu: at(randInt(1, 20), randInt(7, 23), randInt(0, 59)), hp: pick(acak).hp!, merchant, lok, jumlah: bulat(randInt(lo, hi), 500) });
}
while (ojek.length < 10000) {
  const jemput = pick(TITIK);
  let tujuan = pick(TITIK);
  while (tujuan === jemput) tujuan = pick(TITIK);
  ojek.push({ waktu: at(randInt(1, 20), randInt(6, 23), randInt(0, 59)), hp: pick(acak).hp!, jemput, tujuan, status: weighted([["selesai", 90], ["batal", 10]] as const) });
}

// ─────────────────────────── keterangan saksi & laporan ───────────────────────────

const KET_BIASA = [
  "Di kamar sepanjang malam, tidak mendengar apa-apa.",
  "Tidur sejak pukul 21.00, baru tahu pagi harinya.",
  "Menonton film di kamar memakai headset.",
  "Lembur di kantor, pulang sebelum pukul 21.00 dan langsung tidur.",
  "Mengerjakan tugas di kamar. Mendengar pintu kantor dibanting sekitar pukul 22.30, tapi tidak keluar kamar.",
  "Video call dengan keluarga sampai larut, tidak memperhatikan suara di lantai bawah.",
  "Masak mi di dapur bersama sekitar pukul 21.15, lalu kembali ke kamar.",
];
interface Ket { nik: string; peran: string; urusan: string | null; ket: string }
const keterangan: Ket[] = [
  { nik: SUGENG.nik, peran: "Penjaga kos", urusan: null, ket: "Menemukan Pak Harun pukul 06.10 di kantor. Gerbang depan terkunci semalaman dan hanya terbuka dengan kartu. Pintu samping kantor yang menghadap gang tidak memakai kartu; biasanya hanya Pak Harun yang memakainya." },
  { nik: BIMA.nik, peran: "Penghuni", urusan: "Membantu Pak Harun memindai arsip penghuni; dipanggil ke kantor malam itu karena 'ada yang perlu dibicarakan' soal arsip.", ket: "Di Ruang Kerja Nusa dari 19.40 sampai lewat tengah malam, menyelesaikan tesis. Pergi dan pulang naik motor sendiri. Mengaku membatalkan janji dengan Pak Harun lewat pesan." },
  { nik: JOKO.nik, peran: "Penghuni", urusan: "Tunggakan sembilan bulan; Pak Harun mengancam mengeluarkan barang-barangnya malam itu.", ket: "Di rumah teman di Candrawati sampai sekitar 23.30, lalu pulang naik OjekKita." },
  { nik: CITRA.nik, peran: "Penghuni", urusan: "Deposit Rp 3 juta ditahan ketika ia minta pindah kamar; bertengkar di kantor sore itu.", ket: "Di Kafe Senja Wiyata bersama teman kantor sampai menjelang tengah malam, pulang naik OjekKita." },
  { nik: FADLI.nik, peran: "Penghuni", urusan: "Didenda Rp 1,5 juta karena dianggap membawa tamu menginap; sempat adu mulut.", ket: "Latihan di Pusat Kebugaran Atlas dari 20.30 sampai 23.30." },
  { nik: WINDA.nik, peran: "Penghuni", urusan: "Pak Harun memasang kamera di lorong depan kamarnya tanpa izin; ia mengancam melapor.", ket: "Di rumah kakaknya di Candrawati, membeli martabak, pulang lewat tengah malam." },
];
for (const w of shuffle(penghuniAcak.slice()).slice(0, 34)) {
  keterangan.push({ nik: w.nik, peran: "Penghuni", urusan: null, ket: pick(KET_BIASA) });
}
shuffle(keterangan);

const laporan = [
  { tanggal: "2026-07-19", distrik: "Wiyatapura", lokasi: "Pasar Wiyatapura", jenis: "Kehilangan", keterangan: "Dompet pedagang hilang di los sayur. Ditemukan kembali tanpa uang tunai." },
  { tanggal: "2026-07-20", distrik: "Wiyatapura", lokasi: "Stasiun Wiyatapura", jenis: "Gangguan Ketertiban", keterangan: "Keributan antarpenumpang di peron dua, selesai dengan mediasi petugas." },
  { tanggal: "2026-07-21", distrik: "Wiyatapura", lokasi: "Kos Mawar, Jl. Mawar Raya No. 17", jenis: "Kematian Tidak Wajar", keterangan: "Pemilik Kos Mawar, Harun Sasmita, ditemukan meninggal di ruang kantornya di lantai dasar pukul 06.10 oleh penjaga kos. Perkiraan forensik: meninggal antara pukul 22.00 dan 23.30 malam sebelumnya (Senin 20 Juli). Tidak ada barang berharga yang hilang. Lemari arsip salinan KTP penghuni dalam keadaan terbuka." },
  { tanggal: "2026-07-21", distrik: "Wiyatapura", lokasi: "Kos Mawar, Jl. Mawar Raya No. 17", jenis: "Catatan Penyidik", keterangan: "Lima penghuni punya urusan dengan korban malam itu dan kelimanya mengaku berada di luar kos sepanjang 22.00-23.30. Gerbang depan memakai kartu; setiap tap tercatat di akses_gerbang_kos." },
];

// ─────────────────────────── validasi ───────────────────────────

const assert = (cond: boolean, msg: string): void => {
  if (!cond) throw new Error(`seed ch05: ${msg}`);
};
for (const w of [HARUN, SUGENG, ...TERSANGKA]) assert(penduduk.filter((p) => p.nama === w.nama).length === 1, `nama ${w.nama} tidak unik`);
const maxT = Math.max(...penghuni.map((p) => p.tunggakan));
assert(penghuni.filter((p) => p.tunggakan === maxT).length === 1 && maxT === pJoko.tunggakan, "tunggakan terbesar harus Joko seorang");
assert(new Set(penghuni.map((p) => p.kamar)).size === 60, "nomor kamar harus unik");
const nikByHp = new Map(penduduk.filter((w) => w.hp).map((w) => [w.hp!, w.nik]));
const covering = wifi.filter((s) => s.lok === L.RKN && s.mulai <= W0 && s.selesai >= W1).map((s) => nikByHp.get(s.hp));
assert(covering.length === 6 && covering.includes(BIMA.nik), `sesi WiFi Ruang Kerja Nusa sepanjang jendela: ${covering.length}`);
const adaJejak = (nik: string): boolean => {
  const hp = penduduk.find((w) => w.nik === nik)!.hp;
  return cctv.some((c) => c.nik === nik && c.lok === L.RKN && c.waktu >= W0 && c.waktu <= W1) ||
    trx.some((t) => t.hp === hp && t.lok === L.RKN && t.waktu >= W0 && t.waktu <= W1);
};
assert(covering.filter((n) => !adaJejak(n!)).join() === BIMA.nik, "hanya Bima tanpa jejak lain di Ruang Kerja Nusa");
const tapMasukMalam = new Set(gerbang.filter((g) => g.arah === "masuk" && g.waktu >= MALAM_MULAI && g.waktu <= MALAM_SELESAI).map((g) => g.nik));
const mawarTanpaTap = new Set(cctv.filter((c) => c.lok === L.MAWAR && c.waktu >= MALAM_MULAI && c.waktu <= MALAM_SELESAI && c.nik && penghuniNik.has(c.nik) && !tapMasukMalam.has(c.nik)).map((c) => c.nik));
assert(mawarTanpaTap.size === 1 && mawarTanpaTap.has(BIMA.nik), "hanya Bima terekam Jl. Mawar tanpa tap gerbang");

// ─────────────────────────── tulis berkas ───────────────────────────

mkdirSync(OUT_DIR, { recursive: true });
const HEADER = "-- Dihasilkan oleh scripts/seed/ch05.ts (npm run content:seed:ch05). Jangan diedit manual.";
const urut = <T extends { waktu: number }>(xs: T[]): T[] => xs.sort((a, b) => a.waktu - b.waktu);
wifi.sort((a, b) => a.mulai - b.mulai || a.hp.localeCompare(b.hp));
urut(cctv);
urut(trx);
urut(ojek);
urut(gerbang);
const pendudukOut = shuffle(penduduk.slice());
const files: [string, string][] = [
  ["01_laporan_kejadian.sql", insertSql("laporan_kejadian", ["id", "tanggal", "distrik", "lokasi", "jenis", "keterangan"],
    laporan.map((l, i) => [i + 1, l.tanggal, l.distrik, l.lokasi, l.jenis, l.keterangan]), HEADER)],
  ["02_penduduk.sql", insertSql("penduduk", ["nik", "nama", "jenis_kelamin", "tanggal_lahir", "pekerjaan", "alamat", "kelurahan", "no_kk", "nomor_hp"],
    pendudukOut.map((w) => [w.nik, w.nama, w.jk, w.lahir, w.pekerjaan, w.alamat, w.kelurahan, w.noKk, w.hp]), HEADER)],
  ["03_penghuni_kos.sql", insertSql("penghuni_kos", ["nomor_kamar", "nik", "tanggal_masuk", "sewa_bulanan", "tunggakan"],
    penghuni.slice().sort((a, b) => a.kamar.localeCompare(b.kamar)).map((p) => [p.kamar, p.w.nik, p.masuk, p.sewa, p.tunggakan]), HEADER)],
  ["04_keterangan_saksi.sql", insertSql("keterangan_saksi", ["id", "nik", "peran", "urusan_malam_itu", "keterangan"],
    keterangan.map((k, i) => [i + 1, k.nik, k.peran, k.urusan, k.ket]), HEADER)],
  ["05_akses_gerbang_kos.sql", insertSql("akses_gerbang_kos", ["id", "waktu", "nik", "arah"],
    gerbang.map((g, i) => [i + 1, fmt(g.waktu), g.nik, g.arah]), HEADER)],
  ["06_login_wifi.sql", insertSql("login_wifi", ["id", "nomor_hp", "lokasi", "waktu_mulai", "waktu_selesai"],
    wifi.map((s, i) => [i + 1, s.hp, s.lok, fmt(s.mulai), fmt(s.selesai)]), HEADER)],
  ["07_order_ojekkita.sql", insertSql("order_ojekkita", ["id", "waktu_pesan", "nomor_hp_pemesan", "titik_jemput", "titik_tujuan", "status"],
    ojek.map((o, i) => [i + 1, fmt(o.waktu), o.hp, o.jemput, o.tujuan, o.status]), HEADER)],
  ["08_cctv_wiyatapura.sql", insertSql("cctv_wiyatapura", ["id", "waktu", "lokasi", "nik_terlihat"],
    cctv.map((c, i) => [i + 1, fmt(c.waktu), c.lok, c.nik]), HEADER)],
  ["09_transaksi_dompetria.sql", insertSql("transaksi_dompetria", ["id", "waktu", "nomor_hp", "merchant", "lokasi", "jumlah"],
    trx.map((t, i) => [i + 1, fmt(t.waktu), t.hp, t.merchant, t.lok, t.jumlah]), HEADER)],
];
for (const [name, sql] of files) writeFileSync(path.join(OUT_DIR, name), sql);

console.log("seed ch05 — selesai:");
console.log(`  penduduk             ${penduduk.length}`);
console.log(`  penghuni_kos         ${penghuni.length}`);
console.log(`  keterangan_saksi     ${keterangan.length}`);
console.log(`  akses_gerbang_kos    ${gerbang.length}`);
console.log(`  login_wifi           ${wifi.length}`);
console.log(`  order_ojekkita       ${ojek.length}`);
console.log(`  cctv_wiyatapura      ${cctv.length}`);
console.log(`  transaksi_dompetria  ${trx.length}`);
console.log(`  Joko  nik ${JOKO.nik}  hp ${JOKO.hp}`);
console.log(`  Bima  nik ${BIMA.nik}  hp ${BIMA.hp}`);
