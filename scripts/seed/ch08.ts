#!/usr/bin/env -S npx tsx
/**
 * Generator data seed Bab 8 — "Sang Dalang".
 *
 * Deterministik: PRNG mulberry32 dengan seed tetap, jadi menjalankan ulang
 * script ini menghasilkan berkas SQL yang byte-per-byte sama. Hasilnya
 * ditulis ke content/chapters/08-sang-dalang/seed/*.sql dan DI-COMMIT.
 *
 * Pemakaian: `npm run content:seed:ch08` lalu `npm run content:build`.
 *
 * Malam kejadian: Minggu 26 Juli 2026. Haryo Wicaksono (saksi Bab 4) ditemukan
 * tewas di rumah aman DID di Wiralaga Tengah; perkiraan 22.00-23.30 WIB.
 * Struktur jaringan (data tertanam):
 * - N-A (Heru Gunadi, informan Bu Laras) menyentuh pelaku ketujuh bab, tapi
 *   setiap kabar dari pelaku ia teruskan ke hotline DID.
 * - N-B 085300417726 (terdaftar atas KTP Yuni Ramadhan, korban data bocor Bab 7)
 *   memberi "perintah" ke pelaku Bab 1-4 1-3 hari sebelum kejadian dan
 *   menerima "lapor" <= 2 jam sesudahnya, lalu meneruskannya ke R1 -> X.
 *   Ponselnya (IMEI-B) pernah memuat SIM atas NIK Satria Pranadipa (Perantara 1).
 * - Bab 5-7 memakai nomor sekali pakai C5, C6, C7 (dan C8 pada malam 26 Juli),
 *   semuanya di ponsel yang sama (IMEI-C). Kabarnya diteruskan R2 -> R3 -> X.
 *   Nomor pribadi Rizal Hadinata (Perantara 2) selalu berada di BTS yang sama
 *   +-4 menit dengan setiap panggilan keluar ponsel itu.
 * - X tidak pernah menelepon siapa pun. Terdaftar atas PT Cahaya Arunika Sentosa,
 *   yang lewat rantai kepemilikan mayoritas bermuara ke Anjani Rukmasari. Tiga
 *   cangkang lain (CV Tirta Arunika, PT Lintas Baruna Logistik, PT Sekejap Dana
 *   Niaga) juga bermuara ke Anjani lewat jalur berbeda.
 * - Pengecoh: Heru (informan), Gilang (SIM dikloning: nomornya aktif di dua
 *   distrik dalam 3 menit), Wagino Prasetyo (direktur di atas kertas, tanpa saham).
 *
 * Semua nama, NIK, nomor, IMEI, BTS, dan perusahaan FIKTIF. Semua tokoh dewasa.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const OUT_DIR = path.resolve(import.meta.dirname, "..", "..", "content", "chapters", "08-sang-dalang", "seed");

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

const rand = mulberry32(20260727);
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

/** Waktu dalam DETIK sejak 2026-07-01 00:00 WIB (negatif untuk sebelum Juli). */
const MENIT = 60;
const HARI = 86400;
const BASE_MS = Date.UTC(2026, 6, 1);
const fmt = (t: number): string => new Date(BASE_MS + t * 1000).toISOString().slice(0, 19).replace("T", " ");
/** 'YYYY-MM-DD HH:MM[:SS]' -> detik. */
const w = (s: string): number => (Date.parse(`${s.replace(" ", "T")}${s.length === 16 ? ":00" : ""}Z`) - BASE_MS) / 1000;
const MULAI_LOG = w("2026-05-01 00:00");
const AKHIR_LOG = w("2026-07-27 09:00");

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

// ─────────────────────────── wilayah & BTS ───────────────────────────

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
const JALAN_BTS = ["Jl. Merdeka", "Jl. Cendana", "Jl. Mawar", "Jl. Pahlawan", "Jl. Kenanga", "Jl. Melati", "Jl. Raya", "Jl. Pasar", "Jl. Stasiun"];

interface Bts { id: string; nama: string; distrik: string; kelurahan: string }
const bts: Bts[] = [];
{
  let n = 1;
  for (const [distrik, kels] of Object.entries(DISTRIK)) {
    const jumlah = distrik === "Wiralaga Tengah" ? 8 : 6 + (n % 2);
    for (let i = 0; i < jumlah && bts.length < 60; i++) {
      const kel = kels[i % kels.length]!;
      const jalan = distrik === "Wiralaga Tengah" && i === 0 ? "Jl. Cendana" : JALAN_BTS[(n + i) % JALAN_BTS.length]!;
      bts.push({ id: `BTS-${pad(n, 3)}`, nama: `${kel} - ${jalan}`, distrik, kelurahan: kel });
      n++;
    }
  }
}
const btsDi = (distrik: string): Bts[] => bts.filter((b) => b.distrik === distrik);
const BTS_CENDANA = bts.find((b) => b.distrik === "Wiralaga Tengah" && b.nama.includes("Cendana"))!;
const btsKel = (kel: string): Bts => bts.find((b) => b.kelurahan === kel) ?? pick(btsDi(distrikOf(kel)));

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
const usedImei = new Set<string>();
function newImei(): string {
  let imei = "";
  do imei = `35${pad(randInt(0, 9999999), 7)}${pad(randInt(0, 999999), 6)}`;
  while (usedImei.has(imei));
  usedImei.add(imei);
  return imei;
}

interface Warga { nik: string; nama: string; jk: "L" | "P"; lahir: string; pekerjaan: string; alamat: string; kelurahan: string; noKk: string; hp: string | null }
function newWarga(nama: string, jk: "L" | "P", lahir: string, pekerjaan: string, alamat: string, kel: string, hp: string | null = newHp()): Warga {
  return { nik: newNik(kel, lahir, jk), nama, jk, lahir, pekerjaan, alamat, kelurahan: kel, noKk: newKk(kel), hp };
}
/** Warga dari bab sebelumnya: NIK dan data sama persis dengan seed bab itu. */
function wargaLama(nik: string, nama: string, jk: "L" | "P", lahir: string, pekerjaan: string, alamat: string, kel: string, kk: string | null, hp: string | null): Warga {
  usedNik.add(nik);
  const noKk = kk ?? newKk(kel);
  usedKk.add(noKk);
  if (hp) usedHp.add(hp);
  return { nik, nama, jk, lahir, pekerjaan, alamat, kelurahan: kel, noKk, hp };
}

