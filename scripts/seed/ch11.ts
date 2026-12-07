#!/usr/bin/env -S npx tsx
/**
 * Generator data seed Bab 11 — "Titipan untuk Para Saksi".
 *
 * Deterministik: PRNG mulberry32 dengan seed tetap, jadi menjalankan ulang
 * script ini menghasilkan berkas SQL yang byte-per-byte sama. Hasilnya
 * ditulis ke content/chapters/11-titipan-untuk-para-saksi/seed/*.sql dan DI-COMMIT.
 *
 * Pemakaian: `npm run content:seed:ch11` lalu `npm run content:build`.
 *
 * Rantai bukti (data tertanam):
 * - Tiga saksi perkara Anjani Rukmasari (88/Pid.Sus/2026/PN Wrl) menerima titipan di loker paket
 *   Titipin, 7-9 September, dari satu akun pribadi TP-40712. Saksi lain hanya menerima paket kurir.
 * - TP-40712 hanya pernah mengirim 6 titipan: uji coba ke nomor tanpa pemilik (1 Agu), Yudistira
 *   Anggara (5 Agu, uang muka pembobolan Bab 10), Kurniasih Ambarwati (1 Sep, staf kepaniteraan
 *   PN Wiralaga), lalu tiga saksi. Titipan untuk Hesti belum diambil.
 * - Log berkas elektronik pengadilan: Kurniasih mengunduh 26 dokumen perkara 88 dalam 7 menit
 *   (31 Agu, 19.41) padahal bukan anggota tim perkara itu. Pengecoh: Theodorus Kore, panitera
 *   pengganti, mengunduh 22 dokumen perkaranya sendiri (3 Sep pagi).
 * - Nomor akun TP-40712 (dan nomor penerima uji coba) terdaftar atas NIK Sumiyati, 81 tahun, yang
 *   tidak punya ponsel: NIK-nya dipakai mendaftarkan 43 kartu SIM.
 * - Data sinyal: nomor pengirim hanya hidup 13 kali; 7 kali dinyalakan di BTS Cendana (malam),
 *   6 kali di dekat loker. Satu nomor lain selalu berada di BTS yang sama dalam 10 menit:
 *   081323904418 milik Wisnu Adinegoro, warga Cendana, mantan juru sita PN Wiralaga yang
 *   diberhentikan 2024. Pengecoh co-location: istrinya Ratna dan tetangganya Bambang (hanya
 *   saat ponsel dinyalakan di rumah).
 * - Ponsel Wisnu tercatat di BTS loker dalam 15 menit dari waktu keenam titipan.
 *
 * Semua nama, NIK, NIP, dan nomor FIKTIF. Semua tokoh dewasa.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const OUT_DIR = path.resolve(import.meta.dirname, "..", "..", "content", "chapters", "11-titipan-untuk-para-saksi", "seed");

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

const rand = mulberry32(20260914);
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

// ─────────────────────────── rentang data ───────────────────────────

const jamDari = (t: number): number => Math.floor((((t % HARI) + HARI) % HARI) / JAM);
const AWAL_TITIP = w("2026-07-20");
const AWAL_SINYAL = w("2026-08-01");
const AWAL_AKSES = w("2026-08-03");
const AKHIR_DATA = w("2026-09-13 23:59:59");
const hariDalam = (dari: number): number[] => {
  const out: number[] = [];
  for (let d = dari; d <= AKHIR_DATA; d += HARI) out.push(d);
  return out;
};
/** 0 = Minggu ... 6 = Sabtu. */
const hariKe = (t: number): number => new Date(BASE_MS + t * 1000).getUTCDay();
const LIBUR = new Set([tgl(w("2026-08-17"))]);
const hariKerja = (t: number): boolean => hariKe(t) >= 1 && hariKe(t) <= 5 && !LIBUR.has(tgl(t));

// ─────────────────────────── tokoh ───────────────────────────

const ANJANI = wargaLama("9971085208781437", "Anjani Rukmasari", "P", "1978-08-12", "Pemilik galeri seni", "Jl. Sekar Arum No. 1", "Sekar Melati", "9971082612252832", "081377136026");
const YUDIS = wargaLama("9971071405917296", "Yudistira Anggara", "L", "1991-05-14", "Teknisi sistem keamanan", "Apartemen Menara Bahari Unit 14-02", "Tanjung Baruna", "9971071205145943", "081188540114");
const PARAMITA = wargaLama("9971074901753867", "Paramita Kusumastuti", "P", "1975-01-09", "Hakim", "Apartemen Menara Bahari Unit 21-07", "Tanjung Baruna", "9971071204257000", "081354231319");

const KK_WISNU = newKk("Cendana");
const WISNU = newWarga("Wisnu Adinegoro", "L", "1971-11-03", "Konsultan hukum", "Jl. Kenari No. 27", "Cendana", KK_WISNU);
pasangHp(WISNU, "081323904418");
const RATNA = newWarga("Ratna Kusumawardani", "P", "1974-02-17", "Ibu rumah tangga", "Jl. Kenari No. 27", "Cendana", KK_WISNU);
const BAMBANG = newWarga("Bambang Sulistyo", "L", "1958-07-09", "Pensiunan", "Jl. Kenari No. 29", "Cendana");
const KURNIASIH = newWarga("Kurniasih Ambarwati", "P", "1986-05-21", "Pegawai negeri", "Jl. Melati No. 8", "Alun-Alun");
const THEODORUS = newWarga("Theodorus Kore", "L", "1980-09-12", "Pegawai negeri", "Jl. Mahoni No. 15", "Pasar Tengah");
const SUMIYATI = newWarga("Sumiyati", "P", "1945-04-10", "Mengurus rumah tangga", "Dusun Kali Kembang RT 03", "Kali Kembang");
SUMIYATI.hp = null;
const MAGDALENA = newWarga("Magdalena Tumbelaka", "P", "1983-06-25", "Akuntan", "Jl. Seruni No. 44", "Candra Asri");
const FRANSISKUS = newWarga("Fransiskus Lamury", "L", "1990-12-02", "Karyawan swasta", "Jl. Flamboyan No. 7", "Taman Sari");
const HESTI = newWarga("Hesti Purwaningsih", "P", "1979-03-30", "Penilai seni", "Jl. Anggrek No. 52", "Benteng");
const TERTANAM = [ANJANI, YUDIS, PARAMITA, WISNU, RATNA, BAMBANG, KURNIASIH, THEODORUS, SUMIYATI, MAGDALENA, FRANSISKUS, HESTI];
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
// Tetangga satu gang dengan Wisnu: beberapa warga Cendana tambahan supaya BTS rumahnya ramai.
for (let i = 0; i < 40; i++) wargaAcak("Cendana");
while (penduduk.length < 3000) wargaAcak();
const dewasa = (x: Warga): boolean => umurPada2026(x) >= 20;

