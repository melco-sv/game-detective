#!/usr/bin/env -S npx tsx
/**
 * Generator data seed Bab 10 — "Kunci Tamu di Menara Bahari".
 *
 * Deterministik: PRNG mulberry32 dengan seed tetap, jadi menjalankan ulang
 * script ini menghasilkan berkas SQL yang byte-per-byte sama. Hasilnya
 * ditulis ke content/chapters/10-kunci-tamu-menara-bahari/seed/*.sql dan DI-COMMIT.
 *
 * Pemakaian: `npm run content:seed:ch10` lalu `npm run content:build`.
 *
 * Rantai bukti (data tertanam):
 * - Lima unit Apartemen Menara Bahari dibobol saat pemiliknya pergi (25 Jul - 22 Agu 2026).
 *   Pintu tidak dirusak: di log kunci pintar (payload JSON) pintu dibuka dengan kunci tamu,
 *   alarm dimatikan lalu dinyalakan lagi oleh kode yang sama.
 * - Ketujuh kunci tamu "nakal" dibuat akun admin ADM-01 (Sutrisno Hadiwijaya, manajer gedung)
 *   larut malam, dengan izin JSON ["buka","nonaktif_alarm"]. Dua belum dipakai: target
 *   berikutnya (21-07 milik hakim Paramita Kusumastuti, dan 09-11).
 * - Sesi ADM-01 dari tiga perangkat: PC kantor dan ponsel Sutrisno (siang, kadang petang),
 *   dan DV-X yang HANYA dipakai malam. DV-X juga dipakai login akun penghuni unit 14-02
 *   (atas nama Hartini Wulandari, 69 th).
 * - Log lift: di setiap pembobolan, satu kartu akses naik ke lantai korban 4-9 menit sebelum
 *   pintu dibuka: kartu Yudistira Anggara (anak Hartini, teknisi sistem keamanan, 14-02).
 *   Kunci tamu nakal tidak punya izin lift, jadi ia memakai kartunya sendiri.
 * - Barang curian (nomor seri di JSON laporan) muncul di lapak daring yang nomornya milik
 *   Yudistira.
 * - Pengecoh: Sutrisno (akunnya dipakai), Hartini (pemilik akun 14-02), Darto Suwignyo (satpam,
 *   patroli lift di 3 dari 5 malam), Sri Rejeki Lestaluhu (ART, membuka 11-05 dengan kartu),
 *   Yosef Matulessy (teknisi vendor, kunci mode_servis siang hari), Nirmala Sitepu (ADM-02).
 *
 * Semua nama, NIK, merek, model, dan nomor seri FIKTIF. Semua tokoh dewasa.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const OUT_DIR = path.resolve(import.meta.dirname, "..", "..", "content", "chapters", "10-kunci-tamu-menara-bahari", "seed");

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

const rand = mulberry32(20260824);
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
const MENIT = 60;
const BASE_MS = Date.UTC(2026, 0, 1);
const fmt = (t: number): string => new Date(BASE_MS + t * 1000).toISOString().slice(0, 19).replace("T", " ");
const tgl = (t: number): string => fmt(t).slice(0, 10);
/** 'YYYY-MM-DD[ HH:MM[:SS]]' -> detik. */
const w = (s: string): number => {
  const full = s.length === 10 ? `${s}T00:00:00` : `${s.replace(" ", "T")}${s.length === 16 ? ":00" : ""}`;
  return (Date.parse(`${full}Z`) - BASE_MS) / 1000;
};
const jamDari = (t: number): number => Math.floor((((t % HARI) + HARI) % HARI) / JAM);
const AWAL_DATA = w("2026-07-20");
const AKHIR_DATA = w("2026-08-23 23:59:59");
const HARI_DATA = Math.round((w("2026-08-24") - AWAL_DATA) / HARI);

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
/** JSON ringkas dengan urutan kunci tetap (sesuai urutan properti objek). */
const js = (v: unknown): string => JSON.stringify(v);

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

interface Warga { nik: string; nama: string; jk: "L" | "P"; lahir: string; pekerjaan: string; alamat: string; kelurahan: string; noKk: string; hp: string | null }
function newWarga(nama: string, jk: "L" | "P", lahir: string, pekerjaan: string, alamat: string, kel: string, kk?: string): Warga {
  return { nik: newNik(kel, lahir, jk), nama, jk, lahir, pekerjaan, alamat, kelurahan: kel, noKk: kk ?? newKk(kel), hp: newHp() };
}
const umurPada2026 = (x: Warga): number => 2026 - Number(x.lahir.slice(0, 4));
const acakNama = (jk: "L" | "P"): string => `${jk === "L" ? pick(NAMA_L) : pick(NAMA_P)} ${pick(NAMA_BELAKANG)}`;
const acakLahir = (dari: number, sampai: number): string => `${randInt(dari, sampai)}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))}`;

// ─────────────────────────── tokoh ───────────────────────────

const KEL_MB = "Tanjung Baruna";
const ALAMAT_MB = (u: string): string => `Apartemen Menara Bahari Unit ${u}`;

const KK_14_02 = newKk(KEL_MB);
const HARTINI = newWarga("Hartini Wulandari", "P", "1956-10-02", "Pensiunan guru", ALAMAT_MB("14-02"), KEL_MB, KK_14_02);
const YUDIS = newWarga("Yudistira Anggara", "L", "1991-05-14", "Teknisi sistem keamanan", ALAMAT_MB("14-02"), KEL_MB, KK_14_02);
const SUTRISNO = newWarga("Sutrisno Hadiwijaya", "L", "1972-03-19", "Manajer pengelola gedung", "Jl. Kenari No. 40", "Dermaga");
const NIRMALA = newWarga("Nirmala Sitepu", "P", "1987-08-08", "Staf pengelola gedung", "Jl. Seruni No. 12", "Pesisir Baruna");
const DARTO = newWarga("Darto Suwignyo", "L", "1969-12-01", "Satpam", "Gg. Damai No. 4", "Dermaga");
const SRI = newWarga("Sri Rejeki Lestaluhu", "P", "1979-04-22", "Asisten rumah tangga", "Jl. Anggrek No. 19", KEL_MB);
const YOSEF = newWarga("Yosef Matulessy", "L", "1988-06-30", "Teknisi kunci pintar", "Jl. Mahoni No. 61", "Pesisir Baruna");
const PARAMITA = newWarga("Paramita Kusumastuti", "P", "1975-01-09", "Hakim", ALAMAT_MB("21-07"), KEL_MB);
const TERTANAM = [HARTINI, YUDIS, SUTRISNO, NIRMALA, DARTO, SRI, YOSEF, PARAMITA];
const PLANTED_NAMES = new Set(TERTANAM.map((x) => x.nama.toLowerCase()));