// ─────────────────────────── tokoh ───────────────────────────

const ANJANI = wargaLama("9971085208781437", "Anjani Rukmasari", "P", "1978-08-12", "Pemilik galeri seni", "Jl. Sekar Arum No. 1", "Sekar Melati", "9971082612252832", "081377136026");
const SATRIA = wargaLama("9971080702839947", "Satria Pranadipa", "L", "1983-02-07", "Konsultan acara", "Jl. Sekar Arum No. 3", "Sekar Melati", "9971082211203139", null);
const RIZAL = newWarga("Rizal Hadinata", "L", "1980-11-04", "Konsultan keamanan", "Jl. Pahlawan No. 18", "Balai Kota");
const HERU = newWarga("Heru Gunadi", "L", "1969-06-21", "Makelar", "Jl. Benteng No. 5", "Benteng");
const WAGINO = newWarga("Wagino Prasetyo", "L", "1965-03-09", "Sopir galeri", "Gg. Damai No. 11", "Taman Sari");
const GILANG = newWarga("Gilang Pradana", "L", "1995-09-17", "Analis data DID", "Jl. Kenanga No. 27", "Sekar Melati");
const LARAS = newWarga("Laras Wibisono", "P", "1974-04-02", "Kepala Unit DID", "Jl. Merdeka No. 40", "Alun-Alun");
const HARYO = wargaLama("9971041905775566", "Haryo Wicaksono", "L", "1977-05-19", "Wiraswasta", "Jl. Kembang Raya No. 7", "Kembang Jaya", "9971042003217319", "085201550228");
const YUNI = wargaLama("9971015608001475", "Yuni Ramadhan", "P", "2000-08-16", "Pegawai negeri", "Jl. Niaga Raya No. 19", "Gerbang Timur", "9971010212101954", "085323682447");
const GUNAWAN = wargaLama("9971052703721693", "Gunawan Sasongko", "L", "1972-03-27", "Pemilik rumah makan", "Jl. Niaga Raya No. 101", "Niagaraya", "9971052503259860", "089653730319");
// Pelaku Bab 1-7.
const BUDI = wargaLama("9971020502900002", "Budi Santosa", "L", "1990-02-05", "Staf Gudang Galeri", "Jl. Randu No. 17", "Bukit Randu", null, null);
const RANGGA = wargaLama("9971021703917880", "Rangga Pramudya", "L", "1991-03-17", "Sopir lepas", "Jl. Bakau Indah No. 21", "Dermaga", null, null);
BUDI.hp = newHp();
RANGGA.hp = newHp();
const FERDIAN = wargaLama("9971030902025157", "Ferdian Arsyad", "L", "2002-02-09", "Mahasiswa", "Jl. Seruni No. 12", "Candra Asri", "9971031612228208", "085285194475");
const BIMA = wargaLama("9971020304983763", "Bima Arkananta", "L", "1998-04-03", "Mahasiswa pascasarjana", "Jl. Kenari No. 40", "Dermaga", "9971020101131901", "087850626955");
const ARDIAN = wargaLama("9971020209885915", "Ardian Saputro", "L", "1988-09-02", "Agen forwarder", "Jl. Teluk No. 8", "Dermaga", "9971022004193167", "082238076986");
const REZA = wargaLama("9971052310915853", "Reza Adiwangsa", "L", "1991-10-23", "Admin sistem", "Jl. Saudagar No. 44", "Bukit Niaga", "9971050403227756", "081238512459");
// KTP curian Kos Mawar (Bab 5) untuk nomor sekali pakai.
const KOS = [
  wargaLama("9971061312011864", "Markus Mahendra", "L", "2001-12-13", "Pengemudi ojek online", "Jl. Nangka No. 86", "Wiyatapura", "9971060606110513", "088143626891"),
  wargaLama("9971064210937525", "Nanda Tarigan", "P", "1993-10-02", "Desainer grafis", "Jl. Simpang Tiga No. 40", "Simpang Wiyata", "9971061603207116", "085274047029"),
  wargaLama("9971062005974576", "Rendra Wibowo", "L", "1997-05-20", "Pedagang", "Jl. Nangka No. 107", "Wiyata Asri", "9971060812232246", "085352812082"),
  wargaLama("9971040801019078", "Dedi Seran", "L", "2001-01-08", "Pegawai bank", "Jl. Seruni No. 23", "Kembangsari", "9971041801135328", "082210930589"),
];
// Nama pasaran yang mirip Perantara 1.
const PRADIPTA = [
  newWarga("Satria Pradipta", "L", "1986-01-25", "Pegawai bank", "Jl. Mahoni No. 9", "Candrawati"),
  newWarga("Satria Pradipta", "L", "1993-07-14", "Montir", "Jl. Pasar No. 3", "Pasar Niaga"),
  newWarga("Satria Pradipta", "L", "2001-11-30", "Mahasiswa", "Jl. Melati No. 61", "Kota Lama"),
];

const PELAKU = [BUDI, RANGGA, FERDIAN, HARYO, BIMA, ARDIAN, REZA];
const TERTANAM = [ANJANI, SATRIA, RIZAL, HERU, WAGINO, GILANG, LARAS, YUNI, GUNAWAN, ...PELAKU, ...KOS, ...PRADIPTA];
const PLANTED_NAMES = new Set(TERTANAM.map((x) => x.nama.toLowerCase()));

const penduduk: Warga[] = [...TERTANAM];
while (penduduk.length < 6000) {
  const kel = pick(SEMUA_KEL);
  const jk: "L" | "P" = rand() < 0.5 ? "L" : "P";
  const nama = `${jk === "L" ? pick(NAMA_L) : pick(NAMA_P)} ${pick(NAMA_BELAKANG)}`;
  if (PLANTED_NAMES.has(nama.toLowerCase())) continue;
  const lahir = `${randInt(1955, 2005)}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))}`;
  const x = newWarga(nama, jk, lahir, pick(PEKERJAAN), `${pick(JALAN)} No. ${randInt(1, 160)}`, kel);
  if (rand() < 0.07) x.hp = null;
  penduduk.push(x);
}
const tertanamNik = new Set(TERTANAM.map((x) => x.nik));
const umum = penduduk.filter((x) => !tertanamNik.has(x.nik));