// ─────────────────────────── BTS & loker ───────────────────────────

interface Bts { id: string; nama: string; kel: string }
const bts: Bts[] = SEMUA_KEL.map((kel, i) => ({ id: `BTS-${101 + i}`, nama: `BTS ${kel}`, kel }));
const btsKel = new Map(bts.map((b) => [b.kel, b]));
const B = (kel: string): Bts => btsKel.get(kel)!;
/** BTS lain di distrik yang sama (sinyal kadang pindah ke menara tetangga). */
const btsTetangga = (b: Bts): Bts => {
  const sedistrik = (DISTRIK[distrikOf(b.kel)] ?? []).filter((k) => k !== b.kel);
  return B(pick(sedistrik));
};

interface Loker { id: string; nama: string; kel: string; bts: Bts }
const LOKER_TANAM: [string, string][] = [
  ["Stasiun Wiralaga", "Pasar Tengah"],
  ["Lobi Apartemen Menara Bahari", "Tanjung Baruna"],
  ["Plaza Balai Kota", "Balai Kota"],
  ["Ruko Candra Asri", "Candra Asri"],
  ["Taman Sari Mall", "Taman Sari"],
  ["Pasar Benteng", "Benteng"],
];
const TEMPAT = ["Minimarket Sentosa", "Minimarket Jaya Abadi", "Kantor Pos", "SPBU", "Pasar", "Terminal", "Ruko", "Kampus", "Apartemen", "Stasiun"];
const lokerList: { nama: string; kel: string }[] = LOKER_TANAM.map(([nama, kel]) => ({ nama, kel }));
const namaLokerDipakai = new Set(lokerList.map((l) => l.nama));
while (lokerList.length < 36) {
  const kel = pick(SEMUA_KEL);
  const nama = `${pick(TEMPAT)} ${kel}`;
  if (namaLokerDipakai.has(nama)) continue;
  namaLokerDipakai.add(nama);
  lokerList.push({ nama, kel });
}
shuffle(lokerList);
const loker: Loker[] = lokerList.map((l, i) => ({ id: `LK-${pad(i + 1)}`, nama: l.nama, kel: l.kel, bts: B(l.kel) }));
const L = (nama: string): Loker => loker.find((l) => l.nama === nama)!;
const LK_STASIUN = L("Stasiun Wiralaga");
const LK_MB = L("Lobi Apartemen Menara Bahari");
const LK_BALAI = L("Plaza Balai Kota");
const LK_CANDRA = L("Ruko Candra Asri");
const LK_TAMAN = L("Taman Sari Mall");
const LK_BENTENG = L("Pasar Benteng");

// ─────────────────────────── kartu SIM ───────────────────────────

interface Sim { hp: string; nik: string; operator: string; jenis: string; daftar: string }
const operatorOf = (hp: string): string => {
  const p = hp.slice(0, 4);
  if (["0811", "0812", "0813", "0821", "0852", "0853"].includes(p)) return "Telenusa";
  if (["0856", "0857"].includes(p)) return "Merpati Seluler";
  if (["0877", "0878"].includes(p)) return "Kirana Seluler";
  if (p === "0881") return "Samudra Net";
  return "Tridaya";
};
const sim: Sim[] = [];
const simBaru = (hp: string, nik: string, daftar: string, jenis?: string): void => {
  sim.push({ hp, nik, operator: operatorOf(hp), jenis: jenis ?? (rand() < 0.15 ? "pascabayar" : "prabayar"), daftar });
};
for (const x of penduduk) {
  if (!x.hp) continue;
  simBaru(x.hp, x.nik, `${randInt(2014, 2026)}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))}`.replace(/^2026-(0[89]|1[0-2])/, "2026-07"), x === WISNU ? "pascabayar" : undefined);
  if (dewasa(x) && rand() < 0.12) simBaru(newHp(), x.nik, `${randInt(2018, 2025)}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))}`);
}
// NIK yang dipinjam konter untuk registrasi massal. Sumiyati sendiri tidak punya ponsel.
const BURNER = "089651207733";
const BURNER2 = "085722019486";
usedHp.add(BURNER);
usedHp.add(BURNER2);
const tglKonter = (): string => `${pick(["2025-11", "2025-12", "2026-01", "2026-02", "2026-03", "2026-04", "2026-05", "2026-06", "2026-07"])}-${pad(randInt(1, 28))}`;
const simSumiyati = [BURNER, BURNER2];
while (simSumiyati.length < 43) simSumiyati.push(newHp());
simSumiyati.forEach((hp) => simBaru(hp, SUMIYATI.nik, hp === BURNER ? "2026-07-29" : hp === BURNER2 ? "2026-07-29" : tglKonter(), "prabayar"));
const NIK_PINJAMAN_LAIN: Warga[] = [];
for (const n of [17, 24]) {
  const x = wargaAcak(pick(["Kembang Jaya", "Kali Kembang", "Pakis"]), acakLahir(1940, 1952));
  x.pekerjaan = "Mengurus rumah tangga";
  x.hp = null;
  NIK_PINJAMAN_LAIN.push(x);
  for (let i = 0; i < n; i++) simBaru(newHp(), x.nik, tglKonter(), "prabayar");
}
const nomorKonter = sim.filter((s) => s.nik !== SUMIYATI.nik && NIK_PINJAMAN_LAIN.some((x) => x.nik === s.nik)).map((s) => s.hp);

// ─────────────────────────── pegawai pengadilan ───────────────────────────