const penduduk: Warga[] = [...TERTANAM];
function wargaAcak(kel: string, alamat?: string, kk?: string, lahir?: string): Warga {
  for (;;) {
    const jk: "L" | "P" = rand() < 0.5 ? "L" : "P";
    const nama = acakNama(jk);
    if (PLANTED_NAMES.has(nama.toLowerCase())) continue;
    const lh = lahir ?? acakLahir(1950, 2004);
    const x = newWarga(nama, jk, lh, umurPada2026({ lahir: lh } as Warga) < 22 ? "Mahasiswa" : pick(PEKERJAAN), alamat ?? `${pick(JALAN)} No. ${randInt(1, 160)}`, kel, kk);
    if (rand() < 0.05) x.hp = null;
    penduduk.push(x);
    return x;
  }
}

// ─────────────────────────── unit & penghuni ───────────────────────────

interface Unit { kode: string; lantai: number; nomor: number; tipe: string; pemilik: Warga; penghuni: Warga[]; statusPenghuni: Map<Warga, string>; alarm: boolean }
const KORBAN = ["06-04", "19-09", "11-05", "22-12", "03-08"] as const;
const TARGET = ["21-07", "09-11"] as const;
const WAJIB_ISI = new Set<string>([...KORBAN, ...TARGET, "14-02"]);
const units: Unit[] = [];
const kosong: string[] = [];
for (let lantai = 2; lantai <= 25; lantai++) {
  for (let nomor = 1; nomor <= 12; nomor++) {
    const kode = `${pad(lantai)}-${pad(nomor)}`;
    const tipe = nomor <= 2 ? "3BR" : nomor <= 6 ? "2BR" : nomor <= 10 ? "1BR" : "Studio";
    if (!WAJIB_ISI.has(kode) && rand() < 0.12) {
      kosong.push(kode);
      continue;
    }
    const status = new Map<Warga, string>();
    let pemilik: Warga;
    const penghuni: Warga[] = [];
    if (kode === "14-02") {
      pemilik = HARTINI;
      penghuni.push(HARTINI, YUDIS);
      status.set(HARTINI, "pemilik");
      status.set(YUDIS, "keluarga");
    } else if (kode === "21-07") {
      pemilik = PARAMITA;
      penghuni.push(PARAMITA);
      status.set(PARAMITA, "pemilik");
      const kel = wargaAcak(KEL_MB, ALAMAT_MB(kode), PARAMITA.noKk);
      penghuni.push(kel);
      status.set(kel, "keluarga");
    } else if (!(KORBAN as readonly string[]).includes(kode) && rand() < 0.25) {
      // Disewakan: pemilik tinggal di tempat lain.
      pemilik = wargaAcak(pick(SEMUA_KEL));
      const kk = newKk(KEL_MB);
      const n = tipe === "Studio" ? 1 : randInt(1, 3);
      for (let i = 0; i < n; i++) {
        const x = wargaAcak(KEL_MB, ALAMAT_MB(kode), kk, i === 0 ? acakLahir(1965, 2000) : undefined);
        penghuni.push(x);
        status.set(x, "penyewa");
      }
    } else {
      pemilik = wargaAcak(KEL_MB, ALAMAT_MB(kode), undefined, acakLahir(1955, 1995));
      penghuni.push(pemilik);
      status.set(pemilik, "pemilik");
      const n = tipe === "Studio" ? 0 : randInt(0, tipe === "3BR" ? 3 : 2);
      for (let i = 0; i < n; i++) {
        const x = wargaAcak(KEL_MB, ALAMAT_MB(kode), pemilik.noKk);
        penghuni.push(x);
        status.set(x, "keluarga");
      }
    }
    const alarm = WAJIB_ISI.has(kode) || rand() < 0.35;
    units.push({ kode, lantai, nomor, tipe, pemilik, penghuni, statusPenghuni: status, alarm });
  }
}
const unitBy = new Map(units.map((u) => [u.kode, u]));
const U = (k: string): Unit => unitBy.get(k)!;
while (penduduk.length < 3200) wargaAcak(pick(SEMUA_KEL));

// ─────────────────────────── kartu akses ───────────────────────────

interface Kartu { id: string; nik: string; unit: string | null; jenis: string; terbit: string }
const kartuList: { x: Warga; unit: string | null; jenis: string }[] = [];
for (const u of units) for (const x of u.penghuni) if (umurPada2026(x) >= 15) kartuList.push({ x, unit: u.kode, jenis: "penghuni" });
kartuList.push({ x: DARTO, unit: null, jenis: "staf" });
kartuList.push({ x: SRI, unit: "11-05", jenis: "tamu tetap" });
kartuList.push({ x: SUTRISNO, unit: null, jenis: "staf" });
kartuList.push({ x: NIRMALA, unit: null, jenis: "staf" });
const STAF_KEBERSIHAN: Warga[] = [];
for (let i = 0; i < 4; i++) {
  const x = wargaAcak(pick(["Dermaga", "Pesisir Baruna", "Tanjung Baruna"]));
  x.pekerjaan = "Petugas kebersihan";
  STAF_KEBERSIHAN.push(x);
  kartuList.push({ x, unit: null, jenis: "staf" });
}
shuffle(kartuList);
const kartu: Kartu[] = kartuList.map((k, i) => ({
  id: `KA-${pad(i + 101, 4)}`, nik: k.x.nik, unit: k.unit, jenis: k.jenis,
  terbit: `${randInt(2019, 2025)}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))}`,
}));
const kartuOf = new Map<string, Kartu>(kartu.map((k) => [k.nik, k]));
const KA_YUDIS = kartuOf.get(YUDIS.nik)!;
const KA_DARTO = kartuOf.get(DARTO.nik)!;
const KA_SRI = kartuOf.get(SRI.nik)!;

// ─────────────────────────── akun aplikasi & perangkat ───────────────────────────

interface Akun { id: string; nik: string; unit: string | null; peran: string; dibuat: string }
interface Perangkat { id: string; info: { os: string; model: string; versi_app: string } }
const usedDv = new Set<string>();
function newPerangkat(model: string, os: string): Perangkat {
  let id = "";
  do id = `DV-${randInt(0, 0xffffff).toString(16).toUpperCase().padStart(6, "0")}`;
  while (usedDv.has(id));
  usedDv.add(id);
  return { id, info: { os, model, versi_app: pick(["3.7.4", "3.8.0", "3.8.1"]) } };
}
const MODEL: [string, string][] = [
  ["Nusa N7", "Android 14"], ["Nusa N5 Lite", "Android 13"], ["Garuda G12", "Android 15"], ["Garuda G9", "Android 13"],
  ["Kirana K3", "Android 12"], ["Kirana K5 Pro", "Android 15"], ["Samudra S20", "Android 14"], ["Samudra S11", "Android 13"],
  ["Lontar L2", "LontarOS 6"], ["Lontar L4 Max", "LontarOS 7"],
];
const ponselAcak = (): Perangkat => {
  const [m, os] = pick(MODEL);
  return newPerangkat(m, os);
};