// ─────────────────────────── perusahaan & kepemilikan ───────────────────────────

interface Perusahaan { id: string; nama: string; jenis: string; direktur: string | null; alamat: string; berdiri: string }
interface Milik { pid: string; tipe: "orang" | "perusahaan"; pemilik: string; persen: number }
const perusahaan: Perusahaan[] = [];
const milik: Milik[] = [];
let nPr = 1;
function addPr(nama: string, jenis: string, direktur: Warga | null, kel: string, berdiri: string): Perusahaan {
  const p = { id: `PR-${pad(nPr++, 3)}`, nama, jenis, direktur: direktur?.nik ?? null, alamat: `${pick(JALAN)} No. ${randInt(1, 200)}, ${kel}`, berdiri };
  perusahaan.push(p);
  return p;
}
const own = (p: Perusahaan, pemilik: Warga | Perusahaan, persen: number): void => {
  milik.push("nik" in pemilik ? { pid: p.id, tipe: "orang", pemilik: pemilik.nik, persen } : { pid: p.id, tipe: "perusahaan", pemilik: pemilik.id, persen });
};
const DID = addPr("Divisi Investigasi Data (Hotline)", "Instansi", null, "Alun-Alun", "2019-03-01");
const randomOrang = (): Warga => pick(umum);

// Rantai tertanam.
const PR_X = addPr("PT Cahaya Arunika Sentosa", "PT", WAGINO, "Taman Sari", "2024-02-14");
const PILAR = addPr("PT Pilar Tujuh Samudra", "PT", randomOrang(), "Balai Kota", "2021-05-03");
const ANGGREK = addPr("PT Anggrek Delapan", "PT", randomOrang(), "Sekar Arum", "2019-08-08");
const CV_TIRTA = addPr("CV Tirta Arunika", "CV", randomOrang(), "Kembang Jaya", "2026-06-29");
const KENCANA = addPr("PT Kencana Wiyata Mandiri", "PT", randomOrang(), "Alun-Alun", "2020-01-20");
const LBL = addPr("PT Lintas Baruna Logistik", "PT", randomOrang(), "Dermaga", "2025-03-11");
const SAMUDRA8 = addPr("PT Samudra Delapan Investama", "PT", randomOrang(), "Pasar Tengah", "2022-10-02");
const SDN = addPr("PT Sekejap Dana Niaga", "PT", randomOrang(), "Pasar Niaga", "2025-10-20");
const NUSA = addPr("PT Nusa Kencana Holding", "PT", randomOrang(), "Balai Kota", "2018-04-17");
const CV_MITRA = addPr("CV Mitra Arunika", "CV", randomOrang(), "Taman Sari", "2023-03-03");
const CV_SINAR = addPr("CV Sinar Arunika", "CV", randomOrang(), "Taman Sari", "2023-03-04");
own(PR_X, PILAR, 70); own(PR_X, SATRIA, 30);
own(PILAR, ANGGREK, 60); own(PILAR, CV_MITRA, 40);
own(ANGGREK, ANJANI, 80); own(ANGGREK, RIZAL, 20);
own(CV_TIRTA, KENCANA, 85); own(CV_TIRTA, SATRIA, 15);
own(KENCANA, ANJANI, 52); own(KENCANA, randomOrang(), 48);
own(LBL, SAMUDRA8, 65); own(LBL, randomOrang(), 35);
own(SAMUDRA8, ANGGREK, 51); own(SAMUDRA8, CV_SINAR, 49);
own(SDN, NUSA, 60); own(SDN, randomOrang(), 40);
own(NUSA, ANJANI, 70); own(NUSA, RIZAL, 30);
// Kepemilikan silang 10% (jebakan rekursi tanpa filter mayoritas / batas level).
own(CV_MITRA, CV_SINAR, 10); own(CV_MITRA, randomOrang(), 90);
own(CV_SINAR, CV_MITRA, 10); own(CV_SINAR, randomOrang(), 90);
// Galeri Anjani, sah.
const GALERI = addPr("CV Galeri Sekar Arum", "CV", ANJANI, "Sekar Arum", "2006-05-12");
own(GALERI, ANJANI, 100);
// Perusahaan lain: dua lapis, pemilik acak.
{
  const KATA_A = ["Bina", "Cipta", "Karya", "Mitra", "Sinar", "Tunas", "Mega", "Prima", "Jaya", "Surya", "Bumi", "Graha", "Indah", "Sentosa", "Makmur"];
  const KATA_B = ["Abadi", "Lestari", "Sejahtera", "Mandiri", "Perkasa", "Utama", "Nusantara", "Wiralaga", "Gemilang", "Sukses", "Bersama", "Raya"];
  const BIDANG = ["Logistik", "Niaga", "Konstruksi", "Pangan", "Teknik", "Media", "Properti", "Kreasi", "Medika", "Energi"];
  const used = new Set(perusahaan.map((p) => p.nama));
  const induk: Perusahaan[] = [];
  while (perusahaan.length < 300) {
    const jenis = rand() < 0.65 ? "PT" : "CV";
    const nama = `${jenis} ${pick(KATA_A)} ${pick(KATA_B)} ${pick(BIDANG)}`;
    if (used.has(nama)) continue;
    used.add(nama);
    const p = addPr(nama, jenis, randomOrang(), pick(SEMUA_KEL), `${randInt(2005, 2025)}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))}`);
    let sisa = 100;
    const n = randInt(1, 4);
    for (let i = 0; i < n && sisa > 0; i++) {
      const persen = i === n - 1 ? sisa : Math.min(sisa, randInt(5, 70));
      sisa -= persen;
      if (induk.length > 5 && rand() < 0.3) own(p, pick(induk), persen);
      else own(p, randomOrang(), persen);
    }
    if (sisa > 0) own(p, randomOrang(), sisa);
    if (rand() < 0.25) induk.push(p);
  }
}
const prById = new Map(perusahaan.map((p) => [p.id, p]));