interface Pegawai { nip: string; x: Warga; jabatan: string; mulai: string; selesai: string | null; ket: string | null }
const usedNip = new Set<string>();
function pegawaiBaru(x: Warga, jabatan: string, mulai: string, selesai: string | null = null, ket: string | null = null): Pegawai {
  let nip = "";
  do nip = `${x.lahir.replace(/-/g, "")}${mulai.slice(0, 4)}${mulai.slice(5, 7)}${x.jk === "L" ? 1 : 2}${pad(randInt(1, 999), 3)}`;
  while (usedNip.has(nip));
  usedNip.add(nip);
  return { nip, x, jabatan, mulai, selesai, ket };
}
const mulaiAcak = (x: Warga): string => {
  const awal = Math.max(Number(x.lahir.slice(0, 4)) + 24, 2003);
  return `${randInt(awal, Math.max(awal, 2024))}-${pad(randInt(1, 12))}-01`;
};
const pegawai: Pegawai[] = [];
const staf = (jabatan: string, pekerjaan: string, n: number, khusus: Warga[] = []): Pegawai[] => {
  const out: Pegawai[] = [];
  for (const x of khusus) out.push(pegawaiBaru(x, jabatan, mulaiAcak(x)));
  while (out.length < n) {
    const x = wargaAcak(pick(SEMUA_KEL), acakLahir(1966, 1998));
    x.pekerjaan = pekerjaan;
    out.push(pegawaiBaru(x, jabatan, mulaiAcak(x)));
  }
  pegawai.push(...out);
  return out;
};
const HAKIM = staf("Hakim", "Hakim", 12, [PARAMITA]);
const PP = staf("Panitera Pengganti", "Pegawai negeri", 14, [THEODORUS]);
const JS = staf("Juru Sita", "Pegawai negeri", 8);
staf("Staf Kepaniteraan Pidana", "Pegawai negeri", 12, [KURNIASIH]);
staf("Staf Kepaniteraan Perdata", "Pegawai negeri", 10);
staf("Staf Umum", "Pegawai negeri", 12);
staf("Staf Teknologi Informasi", "Pegawai negeri", 3);
// Mantan pegawai.
const PEG_WISNU = pegawaiBaru(WISNU, "Juru Sita", "2009-03-01", "2024-06-30", "Diberhentikan: pelanggaran kode etik");
pegawai.push(PEG_WISNU);
for (const [jab, ket] of [["Hakim", "Mutasi ke PN Lain"], ["Panitera Pengganti", "Pensiun"], ["Juru Sita", "Pensiun"], ["Staf Umum", "Pensiun"], ["Staf Kepaniteraan Pidana", "Mutasi ke PN Lain"], ["Hakim", "Pensiun"]] as const) {
  const x = wargaAcak(pick(SEMUA_KEL), acakLahir(1956, 1975));
  x.pekerjaan = ket === "Pensiun" ? "Pensiunan" : jab === "Hakim" ? "Hakim" : "Pegawai negeri";
  const mulai = mulaiAcak(x);
  pegawai.push(pegawaiBaru(x, jab, mulai, `${randInt(2022, 2026)}-${pad(randInt(1, 6))}-${pad(randInt(1, 28))}`, ket));
}
const pegawaiOf = new Map(pegawai.map((p) => [p.x.nik, p]));
const P_KURNIASIH = pegawaiOf.get(KURNIASIH.nik)!;
const P_THEO = pegawaiOf.get(THEODORUS.nik)!;
const P_PARAMITA = pegawaiOf.get(PARAMITA.nik)!;

// ─────────────────────────── perkara, saksi, tim ───────────────────────────

interface Perkara { id: number; nomor: string; jenis: string; terdakwa: Warga; daftar: number; sidang: number; saksi: { x: Warga; jenis: string }[]; tim: { p: Pegawai; peran: string }[]; dokumen: string[] }
const JENIS_PERKARA: [string, string][] = [
  ["Pencurian", "Pid.B"], ["Penipuan", "Pid.B"], ["Penggelapan", "Pid.B"], ["Penadahan", "Pid.B"], ["Pemalsuan surat", "Pid.B"],
  ["Narkotika", "Pid.Sus"], ["Perlindungan konsumen", "Pid.Sus"], ["Informasi dan transaksi elektronik", "Pid.Sus"],
];
const nomorDipakai = new Set<number>([88, 131]);
const perkara: Perkara[] = [];
const sudahSaksi = new Set<string>(TERTANAM.map((x) => x.nik));
const saksiAcak = (): Warga => {
  for (;;) {
    const x = pick(penduduk);
    if (!dewasa(x) || sudahSaksi.has(x.nik) || pegawaiOf.has(x.nik)) continue;
    sudahSaksi.add(x.nik);
    return x;
  }
};
const terdakwaAcak = (): Warga => saksiAcak();
function perkaraBaru(no: number, jenis: string, kode: string, terdakwa: Warga, daftar: number, saksi: { x: Warga; jenis: string }[]): Perkara {
  return { id: 0, nomor: `${no}/${kode}/2026/PN Wrl`, jenis, terdakwa, daftar, sidang: daftar + randInt(10, 21) * HARI, saksi, tim: [], dokumen: [] };
}
for (let i = 0; i < 68; i++) {
  let no = 0;
  do no = randInt(40, 175);
  while (nomorDipakai.has(no));
  nomorDipakai.add(no);
  const [jenis, kode] = pick(JENIS_PERKARA);
  const saksi: { x: Warga; jenis: string }[] = [];
  const n = randInt(2, 7);
  for (let s = 0; s < n; s++) saksi.push({ x: saksiAcak(), jenis: s === 0 && ["Pencurian", "Penipuan", "Penggelapan"].includes(jenis) ? "saksi korban" : "saksi fakta" });
  if (rand() < 0.3) saksi.push({ x: saksiAcak(), jenis: "saksi ahli" });
  perkara.push(perkaraBaru(no, jenis, kode, terdakwaAcak(), w("2026-06-01") + randInt(0, 95) * HARI, saksi));
}
// Perkara Anjani.
const SAKSI_88: { x: Warga; jenis: string }[] = [
  { x: MAGDALENA, jenis: "saksi fakta" }, { x: FRANSISKUS, jenis: "saksi fakta" }, { x: HESTI, jenis: "saksi fakta" },
];
while (SAKSI_88.length < 7) {
  const x = saksiAcak();
  if (!x.hp) continue;
  SAKSI_88.push({ x, jenis: "saksi fakta" });
}
{
  const ahli = saksiAcak();
  ahli.pekerjaan = "Dosen";
  if (!ahli.hp) pasangHp(ahli, newHp());
  SAKSI_88.push({ x: ahli, jenis: "saksi ahli" });
}
const PK_88: Perkara = { id: 0, nomor: "88/Pid.Sus/2026/PN Wrl", jenis: "Tindak pidana pencucian uang", terdakwa: ANJANI, daftar: w("2026-08-14"), sidang: w("2026-09-21"), saksi: SAKSI_88, tim: [], dokumen: [] };
// Perkara Theodorus: penipuan dengan banyak korban.
const saksi131: { x: Warga; jenis: string }[] = [];
for (let s = 0; s < 12; s++) saksi131.push({ x: saksiAcak(), jenis: "saksi korban" });
const PK_131: Perkara = { id: 0, nomor: "131/Pid.B/2026/PN Wrl", jenis: "Penipuan", terdakwa: terdakwaAcak(), daftar: w("2026-08-20"), sidang: w("2026-09-08"), saksi: saksi131, tim: [], dokumen: [] };
perkara.push(PK_88, PK_131);
perkara.sort((a, b) => a.daftar - b.daftar || a.nomor.localeCompare(b.nomor));
perkara.forEach((p, i) => { p.id = i + 1; });