const akunPenghuni: { u: Unit; x: Warga }[] = [];
for (const u of units) {
  const x = u.penghuni.find((p) => u.statusPenghuni.get(p) === "pemilik") ?? u.penghuni[0]!;
  akunPenghuni.push({ u, x });
}
shuffle(akunPenghuni);
const akun: Akun[] = akunPenghuni.map(({ u, x }, i) => ({
  id: `P-${pad(i + 101, 4)}`, nik: x.nik, unit: u.kode, peran: "penghuni",
  dibuat: `${randInt(2022, 2025)}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))}`,
}));
const akunUnit = new Map(akun.map((a) => [a.unit!, a]));
const ADM1: Akun = { id: "ADM-01", nik: SUTRISNO.nik, unit: null, peran: "pengelola", dibuat: "2022-01-10" };
const ADM2: Akun = { id: "ADM-02", nik: NIRMALA.nik, unit: null, peran: "pengelola", dibuat: "2023-06-05" };
const TK1: Akun = { id: "TK-01", nik: YOSEF.nik, unit: null, peran: "teknisi vendor", dibuat: "2022-01-10" };
akun.push(ADM1, ADM2, TK1);
const AKUN_14_02 = akunUnit.get("14-02")!;

const perangkatAkun = new Map<string, Perangkat[]>();
for (const a of akun) if (a.peran === "penghuni") perangkatAkun.set(a.id, rand() < 0.3 ? [ponselAcak(), ponselAcak()] : [ponselAcak()]);
const DV_HARTINI = newPerangkat("Nusa N5 Lite", "Android 13");
perangkatAkun.set(AKUN_14_02.id, [DV_HARTINI]);
const DV_X = newPerangkat("Kirana K5 Pro", "Android 15");
const DV_PC = newPerangkat("PC Kantor Pengelola", "Windows 11");
const DV_SUT = newPerangkat("Garuda G12", "Android 15");
const DV_NIR = newPerangkat("Samudra S20", "Android 14");
const DV_NIR_PC = newPerangkat("PC Kantor Pengelola", "Windows 11");
const DV_YOSEF = newPerangkat("Tablet Servis KunciKita", "Android 14");

interface Sesi { akun: string; waktu: number; dv: Perangkat; ip: string }
const sesi: Sesi[] = [];
const ipRumah = (): string => `10.88.${randInt(2, 25)}.${randInt(2, 250)}`;
const IP_KANTOR = "10.10.0.5";
const jamAcak = (h0: number, h1: number): number => h0 * JAM + randInt(0, (h1 - h0) * JAM - 1);
const jamRamai = (): number => {
  const r = rand();
  if (r < 0.15) return jamAcak(6, 9);
  if (r < 0.45) return jamAcak(9, 17);
  if (r < 0.9) return jamAcak(17, 23);
  return jamAcak(23, 24);
};
for (const a of akun) {
  if (a.peran !== "penghuni") continue;
  const dvs = perangkatAkun.get(a.id)!;
  const ip = ipRumah();
  for (let d = 0; d < HARI_DATA; d++) if (rand() < 0.3) sesi.push({ akun: a.id, waktu: AWAL_DATA + d * HARI + jamRamai(), dv: pick(dvs), ip });
}
// Pengelola: PC kantor jam kerja hari kerja, ponsel siang hingga petang.
function sesiPengelola(a: Akun, pc: Perangkat, hp: Perangkat): void {
  for (let d = 0; d < HARI_DATA; d++) {
    const t0 = AWAL_DATA + d * HARI;
    const dow = new Date(BASE_MS + t0 * 1000).getUTCDay();
    if (dow !== 0) for (let i = randInt(2, 4); i > 0; i--) sesi.push({ akun: a.id, waktu: t0 + jamAcak(8, 17), dv: pc, ip: IP_KANTOR });
    if (rand() < 0.6) sesi.push({ akun: a.id, waktu: t0 + jamAcak(7, 18), dv: hp, ip: `10.70.${randInt(1, 9)}.${randInt(2, 250)}` });
    if (rand() < 0.2) sesi.push({ akun: a.id, waktu: t0 + jamAcak(19, 22), dv: hp, ip: `10.70.${randInt(1, 9)}.${randInt(2, 250)}` });
  }
}
sesiPengelola(ADM1, DV_PC, DV_SUT);
sesiPengelola(ADM2, DV_NIR_PC, DV_NIR);
// DV-X juga sesekali membuka akun ibunya (siang).
for (const s of ["2026-07-22 10:14:52", "2026-07-29 16:40:03", "2026-08-04 09:22:47", "2026-08-11 13:05:30", "2026-08-20 17:48:11"]) {
  sesi.push({ akun: AKUN_14_02.id, waktu: w(s), dv: DV_X, ip: "10.88.14.21" });
}

// ─────────────────────────── jadwal pergi & pembobolan ───────────────────────────

interface Pergi { unit: string; mulai: number; selesai: number }
interface Bobol { unit: string; pergi: Pergi; buat: number; berlakuMulai: number; berlakuSampai: number; buka: number; kode: string }
const usedKode = new Set<string>();
const kodeBaru = (): string => {
  let k = "";
  do k = `KT-${pad(randInt(10000, 99999), 5)}`;
  while (usedKode.has(k));
  usedKode.add(k);
  return k;
};
const PLAN: [string, string, string, string, string][] = [
  // unit, pergi, pulang, kunci dibuat, pintu dibuka
  ["06-04", "2026-07-24 06:12:40", "2026-07-28 19:41:05", "2026-07-24 23:52:31", "2026-07-26 01:37:12"],
  ["19-09", "2026-07-31 05:47:18", "2026-08-03 21:12:44", "2026-07-31 23:15:09", "2026-08-01 02:12:36"],
  ["11-05", "2026-08-06 07:30:02", "2026-08-10 18:05:51", "2026-08-05 23:58:20", "2026-08-09 00:48:03"],
  ["22-12", "2026-08-13 04:55:37", "2026-08-16 20:30:12", "2026-08-12 23:20:44", "2026-08-14 02:31:58"],
  ["03-08", "2026-08-18 06:02:29", "2026-08-22 16:48:30", "2026-08-17 00:15:06", "2026-08-19 01:22:41"],
];
const bobol: Bobol[] = PLAN.map(([unit, p0, p1, buat, buka]) => {
  const pergi: Pergi = { unit, mulai: w(p0), selesai: w(p1) };
  const t = w(buka);
  const mulaiHari = Math.floor(t / HARI) * HARI - HARI;
  return { unit, pergi, buat: w(buat), berlakuMulai: mulaiHari, berlakuSampai: mulaiHari + 2 * HARI - 1, buka: t, kode: kodeBaru() };
});
const TARGET_KEY = [
  { unit: "21-07", buat: w("2026-08-22 23:47:15"), berlakuMulai: w("2026-08-26"), berlakuSampai: w("2026-08-27 23:59:59"), kode: kodeBaru() },
  { unit: "09-11", buat: w("2026-08-22 23:49:02"), berlakuMulai: w("2026-08-29"), berlakuSampai: w("2026-08-30 23:59:59"), kode: kodeBaru() },
];
// Sesi malam DV-X di ADM-01: setiap pembuatan kunci + beberapa sesi "mengintip" status alarm.
for (const b of bobol) sesi.push({ akun: ADM1.id, waktu: b.buat - randInt(90, 240), dv: DV_X, ip: "10.88.14.21" });
sesi.push({ akun: ADM1.id, waktu: TARGET_KEY[0]!.buat - 160, dv: DV_X, ip: "10.88.14.21" });
for (const s of ["2026-07-21 23:41:27", "2026-07-27 00:30:55", "2026-08-08 22:57:40", "2026-08-21 23:36:18"]) {
  sesi.push({ akun: ADM1.id, waktu: w(s), dv: DV_X, ip: "10.88.14.21" });
}
// Teknisi vendor: tablet servis, siang.
for (let d = 0; d < HARI_DATA; d++) if (rand() < 0.35) sesi.push({ akun: TK1.id, waktu: AWAL_DATA + d * HARI + jamAcak(9, 16), dv: DV_YOSEF, ip: IP_KANTOR });