// ─────────────────────────── nomor & ponsel ───────────────────────────

interface Sim { nomor: string; nik: string | null; pid: string | null; aktif: string }
interface Pasang { imei: string; nomor: string; waktu: number }
const sims: Sim[] = [];
const pasang: Pasang[] = [];
for (const x of penduduk) {
  if (!x.hp) continue;
  const awal = w("2019-01-01 08:00") + randInt(0, 2600) * HARI + randInt(0, 40000);
  sims.push({ nomor: x.hp, nik: x.nik, pid: null, aktif: fmt(awal).slice(0, 10) });
  pasang.push({ imei: newImei(), nomor: x.hp, waktu: awal });
  if (rand() < 0.25) pasang.push({ imei: newImei(), nomor: x.hp, waktu: Math.min(awal + randInt(200, 900) * HARI, w("2026-07-01 10:00")) });
}
const simBaru = (nik: string | null, pid: string | null, aktif: string, nomor = newHp()): string => {
  sims.push({ nomor, nik, pid, aktif });
  return nomor;
};
const NB = "085300417726";
usedHp.add(NB);
simBaru(YUNI.nik, null, "2026-01-08", NB);
const SATRIA_LAMA = simBaru(SATRIA.nik, null, "2025-09-02");
const IMEI_B = newImei();
pasang.push({ imei: IMEI_B, nomor: SATRIA_LAMA, waktu: w("2025-09-02 10:14:33") }, { imei: IMEI_B, nomor: NB, waktu: w("2026-01-08 19:02:10") });
const C = [
  simBaru(KOS[0]!.nik, null, "2026-07-05"),
  simBaru(KOS[1]!.nik, null, "2026-07-12"),
  simBaru(KOS[2]!.nik, null, "2026-07-15"),
  simBaru(KOS[3]!.nik, null, "2026-07-24"),
];
const [C5, C6, C7, C8] = C as [string, string, string, string];
const IMEI_C = newImei();
pasang.push(
  { imei: IMEI_C, nomor: C5, waktu: w("2026-07-05 20:11:04") }, { imei: IMEI_C, nomor: C6, waktu: w("2026-07-12 21:40:52") },
  { imei: IMEI_C, nomor: C7, waktu: w("2026-07-15 19:25:30") }, { imei: IMEI_C, nomor: C8, waktu: w("2026-07-24 20:03:17") },
);
const relayKtp = shuffle(umum.slice()).slice(0, 3);
const R1 = simBaru(relayKtp[0]!.nik, null, "2026-02-11");
const R2 = simBaru(relayKtp[1]!.nik, null, "2026-07-04");
const R3 = simBaru(relayKtp[2]!.nik, null, "2026-07-04");
const X = simBaru(null, PR_X.id, "2024-03-01");
const HOTLINE = simBaru(null, DID.id, "2019-03-01");
for (const nomor of [R1, R2, R3, X, HOTLINE]) pasang.push({ imei: newImei(), nomor, waktu: w("2026-01-01 09:00") + randInt(0, 150) * HARI });
// Kloning SIM Gilang pada 24 Juli.
const IMEI_KLON = newImei();
pasang.push({ imei: IMEI_KLON, nomor: GILANG.hp!, waktu: w("2026-07-24 23:14:05") });
const JARINGAN = new Set([NB, C5, C6, C7, C8, R1, R2, R3, X]);

// ─────────────────────────── log telepon ───────────────────────────

interface Call { waktu: number; asal: string; tujuan: string; durasi: number; bts: string; tanam: boolean }
const calls: Call[] = [];
const hpWarga = new Map<string, Warga>();
for (const x of penduduk) if (x.hp) hpWarga.set(x.hp, x);
const rumah = new Map<string, Bts>();
const kantor = new Map<string, Bts | null>();
for (const x of penduduk) {
  if (!x.hp) continue;
  rumah.set(x.hp, btsKel(x.kelurahan));
  kantor.set(x.hp, rand() < 0.45 ? pick(bts) : null);
}
kantor.set(GILANG.hp!, BTS_CENDANA);
kantor.set(LARAS.hp!, BTS_CENDANA);
const tanam = (waktu: string, asal: string, tujuan: string, durasi: number, b: Bts): void => {
  calls.push({ waktu: w(waktu), asal, tujuan, durasi, bts: b.id, tanam: true });
};
const btsRumah = (hp: string): Bts => rumah.get(hp) ?? pick(bts);

/** Pelaku: tanggal kejadian dan penangkapan; panggilan pelaku hanya sebelum ditangkap. */
interface Kasus { bab: number; judul: string; distrik: string; pelaku: Warga; kejadian: string; ditangkap: string; cangkang: string | null; rugi: number | null }
const KASUS: Kasus[] = [
  { bab: 1, judul: "Raibnya Batik Tulis Sang Maestro", distrik: "Kota Lama", pelaku: BUDI, kejadian: "2026-06-13 21:10", ditangkap: "2026-06-14 15:00", cangkang: null, rugi: 950_000_000 },
  { bab: 2, judul: "Kurir Hantu di Gerbang Tol", distrik: "Gerbang Timur", pelaku: RANGGA, kejadian: "2026-07-09 21:30", ditangkap: "2026-07-10 14:00", cangkang: null, rugi: 3_600_000_000 },
  { bab: 3, judul: "Sambal Juara yang Dicuri", distrik: "Candrawati", pelaku: FERDIAN, kejadian: "2026-07-17 20:45", ditangkap: "2026-07-18 16:00", cangkang: null, rugi: 15_000_000 },
  { bab: 4, judul: "Bantuan Banjir yang Tak Pernah Sampai", distrik: "Kembangsari", pelaku: HARYO, kejadian: "2026-07-03 10:20", ditangkap: "2026-07-20 15:00", cangkang: "CV Tirta Arunika", rugi: 1_460_000_000 },
  { bab: 5, judul: "Alibi Palsu di Kos Mawar", distrik: "Wiyatapura", pelaku: BIMA, kejadian: "2026-07-20 22:40", ditangkap: "2026-07-21 16:00", cangkang: null, rugi: null },
  { bab: 6, judul: "Selisih Satu Jam di Pelabuhan", distrik: "Pesisir Baruna", pelaku: ARDIAN, kejadian: "2026-07-21 21:45", ditangkap: "2026-07-22 15:00", cangkang: "PT Lintas Baruna Logistik", rugi: 6_400_000_000 },
  { bab: 7, judul: "Rekening Bayangan Pinjol Gelap", distrik: "Niagaraya", pelaku: REZA, kejadian: "2026-07-21 21:40", ditangkap: "2026-07-23 17:00", cangkang: "PT Sekejap Dana Niaga", rugi: 1_681_100_000 },
];
const ditangkap = new Map(KASUS.map((k) => [k.pelaku.hp!, w(k.ditangkap)]));
const kasusByHp = new Map(KASUS.map((k) => [k.pelaku.hp!, k]));