const DOK_DASAR = ["Surat Pelimpahan Perkara", "Surat Dakwaan", "Berkas Penyidikan", "Daftar Barang Bukti", "Penetapan Majelis Hakim", "Penetapan Hari Sidang", "Relaas Panggilan Terdakwa", "Daftar Saksi"];
const DOK_ADMIN = ["Surat Pelimpahan Perkara", "Penetapan Majelis Hakim", "Penetapan Hari Sidang", "Relaas Panggilan Terdakwa", "Daftar Saksi"];
for (const p of perkara) {
  p.dokumen = [...DOK_DASAR, ...p.saksi.map((s) => `BAP ${s.jenis === "saksi ahli" ? "Ahli" : "Saksi"} - ${s.x.nama}`), "BAP Terdakwa"];
}
PK_88.dokumen.push("Laporan Hasil Analisis Keuangan", "Berita Acara Penyitaan Aset", ...[1, 2, 3, 4, 5, 6].map((n) => `Lampiran Bukti Surat ${n}`));
assert(PK_88.dokumen.length === 25, `dokumen 88: ${PK_88.dokumen.length}`);
assert(PK_131.dokumen.length === 21, `dokumen 131: ${PK_131.dokumen.length}`);

const hakimLain = HAKIM.filter((h) => h !== P_PARAMITA);
const ppLain = PP.filter((p) => p !== P_THEO);
for (const p of perkara) {
  const ketua = p === PK_88 ? P_PARAMITA : pick(HAKIM);
  const anggota = shuffle(HAKIM.filter((h) => h !== ketua)).slice(0, 2);
  const pp = p === PK_131 ? P_THEO : p === PK_88 ? pick(ppLain) : pick(PP);
  p.tim = [{ p: ketua, peran: "Hakim Ketua" }, { p: anggota[0]!, peran: "Hakim Anggota" }, { p: anggota[1]!, peran: "Hakim Anggota" }, { p: pp, peran: "Panitera Pengganti" }, { p: pick(JS), peran: "Juru Sita" }];
}
assert(hakimLain.length === 11, "hakim");
const timOf = new Map<Pegawai, Perkara[]>();
for (const p of perkara) for (const t of p.tim) timOf.set(t.p, [...(timOf.get(t.p) ?? []), p]);
const anggotaTim = (pg: Pegawai, pk: Perkara): boolean => pk.tim.some((t) => t.p === pg);

// ─────────────────────────── akses berkas elektronik ───────────────────────────

interface Akses { waktu: number; nip: string; perkara: Perkara; dokumen: string }
const akses: Akses[] = [];
for (const d of hariDalam(AWAL_AKSES)) {
  if (!hariKerja(d)) continue;
  const aktif = (pk: Perkara): boolean => pk.daftar <= d;
  for (const pg of pegawai) {
    if (pg.selesai) continue;
    let pool: Perkara[];
    let dokPool: (pk: Perkara) => string[];
    let nSesi: number;
    let maks: number;
    if (["Hakim", "Panitera Pengganti", "Juru Sita"].includes(pg.jabatan)) {
      pool = (timOf.get(pg) ?? []).filter(aktif);
      dokPool = pg.jabatan === "Juru Sita" ? () => ["Relaas Panggilan Terdakwa", "Penetapan Hari Sidang", "Daftar Saksi"] : (pk) => pk.dokumen;
      nSesi = pick([0, 0, 1, 1, 1, 2]);
      maks = 6;
    } else if (pg.jabatan === "Staf Kepaniteraan Pidana") {
      pool = perkara.filter(aktif);
      dokPool = () => DOK_ADMIN;
      nSesi = pick([0, 1, 1, 2, 2, 3]);
      maks = 4;
    } else continue;
    if (pool.length === 0) continue;
    const jam = shuffle([8, 9, 10, 11, 13, 14, 15]).slice(0, nSesi);
    for (const h of jam) {
      const pk = pick(pool);
      const dok = dokPool(pk);
      let t = d + h * JAM + randInt(0, 25) * MENIT + randInt(0, 59);
      const k = randInt(1, maks);
      for (let i = 0; i < k; i++) {
        akses.push({ waktu: t, nip: pg.nip, perkara: pk, dokumen: pick(dok) });
        t += randInt(40, 300);
      }
    }
  }
}
// Kurniasih: 26 unduhan perkara 88 dalam tujuh menit, Senin malam 31 Agustus.
{
  let t = w("2026-08-31 19:41:05");
  const urutan = [...PK_88.dokumen];
  urutan.splice(9, 0, "Daftar Saksi");
  for (const dok of urutan) {
    akses.push({ waktu: t, nip: P_KURNIASIH.nip, perkara: PK_88, dokumen: dok });
    t += randInt(8, 22);
  }
}
// Theodorus: mencetak berkas perkaranya sendiri untuk majelis, Kamis pagi 3 September.
{
  let t = w("2026-09-03 08:12:40");
  const urutan = [...PK_131.dokumen, "Daftar Saksi"];
  for (const dok of urutan) {
    akses.push({ waktu: t, nip: P_THEO.nip, perkara: PK_131, dokumen: dok });
    t += randInt(10, 25);
  }
}
akses.sort((a, b) => a.waktu - b.waktu || a.nip.localeCompare(b.nip));

// Pegawai, saksi, dan terdakwa baru dibuat setelah daftar SIM di atas: lengkapi SIM mereka.
{
  const sudah = new Set(sim.map((x) => x.hp));
  for (const x of penduduk) if (x.hp && !sudah.has(x.hp)) simBaru(x.hp, x.nik, `${randInt(2014, 2025)}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))}`);
}
const simOf = new Map(sim.map((s) => [s.hp, s]));

// ─────────────────────────── akun Titipin ───────────────────────────