// Kepergian lain (bukan korban): 12% unit pergi 2-5 hari.
const pergiList: Pergi[] = bobol.map((b) => b.pergi);
for (const u of units) {
  if ((KORBAN as readonly string[]).includes(u.kode) || u.kode === "14-02") continue;
  if (rand() < 0.12) {
    const mulai = AWAL_DATA + randInt(1, HARI_DATA - 6) * HARI + jamAcak(5, 10);
    pergiList.push({ unit: u.kode, mulai, selesai: mulai + randInt(2, 5) * HARI + randInt(0, 10 * JAM) });
  }
}
const pergiUnit = new Map<string, Pergi[]>();
for (const p of pergiList) pergiUnit.set(p.unit, [...(pergiUnit.get(p.unit) ?? []), p]);
const sedangPergi = (unit: string, t: number): boolean => (pergiUnit.get(unit) ?? []).some((p) => t >= p.mulai - 2 * HARI && t <= p.selesai + HARI);
const pergiKetat = (unit: string, t: number): boolean => (pergiUnit.get(unit) ?? []).some((p) => t >= p.mulai && t <= p.selesai);

// ─────────────────────────── kunci tamu ───────────────────────────

interface KunciTamu { kode: string; unit: string; oleh: string; dibuat: number; mulai: number; sampai: number; izin: string[] }
const kunciTamu: KunciTamu[] = [];
for (const a of akun) {
  if (a.peran !== "penghuni") continue;
  for (let d = 0; d < HARI_DATA; d++) {
    if (rand() >= 0.08) continue;
    const dibuat = AWAL_DATA + d * HARI + jamAcak(7, 22);
    if (pergiKetat(a.unit!, dibuat)) continue;
    const mulai = Math.floor(dibuat / HARI) * HARI + randInt(0, 1) * HARI;
    const r = rand();
    const izin = r < 0.5 ? ["buka"] : r < 0.9 ? ["buka", "akses_lift"] : ["buka", "akses_lift", "jadwal_alarm"];
    kunciTamu.push({ kode: kodeBaru(), unit: a.unit!, oleh: a.id, dibuat, mulai, sampai: mulai + randInt(1, 3) * HARI - 1, izin });
  }
}
// Kunci servis resmi (siang).
for (let i = 0; i < 46; i++) {
  const oleh = pick([ADM1, ADM1, ADM2, TK1]);
  const u = pick(units);
  const dibuat = AWAL_DATA + randInt(0, HARI_DATA - 1) * HARI + jamAcak(8, 16);
  if (sedangPergi(u.kode, dibuat)) continue;
  const mulai = Math.floor(dibuat / HARI) * HARI;
  kunciTamu.push({ kode: kodeBaru(), unit: u.kode, oleh: oleh.id, dibuat, mulai, sampai: mulai + HARI - 1, izin: ["buka", "akses_lift", "mode_servis"] });
}
for (const b of bobol) kunciTamu.push({ kode: b.kode, unit: b.unit, oleh: ADM1.id, dibuat: b.buat, mulai: b.berlakuMulai, sampai: b.berlakuSampai, izin: ["buka", "nonaktif_alarm"] });
for (const t of TARGET_KEY) kunciTamu.push({ kode: t.kode, unit: t.unit, oleh: ADM1.id, dibuat: t.buat, mulai: t.berlakuMulai, sampai: t.berlakuSampai, izin: ["nonaktif_alarm", "buka"] });

// ─────────────────────────── log kunci & lift ───────────────────────────