// N-B: perintah & lapor Bab 1-4, diteruskan N-B -> R1 -> X.
const bR1 = btsKel("Balai Kota");
const bNB = (k: string): Bts => btsKel(k);
tanam("2026-06-11 19:40:12", NB, BUDI.hp!, 95, bNB("Taman Sari"));
tanam("2026-06-13 22:15:40", BUDI.hp!, NB, 41, btsKel("Bukit Randu"));
tanam("2026-06-13 22:21:05", NB, R1, 63, bNB("Taman Sari"));
tanam("2026-06-13 22:26:30", R1, X, 120, bR1);
tanam("2026-07-07 20:05:18", NB, RANGGA.hp!, 132, bNB("Sekar Melati"));
tanam("2026-07-09 23:05:02", RANGGA.hp!, NB, 38, btsKel("Rawa Indah"));
tanam("2026-07-09 23:12:44", NB, R1, 57, bNB("Sekar Melati"));
tanam("2026-07-09 23:17:20", R1, X, 98, bR1);
tanam("2026-07-14 16:20:00", NB, GUNAWAN.hp!, 268, bNB("Taman Sari"));
tanam("2026-07-15 21:30:00", NB, FERDIAN.hp!, 37, bNB("Taman Sari"));
tanam("2026-07-15 21:48:00", FERDIAN.hp!, NB, 402, btsKel("Candra Asri"));
tanam("2026-07-17 22:05:00", FERDIAN.hp!, NB, 52, btsKel("Candrawati"));
tanam("2026-07-17 22:09:31", NB, R1, 70, bNB("Taman Sari"));
tanam("2026-07-17 22:13:58", R1, X, 105, bR1);
tanam("2026-07-02 09:30:25", NB, HARYO.hp!, 186, bNB("Sekar Arum"));
tanam("2026-07-03 11:40:08", HARYO.hp!, NB, 44, btsKel("Kembang Jaya"));
tanam("2026-07-03 11:46:12", NB, R1, 61, bNB("Sekar Arum"));
tanam("2026-07-03 11:52:40", R1, X, 133, bR1);

// IMEI-C: nomor sekali pakai Bab 5-7 + malam 26 Juli. Rizal selalu di dekatnya.
const bR2 = btsKel("Pasar Tengah");
const bR3 = btsKel("Alun-Alun");
const RZ = RIZAL.hp!;
/** Panggilan keluar ponsel IMEI-C, dan panggilan Rizal di BTS yang sama +-4 menit. */
function burner(waktu: string, asal: string, tujuan: string, durasi: number, b: Bts, geserRizal: number): void {
  tanam(waktu, asal, tujuan, durasi, b);
  const t = w(waktu) + geserRizal;
  calls.push({ waktu: t, asal: RZ, tujuan: pick([LARAS.hp!, ...umum.slice(0, 40).map((x) => x.hp).filter((h): h is string => !!h)].slice(1)), durasi: randInt(30, 240), bts: b.id, tanam: true });
}
burner("2026-07-18 20:10:44", C5, R2, 210, btsKel("Pasar Tengah"), 95);
burner("2026-07-19 21:05:13", C5, BIMA.hp!, 88, btsKel("Wiyatapura"), -130);
burner("2026-07-20 23:50:02", C5, BIMA.hp!, 25, btsKel("Simpang Wiyata"), 160);
tanam("2026-07-20 23:53:30", BIMA.hp!, C5, 33, btsKel("Dermaga"));
burner("2026-07-20 23:58:51", C5, R2, 47, btsKel("Simpang Wiyata"), -200);
tanam("2026-07-21 00:03:40", R2, R3, 52, bR2);
tanam("2026-07-21 00:09:15", R3, X, 140, bR3);
burner("2026-07-19 19:30:09", C6, R2, 175, btsKel("Tanjung Baruna"), 70);
burner("2026-07-20 21:15:37", C6, ARDIAN.hp!, 142, btsKel("Pesisir Baruna"), -95);
tanam("2026-07-21 23:10:20", ARDIAN.hp!, C6, 61, btsKel("Dermaga"));
burner("2026-07-21 23:16:05", C6, R2, 58, btsKel("Tanjung Baruna"), 180);
tanam("2026-07-21 23:21:48", R2, R3, 49, bR2);
tanam("2026-07-21 23:27:02", R3, X, 155, bR3);
burner("2026-07-20 12:40:33", C7, R2, 190, btsKel("Bukit Niaga"), -60);
burner("2026-07-21 13:20:18", C7, REZA.hp!, 77, btsKel("Niagaraya"), 120);
tanam("2026-07-21 22:50:41", REZA.hp!, C7, 39, btsKel("Bukit Niaga"));
burner("2026-07-21 22:55:10", C7, R2, 44, btsKel("Pasar Niaga"), -150);
tanam("2026-07-21 23:01:33", R2, R3, 46, bR2);
tanam("2026-07-21 23:06:57", R3, X, 128, bR3);
burner("2026-07-25 21:15:26", C8, R2, 230, btsKel("Balai Kota"), 100);
burner("2026-07-26 20:50:49", C8, R2, 96, btsKel("Pasar Tengah"), -80);
// Malam 26 Juli: Gilang asli di rumah (Sekar Melati), SIM kloningnya di dekat rumah aman.
tanam("2026-07-26 22:29:10", GILANG.hp!, LARAS.hp!, 75, btsKel("Sekar Melati"));
tanam("2026-07-26 22:31:40", GILANG.hp!, C8, 18, BTS_CENDANA);
calls.push({ waktu: w("2026-07-26 22:24:05"), asal: RZ, tujuan: pick(umum.filter((x) => x.hp)).hp!, durasi: 40, bts: BTS_CENDANA.id, tanam: true });
burner("2026-07-26 23:42:19", C8, R2, 35, BTS_CENDANA, -140);
tanam("2026-07-26 23:47:03", R2, R3, 41, bR2);
tanam("2026-07-26 23:52:36", R3, X, 117, bR3);