interface AkunT { id: string; hp: string; nama: string; jenis: string; daftar: string }
const usedTp = new Set<string>(["TP-40712"]);
const tpBaru = (): string => {
  let id = "";
  do id = `TP-${randInt(10000, 99999)}`;
  while (usedTp.has(id));
  usedTp.add(id);
  return id;
};
const akunT: AkunT[] = [];
const EKSPEDISI = ["KilatKirim", "PaketNusa", "AntarCepat", "Kurir Baruna", "SiapAntar"];
const kurirWarga = penduduk.filter((x) => x.hp && dewasa(x) && !PLANTED_NAMES.has(x.nama.toLowerCase())).slice(0, 2000);
shuffle(kurirWarga);
for (let i = 0; i < 60; i++) {
  const x = kurirWarga[i]!;
  x.pekerjaan = "Kurir paket";
  akunT.push({ id: tpBaru(), hp: x.hp!, nama: `${pick(EKSPEDISI)} - ${x.nama.split(" ")[0]}`, jenis: "kurir", daftar: `${randInt(2023, 2026)}-${pad(randInt(1, 6))}-${pad(randInt(1, 28))}` });
}
const TOKO = ["Toko", "Lapak", "Grosir", "Dapur", "Butik", "Kedai"];
const pemilikAkun = penduduk.filter((x) => x.hp && dewasa(x) && !TERTANAM.includes(x));
shuffle(pemilikAkun);
for (let i = 0; i < 2200; i++) {
  const x = pemilikAkun[i % pemilikAkun.length]!;
  // Sebagian kecil akun memakai nomor dari NIK pinjaman (penjual daring yang rajin ganti nomor).
  const hp = i % 55 === 54 ? pick(nomorKonter) : x.hp!;
  akunT.push({ id: tpBaru(), hp, nama: rand() < 0.25 ? `${pick(TOKO)} ${x.nama.split(" ")[1] ?? x.nama}` : x.nama.split(" ")[0]!, jenis: "pribadi", daftar: `${randInt(2022, 2026)}-${pad(randInt(1, 7))}-${pad(randInt(1, 28))}` });
}
const AKUN_J: AkunT = { id: "TP-40712", hp: BURNER, nama: "Amanah", jenis: "pribadi", daftar: "2026-07-30" };
akunT.push(AKUN_J);
akunT.sort((a, b) => a.id.localeCompare(b.id));
const akunKurir = akunT.filter((a) => a.jenis === "kurir");
const akunPribadi = akunT.filter((a) => a.jenis === "pribadi" && a !== AKUN_J);

// ─────────────────────────── titipan ───────────────────────────

interface Titipan { loker: Loker; komp: number; ukuran: string; akun: AkunT; hp: string; titip: number; ambil: number | null }
const titipan: Titipan[] = [];
const SAKSI_88_NIK = new Set(SAKSI_88.map((s) => s.x.nik));
const penerimaAcak = penduduk.filter((x) => x.hp && !SAKSI_88_NIK.has(x.nik) && x !== ANJANI);
const jamAcak = (dari: number, sampai: number): number => randInt(dari * JAM, sampai * JAM + 59 * MENIT);
function ambilAcak(t: number): number | null {
  const sisa = AKHIR_DATA - t;
  if (rand() < (sisa < 2 * HARI ? 0.3 : 0.04)) return null;
  const a = t + randInt(10 * MENIT, 30 * JAM);
  return a > AKHIR_DATA ? null : a;
}
const titipBaru = (lk: Loker, akun: AkunT, hp: string, t: number, ambil: number | null | undefined): Titipan => {
  const x: Titipan = { loker: lk, komp: randInt(1, 40), ukuran: pick(["S", "S", "M", "M", "L"]), akun, hp, titip: t, ambil: ambil === undefined ? ambilAcak(t) : ambil };
  titipan.push(x);
  return x;
};
for (const d of hariDalam(AWAL_TITIP)) {
  const n = randInt(200, 270);
  for (let i = 0; i < n; i++) {
    const kurir = rand() < 0.82;
    titipBaru(pick(loker), kurir ? pick(akunKurir) : pick(akunPribadi), pick(penerimaAcak).hp!, d + jamAcak(7, 21), undefined);
  }
}
// Paket biasa untuk para saksi perkara 88: hanya dari kurir.
for (const s of SAKSI_88) {
  const n = randInt(0, 3);
  for (let i = 0; i < n; i++) titipBaru(pick(loker), pick(akunKurir), s.x.hp!, AWAL_TITIP + randInt(0, 42) * HARI + jamAcak(8, 20), undefined);
}
titipBaru(LK_CANDRA, pick(akunKurir), MAGDALENA.hp!, w("2026-09-03 11:20:00") + randInt(0, 1800), undefined);
titipBaru(LK_TAMAN, pick(akunKurir), FRANSISKUS.hp!, w("2026-09-10 14:05:00") + randInt(0, 1800), undefined);

// Titipan akun TP-40712 (Juru Kunci).
const J_TITIP: { lk: Loker; hp: string; titip: number; ambil: number | null }[] = [
  { lk: LK_STASIUN, hp: BURNER2, titip: w("2026-08-01 14:01:12"), ambil: w("2026-08-01 14:09:40") },
  { lk: LK_MB, hp: YUDIS.hp!, titip: w("2026-08-05 10:27:31"), ambil: w("2026-08-05 18:40:07") },
  { lk: LK_BALAI, hp: KURNIASIH.hp!, titip: w("2026-09-01 06:55:48"), ambil: w("2026-09-01 07:31:22") },
  { lk: LK_CANDRA, hp: MAGDALENA.hp!, titip: w("2026-09-07 09:41:05"), ambil: w("2026-09-07 17:20:33") },
  { lk: LK_TAMAN, hp: FRANSISKUS.hp!, titip: w("2026-09-08 16:12:19"), ambil: w("2026-09-08 19:02:51") },
  { lk: LK_BENTENG, hp: HESTI.hp!, titip: w("2026-09-09 10:55:27"), ambil: null },
];
for (const j of J_TITIP) {
  const x = titipBaru(j.lk, AKUN_J, j.hp, j.titip, j.ambil);
  x.ukuran = "S";
}
titipan.sort((a, b) => a.titip - b.titip);

// ─────────────────────────── sinyal ponsel ───────────────────────────