interface LogKunci { waktu: number; unit: string; payload: Record<string, string | number> }
interface Lift { waktu: number; kartu: string; asal: number; tujuan: number }
const logKunci: LogKunci[] = [];
const lift: Lift[] = [];
const baterai = new Map<string, number>();
const bat = (unit: string): number => {
  let b = baterai.get(unit) ?? randInt(55, 100);
  b -= rand() < 0.08 ? 1 : 0;
  if (b < 9) b = 100; // ganti baterai
  baterai.set(unit, b);
  return b;
};
function masuk(u: Unit, t: number, siapa: Warga): void {
  const r = rand();
  const k = kartuOf.get(siapa.nik);
  const a = akunUnit.get(u.kode)!;
  let payload: Record<string, string | number>;
  if (k && r < 0.55) payload = { aksi: "buka", metode: "kartu", kartu: k.id, baterai: bat(u.kode) };
  else if (r < 0.8) payload = { aksi: "buka", metode: "pin", baterai: bat(u.kode) };
  else payload = { aksi: "buka", metode: "aplikasi", akun: a.id, baterai: bat(u.kode) };
  logKunci.push({ waktu: t, unit: u.kode, payload });
  logKunci.push({ waktu: t + randInt(40, 150), unit: u.kode, payload: { aksi: "kunci", metode: "otomatis", baterai: bat(u.kode) } });
  if (k) lift.push({ waktu: t - randInt(60, 240), kartu: k.id, asal: 1, tujuan: u.lantai });
}
for (const u of units) {
  const orang = u.penghuni.filter((x) => umurPada2026(x) >= 12);
  for (let d = 0; d < HARI_DATA; d++) {
    const t0 = AWAL_DATA + d * HARI;
    const n = randInt(1, 4);
    for (let i = 0; i < n; i++) {
      const t = t0 + (rand() < 0.04 ? jamAcak(0, 3) : jamAcak(6, 24));
      if (pergiKetat(u.kode, t) || t > AKHIR_DATA) continue;
      const siapa = pick(orang);
      masuk(u, t, siapa);
      // Keluar lebih dulu hari itu (naik lift turun ke lobi).
      const k = kartuOf.get(siapa.nik);
      const keluar = t - randInt(2 * JAM, 9 * JAM);
      if (k && keluar > t0 + 5 * JAM && !pergiKetat(u.kode, keluar)) lift.push({ waktu: keluar, kartu: k.id, asal: u.lantai, tujuan: 1 });
    }
    if (rand() < 0.03) logKunci.push({ waktu: t0 + jamAcak(1, 23), unit: u.kode, payload: { aksi: "baterai_lemah", baterai: randInt(10, 19) } });
  }
}
// Kepergian: alarm aktif saat berangkat, nonaktif saat pulang (unit beralarm).
for (const p of pergiList) {
  const u = U(p.unit);
  const a = akunUnit.get(u.kode)!;
  logKunci.push({ waktu: p.mulai - randInt(60, 120), unit: u.kode, payload: { aksi: "kunci", metode: "otomatis", baterai: bat(u.kode) } });
  if (u.alarm) {
    logKunci.push({ waktu: p.mulai - randInt(5, 50), unit: u.kode, payload: { aksi: "alarm", status: "aktif", oleh: a.id } });
    logKunci.push({ waktu: p.selesai + randInt(30, 90), unit: u.kode, payload: { aksi: "alarm", status: "nonaktif", oleh: a.id } });
  }
  if (p.selesai <= AKHIR_DATA) {
    logKunci.push({ waktu: p.selesai + randInt(100, 200), unit: u.kode, payload: { aksi: "buka", metode: "aplikasi", akun: a.id, baterai: bat(u.kode) } });
    logKunci.push({ waktu: p.selesai + randInt(260, 400), unit: u.kode, payload: { aksi: "kunci", metode: "otomatis", baterai: bat(u.kode) } });
  }
}
// Pemakaian kunci tamu resmi.
for (const k of kunciTamu) {
  if (k.oleh === ADM1.id && k.izin.includes("nonaktif_alarm")) continue;
  const pakai = rand() < 0.75 ? randInt(1, 2) : 0;
  for (let i = 0; i < pakai; i++) {
    const t = k.mulai + randInt(0, Math.floor((k.sampai - k.mulai) / HARI)) * HARI + jamAcak(8, 20);
    if (t > AKHIR_DATA || t < k.dibuat || pergiKetat(k.unit, t)) continue;
    const u = U(k.unit);
    logKunci.push({ waktu: t, unit: k.unit, payload: { aksi: "buka", metode: "kunci_tamu", kode: k.kode, baterai: bat(k.unit) } });
    logKunci.push({ waktu: t + randInt(40, 150), unit: k.unit, payload: { aksi: "kunci", metode: "otomatis", baterai: bat(k.unit) } });
    if (k.izin.includes("akses_lift")) lift.push({ waktu: t - randInt(60, 200), kartu: k.kode, asal: 1, tujuan: u.lantai });
  }
}
// Sri menyiram tanaman di 11-05 (sore, sebelum pembobolan).
{
  const t = w("2026-08-07 16:10:33");
  logKunci.push({ waktu: t - 25, unit: "11-05", payload: { aksi: "alarm", status: "nonaktif", oleh: KA_SRI.id } });
  logKunci.push({ waktu: t, unit: "11-05", payload: { aksi: "buka", metode: "kartu", kartu: KA_SRI.id, baterai: bat("11-05") } });
  logKunci.push({ waktu: t + 95, unit: "11-05", payload: { aksi: "kunci", metode: "otomatis", baterai: bat("11-05") } });
  logKunci.push({ waktu: t + 41 * MENIT, unit: "11-05", payload: { aksi: "kunci", metode: "otomatis", baterai: bat("11-05") } });
  logKunci.push({ waktu: t + 42 * MENIT, unit: "11-05", payload: { aksi: "alarm", status: "aktif", oleh: KA_SRI.id } });
  lift.push({ waktu: t - 170, kartu: KA_SRI.id, asal: 1, tujuan: 11 });
  lift.push({ waktu: t + 43 * MENIT, kartu: KA_SRI.id, asal: 11, tujuan: 1 });
}
// Pembobolan.
const DARTO_MALAM = new Set(["06-04", "19-09", "22-12"]);
for (const b of bobol) {
  const u = U(b.unit);
  const t = b.buka;
  const keluar = t + randInt(24, 31) * MENIT;
  logKunci.push({ waktu: t - randInt(15, 40), unit: b.unit, payload: { aksi: "alarm", status: "nonaktif", oleh: b.kode } });
  logKunci.push({ waktu: t, unit: b.unit, payload: { aksi: "buka", metode: "kunci_tamu", kode: b.kode, baterai: bat(b.unit) } });
  logKunci.push({ waktu: t + randInt(50, 110), unit: b.unit, payload: { aksi: "kunci", metode: "otomatis", baterai: bat(b.unit) } });
  logKunci.push({ waktu: keluar, unit: b.unit, payload: { aksi: "kunci", metode: "otomatis", baterai: bat(b.unit) } });
  logKunci.push({ waktu: keluar + randInt(20, 60), unit: b.unit, payload: { aksi: "alarm", status: "aktif", oleh: b.kode } });
  lift.push({ waktu: t - randInt(4 * MENIT, 9 * MENIT), kartu: KA_YUDIS.id, asal: 14, tujuan: u.lantai });
  lift.push({ waktu: keluar + randInt(60, 180), kartu: KA_YUDIS.id, asal: u.lantai, tujuan: 14 });
  if (DARTO_MALAM.has(b.unit)) lift.push({ waktu: t - randInt(10 * MENIT, 13 * MENIT), kartu: KA_DARTO.id, asal: 1, tujuan: u.lantai });
}
// Patroli satpam: tiap malam 23.10, 01.10, 03.10 ke beberapa lantai acak.
for (let d = 0; d < HARI_DATA; d++) {
  for (const h of [23, 25, 27]) {
    let t = AWAL_DATA + d * HARI + h * JAM + randInt(0, 20 * MENIT);
    if (t > AKHIR_DATA) continue;
    let dari = 1;
    for (let i = randInt(2, 4); i > 0; i--) {
      const ke = randInt(2, 25);
      if (ke !== dari) lift.push({ waktu: t, kartu: KA_DARTO.id, asal: dari, tujuan: ke });
      dari = ke;
      t += randInt(6, 14) * MENIT;
    }
    lift.push({ waktu: t, kartu: KA_DARTO.id, asal: dari, tujuan: 1 });
  }
}
// Petugas kebersihan: pagi.
for (let d = 0; d < HARI_DATA; d++) {
  for (const s of STAF_KEBERSIHAN) {
    if (rand() < 0.15) continue;
    let t = AWAL_DATA + d * HARI + jamAcak(6, 8);
    let dari = 1;
    for (let i = randInt(3, 6); i > 0; i--) {
      const ke = randInt(2, 25);
      if (ke !== dari) lift.push({ waktu: t, kartu: kartuOf.get(s.nik)!.id, asal: dari, tujuan: ke });
      dari = ke;
      t += randInt(15, 40) * MENIT;
    }
  }
}