// Heru Gunadi (N-A): menghubungi ketujuh pelaku jauh sebelum kejadian; setiap telepon
// MASUK dari pelaku ia teruskan ke hotline DID dalam 2-8 menit.
for (const k of KASUS) {
  const hp = k.pelaku.hp!;
  const kej = w(k.kejadian);
  for (let i = 0; i < 2; i++) {
    const t = kej - randInt(5, 25) * HARI + randInt(9, 20) * 3600 + randInt(0, 3599);
    calls.push({ waktu: t, asal: HERU.hp!, tujuan: hp, durasi: randInt(60, 400), bts: btsRumah(HERU.hp!).id, tanam: true });
    const t2 = t + randInt(1, 3) * HARI + randInt(0, 3000);
    calls.push({ waktu: t2, asal: hp, tujuan: HERU.hp!, durasi: randInt(40, 300), bts: btsRumah(hp).id, tanam: true });
    calls.push({ waktu: t2 + randInt(120, 480), asal: HERU.hp!, tujuan: HOTLINE, durasi: randInt(60, 200), bts: btsRumah(HERU.hp!).id, tanam: true });
  }
}

// Panggilan warga biasa. Tiap warga punya lingkar kontak; pelaku punya lingkar terpisah.
{
  const punyaHp = penduduk.filter((x) => x.hp && !tertanamNik.has(x.nik));
  const kontak = new Map<string, string[]>();
  const pool = shuffle(punyaHp.map((x) => x.hp!));
  let k = 0;
  const ambilKontak = (n: number): string[] => Array.from({ length: n }, () => pool[k++ % pool.length]!);
  // Lingkar pelaku saling lepas (tidak ada warga yang mengenal >1 pelaku).
  for (const p of PELAKU) kontak.set(p.hp!, ambilKontak(8));
  for (const x of [ANJANI, RIZAL, HERU, WAGINO, GILANG, LARAS, YUNI, GUNAWAN, ...KOS, ...PRADIPTA]) if (x.hp) kontak.set(x.hp, ambilKontak(12));
  kontak.set(GILANG.hp!, [...kontak.get(GILANG.hp!)!, LARAS.hp!]);
  for (const x of punyaHp) if (!kontak.has(x.hp!)) kontak.set(x.hp!, Array.from({ length: randInt(6, 15) }, () => pick(punyaHp).hp!).filter((h) => h !== x.hp));
  const penelepon = [...kontak.keys()];
  const sudahPelakuSet = new Set(PELAKU.map((p) => p.hp!));
  const lingkarPelaku = new Set(PELAKU.flatMap((p) => kontak.get(p.hp!)!));
  while (calls.length < 80000) {
    const asal = pick(penelepon);
    const daftar = kontak.get(asal)!;
    if (daftar.length === 0) continue;
    let tujuan = pick(daftar);
    // Lingkar pelaku hanya menelepon pelakunya sendiri, bukan pelaku lain.
    if (sudahPelakuSet.has(tujuan) && !kontak.get(tujuan)!.includes(asal)) tujuan = pick(punyaHp).hp!;
    if (tujuan === asal) continue;
    if (lingkarPelaku.has(asal) && sudahPelakuSet.has(tujuan) === false && rand() < 0.1) continue;
    const t = MULAI_LOG + randInt(0, AKHIR_LOG - MULAI_LOG - 1);
    const jam = new Date(BASE_MS + t * 1000).getUTCHours();
    if (jam < 6 && rand() < 0.85) continue;
    const kk = kantor.get(asal);
    const b = kk && jam >= 8 && jam < 17 ? kk : btsRumah(asal);
    calls.push({ waktu: t, asal, tujuan, durasi: randInt(8, 900), bts: b.id, tanam: false });
  }
  // Pelaku juga menelepon lingkarnya sendiri (dan sebaliknya), cukup sering.
  for (const p of PELAKU) {
    for (let i = 0; i < 70; i++) {
      const lain = pick(kontak.get(p.hp!)!);
      const t = MULAI_LOG + randInt(0, AKHIR_LOG - MULAI_LOG - 1);
      if (rand() < 0.5) calls.push({ waktu: t, asal: p.hp!, tujuan: lain, durasi: randInt(10, 600), bts: btsRumah(p.hp!).id, tanam: false });
      else calls.push({ waktu: t, asal: lain, tujuan: p.hp!, durasi: randInt(10, 600), bts: btsRumah(lain).id, tanam: false });
    }
  }
}

// ─────────────────────────── pembersihan invarian ───────────────────────────