interface Sinyal { hp: string; waktu: number; bts: Bts }
const sinyal: Sinyal[] = [];
const ping = (hp: string, waktu: number, b: Bts): void => {
  sinyal.push({ hp, waktu, bts: b });
};
const TANPA_KERJA = new Set(["Ibu rumah tangga", "Pensiunan", "Mengurus rumah tangga", "Mahasiswa"]);
function rutin(x: Warga, perHari: readonly number[], kerja: Bts | null, sampai = AKHIR_DATA, rumahP = 0.9): void {
  const rumah = B(x.kelurahan);
  for (const d of hariDalam(AWAL_SINYAL)) {
    const n = pick(perHari);
    for (let i = 0; i < n; i++) {
      const t = d + jamAcak(6, 23);
      if (t > sampai) continue;
      const h = jamDari(t);
      let b: Bts;
      if (kerja && hariKerja(d) && h >= 8 && h <= 16) b = rand() < 0.85 ? kerja : btsTetangga(kerja);
      else b = rand() < rumahP ? rumah : B(pick(SEMUA_KEL));
      ping(x.hp!, t, b);
    }
  }
}
// Ponsel warga biasa.
const DIPANTAU_KHUSUS = new Set([WISNU, RATNA, BAMBANG, KURNIASIH, YUDIS]);
const dipantau = shuffle(penduduk.filter((x) => x.hp && dewasa(x) && !DIPANTAU_KHUSUS.has(x))).slice(0, 1280);
for (const x of [THEODORUS, PARAMITA, MAGDALENA, FRANSISKUS, HESTI]) if (!dipantau.includes(x)) dipantau.push(x);
for (const x of penduduk.filter((p) => p.kelurahan === "Cendana" && p.hp && dewasa(p) && !DIPANTAU_KHUSUS.has(p))) if (!dipantau.includes(x)) dipantau.push(x);
const kerjaOf = (x: Warga): Bts | null => {
  if (TANPA_KERJA.has(x.pekerjaan)) return null;
  if (pegawaiOf.has(x.nik)) return B("Balai Kota");
  return B(pick(SEMUA_KEL));
};
for (const x of dipantau) rutin(x, [0, 1, 1, 2, 2, 3], kerjaOf(x));
rutin(KURNIASIH, [1, 2, 2, 3], B("Balai Kota"));
rutin(YUDIS, [1, 2, 2, 3], null, w("2026-08-26 01:00:00"));
rutin(WISNU, [2, 3, 3, 4], B("Balai Kota"));
{
  // Saat menitip, Wisnu berada di loker: buang ping rutin di sekitar waktu itu.
  const dekatTitip = (t: number): boolean => J_TITIP.some((j) => Math.abs(t - j.titip) < 25 * MENIT);
  for (let i = sinyal.length - 1; i >= 0; i--) if (sinyal[i]!.hp === WISNU.hp && dekatTitip(sinyal[i]!.waktu)) sinyal.splice(i, 1);
}
rutin(RATNA, [1, 2, 2, 3], null, AKHIR_DATA, 0.92);
rutin(BAMBANG, [1, 1, 2, 2], null, AKHIR_DATA, 0.95);
// Jejak saat titipan diambil.
ping(YUDIS.hp!, w("2026-08-05 18:38:51"), B("Tanjung Baruna"));
ping(KURNIASIH.hp!, w("2026-08-31 19:45:10"), B("Balai Kota"));
ping(KURNIASIH.hp!, w("2026-09-01 07:30:02"), B("Balai Kota"));
ping(MAGDALENA.hp!, w("2026-09-07 17:19:15"), B("Candra Asri"));
ping(FRANSISKUS.hp!, w("2026-09-08 19:01:30"), B("Taman Sari"));

// Ponsel pengirim: hanya dinyalakan sebentar, di rumah (BTS Cendana) atau di dekat loker.
interface Sesi { mulai: number; bts: Bts; titip?: number }
const RUMAH = B("Cendana");
const SESI: Sesi[] = [
  { mulai: w("2026-08-01 13:54:20"), bts: LK_STASIUN.bts, titip: J_TITIP[0]!.titip },
  { mulai: w("2026-08-03 20:14:37"), bts: RUMAH },
  { mulai: w("2026-08-05 10:20:44"), bts: LK_MB.bts, titip: J_TITIP[1]!.titip },
  { mulai: w("2026-08-24 21:05:09"), bts: RUMAH },
  { mulai: w("2026-08-27 22:31:52"), bts: RUMAH },
  { mulai: w("2026-08-29 20:10:15"), bts: RUMAH },
  { mulai: w("2026-09-01 06:49:03"), bts: LK_BALAI.bts, titip: J_TITIP[2]!.titip },
  { mulai: w("2026-09-06 20:40:26"), bts: RUMAH },
  { mulai: w("2026-09-07 09:34:58"), bts: LK_CANDRA.bts, titip: J_TITIP[3]!.titip },
  { mulai: w("2026-09-08 16:05:33"), bts: LK_TAMAN.bts, titip: J_TITIP[4]!.titip },
  { mulai: w("2026-09-09 10:48:41"), bts: LK_BENTENG.bts, titip: J_TITIP[5]!.titip },
  { mulai: w("2026-09-11 21:15:12"), bts: RUMAH },
  { mulai: w("2026-09-13 20:50:47"), bts: RUMAH },
];
const burnerPing: Sinyal[] = [];
for (const s of SESI) {
  const n = s.titip ? 4 : randInt(3, 6);
  const waktu: number[] = [s.mulai];
  if (s.titip) {
    // Nyala ~6-7 menit sebelum menitip, lalu tiap 4-6 menit sampai dimatikan.
    for (const off of [-1, 3, 7]) waktu.push(s.titip + off * MENIT + randInt(-40, 40));
  } else {
    for (let i = 1; i < n; i++) waktu.push(waktu[i - 1]! + randInt(4 * MENIT, 9 * MENIT));
  }
  for (const t of waktu) {
    const p = { hp: BURNER, waktu: t, bts: s.bts };
    burnerPing.push(p);
    sinyal.push(p);
  }
}
// Nomor penerima uji coba: dinyalakan di stasiun hanya untuk mengambil titipan pertama.
ping(BURNER2, w("2026-08-01 14:06:18"), LK_STASIUN.bts);
ping(BURNER2, w("2026-08-01 14:10:55"), LK_STASIUN.bts);

// Ponsel Wisnu selalu ikut; istri dan tetangga hanya saat ponsel itu dinyalakan di rumah.
burnerPing.forEach((p) => {
  ping(WISNU.hp!, p.waktu + randInt(-270, 270), p.bts);
  if (p.bts === RUMAH) {
    if (rand() < 0.8) ping(RATNA.hp!, p.waktu + randInt(-480, 480), RUMAH);
    if (rand() < 0.5) ping(BAMBANG.hp!, p.waktu + randInt(-480, 480), RUMAH);
  }
});
// Sekali sinyal ponsel Wisnu pindah ke menara tetangga saat di Ruko Candra Asri.
ping(WISNU.hp!, J_TITIP[3]!.titip + 6 * MENIT + 12, B("Candrawati"));
sinyal.sort((a, b) => a.waktu - b.waktu || a.hp.localeCompare(b.hp));