const logKunciUrut = logKunci.filter((l) => l.waktu >= AWAL_DATA && l.waktu <= AKHIR_DATA).sort((a, b) => a.waktu - b.waktu || a.unit.localeCompare(b.unit));
const liftUrut = lift.filter((l) => l.waktu >= AWAL_DATA && l.waktu <= AKHIR_DATA && l.asal !== l.tujuan).sort((a, b) => a.waktu - b.waktu);
const sesiUrut = sesi.filter((s) => s.waktu >= AWAL_DATA && s.waktu <= AKHIR_DATA).sort((a, b) => a.waktu - b.waktu);

// ─────────────────────────── laporan ───────────────────────────

interface Barang { nama: string; merek: string; seri: string | null }
const usedSeri = new Set<string>();
const seriBaru = (pref: string): string => {
  const AL = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
  let s = "";
  do s = `${pref}-${Array.from({ length: 6 }, () => AL[randInt(0, AL.length - 1)]).join("")}`;
  while (usedSeri.has(s));
  usedSeri.add(s);
  return s;
};
interface Produk { kategori: string; merek: string; model: string; pref: string; harga: [number, number] }
const PRODUK: Produk[] = [
  { kategori: "Laptop", merek: "Aksara", model: "Aksara Pro 14", pref: "AKP14", harga: [7, 14] },
  { kategori: "Laptop", merek: "Aksara", model: "Aksara Air 13", pref: "AKA13", harga: [5, 9] },
  { kategori: "Laptop", merek: "Lontar", model: "Lontar Book X", pref: "LBX", harga: [6, 12] },
  { kategori: "Ponsel", merek: "Kirana", model: "Kirana K5 Pro", pref: "KK5P", harga: [3, 6] },
  { kategori: "Ponsel", merek: "Garuda", model: "Garuda G12", pref: "GG12", harga: [4, 8] },
  { kategori: "Ponsel", merek: "Nusa", model: "Nusa N7", pref: "NN7", harga: [2, 4] },
  { kategori: "Tablet", merek: "Lontar", model: "Lontar Pad 11", pref: "LP11", harga: [3, 6] },
  { kategori: "Kamera", merek: "Rana", model: "Rana Z50", pref: "RZ50", harga: [6, 11] },
  { kategori: "Kamera", merek: "Rana", model: "Rana Mini 3", pref: "RM3", harga: [2, 4] },
  { kategori: "Konsol gim", merek: "Kelana", model: "Kelana Play 5", pref: "KP5", harga: [4, 7] },
  { kategori: "Jam pintar", merek: "Garuda", model: "Garuda Watch 4", pref: "GW4", harga: [1, 3] },
  { kategori: "Speaker", merek: "Gema", model: "Gema Box 2", pref: "GB2", harga: [1, 2] },
];
const produkBy = (model: string): Produk => PRODUK.find((p) => p.model === model)!;
const CURIAN: string[][] = [
  ["Aksara Pro 14", "Rana Z50", "perhiasan:Kalung emas 10 gram"],
  ["Lontar Book X", "Kelana Play 5", "Garuda Watch 4"],
  ["Aksara Air 13", "Lontar Pad 11", "perhiasan:Cincin emas bermata"],
  ["Garuda G12", "Rana Mini 3", "Aksara Pro 14"],
  ["Lontar Book X", "Gema Box 2", "Kirana K5 Pro"],
];
const barangCurian: Barang[][] = CURIAN.map((xs) => xs.map((m) => {
  if (m.startsWith("perhiasan:")) return { nama: m.slice(10), merek: "-", seri: null };
  const p = produkBy(m);
  return { nama: p.model, merek: p.merek, seri: seriBaru(p.pref) };
}));
interface Laporan { tanggal: string; unit: string; pelapor: string; jenis: string; mulai: string | null; selesai: string | null; keterangan: string; barang: string | null }
const laporan: Laporan[] = bobol.map((b, i) => ({
  tanggal: tgl(b.pergi.selesai), unit: b.unit, pelapor: U(b.unit).pemilik.nik, jenis: "Pencurian",
  mulai: fmt(b.pergi.mulai), selesai: fmt(b.pergi.selesai),
  keterangan: [
    "Pulang dari luar kota, laptop dan kamera di meja kerja hilang. Pintu terkunci, alarm menyala seperti saat ditinggal.",
    "Konsol gim, laptop, dan jam tangan pintar hilang dari ruang tengah. Tidak ada tanda pintu dipaksa.",
    "Tablet, laptop, dan cincin di laci kamar hilang. ART yang menyiram tanaman tidak melihat ada yang aneh.",
    "Dua ponsel cadangan, kamera saku, dan laptop hilang. Kunci pintu utuh, aplikasi tidak memberi notifikasi apa pun.",
    "Laptop, speaker, dan ponsel lama hilang. Alarm tidak berbunyi.",
  ][i]!,
  barang: js(barangCurian[i]),
}));
const JENIS_LAIN: [string, string][] = [
  ["Kehilangan paket", "Paket kiriman tidak ada di loker lobi."],
  ["Kebisingan", "Suara musik keras dari unit sebelah lewat pukul 23.00."],
  ["Kerusakan fasilitas", "Lift barang macet di lantai 9."],
  ["Kerusakan fasilitas", "Kunci pintar unit tidak merespons kartu, baterai diganti."],
  ["Parkir", "Mobil tamu parkir di slot penghuni."],
  ["Kebocoran", "Rembesan air dari plafon kamar mandi."],
  ["Kehilangan paket", "Paket berisi sepatu diambil orang lain dari loker."],
];
for (let i = 0; i < 31; i++) {
  const [jenis, ket] = pick(JENIS_LAIN);
  const u = pick(units);
  const t = AWAL_DATA + randInt(0, HARI_DATA - 1) * HARI + jamAcak(8, 21);
  const barang = jenis === "Kehilangan paket" ? js([{ nama: pick(["Sepatu olahraga", "Buku", "Pakaian", "Peralatan dapur"]), merek: "-", seri: null }]) : null;
  laporan.push({ tanggal: tgl(t), unit: u.kode, pelapor: u.penghuni[0]!.nik, jenis, mulai: null, selesai: null, keterangan: ket, barang });
}
laporan.sort((a, b) => a.tanggal.localeCompare(b.tanggal));

// ─────────────────────────── lapak & iklan ───────────────────────────