{
  const buang = new Set<Call>();
  for (const c of calls) {
    if (c.tanam) continue;
    // Pelaku tidak menelepon/ditelepon setelah ditangkap (log hanya sebelum penangkapan).
    for (const hp of [c.asal, c.tujuan]) {
      const tangkap = ditangkap.get(hp);
      if (tangkap !== undefined && c.waktu >= tangkap) buang.add(c);
      const k = kasusByHp.get(hp);
      // Tidak ada warga biasa yang menghubungi pelaku dalam 2 jam sesudah kejadian.
      if (k && c.waktu >= w(k.kejadian) && c.waktu <= w(k.kejadian) + 3 * 3600) buang.add(c);
    }
    if (JARINGAN.has(c.asal) || JARINGAN.has(c.tujuan) || c.asal === HOTLINE || c.tujuan === HOTLINE || c.asal === RZ || c.tujuan === RZ || c.asal === HERU.hp || c.tujuan === HERU.hp) buang.add(c);
    if (c.waktu >= AKHIR_LOG) buang.add(c);
  }
  for (let i = calls.length - 1; i >= 0; i--) if (buang.has(calls[i]!)) calls.splice(i, 1);
}
// Rizal juga menelepon lingkarnya dari rumah dan kantornya (Wiralaga Tengah), tanpa pola khusus.
for (let i = 0; i < 160; i++) {
  const t = MULAI_LOG + randInt(0, AKHIR_LOG - MULAI_LOG - 1);
  calls.push({ waktu: t, asal: RZ, tujuan: pick(umum.filter((x) => x.hp)).hp!, durasi: randInt(20, 500), bts: pick(btsDi("Wiralaga Tengah")).id, tanam: false });
}
// Heru: makelar, banyak menelepon warga.
for (let i = 0; i < 300; i++) {
  const t = MULAI_LOG + randInt(0, AKHIR_LOG - MULAI_LOG - 1);
  const lain = pick(umum.filter((x) => x.hp)).hp!;
  if (rand() < 0.5) calls.push({ waktu: t, asal: HERU.hp!, tujuan: lain, durasi: randInt(20, 500), bts: btsRumah(HERU.hp!).id, tanam: false });
  else calls.push({ waktu: t, asal: lain, tujuan: HERU.hp!, durasi: randInt(20, 500), bts: btsRumah(lain).id, tanam: false });
}
calls.sort((a, b) => a.waktu - b.waktu || a.asal.localeCompare(b.asal));
{
  // Waktu unik per nomor; panggilan beruntun < 5 menit dari nomor yang sama memakai BTS yang sama
  // (kecuali pasangan tertanam SIM kloning Gilang).
  const terakhir = new Map<string, Call>();
  const buang = new Set<Call>();
  for (const c of calls) {
    const prev = terakhir.get(c.asal);
    if (prev && c.waktu - prev.waktu < 5 * MENIT) {
      if (c.waktu === prev.waktu) c.waktu += 1;
      const klon = c.asal === GILANG.hp && c.tanam && prev.tanam;
      if (!klon && bts.find((b) => b.id === c.bts)!.distrik !== bts.find((b) => b.id === prev.bts)!.distrik) {
        if (c.tanam && prev.tanam) throw new Error("dua panggilan tertanam beda distrik < 5 menit");
        if (c.tanam) buang.add(prev);
        else c.bts = prev.bts;
      }
    }
    terakhir.set(c.asal, c);
  }
  // Heru: setelah telepon masuk dari pelaku, panggilan keluar 10 menit berikutnya hanya ke hotline.
  const masukPelaku = calls.filter((c) => c.tujuan === HERU.hp && kasusByHp.has(c.asal));
  for (const m of masukPelaku) {
    for (const c of calls) if (c.asal === HERU.hp && !c.tanam && c.waktu >= m.waktu && c.waktu <= m.waktu + 11 * MENIT) buang.add(c);
  }
  for (let i = calls.length - 1; i >= 0; i--) if (buang.has(calls[i]!)) calls.splice(i, 1);
}
calls.sort((a, b) => a.waktu - b.waktu || a.asal.localeCompare(b.asal));

// ─────────────────────────── arsip & laporan ───────────────────────────

const laporan = [
  { tanggal: "2026-07-27", distrik: "Wiralaga Tengah", lokasi: "Rumah aman DID, Jl. Cendana", jenis: "Kematian Tidak Wajar", keterangan: "Haryo Wicaksono, saksi pelaku yang bekerja sama dalam kasus dana banjir Kembangsari, ditemukan tewas di rumah aman DID pukul 06.30. Perkiraan forensik: meninggal antara pukul 22.00 dan 23.30 WIB, Minggu 26 Juli. Ia dijadwalkan bersaksi pagi ini. Alamat rumah aman hanya diketahui tim DID." },
  { tanggal: "2026-07-27", distrik: "Wiralaga Tengah", lokasi: "Divisi Investigasi Data", jenis: "Catatan Penyidik", keterangan: "Log operator menunjukkan nomor milik analis DID Gilang Pradana menelepon nomor tak dikenal pukul 22.31 dari BTS Jl. Cendana. Akses Gilang dibekukan sementara sampai pemeriksaan selesai." },
  { tanggal: "2026-07-27", distrik: "Wiralaga Tengah", lokasi: "Divisi Investigasi Data", jenis: "Catatan Penyidik", keterangan: "Data sitaan: log_telepon_besar dari tiga operator (Mei-Juli 2026; nomor pelaku hanya sampai ia ditangkap), kartu_sim, perangkat_sim (riwayat SIM per IMEI), daftar BTS, dan akta perusahaan beserta kepemilikannya. Arsip tujuh kasus sebelumnya ada di arsip_kasus." },
];

// ─────────────────────────── validasi ───────────────────────────