// ─────────────────────────── verifikasi rantai bukti ───────────────────────────

for (const x of TERTANAM) assert(penduduk.filter((p) => p.nama === x.nama).length === 1, `nama ${x.nama} tidak unik`);
for (const s of sinyal) assert(simOf.has(s.hp), `sinyal tanpa kartu SIM: ${s.hp}`);
assert(new Set(sinyal.map((s) => `${s.hp}|${s.waktu}`)).size === sinyal.length, "sinyal ganda");
const pendudukHp = new Map(penduduk.filter((x) => x.hp).map((x) => [x.hp!, x]));
assert(pendudukHp.size === penduduk.filter((x) => x.hp).length, "nomor HP penduduk unik");
{
  // Langkah 1-2: saksi perkara 88 dan titipan untuk mereka sejak 1 September.
  assert(SAKSI_88.length === 8 && SAKSI_88.every((s) => s.x.hp), "8 saksi ber-HP");
  const hpSaksi = new Set(SAKSI_88.map((s) => s.x.hp!));
  const sep = titipan.filter((t) => hpSaksi.has(t.hp) && t.titip >= w("2026-09-01"));
  assert(sep.length === 5, `titipan saksi sejak 1 Sep: ${sep.length}`);
  assert(sep.filter((t) => t.akun === AKUN_J).length === 3 && sep.filter((t) => t.akun !== AKUN_J).every((t) => t.akun.jenis === "kurir"), "3 dari TP-40712, sisanya kurir");
  assert(titipan.filter((t) => hpSaksi.has(t.hp)).length > 6, "ada paket saksi sebelum September (pengecoh)");
}
{
  // Langkah 3: enam titipan TP-40712; satu penerima tanpa data penduduk; satu belum diambil.
  const tj = titipan.filter((t) => t.akun === AKUN_J);
  assert(tj.length === 6, "6 titipan J");
  assert(tj.filter((t) => !pendudukHp.has(t.hp)).length === 1, "satu penerima tanpa nama");
  assert(tj.filter((t) => t.ambil === null).length === 1, "satu belum diambil");
}
const BATAS = 20;
const ledakan = (partisi: boolean): Set<string> => {
  const hasil = new Set<string>();
  const kelompok = new Map<string, Akses[]>();
  for (const a of akses) {
    const k = partisi ? a.nip : "*";
    const arr = kelompok.get(k);
    if (arr) arr.push(a);
    else kelompok.set(k, [a]);
  }
  for (const arr of kelompok.values()) {
    let lo = 0;
    for (let i = 0; i < arr.length; i++) {
      while (arr[lo]!.waktu < arr[i]!.waktu - 600) lo++;
      // RANGE ... CURRENT ROW ikut menghitung baris lain dengan waktu sama.
      let hi = i;
      while (hi + 1 < arr.length && arr[hi + 1]!.waktu === arr[i]!.waktu) hi++;
      if (hi - lo + 1 >= BATAS) hasil.add(arr[i]!.nip);
    }
  }
  return hasil;
};
{
  // Langkah 4-5: unduhan >= 20 dokumen dalam 10 menit.
  const per = [...ledakan(true)].sort();
  assert(per.join() === [P_KURNIASIH.nip, P_THEO.nip].sort().join(), `ledakan per nip: ${per.join()}`);
  assert(anggotaTim(P_THEO, PK_131) && !anggotaTim(P_KURNIASIH, PK_88), "Theodorus anggota tim, Kurniasih bukan");
  console.log(`  (tanpa PARTITION BY: ${ledakan(false).size} nip)`);
}
{
  // Langkah 6: nomor akun J atas NIK Sumiyati dengan 43 SIM.
  assert(simOf.get(BURNER)!.nik === SUMIYATI.nik && sim.filter((s) => s.nik === SUMIYATI.nik).length === 43, "43 SIM Sumiyati");
  assert(simOf.get(BURNER2)!.nik === SUMIYATI.nik, "burner2 juga Sumiyati");
}
const PING_B = sinyal.filter((s) => s.hp === BURNER);
{
  // Langkah 7: 13 kali dinyalakan (jeda > 2 jam).
  const nyala = PING_B.filter((s, i) => i === 0 || s.waktu - PING_B[i - 1]!.waktu > 2 * JAM);
  assert(nyala.length === 13, `nyala ${nyala.length}`);
  assert(nyala.filter((s) => s.bts === RUMAH).length === 7, "7 di rumah");
  for (let i = 1; i < PING_B.length; i++) {
    const gap = PING_B[i]!.waktu - PING_B[i - 1]!.waktu;
    assert(gap <= 15 * MENIT || gap > 10 * JAM, `jeda ambigu ${gap}`);
  }
}
const coloc = (): Map<string, number> => {
  const m = new Map<string, Set<number>>();
  const perBts = new Map<Bts, Sinyal[]>();
  for (const s of sinyal) {
    const arr = perBts.get(s.bts);
    if (arr) arr.push(s);
    else perBts.set(s.bts, [s]);
  }
  PING_B.forEach((b, i) => {
    for (const o of perBts.get(b.bts)!) {
      if (o.hp === BURNER || Math.abs(o.waktu - b.waktu) > 600) continue;
      m.set(o.hp, (m.get(o.hp) ?? new Set()).add(i));
    }
  });
  return new Map([...m.entries()].map(([k, v]) => [k, v.size]));
};
{
  // Langkah 8: hanya ponsel Wisnu yang menemani >= 90% sinyal pengirim.
  const c = coloc();
  const total = PING_B.length;
  const tinggi = [...c.entries()].filter(([, n]) => n >= 0.9 * total).map(([k]) => k);
  assert(tinggi.length === 1 && tinggi[0] === WISNU.hp, `pendamping: ${tinggi.join()}`);
  const r = (x: Warga): number => (c.get(x.hp!) ?? 0) / total;
  assert(r(RATNA) > 0.3 && r(RATNA) < 0.7 && r(BAMBANG) > 0.15 && r(BAMBANG) < r(RATNA), `Ratna ${r(RATNA)} Bambang ${r(BAMBANG)}`);
  console.log(`  pendamping: total ${total}, Wisnu ${c.get(WISNU.hp!)}, Ratna ${c.get(RATNA.hp!)}, Bambang ${c.get(BAMBANG.hp!)}, lainnya maks ${Math.max(...[...c.entries()].filter(([k]) => ![WISNU.hp, RATNA.hp, BAMBANG.hp].includes(k)).map(([, n]) => n))}`);
}
const pingWisnuDiLoker = (j: (typeof J_TITIP)[number], semuaBts: boolean): number =>
  sinyal.filter((s) => s.hp === WISNU.hp && (semuaBts || s.bts === j.lk.bts) && Math.abs(s.waktu - j.titip) <= 15 * MENIT).length;
{
  // Langkah 10: ponsel Wisnu di BTS loker dalam 15 menit dari setiap titipan; tak ada yang mepet batas.
  for (const j of J_TITIP) {
    assert(pingWisnuDiLoker(j, false) >= 2, `ping Wisnu di ${j.lk.nama}`);
    for (const s of sinyal.filter((x) => x.hp === WISNU.hp)) {
      const d = Math.abs(s.waktu - j.titip);
      assert(d < 13 * MENIT || d > 17 * MENIT, `ping Wisnu mepet batas di ${j.lk.nama}: ${d}`);
    }
  }
  assert(J_TITIP.some((j) => pingWisnuDiLoker(j, true) !== pingWisnuDiLoker(j, false)), "filter BTS berpengaruh");
}

