#!/usr/bin/env -S npx tsx
/**
 * Generator data seed Bab 12 — "Huruf R di Halaman Terakhir".
 *
 * Deterministik: PRNG mulberry32 dengan seed tetap, jadi menjalankan ulang
 * script ini menghasilkan berkas SQL yang byte-per-byte sama. Hasilnya
 * ditulis ke content/chapters/12-huruf-r-di-halaman-terakhir/seed/*.sql dan DI-COMMIT.
 *
 * Pemakaian: `npm run content:seed:ch12` lalu `npm run content:build`.
 *
 * Rantai bukti (data tertanam):
 * - Buku catatan Wisnu Adinegoro (salinan ketik): halaman terakhir berisi "Pak R. — perkara 88 — lunas".
 *   Nomor kontak Pak R. ditulis dalam berbagai format (0811-2207-5590, 0811 2207 5590, 0811.2207.5590,
 *   081122075590): lima catatan masuk (dua untuk perkara 41, tiga untuk perkara 88). Pengecoh: "Bu Rani"
 *   dengan nomor 0812 2207 5590.
 * - Formulir lelang Sekar Arum (Bab 9): ke-14 joki menulis nomor kontak yang sama, juga dalam berbagai format.
 * - Nomor itu kartu SIM korporat pascabayar atas nama PT Dirga Sakti Konstruksi (tanpa NIK).
 * - Kepemilikan DSK: PT Pandu Arta Niaga 60% + PT Sapta Wiralaga Holding 40%; PAN: Rasimin 90% + SWH 10%;
 *   SWH: Respati Danurwenda 70% + Widuri Kartikasari 30%. Efektif: Rasimin 54,0, Respati 32,2, Widuri 13,8.
 * - Pengunjung Anjani di rutan yang juga pengurus grup itu: Gregorius Haloho dan Rasimin (pengecoh:
 *   Hendra Kusumawijaya, pengurus perusahaan lain).
 * - Kelima pembayaran Pak R. ke rekening CV Adinegoro Mitra Hukum datang dari rekening PT Pandu Arta Niaga,
 *   1-2 hari setelah dicatat. Pengecoh: klien lain pernah membayar nominal yang sama di waktu lain.
 * - Uang yang lolos dari rekening yang kini dibekukan: Rp 5,05 miliar ke PT Dirga Sakti Konstruksi
 *   ("termin renovasi galeri"), bagian terbesar dari semua uang yang keluar dari rekening beku ke rekening aktif.
 * - Log perangkat: sejak 3 Feb 2025 kartu korporat itu terpasang di ponsel dual-SIM yang sama dengan nomor
 *   pribadi Respati. Ponsel lamanya (IMEI lama) dipakai Rasimin sejak 5 Feb 2025: satu IMEI, tapi tidak
 *   pernah bersamaan.
 *
 * Semua nama, NIK, nomor rekening, IMEI, dan nomor FIKTIF. Semua tokoh dewasa.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const OUT_DIR = path.resolve(import.meta.dirname, "..", "..", "content", "chapters", "12-huruf-r-di-halaman-terakhir", "seed");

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

const rand = mulberry32(20260928);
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
function assert(cond: unknown, msg: string): asserts cond {
  if (!cond) throw new Error(`ASSERT: ${msg}`);
}

/** Waktu dalam DETIK sejak 2026-01-01 00:00 WIB. */
const HARI = 86400;
const JAM = 3600;
const JUTA = 1_000_000;
const BASE_MS = Date.UTC(2026, 0, 1);
const fmt = (t: number): string => new Date(BASE_MS + t * 1000).toISOString().slice(0, 19).replace("T", " ");
const tgl = (t: number): string => fmt(t).slice(0, 10);
/** 'YYYY-MM-DD[ HH:MM[:SS]]' -> detik. */
const w = (s: string): number => {
  const full = s.length === 10 ? `${s}T00:00:00` : `${s.replace(" ", "T")}${s.length === 16 ? ":00" : ""}`;
  return (Date.parse(`${full}Z`) - BASE_MS) / 1000;
};
/** Tanggal acak (YYYY-MM-DD) di antara dua tanggal, inklusif. */
const tglAcak = (dari: string, sampai: string): string => tgl(w(dari) + randInt(0, Math.round((w(sampai) - w(dari)) / HARI)) * HARI);
const tambahHari = (t: string, n: number): string => tgl(w(t) + n * HARI);
/** Jam kerja acak pada tanggal t. */
const padaJam = (t: string, dari = 8, sampai = 17): number => w(t) + randInt(dari * JAM, sampai * JAM) + randInt(0, 59);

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
  "Tarigan", "Sembiring", "Mahendra", "Wardhana", "Utami", "Rahayu", "Handayani",
  "Anggraini", "Puspita", "Maharani", "Damanik", "Sinaga", "Tambunan", "Mandagi", "Lontoh", "Sulaiman",
  "Ismail", "Fauzi", "Ardiansyah", "Hermawan", "Kusuma", "Pramono", "Seran", "Rumbewas",
  "Prasetya", "Wirawan", "Pamungkas", "Laksono", "Dharma", "Hutapea",
];
const PEKERJAAN = [
  "Karyawan swasta", "Wiraswasta", "Pedagang", "Guru", "Mahasiswa", "Ibu rumah tangga", "Pegawai negeri",
  "Perawat", "Sopir lepas", "Montir", "Kurir paket", "Penjahit", "Pegawai bank", "Pensiunan",
  "Buruh pabrik", "Pemilik warung", "Dosen", "Pegawai toko", "Desainer grafis", "Notaris", "Dokter",
  "Programmer", "Arsitek", "Pilot", "Akuntan",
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
/** Nomor HP ditulis tangan: 4-4-4 dengan pemisah '-', ' ', '.', atau tanpa pemisah. */
function tulisHp(hp: string, gaya?: number): string {
  const g = gaya ?? randInt(0, 3);
  const sep = ["", "-", " ", "."][g]!;
  return `${hp.slice(0, 4)}${sep}${hp.slice(4, 8)}${sep}${hp.slice(8)}`;
}
const normalHp = (s: string): string => s.replace(/[-. ]/g, "");

interface Warga { nik: string; nama: string; jk: "L" | "P"; lahir: string; pekerjaan: string; alamat: string; kelurahan: string; noKk: string; hp: string | null }
function newWarga(nama: string, jk: "L" | "P", lahir: string, pekerjaan: string, alamat: string, kel: string, kk?: string): Warga {
  return { nik: newNik(kel, lahir, jk), nama, jk, lahir, pekerjaan, alamat, kelurahan: kel, noKk: kk ?? newKk(kel), hp: newHp() };
}
const umurPada2026 = (x: Warga): number => 2026 - Number(x.lahir.slice(0, 4));
const acakNama = (jk: "L" | "P"): string => `${jk === "L" ? pick(NAMA_L) : pick(NAMA_P)} ${pick(NAMA_BELAKANG)}`;
const acakLahir = (dari: number, sampai: number): string => `${randInt(dari, sampai)}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))}`;
function wargaLama(nik: string, nama: string, jk: "L" | "P", lahir: string, pekerjaan: string, alamat: string, kel: string, kk: string, hp: string | null): Warga {
  usedNik.add(nik);
  usedKk.add(kk);
  if (hp) usedHp.add(hp);
  return { nik, nama, jk, lahir, pekerjaan, alamat, kelurahan: kel, noKk: kk, hp };
}
function pasangHp(x: Warga, hp: string): void {
  assert(!usedHp.has(hp), `nomor ${hp} sudah terpakai`);
  usedHp.add(hp);
  x.hp = hp;
}

// ─────────────────────────── tokoh ───────────────────────────

const ANJANI = wargaLama("9971085208781437", "Anjani Rukmasari", "P", "1978-08-12", "Pemilik galeri seni", "Jl. Sekar Arum No. 1", "Sekar Melati", "9971082612252832", "081377136026");
const WISNU = wargaLama("9971090311715501", "Wisnu Adinegoro", "L", "1971-11-03", "Konsultan hukum", "Jl. Kenari No. 27", "Cendana", "9971091106143214", "081323904418");
const SATRIA = wargaLama("9971080702839947", "Satria Pranadipa", "L", "1983-02-07", "Konsultan acara", "Jl. Sekar Arum No. 3", "Sekar Melati", "9971082211203139", null);
const RIZAL = wargaLama("9971090411807006", "Rizal Hadinata", "L", "1980-11-04", "Konsultan keamanan", "Jl. Pahlawan No. 18", "Balai Kota", "9971090805239837", "085641891360");
const HENDRA = wargaLama("9971090809691198", "Hendra Kusumawijaya", "L", "1969-09-08", "Pengusaha properti", "Jl. Mahoni No. 2", "Alun-Alun", "9971092512231481", "089654144310");
const BENEDIKTA = wargaLama("9971084312825424", "Benedikta Wattimena", "P", "1982-12-03", "Kurator seni", "Jl. Flamboyan No. 14", "Taman Sari", "9971081309176514", "082113102717");
const MELANIA = wargaLama("9971085102488086", "Melania Rahakbauw", "P", "1948-02-11", "Pensiunan", "Jl. Flamboyan No. 14", "Taman Sari", "9971081309176514", null);
const SUMIRAH = wargaLama("9971027006450896", "Sumirah Hadiprojo", "P", "1945-06-30", "Pensiunan", "Jl. Benteng No. 22", "Benteng", "9971022505230616", null);
const INTAN = wargaLama("9971025710964833", "Intan Syahputra", "P", "1996-10-17", "Penjahit", "Jl. Anggrek No. 34", "Bukit Niaga", "9971050303230137", "085617657209");
const BAYU = wargaLama("9971052802583193", "Bayu Utami", "L", "1958-02-28", "Pensiunan", "Jl. Mahoni No. 73", "Bukit Niaga", "9971052211203032", "085685154530");
const FITRI_M = wargaLama("9971024604792940", "Fitri Mandagi", "P", "1979-04-06", "Perawat", "Jl. Melati No. 42", "Benteng", "9971020909139937", "087747137910");

// Ke-14 joki lelang Sekar Arum (Bab 9): [nomor_peserta, sesi, tanggal_daftar, warga].
const JOKI_DATA: [string, number, string, Warga][] = [
  ["S1-030", 1, "2026-01-08", wargaLama("9971085208621640", "Dewi Saputra", "P", "1962-08-12", "Buruh pabrik", "Jl. Anggrek No. 12", "Sekar Melati", "9971080605109955", "087759180740")],
  ["S1-031", 1, "2026-01-07", wargaLama("9971095404005174", "Siti Utami", "P", "2000-04-14", "Pegawai toko", "Jl. Mahoni No. 155", "Cendana", "9971092503246492", "087894348788")],
  ["S2-030", 2, "2026-02-12", wargaLama("9971050509738603", "Daniel Firmansyah", "L", "1973-09-05", "Penjahit", "Jl. Kenari No. 42", "Pasar Niaga", "9971051001198437", "087756933480")],
  ["S2-031", 2, "2026-02-11", wargaLama("9971095009658235", "Fitri Wijaya", "P", "1965-09-10", "Pensiunan", "Jl. Mahoni No. 48", "Pasar Tengah", "9971091104256495", "087898924156")],
  ["S3-031", 3, "2026-03-12", wargaLama("9971096401610248", "Wulan Saputra", "P", "1961-01-24", "Pedagang", "Jl. Kenanga No. 35", "Balai Kota", "9971090406141324", "082132564567")],
  ["S3-032", 3, "2026-03-11", wargaLama("9971082509825583", "Rahmat Simanjuntak", "L", "1982-09-25", "Perawat", "Jl. Anggrek No. 83", "Alun-Alun", "9971091202137348", "082192490960")],
  ["S4-028", 4, "2026-04-08", wargaLama("9971035001041109", "Febri Pratama", "P", "2004-01-10", "Kurir paket", "Jl. Pahlawan No. 63", "Candra Asri", "9971031109194635", "085676060842")],
  ["S4-029", 4, "2026-04-10", wargaLama("9971081601586421", "Ilham Dharma", "L", "1958-01-16", "Kurir paket", "Jl. Melati No. 11", "Taman Sari", "9971081102182388", "089604550550")],
  ["S5-030", 5, "2026-05-07", wargaLama("9971036412544386", "Novi Wulandari", "P", "1954-12-24", "Ibu rumah tangga", "Jl. Anggrek No. 42", "Candrawati", "9971030411110477", "081102462967")],
  ["S5-031", 5, "2026-05-08", wargaLama("9971090804698156", "Eko Rahman", "L", "1969-04-08", "Pedagang", "Jl. Anggrek No. 76", "Balai Kota", "9971091701137456", "085361668983")],
  ["S6-029", 6, "2026-06-19", wargaLama("9971064810510999", "Hana Halim", "P", "1951-10-08", "Pemilik warung", "Jl. Kenari No. 133", "Wiyatapura", "9971060506253106", "089515572191")],
  ["S6-030", 6, "2026-06-19", wargaLama("9971041411729873", "Made Setiawan", "L", "1972-11-14", "Desainer grafis", "Jl. Kenari No. 116", "Kali Kembang", "9971040403228130", "085758436696")],
  ["S7-031", 7, "2026-07-01", wargaLama("9971095505696484", "Kartika Permana", "P", "1969-05-15", "Mahasiswa", "Jl. Cendana No. 138", "Balai Kota", "9971090410243596", "085667727342")],
  ["S7-032", 7, "2026-07-03", wargaLama("9971052107963502", "Dani Puspita", "L", "1996-07-21", "Desainer grafis", "Jl. Merdeka No. 33", "Bukit Niaga", "9971050811114703", "081261234912")],
];
const JOKI = JOKI_DATA.map(([, , , x]) => x);

// Nomor korporat "Pak R." (sudah muncul di epilog Bab 11).
const CORP = "081122075590";
const RANI_HP = "081222075590";
usedHp.add(CORP);

const KK_R = newKk("Bukit Niaga");
const RESPATI = newWarga("Respati Danurwenda", "L", "1963-04-18", "Pengusaha", "Jl. Bukit Niaga Raya No. 8", "Bukit Niaga", KK_R);
const WIDURI = newWarga("Widuri Kartikasari", "P", "1967-10-02", "Pengusaha", "Jl. Bukit Niaga Raya No. 8", "Bukit Niaga", KK_R);
const RASIMIN = newWarga("Rasimin", "L", "1971-06-11", "Sopir", "Gg. Damai No. 14", "Pasar Niaga");
const GREGORIUS = newWarga("Gregorius Haloho", "L", "1979-01-25", "Advokat", "Jl. Merdeka No. 61", "Niagaraya");
const DIMAS = newWarga("Dimas Prakoso", "L", "1977-03-08", "Karyawan swasta", "Jl. Seruni No. 19", "Bukit Niaga");
const HARTONO = newWarga("Hartono Simbolon", "L", "1970-12-15", "Karyawan swasta", "Jl. Raya Tengah No. 88", "Niagaraya");
const LUSIANA = newWarga("Lusiana Pardede", "P", "1984-07-29", "Karyawan swasta", "Jl. Flamboyan No. 31", "Pasar Niaga");
const TEGUH_S = newWarga("Teguh Santosa", "L", "1966-02-20", "Pensiunan", "Jl. Kenanga No. 7", "Bukit Niaga");
const ALBERTUS = newWarga("Albertus Sitompul", "L", "1974-05-03", "Advokat", "Jl. Pahlawan No. 40", "Balai Kota");
const KIRANA = newWarga("Kirana Rukmasari", "P", "1983-11-21", "Guru", "Jl. Seruni No. 5", "Sekar Arum");
const RANI = newWarga("Rani Kusumadewi", "P", "1975-08-30", "Pengusaha katering", "Jl. Kenanga No. 92", "Pasar Niaga");
usedHp.delete(RANI.hp!);
RANI.hp = null;
pasangHp(RANI, RANI_HP);
const TERTANAM: Warga[] = [
  ANJANI, WISNU, SATRIA, RIZAL, HENDRA, BENEDIKTA, MELANIA, SUMIRAH, INTAN, BAYU, FITRI_M, ...JOKI,
  RESPATI, WIDURI, RASIMIN, GREGORIUS, DIMAS, HARTONO, LUSIANA, TEGUH_S, ALBERTUS, KIRANA, RANI,
];
const PLANTED_NAMES = new Set(TERTANAM.map((x) => x.nama.toLowerCase()));

const penduduk: Warga[] = [...TERTANAM];
function wargaAcak(kel?: string, lahir?: string): Warga {
  for (;;) {
    const jk: "L" | "P" = rand() < 0.5 ? "L" : "P";
    const nama = acakNama(jk);
    if (PLANTED_NAMES.has(nama.toLowerCase())) continue;
    const lh = lahir ?? acakLahir(1950, 2004);
    const k = kel ?? pick(SEMUA_KEL);
    const x = newWarga(nama, jk, lh, umurPada2026({ lahir: lh } as Warga) < 22 ? "Mahasiswa" : pick(PEKERJAAN), `${pick(JALAN)} No. ${randInt(1, 160)}`, k);
    if (rand() < 0.05) x.hp = null;
    penduduk.push(x);
    return x;
  }
}
while (penduduk.length < 2600) wargaAcak();
const dewasa = (x: Warga): boolean => umurPada2026(x) >= 20;
const wargaBiasa = penduduk.filter((x) => !TERTANAM.includes(x) && dewasa(x));

// ─────────────────────────── perusahaan & kepemilikan ───────────────────────────

interface Perusahaan { id: string; nama: string; jenis: "PT" | "CV"; berdiri: string; kel: string }
const KATA1 = ["Mitra", "Cahaya", "Sinar", "Bumi", "Lintas", "Graha", "Karya", "Samudra", "Tirta", "Mega", "Puncak", "Nusa", "Bina", "Sentra", "Prima", "Harapan", "Anugerah", "Buana", "Citra", "Adhi"];
const KATA2 = ["Abadi", "Sejahtera", "Mandiri", "Perkasa", "Utama", "Jaya", "Lestari", "Makmur", "Sentosa", "Persada", "Gemilang", "Raya", "Niaga", "Kencana", "Selaras", "Wibawa"];
const BIDANG = ["Logistik", "Properti", "Konstruksi", "Teknik", "Pangan", "Farma", "Transportasi", "Kreasi", "Digital", "Tekstil", "Energi", "Agro", "Medika", "Kimia", ""];
const perusahaan: Perusahaan[] = [];
const namaPr = new Set<string>();
function prBaru(nama: string, jenis: "PT" | "CV", berdiri: string, kel: string): Perusahaan {
  assert(!namaPr.has(nama), `nama perusahaan ganda ${nama}`);
  namaPr.add(nama);
  const p: Perusahaan = { id: "", nama, jenis, berdiri, kel };
  perusahaan.push(p);
  return p;
}
const SWH = prBaru("PT Sapta Wiralaga Holding", "PT", "2009-05-14", "Bukit Niaga");
const PAN = prBaru("PT Pandu Arta Niaga", "PT", "2021-08-02", "Pasar Niaga");
const DSK = prBaru("PT Dirga Sakti Konstruksi", "PT", "2023-04-17", "Niagaraya");
const GALERI = prBaru("CV Galeri Sekar Arum", "CV", "2016-05-10", "Sekar Melati");
const ADINEGORO = prBaru("CV Adinegoro Mitra Hukum", "CV", "2024-08-12", "Balai Kota");
// Perusahaan cangkang lama dari Bab 9.
for (const n of ["PT Cahaya Arunika Sentosa", "CV Tirta Arunika", "PT Lintas Baruna Logistik", "PT Sekejap Dana Niaga"]) {
  prBaru(n, n.startsWith("CV") ? "CV" : "PT", tglAcak("2019-01-01", "2024-12-31"), pick(SEMUA_KEL));
}
const PR_HENDRA = prBaru("PT Graha Mahoni Properti", "PT", "2012-09-03", "Alun-Alun");
const PR_RANI = prBaru("CV Dapur Rani Sejahtera", "CV", "2015-02-11", "Pasar Niaga");
while (perusahaan.length < 90) {
  const jenis: "PT" | "CV" = rand() < 0.7 ? "PT" : "CV";
  const bid = pick(BIDANG);
  const nama = `${jenis} ${pick(KATA1)} ${pick(KATA2)}${bid ? ` ${bid}` : ""}`;
  if (namaPr.has(nama)) continue;
  prBaru(nama, jenis, tglAcak("2000-01-01", "2025-06-30"), pick(SEMUA_KEL));
}
shuffle(perusahaan);
perusahaan.forEach((p, i) => { p.id = `PR-${pad(i + 1, 3)}`; });

interface Saham { pr: Perusahaan; nik: Warga | null; holder: Perusahaan | null; persen: number }
const saham: Saham[] = [];
const sahamOrang = (pr: Perusahaan, x: Warga, persen: number): void => { saham.push({ pr, nik: x, holder: null, persen }); };
const sahamPr = (pr: Perusahaan, h: Perusahaan, persen: number): void => { saham.push({ pr, nik: null, holder: h, persen }); };
sahamPr(DSK, PAN, 60);
sahamPr(DSK, SWH, 40);
sahamOrang(PAN, RASIMIN, 90);
sahamPr(PAN, SWH, 10);
sahamOrang(SWH, RESPATI, 70);
sahamOrang(SWH, WIDURI, 30);
sahamOrang(GALERI, ANJANI, 80);
sahamOrang(GALERI, SATRIA, 20);
sahamOrang(ADINEGORO, WISNU, 100);
sahamOrang(PR_HENDRA, HENDRA, 75);
sahamOrang(PR_HENDRA, pick(wargaBiasa), 25);
sahamOrang(PR_RANI, RANI, 100);
const KHUSUS_PR = new Set([SWH, PAN, DSK, GALERI, ADINEGORO, PR_HENDRA, PR_RANI]);
// Perusahaan lain: 1-3 pemegang; sebagian pemegangnya perusahaan lain (tanpa siklus: hanya yang urutannya lebih awal).
const urutPr = perusahaan.slice();
const pemegangPr: Perusahaan[] = [];
for (const pr of urutPr) {
  if (KHUSUS_PR.has(pr)) continue;
  const n = pick([1, 2, 2, 3, 3]);
  const bagian = n === 1 ? [100] : n === 2 ? pick([[50, 50], [60, 40], [75, 25], [51, 49], [80, 20]]) : pick([[40, 30, 30], [50, 25, 25], [60, 20, 20], [34, 33, 33], [45, 35, 20]]);
  const dipakai = new Set<string>();
  for (const persen of bagian) {
    for (;;) {
      if (pemegangPr.length > 3 && rand() < 0.25) {
        const h = pick(pemegangPr);
        if (dipakai.has(h.id)) continue;
        dipakai.add(h.id);
        sahamPr(pr, h, persen);
      } else {
        const x = pick(wargaBiasa);
        if (dipakai.has(x.nik)) continue;
        dipakai.add(x.nik);
        sahamOrang(pr, x, persen);
      }
      break;
    }
  }
  pemegangPr.push(pr);
}
// SWH juga memegang saham beberapa perusahaan biasa (bukan bagian dari rantai DSK).
for (const pr of shuffle(urutPr.filter((p) => !KHUSUS_PR.has(p))).slice(0, 3)) {
  const s = saham.find((x) => x.pr === pr && x.nik !== null && x.persen >= 30);
  if (!s) continue;
  s.persen -= 15;
  sahamPr(pr, SWH, 15);
}
saham.sort((a, b) => a.pr.id.localeCompare(b.pr.id) || b.persen - a.persen);

interface Pengurus { pr: Perusahaan; x: Warga; jabatan: string; mulai: string; selesai: string | null }
const pengurus: Pengurus[] = [];
const urus = (pr: Perusahaan, x: Warga, jabatan: string, mulai: string, selesai: string | null = null): void => {
  pengurus.push({ pr, x, jabatan, mulai, selesai });
};
urus(SWH, RESPATI, "Direktur Utama", "2009-05-14", "2019-06-30");
urus(SWH, RESPATI, "Komisaris Utama", "2019-07-01");
urus(SWH, WIDURI, "Komisaris", "2009-05-14");
urus(SWH, DIMAS, "Direktur Utama", "2019-07-01");
urus(SWH, GREGORIUS, "Direktur", "2020-02-03");
urus(PAN, TEGUH_S, "Direktur Utama", "2021-08-02", "2024-11-03");
urus(PAN, RASIMIN, "Direktur Utama", "2024-11-04");
urus(PAN, GREGORIUS, "Komisaris", "2021-08-02");
urus(DSK, HARTONO, "Direktur Utama", "2023-04-17");
urus(DSK, LUSIANA, "Direktur", "2023-04-17");
urus(GALERI, ANJANI, "Direktur", "2016-05-10");
urus(GALERI, SATRIA, "Wakil Direktur", "2019-01-07");
urus(ADINEGORO, WISNU, "Direktur", "2024-08-12");
urus(PR_HENDRA, HENDRA, "Direktur Utama", "2012-09-03");
urus(PR_RANI, RANI, "Direktur", "2015-02-11");
for (const pr of perusahaan) {
  if (KHUSUS_PR.has(pr)) continue;
  const pemilik = saham.filter((s) => s.pr === pr && s.nik).map((s) => s.nik!);
  const dirut = pemilik[0] && rand() < 0.5 ? pemilik[0] : pick(wargaBiasa);
  urus(pr, dirut, pr.jenis === "CV" ? "Direktur" : "Direktur Utama", pr.berdiri);
  if (pr.jenis === "PT") {
    const kom = pemilik.find((x) => x !== dirut) ?? pick(wargaBiasa);
    if (kom !== dirut) urus(pr, kom, "Komisaris", pr.berdiri);
    if (rand() < 0.35) {
      const lama = pick(wargaBiasa);
      const sampai = tglAcak(pr.berdiri < "2018-01-01" ? "2018-01-01" : pr.berdiri, "2025-12-31");
      urus(pr, lama, "Direktur", pr.berdiri, sampai);
      urus(pr, pick(wargaBiasa), "Direktur", tambahHari(sampai, 1));
    }
  }
}
// Pengunjung rutan Anjani selain orang-orang Pak R. juga ada yang pengurus perusahaan (pengecoh).
pengurus.sort((a, b) => a.pr.id.localeCompare(b.pr.id) || a.mulai.localeCompare(b.mulai));

// ─────────────────────────── kartu SIM ───────────────────────────

interface Sim { hp: string; x: Warga | null; pr: Perusahaan | null; operator: string; jenis: string; daftar: string }
const operatorOf = (hp: string): string => {
  const p = hp.slice(0, 4);
  if (["0811", "0812", "0813", "0821", "0852", "0853"].includes(p)) return "Telenusa";
  if (["0856", "0857"].includes(p)) return "Merpati Seluler";
  if (["0877", "0878"].includes(p)) return "Kirana Seluler";
  if (p === "0881") return "Samudra Net";
  return "Tridaya";
};
const sim: Sim[] = [];
const simBaru = (hp: string, x: Warga | null, pr: Perusahaan | null, daftar: string, jenis?: string): Sim => {
  const s: Sim = { hp, x, pr, operator: operatorOf(hp), jenis: jenis ?? (pr ? "pascabayar" : rand() < 0.15 ? "pascabayar" : "prabayar"), daftar };
  sim.push(s);
  return s;
};
const daftarAcak = (x: Warga): string => {
  const awal = Math.max(Number(x.lahir.slice(0, 4)) + 17, 2012);
  return tglAcak(`${Math.min(awal, 2025)}-01-01`, "2025-12-31");
};
const SIM_KEDUA = new Map<Warga, Sim>();
for (const x of penduduk) {
  if (!x.hp) continue;
  simBaru(x.hp, x, null, x === RESPATI ? "2014-03-21" : x === RASIMIN ? "2016-09-02" : daftarAcak(x), x === RESPATI ? "pascabayar" : undefined);
  if (dewasa(x) && !TERTANAM.includes(x) && rand() < 0.12) SIM_KEDUA.set(x, simBaru(newHp(), x, null, daftarAcak(x)));
}
const SIM_CORP = simBaru(CORP, null, DSK, "2023-05-08", "pascabayar");
const simPr: Sim[] = [SIM_CORP];
for (const pr of perusahaan) {
  if (pr === GALERI || pr === ADINEGORO) continue;
  const n = pr === DSK ? 2 : pr.jenis === "PT" && rand() < 0.6 ? randInt(1, 4) : 0;
  for (let i = 0; i < n; i++) simPr.push(simBaru(newHp(), null, pr, tglAcak(pr.berdiri < "2015-01-01" ? "2015-01-01" : pr.berdiri, "2026-06-30")));
}
const simOf = new Map(sim.map((s) => [s.hp, s]));

// ─────────────────────────── log perangkat (IMEI) ───────────────────────────

interface Pasang { imei: string; hp: string; mulai: string; selesai: string | null }
const perangkat: Pasang[] = [];
const usedImei = new Set<string>();
const imeiBaru = (): string => {
  let s = "";
  do s = `35${pad(randInt(0, 9999999), 7)}${pad(randInt(0, 999999), 6)}`;
  while (usedImei.has(s));
  usedImei.add(s);
  return s;
};
const AKHIR = "2026-09-27";
const AWAL_LOG = "2019-01-01";
/** Riwayat ponsel satu nomor: ganti ponsel tiap 1-4 tahun; segmen terakhir selesai = NULL. */
function riwayat(hp: string, daftar: string): Pasang[] {
  const out: Pasang[] = [];
  let mulai = daftar < AWAL_LOG ? tglAcak(AWAL_LOG, "2020-06-30") : daftar;
  for (;;) {
    const sampai = tambahHari(mulai, randInt(400, 1400));
    const seg: Pasang = { imei: imeiBaru(), hp, mulai, selesai: sampai > AKHIR ? null : sampai };
    out.push(seg);
    if (!seg.selesai) break;
    if (rand() < 0.05) break; // nomor berhenti dipakai
    mulai = seg.selesai;
  }
  perangkat.push(...out);
  return out;
}
const PLANTED_HP = new Set([CORP, RESPATI.hp!, RASIMIN.hp!]);
for (const s of sim) {
  if (PLANTED_HP.has(s.hp) || rand() < 0.08) continue;
  const kedua = s.x ? SIM_KEDUA.get(s.x) : undefined;
  if (kedua && kedua.hp === s.hp) continue; // diurus bersama nomor utama
  const segs = riwayat(s.hp, s.daftar);
  if (s.x && SIM_KEDUA.has(s.x)) {
    // Nomor kedua: separuhnya dipasang di ponsel dual-SIM yang sama dengan nomor utama.
    const k = SIM_KEDUA.get(s.x)!;
    if (rand() < 0.5) {
      const seg = segs.find((g) => (g.selesai ?? "9999") > k.daftar) ?? segs[segs.length - 1]!;
      const mulai = k.daftar > seg.mulai ? k.daftar : seg.mulai;
      perangkat.push({ imei: seg.imei, hp: k.hp, mulai, selesai: seg.selesai });
      if (seg.selesai) riwayat(k.hp, seg.selesai);
    } else riwayat(k.hp, k.daftar);
  }
}
// Tertanam.
const IMEI_R_LAMA = imeiBaru();
const IMEI_KANTOR = imeiBaru();
const IMEI_DUAL = imeiBaru();
const IMEI_RASIMIN_LAMA = imeiBaru();
perangkat.push(
  { imei: IMEI_R_LAMA, hp: RESPATI.hp!, mulai: "2021-08-14", selesai: "2025-02-03" },
  { imei: IMEI_KANTOR, hp: CORP, mulai: "2023-05-10", selesai: "2025-02-03" },
  { imei: IMEI_DUAL, hp: RESPATI.hp!, mulai: "2025-02-03", selesai: null },
  { imei: IMEI_DUAL, hp: CORP, mulai: "2025-02-03", selesai: null },
  { imei: IMEI_RASIMIN_LAMA, hp: RASIMIN.hp!, mulai: "2022-03-19", selesai: "2025-02-05" },
  { imei: IMEI_KANTOR, hp: RASIMIN.hp!, mulai: "2025-02-05", selesai: null },
);
shuffle(perangkat);

// ─────────────────────────── rekening ───────────────────────────

const BANK = ["Bank Wiralaga Raya", "Bank Niaga Pesisir", "Bank Pesisir Timur", "Bank Sekar Nusantara"];
const KODE_BANK: Record<string, string> = { "Bank Wiralaga Raya": "11", "Bank Niaga Pesisir": "52", "Bank Pesisir Timur": "84", "Bank Sekar Nusantara": "73" };
interface Rekening { nomor: string; bank: string; x: Warga | null; pr: Perusahaan | null; nama: string; buka: string; status: "aktif" | "dibekukan" | "ditutup" }
const usedRek = new Set<string>();
const rekening: Rekening[] = [];
function bukaRek(pemilik: Warga | Perusahaan, buka: string, opsi: { nama?: string; nomor?: string; bank?: string; status?: Rekening["status"] } = {}): Rekening {
  const bank = opsi.bank ?? pick(BANK);
  let nomor = opsi.nomor ?? "";
  if (!nomor) {
    do nomor = `${KODE_BANK[bank]}${pad(randInt(0, 99999999), 8)}`;
    while (usedRek.has(nomor));
  }
  assert(!usedRek.has(nomor), `rekening ganda ${nomor}`);
  usedRek.add(nomor);
  const isPr = "berdiri" in pemilik;
  const r: Rekening = {
    nomor, bank, x: isPr ? null : pemilik, pr: isPr ? pemilik : null, nama: opsi.nama ?? pemilik.nama, buka,
    status: opsi.status ?? "aktif",
  };
  rekening.push(r);
  return r;
}
// Rekening lama dari Bab 9 (nomor sama).
const REK_GALERI = bukaRek(GALERI, "2016-05-10", { nomor: "8497558373", bank: "Bank Pesisir Timur", status: "dibekukan" });
const REK_RS = bukaRek(SUMIRAH, "2025-12-08", { nomor: "5249889780", bank: "Bank Niaga Pesisir", nama: "R. Sasmitaloka", status: "dibekukan" });
const L1 = bukaRek(INTAN, "2025-12-10", { nomor: "8422434532", bank: "Bank Pesisir Timur", status: "dibekukan" });
const L2 = bukaRek(BAYU, "2025-12-13", { nomor: "8414458030", bank: "Bank Pesisir Timur", status: "dibekukan" });
const L3 = bukaRek(FITRI_M, "2025-12-16", { nomor: "1197518439", bank: "Bank Wiralaga Raya", status: "dibekukan" });
const REK_MELANIA = bukaRek(MELANIA, "2025-11-24", { nomor: "5208225556", bank: "Bank Niaga Pesisir", status: "dibekukan" });
const REK_ANJANI = bukaRek(ANJANI, "2011-03-02", { status: "dibekukan" });
const REK_SATRIA = bukaRek(SATRIA, "2014-07-19", { status: "dibekukan" });
const REK_RIZAL = bukaRek(RIZAL, "2013-01-28", { status: "dibekukan" });
const REK_ADINEGORO = bukaRek(ADINEGORO, "2024-08-15", { bank: "Bank Niaga Pesisir", status: "dibekukan" });
const REK_PAN = bukaRek(PAN, "2021-08-09", { bank: "Bank Wiralaga Raya" });
const REK_DSK = bukaRek(DSK, "2023-04-24", { bank: "Bank Pesisir Timur" });
const REK_SWH = bukaRek(SWH, "2009-06-02", { bank: "Bank Wiralaga Raya" });
const REK_KHUSUS = new Set([REK_GALERI, REK_RS, L1, L2, L3, REK_MELANIA, REK_ANJANI, REK_SATRIA, REK_RIZAL, REK_ADINEGORO, REK_PAN, REK_DSK, REK_SWH]);
const rekOrang = new Map<string, Rekening>();
for (const x of penduduk) {
  if ([ANJANI, SATRIA, MELANIA, SUMIRAH, RIZAL].includes(x)) continue;
  if (!dewasa(x)) continue;
  if (TERTANAM.includes(x) || rand() < 0.7) rekOrang.set(x.nik, bukaRek(x, tglAcak("2010-01-01", "2024-06-30"), { status: rand() < 0.04 ? "ditutup" : "aktif" }));
}
for (const pr of perusahaan) if (!KHUSUS_PR.has(pr)) bukaRek(pr, tglAcak(pr.berdiri < "2012-01-01" ? "2012-01-01" : pr.berdiri, "2025-06-30"));
const REK_HENDRA_PR = bukaRek(PR_HENDRA, "2012-10-01");
const REK_RANI_PR = bukaRek(PR_RANI, "2015-03-02");
// Rekening bayangan pinjol gelap (Bab 7) yang sudah dibekukan.
const PINJOL: Rekening[] = [];
for (let i = 0; i < 5; i++) PINJOL.push(bukaRek(pick(wargaBiasa), tglAcak("2025-01-01", "2025-09-30"), { status: "dibekukan" }));
const rekAktifOrang = [...rekOrang.values()].filter((r) => r.status === "aktif" && r.x && !TERTANAM.includes(r.x));
const rekAktifPr = rekening.filter((r) => r.pr && r.status === "aktif" && !REK_KHUSUS.has(r));

// ─────────────────────────── buku catatan Wisnu ───────────────────────────

interface Catatan { halaman: number; tanggal: string; arah: "masuk" | "keluar"; pihak: string; perkara: string; jumlah: number; ket: string; nomor: string | null; pembayar?: Rekening }
const catatan: Catatan[] = [];
const catat = (c: Omit<Catatan, "halaman">): Catatan => {
  const x: Catatan = { halaman: 0, ...c };
  catatan.push(x);
  return x;
};
// Pak R.
const PAK_R: Catatan[] = [
  catat({ tanggal: "2025-03-14", arah: "masuk", pihak: "Pak R.", perkara: "41", jumlah: 75, ket: "uang muka, sengketa lahan Dermaga", nomor: tulisHp(CORP, 2), pembayar: REK_PAN }),
  catat({ tanggal: "2025-08-22", arah: "masuk", pihak: "R.", perkara: "41", jumlah: 100, ket: "pelunasan, gugatan dicabut", nomor: tulisHp(CORP, 0), pembayar: REK_PAN }),
  catat({ tanggal: "2026-08-18", arah: "masuk", pihak: "Pak R", perkara: "88", jumlah: 150, ket: "DP, urus saksi & berkas", nomor: tulisHp(CORP, 1), pembayar: REK_PAN }),
  catat({ tanggal: "2026-09-02", arah: "masuk", pihak: "Pak R.", perkara: "88", jumlah: 200, ket: "termin", nomor: tulisHp(CORP, 3), pembayar: REK_PAN }),
];
const LUNAS = catat({ tanggal: "2026-09-12", arah: "masuk", pihak: "Pak R.", perkara: "88", jumlah: 250, ket: "lunas", nomor: tulisHp(CORP, 1), pembayar: REK_PAN });
PAK_R.push(LUNAS);
// Pengeluaran perkara 88.
const KELUAR_88 = [
  catat({ tanggal: "2026-08-04", arah: "keluar", pihak: "Y.", perkara: "88", jumlah: 40, ket: "uang muka, kunci tamu MB", nomor: null }),
  catat({ tanggal: "2026-08-31", arah: "keluar", pihak: "K.", perkara: "88", jumlah: 15, ket: "daftar saksi + BAP", nomor: null }),
  catat({ tanggal: "2026-09-07", arah: "keluar", pihak: "saksi M.", perkara: "88", jumlah: 25, ket: "titip loker", nomor: null }),
  catat({ tanggal: "2026-09-08", arah: "keluar", pihak: "saksi F.", perkara: "88", jumlah: 25, ket: "titip loker", nomor: null }),
  catat({ tanggal: "2026-09-09", arah: "keluar", pihak: "saksi H.", perkara: "88", jumlah: 25, ket: "titip loker", nomor: null }),
];
// Klien lain (masuk) dan pengeluaran perkara mereka (keluar).
interface Klien { pihak: string[]; hp: string; rek: Rekening; perkara: string[] }
const KLIEN: Klien[] = [];
const klienBaru = (pihak: string[], rek: Rekening, hp: string, perkara: string[]): Klien => {
  const k = { pihak, hp, rek, perkara };
  KLIEN.push(k);
  return k;
};
const orangKlien = (): Rekening => {
  for (;;) {
    const r = pick(rekAktifOrang);
    if (r.x!.hp && !KLIEN.some((k) => k.rek === r)) return r;
  }
};
const K_RANI = klienBaru(["Bu Rani"], REK_RANI_PR, RANI_HP, ["203", "17"]);
const K_S = klienBaru(["Bu S.", "Bu S"], orangKlien(), "", ["56", "112"]);
const K_DARMO = klienBaru(["H. Darmo", "Pak Darmo"], orangKlien(), "", ["9", "133"]);
const K_HENDRA = klienBaru(["Ko H.", "Ko Hen"], REK_HENDRA_PR, HENDRA.hp!, ["74"]);
for (const [pihak, perkara] of [[["Pak T.", "T."], ["61", "148"]], [["Bu Lin"], ["27"]], [["Mas Yoga"], ["95", "159"]], [["Pak Sutar"], ["38"]], [["Bu Endah", "Bu E."], ["120"]]] as [string[], string[]][]) {
  klienBaru(pihak, orangKlien(), "", perkara);
}
for (const k of KLIEN) if (!k.hp) k.hp = k.rek.x!.hp!;
const JUMLAH = [25, 30, 40, 50, 60, 75, 80, 120, 125, 175];
// Nominal sama dengan pembayaran Pak R., tapi di waktu lain (pengecoh langkah 7).
catat({ tanggal: "2025-11-03", arah: "masuk", pihak: "Bu S.", perkara: "112", jumlah: 150, ket: "pelunasan", nomor: tulisHp(K_S.hp, 1), pembayar: K_S.rek });
catat({ tanggal: "2026-01-19", arah: "masuk", pihak: "H. Darmo", perkara: "133", jumlah: 200, ket: "DP", nomor: tulisHp(K_DARMO.hp, 2), pembayar: K_DARMO.rek });
catat({ tanggal: "2024-12-09", arah: "masuk", pihak: "Ko H.", perkara: "74", jumlah: 100, ket: "DP sita jaminan", nomor: tulisHp(K_HENDRA.hp, 0), pembayar: K_HENDRA.rek });
catat({ tanggal: "2026-04-27", arah: "masuk", pihak: "Bu Rani", perkara: "17", jumlah: 75, ket: "DP", nomor: tulisHp(RANI_HP, 2), pembayar: K_RANI.rek });
const PENERIMA_KELUAR = ["pan. T.", "J.S. B.", "staf kepan. A.", "Bu Pan. R.", "Pak D. (kejaksaan)", "J.S. N.", "pan. W.", "staf umum S."];
for (const k of KLIEN) {
  const n = randInt(2, 5);
  for (let i = 0; i < n; i++) {
    const tanggal = tglAcak("2024-09-02", "2026-09-10");
    const perkara = pick(k.perkara);
    catat({ tanggal, arah: "masuk", pihak: pick(k.pihak), perkara, jumlah: pick(JUMLAH), ket: pick(["DP", "termin", "pelunasan", "biaya operasional", "tambahan"]), nomor: rand() < 0.85 ? tulisHp(k.hp) : null, pembayar: k.rek });
    if (rand() < 0.7) catat({ tanggal: tambahHari(tanggal, randInt(2, 20)) > "2026-09-11" ? "2026-09-11" : tambahHari(tanggal, randInt(2, 20)), arah: "keluar", pihak: pick(PENERIMA_KELUAR), perkara, jumlah: pick([5, 7, 10, 10, 15, 20]), ket: pick(["salinan berkas", "atur jadwal sidang", "relaas", "uang rokok", "info majelis", "percepat salinan putusan"]), nomor: null });
  }
}
// Pengeluaran kantor tanpa perkara.
for (let i = 0; i < 14; i++) catat({ tanggal: tglAcak("2024-09-02", "2026-09-11"), arah: "keluar", pihak: pick(["sewa kantor", "Bu Ratna", "kartu perdana", "bensin + tol", "konter HP"]), perkara: "-", jumlah: pick([2, 3, 5, 8, 12]), ket: pick(["bulanan", "belanja", "ganti nomor", "operasional"]), nomor: null });
// Urutkan per tanggal; bagi ke halaman (2-4 baris per halaman). Baris terakhir harus "lunas" Pak R.
catatan.sort((a, b) => a.tanggal.localeCompare(b.tanggal) || (a.arah === b.arah ? 0 : a.arah === "masuk" ? -1 : 1));
assert(catatan[catatan.length - 1] === LUNAS, "baris terakhir harus pelunasan Pak R.");
{
  let hal = 1;
  let isi = 0;
  let kapasitas = randInt(2, 4);
  for (const c of catatan) {
    if (isi >= kapasitas) {
      hal += 1;
      isi = 0;
      kapasitas = randInt(2, 4);
    }
    c.halaman = hal;
    isi += 1;
  }
}
const HALAMAN_TERAKHIR = LUNAS.halaman;

// ─────────────────────────── kunjungan rutan ───────────────────────────

interface Kunjungan { waktu: number; x: Warga; binaan: string; hubungan: string; keperluan: string }
const kunjungan: Kunjungan[] = [];
const AWAL_TAHANAN = w("2026-07-29");
const BINAAN_LAIN: string[] = [];
while (BINAAN_LAIN.length < 45) {
  const nama = acakNama(rand() < 0.75 ? "L" : "P");
  if (!PLANTED_NAMES.has(nama.toLowerCase()) && !BINAAN_LAIN.includes(nama)) BINAAN_LAIN.push(nama);
}
const jamBesuk = (d: number): number => d + randInt(9 * JAM, 14 * JAM) + randInt(0, 59);
const hariBesuk = (): number => AWAL_TAHANAN + randInt(0, 59) * HARI;
for (const binaan of BINAAN_LAIN) {
  const keluarga = [pick(wargaBiasa), pick(wargaBiasa)];
  const pengacara = pick(wargaBiasa);
  for (let i = 0, n = randInt(3, 14); i < n; i++) {
    const r = rand();
    if (r < 0.65) kunjungan.push({ waktu: jamBesuk(hariBesuk()), x: pick(keluarga), binaan, hubungan: "keluarga", keperluan: pick(["besuk", "antar makanan", "antar pakaian"]) });
    else if (r < 0.85) kunjungan.push({ waktu: jamBesuk(hariBesuk()), x: pengacara, binaan, hubungan: "kuasa hukum", keperluan: "konsultasi hukum" });
    else kunjungan.push({ waktu: jamBesuk(hariBesuk()), x: pick(wargaBiasa), binaan, hubungan: "teman", keperluan: "besuk" });
  }
}
// Satu pengurus perusahaan biasa juga pernah membesuk tahanan lain (bukan Anjani).
const PENGURUS_BIASA = pengurus.filter((p) => !KHUSUS_PR.has(p.pr) && p.selesai === null).map((p) => p.x);
for (const x of shuffle(PENGURUS_BIASA.slice()).slice(0, 6)) kunjungan.push({ waktu: jamBesuk(hariBesuk()), x, binaan: pick(BINAAN_LAIN), hubungan: "teman", keperluan: "besuk" });
// Anjani.
const besukAnjani = (x: Warga, tgls: string[], hubungan: string, keperluan: string): void => {
  for (const t of tgls) kunjungan.push({ waktu: jamBesuk(w(t)), x, binaan: ANJANI.nama, hubungan, keperluan });
};
besukAnjani(ALBERTUS, ["2026-07-30", "2026-08-04", "2026-08-11", "2026-08-18", "2026-08-25", "2026-09-01", "2026-09-08", "2026-09-15", "2026-09-22"], "kuasa hukum", "konsultasi hukum");
besukAnjani(KIRANA, ["2026-08-02", "2026-08-16", "2026-09-06", "2026-09-20"], "keluarga", "antar makanan");
besukAnjani(GREGORIUS, ["2026-08-06", "2026-08-20", "2026-09-03", "2026-09-17"], "kuasa hukum", "konsultasi hukum");
besukAnjani(RASIMIN, ["2026-08-06", "2026-09-17"], "teman", "antar makanan");
besukAnjani(HENDRA, ["2026-08-13"], "teman", "besuk");
besukAnjani(pick(wargaBiasa), ["2026-08-09"], "teman", "besuk");
kunjungan.sort((a, b) => a.waktu - b.waktu);

// ─────────────────────────── sesi & peserta lelang (Bab 9) ───────────────────────────

const SESI: [number, string, string, number][] = [
  [1, "Lelang Awal Tahun Sekar Arum", "2026-01-10", 31],
  [2, "Lelang Kasih Sekar Arum", "2026-02-14", 31],
  [3, "Lelang Karya Pesisir", "2026-03-14", 32],
  [4, "Lelang Musim Semi Sekar Arum", "2026-04-11", 29],
  [5, "Lelang Kolektor Wiralaga", "2026-05-09", 31],
  [6, "Lelang Pertengahan Tahun", "2026-06-20", 30],
  [7, "Lelang Amal Sekar Arum", "2026-07-04", 32],
];
const LOKASI_SESI: Record<number, string> = { 3: "Gedung Kesenian Kota Lama", 5: "Hotel Balai Kota, Wiralaga Tengah" };
interface Peserta { nomor: string; sesi: number; x: Warga; daftar: string; kontak: string }
const peserta: Peserta[] = [];
const kolektor = shuffle(wargaBiasa.filter((x) => x.hp && umurPada2026(x) >= 30)).slice(0, 120);
for (const [id, , tanggal, n] of SESI) {
  const joki = JOKI_DATA.filter(([, s]) => s === id);
  const biasa = n - joki.length;
  const dipakai = new Set<Warga>();
  for (let i = 1; i <= biasa; i++) {
    let x = pick(kolektor);
    while (dipakai.has(x)) x = pick(kolektor);
    dipakai.add(x);
    peserta.push({ nomor: `S${id}-${pad(i, 3)}`, sesi: id, x, daftar: tambahHari(tanggal, -randInt(3, 20)), kontak: tulisHp(x.hp!) });
  }
  joki.forEach(([nomor, , daftar, x], j) => {
    assert(nomor === `S${id}-${pad(biasa + j + 1, 3)}`, `nomor joki ${nomor}`);
    peserta.push({ nomor, sesi: id, x, daftar, kontak: tulisHp(CORP, (id + j) % 4) });
  });
}

// ─────────────────────────── transfer ───────────────────────────

interface Transfer { waktu: number; asal: Rekening; tujuan: Rekening; nominal: number; berita: string }
const transfer: Transfer[] = [];
const kirim = (waktu: number, asal: Rekening, tujuan: Rekening, nominal: number, berita: string): void => {
  assert(asal !== tujuan, "transfer ke diri sendiri");
  transfer.push({ waktu, asal, tujuan, nominal, berita });
};
const AWAL_TRF = "2024-09-01";
// Lalu lintas biasa.
const BERITA = ["Bayar utang", "Kiriman bulanan", "Belanja", "Arisan", "Bayar sewa", "Patungan", "Uang sekolah", "Titip beli", "Pembayaran barang", "Ongkos kirim", "Gaji", "Pembayaran jasa"];
for (let i = 0; i < 7500; i++) {
  const usaha = rand() < 0.2;
  const asal = usaha ? pick(rekAktifPr) : pick(rekAktifOrang);
  let tujuan = rand() < 0.25 ? pick(rekAktifPr) : pick(rekAktifOrang);
  if (tujuan === asal) tujuan = pick(rekAktifOrang);
  if (tujuan === asal) continue;
  const nominal = usaha ? randInt(5, 400) * 100_000 : rand() < 0.8 ? randInt(1, 50) * 50_000 : randInt(3, 60) * JUTA;
  kirim(padaJam(tglAcak(AWAL_TRF, AKHIR), 6, 22), asal, tujuan, nominal, pick(BERITA));
}
// Pembayaran klien ke rekening Wisnu: 0-2 hari setelah dicatat (Pak R. 1-2 hari, dari rekening PAN).
for (const c of catatan) {
  if (c.arah !== "masuk" || !c.pembayar) continue;
  const jeda = c.pembayar === REK_PAN ? randInt(1, 2) : randInt(0, 2);
  kirim(padaJam(tambahHari(c.tanggal, jeda)), c.pembayar, REK_ADINEGORO, c.jumlah * JUTA, c.pembayar === REK_PAN ? "Jasa konsultasi hukum" : pick(["Jasa konsultasi", "Honor konsultan", "Biaya pendampingan", "Pembayaran jasa"]));
}
// Rantai Sekar Arum (Bab 9): galeri -> RS -> L1 -> L2 -> L3 -> Melania. Semua rekening ini kini beku.
const RANTAI_JUTA = [1180, 1320, 1250, 1410, 1236, 1300, 1250];
SESI.forEach(([, , tanggal], i) => {
  const a = RANTAI_JUTA[i]! * JUTA;
  const biaya = randInt(5, 20) * JUTA;
  let t = w(tanggal) + randInt(3, 6) * HARI + randInt(9 * JAM, 15 * JAM);
  kirim(t, REK_GALERI, REK_RS, a + biaya, `Honor seniman - R. Sasmitaloka`);
  t += randInt(1, 2) * HARI;
  kirim(t, REK_RS, L1, a, "Pembayaran jasa konsultasi");
  kirim(t + randInt(1, 3) * JAM, REK_RS, pick(rekAktifPr), biaya, "Biaya bingkai");
  let sisa = a;
  for (const [asal, tujuan, berita] of [[L1, L2, "Investasi proyek"], [L2, L3, "Pelunasan kontrak"], [L3, REK_MELANIA, "Titipan keluarga"]] as [Rekening, Rekening, string][]) {
    sisa -= randInt(15, 35) * JUTA;
    t += randInt(1, 3) * HARI + randInt(0, 4 * JAM);
    kirim(t, asal, tujuan, sisa, berita);
  }
});
kirim(w("2026-03-02 14:12:40"), L3, L1, 150 * JUTA, "Pengembalian dana");
kirim(w("2026-05-26 10:41:05"), L3, L1, 175 * JUTA, "Pengembalian dana");
for (let i = 0; i < 10; i++) kirim(padaJam(tglAcak("2026-01-20", "2026-07-25")), REK_MELANIA, pick(rekAktifOrang), randInt(3, 45) * JUTA, pick(["Belanja", "Renovasi rumah", "Biaya sekolah", "Titip beli"]));
// Termin "renovasi galeri" ke PT Dirga Sakti Konstruksi: sisa uang yang tidak lewat lelang.
const TERMIN: [string, Rekening, number][] = [
  ["2025-10-14", REK_GALERI, 650], ["2025-12-03", REK_ANJANI, 800], ["2026-01-22", REK_GALERI, 900],
  ["2026-03-10", REK_GALERI, 750], ["2026-05-05", REK_ANJANI, 1000], ["2026-07-08", REK_GALERI, 950],
];
TERMIN.forEach(([t, asal, juta], i) => kirim(padaJam(t), asal, REK_DSK, juta * JUTA, `Termin ${i + 1} renovasi Galeri Sekar Arum`));
const TOTAL_DSK = TERMIN.reduce((s, [, , j]) => s + j * JUTA, 0);
// DSK meneruskan sebagian ke PAN dan SWH.
for (const [t, juta] of [["2025-10-20", 400], ["2026-01-28", 600], ["2026-05-12", 700], ["2026-07-15", 500]] as [string, number][]) kirim(padaJam(t), REK_DSK, REK_PAN, juta * JUTA, "Sewa alat berat");
for (const [t, juta] of [["2026-02-02", 500], ["2026-07-20", 800]] as [string, number][]) kirim(padaJam(t), REK_DSK, REK_SWH, juta * JUTA, "Pembayaran manajemen");
// Operasional normal rekening yang kini beku (sebelum dibekukan akhir Juli 2026).
const stafGaleri = shuffle(rekAktifOrang.slice()).slice(0, 5);
for (let b = 0; b < 11; b++) {
  const bulan = tambahHari("2025-09-25", b * 30);
  for (const r of stafGaleri) kirim(padaJam(bulan), REK_GALERI, r, randInt(45, 90) * 100_000, "Gaji staf galeri");
}
for (const [rek, n] of [[REK_ANJANI, 12], [REK_SATRIA, 4], [REK_RIZAL, 4]] as [Rekening, number][]) {
  for (let i = 0; i < n; i++) kirim(padaJam(tglAcak("2025-09-01", "2026-07-24")), rek, pick(rand() < 0.5 ? rekAktifOrang : rekAktifPr), randInt(2, 40) * JUTA, pick(["Belanja", "Bayar sewa", "Pembayaran barang", "Kiriman bulanan"]));
}
for (const rek of PINJOL) {
  for (let i = 0; i < 8; i++) kirim(padaJam(tglAcak("2025-02-01", "2025-11-30"), 7, 23), pick(rekAktifOrang), rek, randInt(5, 60) * 100_000, "Cicilan pinjaman");
  for (let i = 0; i < 8; i++) kirim(padaJam(tglAcak("2025-02-01", "2025-11-30"), 7, 23), rek, pick(rekAktifOrang), randInt(10, 300) * 100_000, "Pencairan pinjaman");
}
// Bisnis Respati & Rani (normal).
for (let i = 0; i < 20; i++) kirim(padaJam(tglAcak(AWAL_TRF, AKHIR)), pick(rekAktifPr), REK_SWH, randInt(50, 900) * JUTA / 10, "Pembayaran kontrak");
for (let i = 0; i < 25; i++) kirim(padaJam(tglAcak(AWAL_TRF, AKHIR)), pick(rekAktifOrang), REK_RANI_PR, randInt(10, 150) * 100_000, "Pesanan katering");
transfer.sort((a, b) => a.waktu - b.waktu);

// ─────────────────────────── verifikasi rantai bukti ───────────────────────────

for (const x of TERTANAM) assert(penduduk.filter((p) => p.nama === x.nama).length === 1, `nama ${x.nama} tidak unik`);
assert(new Set(penduduk.map((x) => x.nik)).size === penduduk.length, "NIK unik");
{
  const hp = penduduk.filter((x) => x.hp).map((x) => x.hp!);
  assert(new Set(hp).size === hp.length, "nomor HP penduduk unik");
  for (const h of hp) assert(simOf.get(h)?.x, `HP penduduk tanpa SIM pribadi: ${h}`);
}
for (const p of perangkat) assert(simOf.has(p.hp), `perangkat tanpa SIM: ${p.hp}`);
for (const t of transfer) assert(t.nominal > 0 && Number.isInteger(t.nominal), "nominal bulat positif");
{
  // Langkah 1: delapan catatan perkara 88.
  const c88 = catatan.filter((c) => c.perkara === "88");
  assert(c88.length === 8, `catatan 88: ${c88.length}`);
  // Langkah 2: lima catatan dengan nomor CORP setelah dinormalkan; hanya dua yang persis '0811-2207-5590'.
  const corp = catatan.filter((c) => c.nomor && normalHp(c.nomor) === CORP);
  assert(corp.length === 5 && corp.every((c) => PAK_R.includes(c)), "5 catatan Pak R.");
  assert(catatan.filter((c) => c.nomor === "0811-2207-5590").length === 2, "2 catatan persis berformat strip");
  assert(catatan.filter((c) => c.nomor && normalHp(c.nomor).endsWith("22075590")).length > 5, "pengecoh Bu Rani");
}
{
  // Langkah 3: 14 joki menulis nomor CORP.
  const p = peserta.filter((x) => normalHp(x.kontak) === CORP);
  assert(p.length === 14 && p.every((x) => JOKI.includes(x.x)), "14 joki");
  assert(peserta.filter((x) => x.kontak === CORP).length < 14 && peserta.filter((x) => x.kontak === CORP).length > 0, "format nomor joki campur");
  assert(peserta.length === 216, `peserta ${peserta.length}`);
}
const efektif = (): Map<Warga, number> => {
  const out = new Map<Warga, number>();
  const jalan = (pr: Perusahaan, faktor: number): void => {
    for (const s of saham.filter((x) => x.pr === pr)) {
      const f = (faktor * s.persen) / 100;
      if (s.nik) out.set(s.nik, (out.get(s.nik) ?? 0) + f);
      else jalan(s.holder!, f);
    }
  };
  jalan(DSK, 100);
  return out;
};
{
  // Langkah 4: nomor CORP milik perusahaan DSK (tanpa NIK).
  assert(SIM_CORP.x === null && SIM_CORP.pr === DSK, "SIM korporat DSK");
  // Langkah 5: kepemilikan efektif.
  const e = efektif();
  assert(e.size === 3, "3 pemilik akhir DSK");
  assert(Math.abs(e.get(RASIMIN)! - 54) < 1e-9 && Math.abs(e.get(RESPATI)! - 32.2) < 1e-9 && Math.abs(e.get(WIDURI)! - 13.8) < 1e-9, "persen efektif");
  for (const pr of perusahaan) {
    const total = saham.filter((s) => s.pr === pr).reduce((s, x) => s + x.persen, 0);
    assert(total === 100, `saham ${pr.nama} = ${total}`);
  }
}
{
  // Langkah 6: pengunjung Anjani ∩ pengurus DSK/PAN/SWH = Gregorius, Rasimin.
  const tamu = new Set(kunjungan.filter((k) => k.binaan === ANJANI.nama).map((k) => k.x));
  const grup = new Set(pengurus.filter((p) => [DSK, PAN, SWH].includes(p.pr)).map((p) => p.x));
  const irisan = [...tamu].filter((x) => grup.has(x)).map((x) => x.nama).sort();
  assert(irisan.join() === ["Gregorius Haloho", "Rasimin"].join(), `irisan: ${irisan.join()}`);
  const semuaPengurus = new Set(pengurus.map((p) => p.x));
  assert([...tamu].filter((x) => semuaPengurus.has(x)).length === 3, "tanpa saring grup: + Hendra");
}
{
  // Langkah 7: setiap catatan Pak R. punya tepat satu transfer bernominal sama ke Adinegoro dalam 0-3 hari, dari PAN.
  const keW = transfer.filter((t) => t.tujuan === REK_ADINEGORO);
  let beda = 0;
  for (const c of PAK_R) {
    const dalam = keW.filter((t) => t.nominal === c.jumlah * JUTA && tgl(t.waktu) >= c.tanggal && tgl(t.waktu) <= tambahHari(c.tanggal, 3));
    assert(dalam.length === 1 && dalam[0]!.asal === REK_PAN, `transfer Pak R. ${c.tanggal}`);
    const pertama = keW.find((t) => t.nominal === c.jumlah * JUTA)!;
    if (pertama.asal !== REK_PAN) beda += 1;
  }
  assert(beda >= 2, `tanpa jendela tanggal hanya ${beda} baris salah`);
  assert(keW.filter((t) => t.asal === REK_PAN).length === 5, "PAN hanya 5x bayar Wisnu");
}
let lolos: { r: Rekening; total: number }[] = [];
{
  // Langkah 8: uang keluar dari rekening beku ke rekening tidak beku; DSK terbesar.
  const m = new Map<Rekening, number>();
  for (const t of transfer) if (t.asal.status === "dibekukan" && t.tujuan.status !== "dibekukan") m.set(t.tujuan, (m.get(t.tujuan) ?? 0) + t.nominal);
  lolos = [...m.entries()].map(([r, total]) => ({ r, total })).sort((a, b) => b.total - a.total);
  assert(lolos[0]!.r === REK_DSK && lolos[0]!.total === TOTAL_DSK, "DSK teratas");
  const tanpaSaring = new Map<Rekening, number>();
  for (const t of transfer) if (t.asal.status === "dibekukan") tanpaSaring.set(t.tujuan, (tanpaSaring.get(t.tujuan) ?? 0) + t.nominal);
  const teratas = [...tanpaSaring.entries()].sort((a, b) => b[1] - a[1])[0]![0];
  assert(teratas !== REK_DSK, "tanpa saring tujuan, rekening beku yang teratas");
}
{
  // Langkah 9: nomor yang SEKALIGUS satu IMEI dengan CORP = nomor Respati; tanpa cek tumpang tindih + Rasimin.
  const corp = perangkat.filter((p) => p.hp === CORP);
  const END = "9999-12-31";
  const bareng = new Set<string>();
  const seImei = new Set<string>();
  for (const a of corp) {
    for (const b of perangkat) {
      if (b.imei !== a.imei || b.hp === a.hp) continue;
      seImei.add(b.hp);
      if (a.mulai < (b.selesai ?? END) && b.mulai < (a.selesai ?? END)) bareng.add(b.hp);
    }
  }
  assert([...bareng].join() === RESPATI.hp, `bareng: ${[...bareng].join()}`);
  assert([...seImei].sort().join() === [RESPATI.hp, RASIMIN.hp].sort().join(), "se-IMEI: Respati + Rasimin");
  const imeiPakai = new Map<string, Set<string>>();
  for (const p of perangkat) imeiPakai.set(p.imei, (imeiPakai.get(p.imei) ?? new Set()).add(p.hp));
  const dual = [...imeiPakai.values()].filter((s) => s.size > 1).length;
  assert(dual > 40, `ponsel dual-SIM biasa: ${dual}`);
}

// ─────────────────────────── tulis berkas ───────────────────────────

mkdirSync(OUT_DIR, { recursive: true });
const HEADER = "-- Dihasilkan oleh scripts/seed/ch12.ts (npm run content:seed:ch12). Jangan diedit manual.";
const files: [string, string][] = [
  ["01_penduduk.sql", insertSql("penduduk", ["nik", "nama", "jenis_kelamin", "tanggal_lahir", "pekerjaan", "alamat", "kelurahan", "no_kk", "nomor_hp"],
    shuffle(penduduk.slice()).map((x) => [x.nik, x.nama, x.jk, x.lahir, x.pekerjaan, x.alamat, x.kelurahan, x.noKk, x.hp]), HEADER)],
  ["02_catatan_wisnu.sql", insertSql("catatan_wisnu", ["id", "halaman", "tanggal", "arah", "pihak", "perkara", "jumlah_juta", "keterangan", "nomor_kontak"],
    catatan.map((c, i) => [i + 1, c.halaman, c.tanggal, c.arah, c.pihak, c.perkara, c.jumlah, c.ket, c.nomor]), HEADER)],
  ["03_sesi_lelang.sql", insertSql("sesi_lelang", ["id", "nama", "tanggal", "lokasi"],
    SESI.map(([id, nama, tanggal]) => [id, nama, tanggal, LOKASI_SESI[id] ?? "Galeri Sekar Arum, Sekar Melati"]), HEADER)],
  ["04_peserta_lelang.sql", insertSql("peserta_lelang", ["nomor_peserta", "sesi_id", "nik", "tanggal_daftar", "nomor_kontak"],
    peserta.map((p) => [p.nomor, p.sesi, p.x.nik, p.daftar, p.kontak]), HEADER)],
  ["05_perusahaan.sql", insertSql("perusahaan", ["id", "nama", "jenis", "tanggal_berdiri", "kelurahan"],
    perusahaan.slice().sort((a, b) => a.id.localeCompare(b.id)).map((p) => [p.id, p.nama, p.jenis, p.berdiri, p.kel]), HEADER)],
  ["06_kepemilikan_saham.sql", insertSql("kepemilikan_saham", ["perusahaan_id", "pemegang_nik", "pemegang_perusahaan_id", "persen"],
    saham.map((s) => [s.pr.id, s.nik?.nik ?? null, s.holder?.id ?? null, s.persen]), HEADER)],
  ["07_pengurus_perusahaan.sql", insertSql("pengurus_perusahaan", ["perusahaan_id", "nik", "jabatan", "mulai", "selesai"],
    pengurus.map((p) => [p.pr.id, p.x.nik, p.jabatan, p.mulai, p.selesai]), HEADER)],
  ["08_kartu_sim.sql", insertSql("kartu_sim", ["nomor_hp", "nik", "perusahaan_id", "operator", "jenis", "tanggal_registrasi"],
    shuffle(sim.slice()).map((s) => [s.hp, s.x?.nik ?? null, s.pr?.id ?? null, s.operator, s.jenis, s.daftar]), HEADER)],
  ["09_log_perangkat.sql", insertSql("log_perangkat", ["id", "imei", "nomor_hp", "mulai", "selesai"],
    perangkat.map((p, i) => [i + 1, p.imei, p.hp, p.mulai, p.selesai]), HEADER)],
  ["10_rekening.sql", insertSql("rekening", ["nomor_rekening", "bank", "nik_pemilik", "perusahaan_id", "nama_pemilik", "tanggal_buka", "status"],
    shuffle(rekening.slice()).map((r) => [r.nomor, r.bank, r.x?.nik ?? null, r.pr?.id ?? null, r.nama, r.buka, r.status]), HEADER)],
  ["11_transfer.sql", insertSql("transfer", ["id", "waktu", "rekening_asal", "rekening_tujuan", "nominal", "berita"],
    transfer.map((t, i) => [i + 1, fmt(t.waktu), t.asal.nomor, t.tujuan.nomor, t.nominal, t.berita]), HEADER)],
  ["12_kunjungan_rutan.sql", insertSql("kunjungan_rutan", ["id", "waktu", "nik_pengunjung", "nama_warga_binaan", "hubungan", "keperluan"],
    kunjungan.map((k, i) => [i + 1, fmt(k.waktu), k.x.nik, k.binaan, k.hubungan, k.keperluan]), HEADER)],
];
for (const [name, sql] of files) writeFileSync(path.join(OUT_DIR, name), sql);

const totalLolos = lolos.reduce((s, x) => s + x.total, 0);
console.log("seed ch12 — selesai:");
console.log(`  penduduk ${penduduk.length} · catatan ${catatan.length} (halaman terakhir ${HALAMAN_TERAKHIR}) · peserta ${peserta.length} · perusahaan ${perusahaan.length} · saham ${saham.length} · pengurus ${pengurus.length}`);
console.log(`  sim ${sim.length} · perangkat ${perangkat.length} · rekening ${rekening.length} · transfer ${transfer.length} · kunjungan ${kunjungan.length}`);
console.log(`  DSK ${DSK.id} · PAN ${PAN.id} · SWH ${SWH.id} · rek PAN ${REK_PAN.nomor} · rek Adinegoro ${REK_ADINEGORO.nomor} · rek DSK ${REK_DSK.nomor}`);
console.log(`  HP Respati ${RESPATI.hp} · HP Rasimin ${RASIMIN.hp} · IMEI dual ${IMEI_DUAL} · IMEI kantor ${IMEI_KANTOR}`);
console.log(`  catatan Pak R. id: ${PAK_R.map((c) => catatan.indexOf(c) + 1).join(", ")} · perkara 88 id: ${catatan.flatMap((c, i) => (c.perkara === "88" ? [i + 1] : [])).join(", ")}`);
console.log(`  lolos: ${lolos.length} rekening, total ${totalLolos}, DSK ${TOTAL_DSK} (${((100 * TOTAL_DSK) / totalLolos).toFixed(1)}%)`);
void KELUAR_88;