const assert = (cond: boolean, msg: string): void => {
  if (!cond) throw new Error(`seed ch08: ${msg}`);
};
for (const x of [ANJANI, SATRIA, RIZAL, HERU, WAGINO, GILANG]) assert(penduduk.filter((p) => p.nama === x.nama).length === 1, `nama ${x.nama} tidak unik`);
assert(penduduk.filter((p) => p.nama === "Satria Pradipta").length === 3, "tiga Satria Pradipta");
assert(!calls.some((c) => c.asal === X), "X tidak pernah menelepon");
{
  // Estafet <= 10 menit dari titik awal hanya mencapai R1, R2, R3, X.
  const byAsal = new Map<string, Call[]>();
  for (const c of calls) byAsal.set(c.asal, [...(byAsal.get(c.asal) ?? []), c]);
  const edges = new Map<string, Set<string>>();
  for (const a of calls) {
    for (const b of byAsal.get(a.tujuan) ?? []) {
      if (b.waktu >= a.waktu && b.waktu <= a.waktu + 600) {
        if (!edges.has(a.tujuan)) edges.set(a.tujuan, new Set());
        edges.get(a.tujuan)!.add(b.tujuan);
      }
    }
  }
  const capai = new Set<string>();
  let frontier = [NB, C5, C6, C7, C8];
  for (let lv = 0; lv < 6; lv++) {
    const next: string[] = [];
    for (const n of frontier) for (const m of edges.get(n) ?? []) if (!capai.has(m)) {
      capai.add(m);
      next.push(m);
    }
    frontier = next;
  }
  assert([...capai].sort().join() === [R1, R2, R3, X].sort().join(), `rantai estafet: ${[...capai].join(",")}`);
  assert([...(edges.get(HERU.hp!) ?? [])].length >= 1, "Heru meneruskan kabar");
}
{
  // Hanya nomor Gilang yang aktif di dua distrik berbeda dalam 3 menit.
  const btsDistrik = new Map(bts.map((b) => [b.id, b.distrik]));
  const byAsal = new Map<string, Call[]>();
  for (const c of calls) byAsal.set(c.asal, [...(byAsal.get(c.asal) ?? []), c]);
  const kembar = new Set<string>();
  for (const [nomor, list] of byAsal) {
    for (let i = 0; i < list.length; i++) for (let j = i + 1; j < list.length && list[j]!.waktu - list[i]!.waktu <= 180; j++) {
      if (btsDistrik.get(list[i]!.bts) !== btsDistrik.get(list[j]!.bts)) kembar.add(nomor);
    }
  }
  assert(kembar.size === 1 && kembar.has(GILANG.hp!), `nomor kembar: ${[...kembar].join(",")}`);
}

// ─────────────────────────── tulis berkas ───────────────────────────

mkdirSync(OUT_DIR, { recursive: true });
const HEADER = "-- Dihasilkan oleh scripts/seed/ch08.ts (npm run content:seed:ch08). Jangan diedit manual.";
pasang.sort((a, b) => a.waktu - b.waktu || a.imei.localeCompare(b.imei));
const pendudukOut = shuffle(penduduk.slice());
const simsOut = shuffle(sims.slice());
const milikOut = milik.map((m, i) => ({ ...m, id: i + 1 }));
const files: [string, string][] = [
  ["01_arsip_kasus.sql", insertSql("arsip_kasus", ["bab", "judul", "distrik", "nama_pelaku", "nik_pelaku", "nomor_hp_pelaku", "tanggal_kejadian", "tanggal_ditangkap", "cangkang_terkait", "nilai_kerugian"],
    KASUS.map((k) => [k.bab, k.judul, k.distrik, k.pelaku.nama, k.pelaku.nik, k.pelaku.hp, `${k.kejadian}:00`, `${k.ditangkap}:00`, k.cangkang, k.rugi]), HEADER)],
  ["02_laporan_kejadian.sql", insertSql("laporan_kejadian", ["id", "tanggal", "distrik", "lokasi", "jenis", "keterangan"],
    laporan.map((l, i) => [i + 1, l.tanggal, l.distrik, l.lokasi, l.jenis, l.keterangan]), HEADER)],
  ["03_penduduk.sql", insertSql("penduduk", ["nik", "nama", "jenis_kelamin", "tanggal_lahir", "pekerjaan", "alamat", "kelurahan", "no_kk", "nomor_hp"],
    pendudukOut.map((x) => [x.nik, x.nama, x.jk, x.lahir, x.pekerjaan, x.alamat, x.kelurahan, x.noKk, x.hp]), HEADER)],
  ["04_bts.sql", insertSql("bts", ["bts_id", "nama", "distrik", "kelurahan"], bts.map((b) => [b.id, b.nama, b.distrik, b.kelurahan]), HEADER)],
  ["05_perusahaan.sql", insertSql("perusahaan", ["id", "nama", "jenis", "nik_direktur", "alamat", "tanggal_berdiri"],
    perusahaan.map((p) => [p.id, p.nama, p.jenis, p.direktur, p.alamat, p.berdiri]), HEADER)],
  ["06_kepemilikan_perusahaan.sql", insertSql("kepemilikan_perusahaan", ["id", "perusahaan_id", "pemilik_tipe", "pemilik_id", "persen"],
    milikOut.map((m) => [m.id, m.pid, m.tipe, m.pemilik, m.persen]), HEADER)],
  ["07_kartu_sim.sql", insertSql("kartu_sim", ["nomor", "nik_terdaftar", "perusahaan_id", "operator_seluler", "tanggal_aktif"],
    simsOut.map((s) => [s.nomor, s.nik, s.pid, operatorOf(s.nomor), s.aktif]), HEADER)],
  ["08_perangkat_sim.sql", insertSql("perangkat_sim", ["id", "imei", "nomor", "waktu_pasang"],
    pasang.map((p, i) => [i + 1, p.imei, p.nomor, fmt(p.waktu)]), HEADER)],
  ["09_log_telepon_besar.sql", insertSql("log_telepon_besar", ["id", "waktu", "nomor_asal", "nomor_tujuan", "durasi_detik", "bts_id"],
    calls.map((c, i) => [i + 1, fmt(c.waktu), c.asal, c.tujuan, c.durasi, c.bts]), HEADER)],
];
for (const [name, sql] of files) writeFileSync(path.join(OUT_DIR, name), sql);

void prById;
console.log("seed ch08 — selesai:");
console.log(`  penduduk                ${penduduk.length}`);
console.log(`  bts                     ${bts.length}`);
console.log(`  perusahaan              ${perusahaan.length}`);
console.log(`  kepemilikan_perusahaan  ${milik.length}`);
console.log(`  kartu_sim               ${sims.length}`);
console.log(`  perangkat_sim           ${pasang.length}`);
console.log(`  log_telepon_besar       ${calls.length}`);
console.log(`  N-A ${HERU.hp} · N-B ${NB} · C ${C.join(",")} · R ${R1},${R2},${R3} · X ${X} · hotline ${HOTLINE}`);
console.log(`  IMEI-B ${IMEI_B} · IMEI-C ${IMEI_C} · Gilang ${GILANG.hp} · Rizal ${RZ} · Budi ${BUDI.hp} · Rangga ${RANGGA.hp}`);
console.log(`  PR-X ${PR_X.id} · CV Tirta ${CV_TIRTA.id} · LBL ${LBL.id} · SDN ${SDN.id}`);