interface Lapak { id: string; nama: string; hp: string; kota: string }
const lapak: Lapak[] = [];
const usedLapak = new Set<string>();
const LAPAK_A = ["Gawai", "Toko", "Pojok", "Lapak", "Gudang", "Pusat", "Galeri", "Rumah"];
const LAPAK_B = ["Seken", "Elektronik", "Gadget", "Digital", "Kamera", "Laptop", "Ponsel", "Gim"];
const LAPAK_C = ["Wiralaga", "Pesisir", "Niaga", "Murah", "Jaya", "Kita", "Cendana", "Kota Lama", "Baruna", "Sentosa", "Prima", "88"];
const KOTA = ["Wiralaga", "Wiralaga", "Wiralaga", "Kota Lain"];
const lapakYudis: Lapak = { id: "", nama: "Gawai Seken Bahari", hp: YUDIS.hp!, kota: "Wiralaga" };
usedLapak.add(lapakYudis.nama);
const pendudukHp = penduduk.filter((x) => x.hp && !tertanam(x));
function tertanam(x: Warga): boolean {
  return PLANTED_NAMES.has(x.nama.toLowerCase());
}
const lapakAcak: Lapak[] = [];
while (lapakAcak.length < 420) {
  const nama = `${pick(LAPAK_A)} ${pick(LAPAK_B)} ${pick(LAPAK_C)}`;
  if (usedLapak.has(nama)) continue;
  usedLapak.add(nama);
  lapakAcak.push({ id: "", nama, hp: rand() < 0.6 ? pick(pendudukHp).hp! : newHp(), kota: pick(KOTA) });
}
lapak.push(...shuffle([lapakYudis, ...lapakAcak]));
lapak.forEach((l, i) => (l.id = `LP-${pad(i + 1, 4)}`));

interface Iklan { waktu: number; lapak: string; judul: string; harga: number; spek: { kategori: string; merek: string; model: string; seri: string; kondisi: string } }
const iklan: Iklan[] = [];
const KONDISI = ["bekas, mulus", "bekas, normal", "bekas, ada lecet", "baru, segel"];
const hargaJuta = (p: Produk): number => Math.round((p.harga[0] + rand() * (p.harga[1] - p.harga[0])) * 20) * 50_000;
for (let i = 0; i < 5200; i++) {
  const p = pick(PRODUK);
  const l = pick(lapakAcak);
  const kondisi = pick(KONDISI);
  iklan.push({
    waktu: w("2026-06-01") + randInt(0, 84) * HARI + jamAcak(7, 23), lapak: l.id,
    judul: `${p.model} ${kondisi.startsWith("baru") ? "baru" : "second"}${rand() < 0.3 ? " fullset" : ""}`,
    harga: hargaJuta(p), spek: { kategori: p.kategori, merek: p.merek, model: p.model, seri: seriBaru(p.pref), kondisi },
  });
}
// Lapak Yudistira: beberapa barang biasa sejak Juni, lalu barang curian 1-4 hari setelah tiap pembobolan.
for (let i = 0; i < 6; i++) {
  const p = pick(PRODUK);
  iklan.push({ waktu: w("2026-06-03") + randInt(0, 45) * HARI + jamAcak(19, 23), lapak: lapakYudis.id, judul: `${p.model} second`, harga: hargaJuta(p), spek: { kategori: p.kategori, merek: p.merek, model: p.model, seri: seriBaru(p.pref), kondisi: pick(KONDISI.slice(0, 3)) } });
}
const seriTerjual: string[] = [];
bobol.forEach((b, i) => {
  for (const br of barangCurian[i]!) {
    if (!br.seri) continue;
    const p = produkBy(br.nama);
    const t = Math.floor(b.buka / HARI) * HARI + randInt(1, 4) * HARI + jamAcak(19, 23);
    if (t > AKHIR_DATA) continue;
    iklan.push({ waktu: t, lapak: lapakYudis.id, judul: `${p.model} second mulus${rand() < 0.5 ? " BU" : ""}`, harga: Math.round(hargaJuta(p) * 0.7 / 50_000) * 50_000, spek: { kategori: p.kategori, merek: p.merek, model: p.model, seri: br.seri, kondisi: "bekas, mulus" } });
    seriTerjual.push(br.seri);
  }
});
iklan.sort((a, b) => a.waktu - b.waktu);

// ─────────────────────────── verifikasi rantai bukti ───────────────────────────

const pay = (l: LogKunci) => l.payload;
for (const x of TERTANAM) assert(penduduk.filter((p) => p.nama === x.nama).length === 1, `nama ${x.nama} tidak unik`);
{
  // Langkah 2: semua 'buka' di unit korban selama pemilik pergi = 5 kunci tamu + 1 kartu Sri.
  const hasil = logKunciUrut.filter((l) => bobol.some((b) => b.unit === l.unit && l.waktu >= b.pergi.mulai && l.waktu <= b.pergi.selesai) && pay(l).aksi === "buka");
  assert(hasil.length === 6, `buka saat pergi: ${hasil.length}`);
  assert(hasil.filter((l) => pay(l).metode === "kunci_tamu").length === 5 && hasil.some((l) => pay(l).kartu === KA_SRI.id), "5 kunci tamu + Sri");
}
{
  // Langkah 4-5: hanya 7 kunci punya izin nonaktif_alarm; 2 tak pernah dipakai.
  const nakal = kunciTamu.filter((k) => k.izin.includes("nonaktif_alarm"));
  assert(nakal.length === 7 && nakal.every((k) => k.oleh === ADM1.id), "7 kunci nakal ADM-01");
  const dipakai = new Set(logKunciUrut.map((l) => pay(l).kode).filter(Boolean));
  const belum = nakal.filter((k) => !dipakai.has(k.kode)).map((k) => k.kode).sort();
  assert(belum.join() === TARGET_KEY.map((t) => t.kode).sort().join(), `target: ${belum.join()}`);
  assert(kunciTamu.filter((k) => k.izin.some((z) => z.includes("alarm"))).length > 30, "pengecoh jadwal_alarm cukup");
}
{
  // Langkah 6: di ADM-01 hanya DV-X yang tak pernah dipakai siang (07.00-18.59).
  const per = new Map<string, { siang: number; malam: number }>();
  for (const s of sesiUrut.filter((s) => s.akun === ADM1.id)) {
    const h = jamDari(s.waktu);
    const e = per.get(s.dv.id) ?? { siang: 0, malam: 0 };
    if (h >= 7 && h <= 18) e.siang++;
    else e.malam++;
    per.set(s.dv.id, e);
  }
  const malamSaja = [...per.entries()].filter(([, e]) => e.siang === 0).map(([k]) => k);
  assert(malamSaja.length === 1 && malamSaja[0] === DV_X.id && per.size === 3, `perangkat ADM-01: ${js([...per.entries()])}`);
  assert(per.get(DV_SUT.id)!.malam > 0, "ponsel Sutrisno punya sesi malam (pengecoh)");
  const akunDvx = [...new Set(sesiUrut.filter((s) => s.dv.id === DV_X.id).map((s) => s.akun))].sort();
  assert(akunDvx.join() === [ADM1.id, AKUN_14_02.id].sort().join(), `akun DV-X: ${akunDvx.join()}`);
}
{
  // Langkah 8: kartu yang naik ke lantai korban 15 menit sebelum pintu dibuka, di kelima malam.
  const kena = new Map<string, Set<string>>();
  for (const b of bobol) {
    const lt = U(b.unit).lantai;
    for (const l of liftUrut) if (l.tujuan === lt && l.waktu >= b.buka - 15 * MENIT && l.waktu <= b.buka) kena.set(l.kartu, (kena.get(l.kartu) ?? new Set()).add(b.unit));
  }
  const semua = [...kena.entries()].filter(([, s]) => s.size === 5).map(([k]) => k);
  assert(semua.length === 1 && semua[0] === KA_YUDIS.id, `kartu lima malam: ${semua.join()}`);
  assert(kena.get(KA_DARTO.id)?.size === 3, `Darto ${kena.get(KA_DARTO.id)?.size}`);
  assert(kena.size >= 3, `kartu di jendela: ${kena.size}`);
}
{
  // Langkah 10: seri barang curian hanya muncul di lapak Yudistira.
  const semuaSeri = new Set(barangCurian.flat().map((b) => b.seri).filter(Boolean));
  const cocok = iklan.filter((i) => semuaSeri.has(i.spek.seri));
  assert(cocok.length === seriTerjual.length && cocok.every((i) => i.lapak === lapakYudis.id), "iklan curian di lapak Yudistira");
  assert(seriTerjual.length >= 9, `seri terjual ${seriTerjual.length}`);
  assert(penduduk.filter((x) => x.hp === YUDIS.hp).length === 1, "nomor lapak hanya milik Yudistira");
}