// ─────────────────────────── tulis berkas ───────────────────────────

mkdirSync(OUT_DIR, { recursive: true });
const HEADER = "-- Dihasilkan oleh scripts/seed/ch11.ts (npm run content:seed:ch11). Jangan diedit manual.";
const saksiRows: SqlValue[][] = [];
const timRows: SqlValue[][] = [];
for (const p of perkara) {
  for (const s of p.saksi) saksiRows.push([p.id, s.x.nik, s.jenis]);
  for (const t of p.tim) timRows.push([p.id, t.p.nip, t.peran]);
}
const files: [string, string][] = [
  ["01_penduduk.sql", insertSql("penduduk", ["nik", "nama", "jenis_kelamin", "tanggal_lahir", "pekerjaan", "alamat", "kelurahan", "no_kk", "nomor_hp"],
    shuffle(penduduk.slice()).map((x) => [x.nik, x.nama, x.jk, x.lahir, x.pekerjaan, x.alamat, x.kelurahan, x.noKk, x.hp]), HEADER)],
  ["02_bts.sql", insertSql("bts", ["id", "nama", "kelurahan"], bts.map((b) => [b.id, b.nama, b.kel]), HEADER)],
  ["03_loker.sql", insertSql("loker", ["id", "nama_lokasi", "kelurahan", "bts_id"], loker.map((l) => [l.id, l.nama, l.kel, l.bts.id]), HEADER)],
  ["04_pegawai_pengadilan.sql", insertSql("pegawai_pengadilan", ["nip", "nik", "jabatan", "mulai_tugas", "selesai_tugas", "keterangan"],
    shuffle(pegawai.slice()).map((p) => [p.nip, p.x.nik, p.jabatan, p.mulai, p.selesai, p.ket]), HEADER)],
  ["05_perkara.sql", insertSql("perkara", ["id", "nomor", "jenis_perkara", "nik_terdakwa", "tanggal_daftar", "sidang_pertama"],
    perkara.map((p) => [p.id, p.nomor, p.jenis, p.terdakwa.nik, tgl(p.daftar), tgl(p.sidang)]), HEADER)],
  ["06_saksi_perkara.sql", insertSql("saksi_perkara", ["perkara_id", "nik", "jenis"], saksiRows, HEADER)],
  ["07_tim_perkara.sql", insertSql("tim_perkara", ["perkara_id", "nip", "peran"], timRows, HEADER)],
  ["08_akses_berkas.sql", insertSql("akses_berkas", ["id", "waktu", "nip", "perkara_id", "dokumen"],
    akses.map((a, i) => [i + 1, fmt(a.waktu), a.nip, a.perkara.id, a.dokumen]), HEADER)],
  ["09_kartu_sim.sql", insertSql("kartu_sim", ["nomor_hp", "nik", "operator", "jenis", "tanggal_registrasi"],
    shuffle(sim.slice()).map((s) => [s.hp, s.nik, s.operator, s.jenis, s.daftar]), HEADER)],
  ["10_akun_titipin.sql", insertSql("akun_titipin", ["id", "nomor_hp", "nama_tampilan", "jenis", "tanggal_daftar"],
    akunT.map((a) => [a.id, a.hp, a.nama, a.jenis, a.daftar]), HEADER)],
  ["11_titipan.sql", insertSql("titipan", ["id", "loker_id", "kompartemen", "ukuran", "akun_pengirim", "hp_penerima", "waktu_titip", "waktu_ambil"],
    titipan.map((t, i) => [i + 1, t.loker.id, t.komp, t.ukuran, t.akun.id, t.hp, fmt(t.titip), t.ambil === null ? null : fmt(t.ambil)]), HEADER)],
  ["12_sinyal.sql", insertSql("sinyal", ["id", "nomor_hp", "waktu", "bts_id"], sinyal.map((s, i) => [i + 1, s.hp, fmt(s.waktu), s.bts.id]), HEADER)],
];
for (const [name, sql] of files) writeFileSync(path.join(OUT_DIR, name), sql);

console.log("seed ch11 — selesai:");
console.log(`  penduduk ${penduduk.length} · bts ${bts.length} · loker ${loker.length} · pegawai ${pegawai.length} · perkara ${perkara.length} · saksi ${saksiRows.length} · tim ${timRows.length}`);
console.log(`  akses ${akses.length} · sim ${sim.length} · akun ${akunT.length} · titipan ${titipan.length} · sinyal ${sinyal.length} (pengirim ${PING_B.length})`);
console.log(`  perkara 88 id ${PK_88.id} · perkara 131 id ${PK_131.id} · nip Kurniasih ${P_KURNIASIH.nip} · nip Theodorus ${P_THEO.nip}`);
console.log(`  loker: stasiun ${LK_STASIUN.id} · MB ${LK_MB.id} · balai ${LK_BALAI.id} · candra ${LK_CANDRA.id} · taman ${LK_TAMAN.id} · benteng ${LK_BENTENG.id} · BTS rumah ${RUMAH.id}`);
console.log(`  ping Wisnu per titipan (BTS loker / semua BTS): ${J_TITIP.map((j) => `${pingWisnuDiLoker(j, false)}/${pingWisnuDiLoker(j, true)}`).join(" ")}`);