// ─────────────────────────── tulis berkas ───────────────────────────

mkdirSync(OUT_DIR, { recursive: true });
const HEADER = "-- Dihasilkan oleh scripts/seed/ch10.ts (npm run content:seed:ch10). Jangan diedit manual.";
const penghuniRows: SqlValue[][] = [];
for (const u of units) for (const x of u.penghuni) penghuniRows.push([x.nik, u.kode, u.statusPenghuni.get(x)!]);
shuffle(penghuniRows);
const files: [string, string][] = [
  ["01_penduduk.sql", insertSql("penduduk", ["nik", "nama", "jenis_kelamin", "tanggal_lahir", "pekerjaan", "alamat", "kelurahan", "no_kk", "nomor_hp"],
    shuffle(penduduk.slice()).map((x) => [x.nik, x.nama, x.jk, x.lahir, x.pekerjaan, x.alamat, x.kelurahan, x.noKk, x.hp]), HEADER)],
  ["02_unit_apartemen.sql", insertSql("unit_apartemen", ["kode", "lantai", "nomor", "tipe", "nik_pemilik", "alarm"],
    units.map((u) => [u.kode, u.lantai, u.nomor, u.tipe, u.pemilik.nik, u.alarm ? 1 : 0]), HEADER)],
  ["03_penghuni.sql", insertSql("penghuni", ["nik", "unit", "status"], penghuniRows, HEADER)],
  ["04_kartu_akses.sql", insertSql("kartu_akses", ["id", "nik", "unit", "jenis", "tanggal_terbit"],
    kartu.map((k) => [k.id, k.nik, k.unit, k.jenis, k.terbit]), HEADER)],
  ["05_akun_aplikasi.sql", insertSql("akun_aplikasi", ["id", "nik", "unit", "peran", "tanggal_daftar"],
    akun.map((a) => [a.id, a.nik, a.unit, a.peran, a.dibuat]), HEADER)],
  ["06_sesi_login.sql", insertSql("sesi_login", ["id", "akun_id", "waktu", "perangkat_id", "info"],
    sesiUrut.map((s, i) => [i + 1, s.akun, fmt(s.waktu), s.dv.id, js({ ...s.dv.info, ip: s.ip })]), HEADER)],
  ["07_kunci_tamu.sql", insertSql("kunci_tamu", ["kode", "unit", "dibuat_oleh", "dibuat_pada", "berlaku_mulai", "berlaku_sampai", "izin"],
    kunciTamu.sort((a, b) => a.dibuat - b.dibuat).map((k) => [k.kode, k.unit, k.oleh, fmt(k.dibuat), fmt(k.mulai), fmt(k.sampai), js(k.izin)]), HEADER)],
  ["08_log_kunci.sql", insertSql("log_kunci", ["id", "waktu", "unit", "payload"],
    logKunciUrut.map((l, i) => [i + 1, fmt(l.waktu), l.unit, js(l.payload)]), HEADER)],
  ["09_log_lift.sql", insertSql("log_lift", ["id", "waktu", "kartu_id", "lantai_asal", "lantai_tujuan"],
    liftUrut.map((l, i) => [i + 1, fmt(l.waktu), l.kartu, l.asal, l.tujuan]), HEADER)],
  ["10_lapak_daring.sql", insertSql("lapak_daring", ["id", "nama_lapak", "nomor_hp", "kota"], lapak.map((l) => [l.id, l.nama, l.hp, l.kota]), HEADER)],
  ["11_iklan.sql", insertSql("iklan", ["id", "lapak_id", "waktu_tayang", "judul", "harga", "spesifikasi"],
    iklan.map((x, i) => [i + 1, x.lapak, fmt(x.waktu), x.judul, x.harga, js(x.spek)]), HEADER)],
  // Terakhir: laporan merujuk ke penduduk dan unit (foreign key).
  ["12_laporan_kejadian.sql", insertSql("laporan_kejadian", ["id", "tanggal_lapor", "unit", "nik_pelapor", "jenis", "periode_mulai", "periode_selesai", "keterangan", "barang"],
    laporan.map((l, i) => [i + 1, l.tanggal, l.unit, l.pelapor, l.jenis, l.mulai, l.selesai, l.keterangan, l.barang]), HEADER)],
];
for (const [name, sql] of files) writeFileSync(path.join(OUT_DIR, name), sql);

const bobolKode = bobol.map((b) => `${b.unit}:${b.kode}`).join(" ");
console.log("seed ch10 — selesai:");
console.log(`  penduduk ${penduduk.length} · unit ${units.length} (kosong ${kosong.length}) · penghuni ${penghuniRows.length} · kartu ${kartu.length} · akun ${akun.length}`);
console.log(`  sesi ${sesiUrut.length} · kunci_tamu ${kunciTamu.length} · log_kunci ${logKunciUrut.length} · lift ${liftUrut.length} · lapak ${lapak.length} · iklan ${iklan.length}`);
console.log(`  bobol ${bobolKode}`);
console.log(`  target ${TARGET_KEY.map((t) => `${t.unit}:${t.kode}`).join(" ")}`);
console.log(`  DV-X ${DV_X.id} · akun 14-02 ${AKUN_14_02.id} · KA Yudis ${KA_YUDIS.id} · KA Darto ${KA_DARTO.id} · KA Sri ${KA_SRI.id} · lapak ${lapakYudis.id}`);
console.log(`  seri terjual ${seriTerjual.length}: ${seriTerjual.join(",")}`);
