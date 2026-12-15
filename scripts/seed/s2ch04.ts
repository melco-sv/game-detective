#!/usr/bin/env -S npx tsx
/**
 * Generator data seed Season 2 · Bab 4 — "Satu Perintah Tanpa WHERE"
 * (docs/04-season-2.md §6.4). Bab mode bukti: pemain hanya membaca.
 *
 * Deterministik (mulberry32, seed tetap). Hasil ditulis ke
 * content/chapters/s2-04-satu-perintah-tanpa-where/seed/*.sql dan DI-COMMIT.
 *
 * Pemakaian: `npm run content:seed:s2ch04` lalu `npm run content:build`.
 *
 * Rantai bukti (data tertanam):
 * - Senin 12 Oktober 2026 pukul 19:42 SATU perintah mengubah status dan
 *   hasil semua jadwal inspeksi Tirtamaya Residence yang masih
 *   'dijadwalkan' menjadi 'selesai' / 'Layak'. Jadwal proyek lain tidak
 *   tersentuh: perintah itu jelas memakai WHERE (memo menyebut "tanpa WHERE").
 * - Perubahannya memakai akun layanan `svc_arsip` dari terminal
 *   `DPB-ARSIP-02` (Ruang Arsip Lt. 2 — hanya di foto), bukan `rendi.s`.
 * - Pintu Ruang Arsip Lt. 2 mencatat tap masuk DAN keluar. Pukul 19:42 yang
 *   masih di dalam hanya Yudha Prakoso dan Sukardi Wiyono (satpam patroli).
 * - Pemegang sandi `svc_arsip` (hanya di foto): Agus Salim, Yudha Prakoso,
 *   Mirna Lestari, Rendi Saputra. Irisannya: Yudha Prakoso.
 *
 * Semua nama, NIK, perusahaan, dan nomor FIKTIF.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const OUT_DIR = path.resolve(
  import.meta.dirname,
  "..",
  "..",
  "content",
  "chapters",
  "s2-04-satu-perintah-tanpa-where",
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

const rand = mulberry32(20261014);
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

const pad = (n: number, w = 2): string => String(n).padStart(w, "0");
/** Menit sejak tengah malam → 'HH:MM'. */
const hm = (min: number): string => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;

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


// ─────────────────────────── penduduk ───────────────────────────

const KELURAHAN: readonly (readonly [string, number])[] = [
  ["Tirtamaya", 7],
  ["Banyu Asri", 7],
  ["Sendang Mulyo", 7],
  ["Kali Jernih", 8],
  ["Sekar Melati", 2],
  ["Kembang Arum", 2],
  ["Niagaraya", 4],
  ["Candrawati", 3],
  ["Gerbang Timur", 5],
  ["Pelabuhan Lama", 6],
];
const JALAN = [
  "Jl. Kenanga", "Jl. Melati", "Jl. Tirta Kencana", "Jl. Sendang", "Jl. Banyu Urip", "Jl. Mawar",
  "Jl. Kali Jernih", "Jl. Pahlawan", "Jl. Merdeka", "Jl. Cempaka", "Jl. Anggrek", "Jl. Nangka",
  "Jl. Sawo", "Jl. Delima", "Jl. Pelabuhan", "Jl. Niaga Raya", "Jl. Gerbang Timur", "Jl. Seroja",
];

const NAMA_L = [
  "Adi", "Agung", "Ahmad", "Andi", "Arif", "Bambang", "Budi", "Dedi", "Dimas", "Eko", "Hadi", "Hari",
  "Imam", "Joko", "Kevin", "Lukman", "Made", "Nyoman", "Oki", "Putu", "Rizky", "Rudi", "Sigit", "Slamet",
  "Taufik", "Wahyu", "Yoga", "Yusuf", "Zainal", "Iwan", "Hendro", "Gede", "Ketut", "Yohanes", "Stefanus",
  "Marthen", "Rahmat", "Anton", "Irfan", "Dodi",
];
const NAMA_P = [
  "Ani", "Ayu", "Citra", "Dian", "Eka", "Fitri", "Gita", "Indah", "Intan", "Kartika", "Lia", "Maya",
  "Mega", "Novi", "Nur", "Putri", "Rina", "Sari", "Tika", "Umi", "Vina", "Wati", "Yuni", "Ika", "Desi",
  "Melati", "Nanik", "Sumiati", "Suryani", "Tuti", "Yohana", "Maria", "Ningsih", "Lusi", "Hesti",
];
const MARGA = [
  "Santoso", "Wijaya", "Saputra", "Hidayat", "Pratama", "Kusuma", "Setiawan", "Nugraha", "Siregar",
  "Nasution", "Harahap", "Simanjuntak", "Wibowo", "Gunawan", "Halim", "Lubis", "Rahman", "Hakim",
  "Ramadhan", "Utomo", "Susanto", "Hartono", "Purnomo", "Suryadi", "Manurung", "Sinaga", "Tambunan",
  "Mahendra", "Permana", "Sitompul", "Situmorang", "Pangestu", "Wardhana", "Prasetya", "Hasibuan",
];
const PEKERJAAN = [
  "Karyawan swasta", "Wiraswasta", "Guru", "Pedagang", "Ibu rumah tangga", "Pensiunan", "Buruh",
  "Mahasiswa", "Pegawai negeri", "Sopir", "Perawat", "Petani", "Nelayan", "Penjahit",
];

function kecOf(kel: string): number {
  return KELURAHAN.find(([k]) => k === kel)?.[1] ?? 7;
}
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
const usedNama = new Set<string>();
const penduduk: Warga[] = [];

function newWarga(nama: string, jk: "L" | "P", lahir: string, pekerjaan: string, alamat: string, kel: string): Warga {
  if (usedNama.has(nama)) throw new Error(`Nama ganda: ${nama}`);
  usedNama.add(nama);
  let nik = makeNik(kecOf(kel), lahir, jk, randInt(1, 9999));
  while (usedNik.has(nik)) nik = makeNik(kecOf(kel), lahir, jk, randInt(1, 9999));
  usedNik.add(nik);
  const w: Warga = { nik, nama, jk, lahir, pekerjaan, alamat, kelurahan: kel };
  penduduk.push(w);
  return w;
}

function randomLahir(minYear: number, maxYear: number): string {
  return `${randInt(minYear, maxYear)}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))}`;
}

/** Nama latar yang tidak pernah sama dengan tokoh tertanam (dicek `usedNama`). */
function newLatar(): Warga {
  for (;;) {
    const jk = rand() < 0.5 ? "L" : "P";
    const nama = `${pick(jk === "L" ? NAMA_L : NAMA_P)} ${pick(MARGA)}`;
    if (usedNama.has(nama)) continue;
    const kel = pick(KELURAHAN)[0];
    return newWarga(nama, jk, randomLahir(1950, 2005), pick(PEKERJAAN), `${pick(JALAN)} No. ${randInt(1, 120)}`, kel);
  }
}
// ─────────────────────────── pegawai Dinas Penataan Bangunan ───────────────────────────

interface Pegawai {
  id: number;
  warga: Warga;
  jabatan: string;
  akun: string | null;
}
const pegawai: Pegawai[] = [];
function newPegawai(nama: string, jk: "L" | "P", lahir: string, alamat: string, kel: string, jabatan: string, akun: string | null): Pegawai {
  const warga = newWarga(nama, jk, lahir, "Pegawai negeri", alamat, kel);
  const p: Pegawai = { id: pegawai.length + 1, warga, jabatan, akun };
  pegawai.push(p);
  return p;
}

const HARTONO = newPegawai("Hartono Wirawan", "L", "1969-04-18", "Jl. Pahlawan No. 12", "Kali Jernih", "Kepala Bidang Pengawasan Bangunan", "hartono.w");
const YUDHA = newPegawai("Yudha Prakoso", "L", "1982-09-07", "Jl. Seroja No. 31", "Sendang Mulyo", "Kepala Seksi Pengawasan", "yudha.p");
const MIRNA = newPegawai("Mirna Lestari", "P", "1979-12-22", "Jl. Melati No. 8", "Banyu Asri", "Kepala Subbagian Umum dan Arsip", "mirna.l");
const AGUS = newPegawai("Agus Salim", "L", "1988-03-03", "Jl. Merdeka No. 70", "Niagaraya", "Staf TI", "agus.s");
const RENDI = newPegawai("Rendi Saputra", "L", "1999-07-14", "Jl. Nangka No. 19", "Kali Jernih", "Operator Data", "rendi.s");
const WINA = newPegawai("Wina Kartika", "P", "1996-02-27", "Jl. Mawar No. 4", "Tirtamaya", "Operator Data", "wina.k");
const FIKRI = newPegawai("Fikri Ramadhan", "L", "1990-11-11", "Jl. Cempaka No. 27", "Sekar Melati", "Inspektur Bangunan", "fikri.r");
const SARI = newPegawai("Sari Anggraeni", "P", "1987-06-30", "Jl. Delima No. 15", "Candrawati", "Inspektur Bangunan", "sari.a");
const DODI = newPegawai("Dodi Kurniadi", "L", "1984-01-09", "Jl. Pelabuhan No. 33", "Pelabuhan Lama", "Inspektur Bangunan", "dodi.k");
const NOVI = newPegawai("Novi Handayani", "P", "1993-08-16", "Jl. Anggrek No. 41", "Kembang Arum", "Inspektur Bangunan", "novi.h");
const TOMI = newPegawai("Tomi Gunawan", "L", "1991-05-05", "Jl. Gerbang Timur No. 6", "Gerbang Timur", "Inspektur Bangunan", "tomi.g");
const RATRI = newPegawai("Ratri Wulandari", "P", "1997-10-02", "Jl. Sawo No. 2", "Sendang Mulyo", "Staf Arsip", null);
const SUMARNI = newPegawai("Sumarni Rahayu", "P", "1972-03-19", "Jl. Kali Jernih No. 58", "Kali Jernih", "Petugas Kebersihan", null);
const SUKARDI = newPegawai("Sukardi Wiyono", "L", "1977-12-12", "Jl. Banyu Urip No. 23", "Banyu Asri", "Satpam (shift malam)", null);
const JOKO = newPegawai("Joko Prasetyo", "L", "1983-07-21", "Jl. Tirta Kencana No. 9", "Tirtamaya", "Satpam (shift pagi)", null);
const BAMBANG = newPegawai("Bambang Irawan", "L", "1980-02-14", "Jl. Niaga Raya No. 88", "Niagaraya", "Staf Keuangan", null);

const INSPEKTUR = [FIKRI, SARI, DODI, NOVI, TOMI];
const INSP_TERMINAL = new Map<number, string>([
  [FIKRI.id, "DPB-INSP-01"],
  [SARI.id, "DPB-INSP-01"],
  [DODI.id, "DPB-INSP-02"],
  [NOVI.id, "DPB-INSP-02"],
  [TOMI.id, "DPB-INSP-03"],
]);

/** Pemegang sandi svc_arsip: HANYA tergambar di foto (lembar di lemari TI). */
export const PEMEGANG_SVC_ARSIP = [AGUS, YUDHA, MIRNA, RENDI];

// Tokoh di luar dinas (laporan/epilog) dan warga latar.
const ALAMAT_GRIYA = (blok: string, no: number) => `Perumahan Griya Tirtamaya Blok ${blok} No. ${no}`;
newWarga("Wartini Sukmono", "P", "1961-09-17", "Pedagang", ALAMAT_GRIYA("D", 9), "Tirtamaya");
newWarga("Rusdi Nasution", "L", "1963-05-27", "Pensiunan", ALAMAT_GRIYA("D", 1), "Tirtamaya");
newWarga("Johan Siswanto", "L", "1978-02-02", "Karyawan swasta", "Jl. Niaga Raya No. 17", "Niagaraya");
newWarga("Hendrawan Kusuma", "L", "1966-11-29", "Wiraswasta", "Jl. Candrawati Raya No. 1", "Candrawati");
newWarga("Bramantyo Setiaji", "L", "1980-07-07", "Pegawai negeri", "Jl. Niaga Raya No. 140", "Niagaraya");
for (let i = 0; i < 140; i++) newLatar();

// ─────────────────────────── kalender ───────────────────────────

function hariKerja(from: string, to: string): string[] {
  const out: string[] = [];
  const end = new Date(`${to}T00:00:00Z`);
  for (const d = new Date(`${from}T00:00:00Z`); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    const dow = d.getUTCDay();
    if (dow !== 0 && dow !== 6) out.push(d.toISOString().slice(0, 10));
  }
  return out;
}
function tambahHariKerja(tanggal: string, n: number): string {
  const d = new Date(`${tanggal}T00:00:00Z`);
  let left = n;
  while (left > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    const dow = d.getUTCDay();
    if (dow !== 0 && dow !== 6) left--;
  }
  return d.toISOString().slice(0, 10);
}
const RENTANG_JADWAL = hariKerja("2026-08-03", "2026-11-27");
/** Data diambil Rabu pagi 14 Oktober: inspeksi s.d. Selasa 13 Oktober sudah dikerjakan. */
const BATAS_SELESAI = "2026-10-13";
const HARI_PERUBAHAN = "2026-10-12";
const JAM_PERUBAHAN = "19:42";

// ─────────────────────────── proyek ───────────────────────────

const PROYEK_DATA: [string, string, string, string][] = [
  ["Apartemen Sekar Biru", "PT Sekar Biru Properti", "Sekar Melati", "Apartemen"],
  ["Ruko Niaga Square", "PT Niaga Square Mandiri", "Niagaraya", "Ruko"],
  ["Perumahan Banyu Asri Indah", "PT Banyu Asri Lestari", "Banyu Asri", "Perumahan"],
  ["Gudang Logistik Pelabuhan", "PT Samudra Logistik Wiralaga", "Pelabuhan Lama", "Gudang"],
  ["Rumah Sakit Kali Jernih (perluasan)", "Dinas Kesehatan Kota Wiralaga", "Kali Jernih", "Fasilitas umum"],
  ["Pasar Candrawati (renovasi)", "Dinas Perdagangan Kota Wiralaga", "Candrawati", "Fasilitas umum"],
  ["Hotel Gerbang Timur", "PT Timur Raya Hospitality", "Gerbang Timur", "Hotel"],
  ["Perumahan Sendang Hijau", "PT Sendang Hijau Asri", "Sendang Mulyo", "Perumahan"],
  ["Menara Kantor Merdeka", "PT Merdeka Graha Nusantara", "Niagaraya", "Perkantoran"],
  ["Sekolah Dasar Negeri 14 (gedung baru)", "Dinas Pendidikan Kota Wiralaga", "Kembang Arum", "Fasilitas umum"],
  ["Klaster Kembang Arum Residence", "PT Arum Lestari Properti", "Kembang Arum", "Perumahan"],
  ["Jembatan Penyeberangan Kali Jernih", "Dinas Pekerjaan Umum Kota Wiralaga", "Kali Jernih", "Infrastruktur"],
  ["Pusat Perbelanjaan Wiralaga Mall (renovasi)", "PT Wiralaga Retail Sentosa", "Niagaraya", "Komersial"],
  ["Rusunawa Pelabuhan Lama", "Dinas Perumahan Kota Wiralaga", "Pelabuhan Lama", "Rusun"],
  ["Tirtamaya Residence", "PT Graha Tirta Lestari", "Tirtamaya", "Apartemen"],
  ["Gedung Parkir Candrawati", "PT Candra Parkir Mandiri", "Candrawati", "Komersial"],
  ["Perumahan Gerbang Asri", "PT Gerbang Asri Sejahtera", "Gerbang Timur", "Perumahan"],
  ["Masjid Raya Sendang Mulyo (perluasan)", "Yayasan Sendang Mulyo", "Sendang Mulyo", "Fasilitas umum"],
  ["Pabrik Roti Sekar Melati", "CV Roti Sekar", "Sekar Melati", "Industri"],
  ["Ruko Tirta Kencana", "PT Tirta Kencana Abadi", "Tirtamaya", "Ruko"],
  ["Stadion Mini Banyu Asri", "Dinas Pemuda dan Olahraga Kota Wiralaga", "Banyu Asri", "Fasilitas umum"],
  ["Kos Eksklusif Merdeka 21", "CV Merdeka Hunian", "Niagaraya", "Hunian"],
  ["Gedung Serbaguna Kali Jernih", "Kelurahan Kali Jernih", "Kali Jernih", "Fasilitas umum"],
  ["Pergudangan Gerbang Timur Blok C", "PT Gerbang Logistik", "Gerbang Timur", "Gudang"],
];
const proyek = PROYEK_DATA.map(([nama, pengembang, kelurahan, jenis], i) => ({ id: i + 1, nama, pengembang, kelurahan, jenis }));
const TIRTAMAYA = proyek.find((p) => p.nama === "Tirtamaya Residence");
if (!TIRTAMAYA) throw new Error("proyek Tirtamaya Residence tidak ada");

// ─────────────────────────── jadwal inspeksi & log perubahan ───────────────────────────

interface Jadwal {
  id: number;
  idProyek: number;
  rujukan: string;
  tanggal: string;
  inspektur: Pegawai;
  status: "dijadwalkan" | "selesai" | "ditunda";
  hasil: string | null;
  lokasi: string | null;
}
interface Log {
  waktu: string;
  akun: string;
  terminal: string;
  idBaris: number;
  kolom: string;
  lama: string | null;
  baru: string | null;
}
const jadwal: Jadwal[] = [];
const logs: Log[] = [];
const jamKantor = (dari = 8 * 60 + 5, sampai = 16 * 60 + 40) => hm(randInt(dari, sampai));

/** Aduan warga Griya Tirtamaya yang dipulihkan di Bab 3 (nomor tanda terima). */
const ADUAN_GRIYA = [
  "TT-L3-0915-01", "TT-L3-0915-02", "TT-L3-0917-01", "TT-L3-0917-02",
  "TT-L3-0921-01", "TT-L3-0921-02", "TT-L3-0923-01", "TT-L3-0923-02",
];
/** Jadwal Tirtamaya yang diubah malam itu: inspeksi aduan + rutin, 14–27 Oktober. */
const TANGGAL_TIRTAMAYA = ["2026-10-14", "2026-10-14", "2026-10-15", "2026-10-15", "2026-10-16", "2026-10-19", "2026-10-19", "2026-10-20", "2026-10-21", "2026-10-22", "2026-10-27"];
const RUJUKAN_TIRTAMAYA = [...ADUAN_GRIYA.slice(0, 4), "rutin", ...ADUAN_GRIYA.slice(4), "rutin", "rutin"];

function tambahJadwal(idProyek: number, rujukan: string, tanggal: string, inspektur: Pegawai): Jadwal {
  const j: Jadwal = { id: 0, idProyek, rujukan, tanggal, inspektur, status: "dijadwalkan", hasil: null, lokasi: null };
  jadwal.push(j);
  return j;
}

for (const p of proyek) {
  if (p.id === TIRTAMAYA.id) {
    // Riwayat rutin sebelum aduan warga (selesai, sah).
    tambahJadwal(p.id, "rutin", "2026-08-11", FIKRI);
    tambahJadwal(p.id, "rutin", "2026-09-08", SARI);
    TANGGAL_TIRTAMAYA.forEach((t, i) => tambahJadwal(p.id, RUJUKAN_TIRTAMAYA[i] as string, t, i % 2 === 0 ? FIKRI : SARI));
    continue;
  }
  const n = randInt(5, 10);
  const utama = pick(INSPEKTUR);
  for (let i = 0; i < n; i++) {
    const rujukan = rand() < 0.25 ? `APL-26${pad(randInt(8, 10))}${pad(randInt(1, 28))}-${pad(randInt(1, 999), 3)}` : "rutin";
    tambahJadwal(p.id, rujukan, pick(RENTANG_JADWAL), rand() < 0.7 ? utama : pick(INSPEKTUR));
  }
}
jadwal.sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.idProyek - b.idProyek);
jadwal.forEach((j, i) => (j.id = i + 1));

const HASIL: readonly (readonly [string, number])[] = [
  ["Layak", 6],
  ["Layak dengan catatan", 3],
  ["Tidak layak, perlu perbaikan", 1],
];
const rakAcak = () => `Rak ${pick(["A", "B", "C", "D"])}-${pad(randInt(1, 24))}`;
const OPERATOR: [Pegawai, string][] = [
  [RENDI, "DPB-OPS-04"],
  [WINA, "DPB-OPS-03"],
];

const tamper = jadwal.filter((j) => j.idProyek === TIRTAMAYA.id && j.tanggal >= "2026-10-14");
if (tamper.length !== TANGGAL_TIRTAMAYA.length) throw new Error("jadwal Tirtamaya tidak lengkap");

for (const j of jadwal) {
  // Sebagian jadwal pernah digeser operator (dimajukan dari tanggal lama), sebelum hari H.
  if (rand() < 0.18 && !tamper.includes(j)) {
    const [op, term] = pick(OPERATOR);
    const lama = tambahHariKerja(j.tanggal, randInt(2, 6));
    const hariUbah = RENTANG_JADWAL.filter((d) => d < j.tanggal && d <= BATAS_SELESAI);
    const hari = hariUbah[Math.max(0, hariUbah.length - randInt(3, 10))];
    if (hari) {
      logs.push({ waktu: `${hari} ${jamKantor()}`, akun: op.akun as string, terminal: term, idBaris: j.id, kolom: "tanggal_rencana", lama, baru: j.tanggal });
    }
  }
  if (tamper.includes(j) || j.tanggal > BATAS_SELESAI) continue;
  if (rand() < 0.08) {
    const [op, term] = pick(OPERATOR);
    j.status = "ditunda";
    logs.push({ waktu: `${j.tanggal} ${jamKantor(7 * 60 + 40, 9 * 60)}`, akun: op.akun as string, terminal: term, idBaris: j.id, kolom: "status", lama: "dijadwalkan", baru: "ditunda" });
    continue;
  }
  j.status = "selesai";
  j.hasil = weighted(HASIL);
  const jam = jamKantor(13 * 60, 16 * 60 + 30);
  const akun = j.inspektur.akun as string;
  const term = INSP_TERMINAL.get(j.inspektur.id) as string;
  logs.push({ waktu: `${j.tanggal} ${jam}`, akun, terminal: term, idBaris: j.id, kolom: "status", lama: "dijadwalkan", baru: "selesai" });
  logs.push({ waktu: `${j.tanggal} ${jam}`, akun, terminal: term, idBaris: j.id, kolom: "hasil", lama: null, baru: j.hasil });
  // Berkas fisik dirak oleh Subbagian Arsip memakai akun layanan svc_arsip (sah, jam kantor).
  const hariRak = tambahHariKerja(j.tanggal, randInt(1, 4));
  if (hariRak <= BATAS_SELESAI) {
    j.lokasi = rakAcak();
    logs.push({ waktu: `${hariRak} ${jamKantor(8 * 60 + 30, 15 * 60 + 30)}`, akun: "svc_arsip", terminal: pick(["DPB-ARSIP-01", "DPB-ARSIP-02"]), idBaris: j.id, kolom: "lokasi_berkas", lama: null, baru: j.lokasi });
  }
}

// Rendi masih bekerja sore itu (akun pribadinya, terminalnya sendiri), lalu pulang.
const geserRendi = jadwal.find((j) => j.idProyek !== TIRTAMAYA.id && j.status === "dijadwalkan" && j.tanggal >= "2026-10-26");
if (!geserRendi) throw new Error("tidak ada jadwal untuk digeser Rendi");
logs.push({ waktu: `${HARI_PERUBAHAN} 16:31`, akun: "rendi.s", terminal: "DPB-OPS-04", idBaris: geserRendi.id, kolom: "tanggal_rencana", lama: "2026-10-23", baru: geserRendi.tanggal });

// Perubahan malam itu: SATU perintah, hanya baris Tirtamaya (jelas ber-WHERE).
for (const j of tamper) {
  j.status = "selesai";
  j.hasil = "Layak";
  logs.push({ waktu: `${HARI_PERUBAHAN} ${JAM_PERUBAHAN}`, akun: "svc_arsip", terminal: "DPB-ARSIP-02", idBaris: j.id, kolom: "status", lama: "dijadwalkan", baru: "selesai" });
  logs.push({ waktu: `${HARI_PERUBAHAN} ${JAM_PERUBAHAN}`, akun: "svc_arsip", terminal: "DPB-ARSIP-02", idBaris: j.id, kolom: "hasil", lama: null, baru: "Layak" });
}
logs.sort((a, b) => a.waktu.localeCompare(b.waktu) || a.idBaris - b.idBaris || a.kolom.localeCompare(b.kolom));

// ─────────────────────────── tap kartu (akses_ruang) ───────────────────────────

interface Tap {
  waktu: string;
  pegawai: Pegawai;
  pintu: string;
  arah: "masuk" | "keluar";
}
const taps: Tap[] = [];
const tap = (tanggal: string, jam: string, p: Pegawai, pintu: string, arah: "masuk" | "keluar") =>
  taps.push({ waktu: `${tanggal} ${jam}`, pegawai: p, pintu, arah });
const ARSIP = "Ruang Arsip Lt. 2";
const UTAMA = "Pintu Utama";
const kunjungan = (tanggal: string, p: Pegawai, pintu: string, dari: number, sampai: number, lama: [number, number]) => {
  const m = randInt(dari, sampai);
  tap(tanggal, hm(m), p, pintu, "masuk");
  tap(tanggal, hm(m + randInt(lama[0], lama[1])), p, pintu, "keluar");
};

const HARI_TAP = hariKerja("2026-10-01", "2026-10-13");
const SIANG = [HARTONO, YUDHA, MIRNA, AGUS, RENDI, WINA, ...INSPEKTUR, RATRI, SUMARNI, BAMBANG];
for (const tanggal of HARI_TAP) {
  const malamItu = tanggal === HARI_PERUBAHAN;
  for (const p of SIANG) {
    if (malamItu && p === AGUS) continue; // Agus dinas luar kantor hari itu: tidak ada tap.
    tap(tanggal, hm(randInt(7 * 60 + 15, 8 * 60 + 10)), p, UTAMA, "masuk");
    // Kunjungan siang ke Ruang Arsip / ruang lain, selalu selesai sebelum 16:15.
    if (p === MIRNA || p === RATRI) {
      kunjungan(tanggal, p, ARSIP, 8 * 60 + 20, 9 * 60, [150, 200]);
      kunjungan(tanggal, p, ARSIP, 13 * 60, 13 * 60 + 30, [90, 140]);
    } else if (rand() < 0.45) {
      kunjungan(tanggal, p, ARSIP, 9 * 60 + 30, 15 * 60 + 30, [4, 25]);
    }
    if (p === AGUS) kunjungan(tanggal, p, "Ruang Server Lt. 3", 9 * 60, 14 * 60, [20, 60]);
    if (p === RENDI || p === WINA) kunjungan(tanggal, p, "Ruang Operator Lt. 1", 8 * 60 + 15, 8 * 60 + 30, [200, 230]);
    if (malamItu && [RENDI, HARTONO, YUDHA, FIKRI, MIRNA, SUMARNI].includes(p)) continue; // ditulis manual di bawah
    tap(tanggal, hm(randInt(16 * 60 + 5, 16 * 60 + 58)), p, UTAMA, "keluar");
  }
  // Satpam: pagi 06:00–18:00, malam 17:45–06:10 (keluar keesokan hari). Patroli malam ke Ruang Arsip.
  tap(tanggal, "05:52", JOKO, UTAMA, "masuk");
  tap(tanggal, "18:07", JOKO, UTAMA, "keluar");
  tap(tanggal, "17:45", SUKARDI, UTAMA, "masuk");
  if (malamItu) {
    tap(tanggal, "19:38", SUKARDI, ARSIP, "masuk");
    tap(tanggal, "19:45", SUKARDI, ARSIP, "keluar");
  } else {
    kunjungan(tanggal, SUKARDI, ARSIP, 21 * 60, 21 * 60 + 40, [4, 9]);
  }
  tap(tambahHariKerja(tanggal, 1), "06:10", SUKARDI, UTAMA, "keluar");
}

// Senin 12 Oktober, sore sampai malam.
const H = HARI_PERUBAHAN;
tap(H, "16:30", HARTONO, UTAMA, "keluar");
tap(H, "16:45", YUDHA, UTAMA, "keluar");
tap(H, "16:48", RENDI, ARSIP, "masuk");
tap(H, "17:05", RENDI, ARSIP, "keluar");
tap(H, "17:12", RENDI, UTAMA, "keluar");
tap(H, "18:05", FIKRI, ARSIP, "masuk");
tap(H, "18:30", FIKRI, ARSIP, "keluar");
tap(H, "18:41", FIKRI, UTAMA, "keluar");
tap(H, "18:41", MIRNA, ARSIP, "masuk");
tap(H, "19:02", SUMARNI, ARSIP, "masuk");
tap(H, "19:14", SUMARNI, ARSIP, "keluar");
tap(H, "19:18", MIRNA, ARSIP, "keluar");
tap(H, "19:22", YUDHA, UTAMA, "masuk");
tap(H, "19:25", MIRNA, UTAMA, "keluar");
tap(H, "19:29", YUDHA, ARSIP, "masuk");
tap(H, "19:51", YUDHA, ARSIP, "keluar");
tap(H, "19:58", YUDHA, UTAMA, "keluar");
tap(H, "20:30", SUMARNI, UTAMA, "keluar");
taps.sort((a, b) => a.waktu.localeCompare(b.waktu) || a.pegawai.id - b.pegawai.id);

// ─────────────────────────── pemeriksaan rantai bukti ───────────────────────────

const momen = `${H} ${JAM_PERUBAHAN}`;
const diDalam = new Set<string>();
for (const t of taps.filter((x) => x.pintu === ARSIP && x.waktu.startsWith(H) && x.waktu <= momen)) {
  if (t.arah === "masuk") diDalam.add(t.pegawai.warga.nama);
  else diDalam.delete(t.pegawai.warga.nama);
}
const hadir = [...diDalam].sort();
if (hadir.join("|") !== "Sukardi Wiyono|Yudha Prakoso") throw new Error(`Yang di Ruang Arsip pukul 19:42: ${hadir.join(", ")}`);
const tersangka = PEMEGANG_SVC_ARSIP.filter((p) => diDalam.has(p.warga.nama));
if (tersangka.length !== 1 || tersangka[0] !== YUDHA) throw new Error("irisan pemegang sandi tidak tunggal");
const batch = logs.filter((l) => l.waktu === momen);
if (!batch.every((l) => tamper.some((j) => j.id === l.idBaris))) throw new Error("perubahan 19:42 menyentuh baris non-Tirtamaya");
if (logs.some((l) => l.waktu > `${H} 17:00` && l.waktu < `${H} 23:59` && l.waktu !== momen)) throw new Error("ada perubahan lain malam itu");
if (jadwal.filter((j) => j.status === "dijadwalkan").length < 40) throw new Error("terlalu sedikit jadwal yang masih dijadwalkan");
// Setiap tap masuk punya pasangan keluar (kecuali satpam malam yang keluar esok hari).
for (const p of pegawai) {
  const own = taps.filter((t) => t.pegawai === p && t.pintu === ARSIP);
  if (own.filter((t) => t.arah === "masuk").length !== own.filter((t) => t.arah === "keluar").length) throw new Error(`tap arsip ${p.warga.nama} tidak berpasangan`);
}

// ─────────────────────────── tulis berkas ───────────────────────────

const HEADER = "-- Dihasilkan oleh scripts/seed/s2ch04.ts (npm run content:seed:s2ch04). Jangan diedit manual.";
const files: [string, string][] = [
  ["01_penduduk.sql", insertSql("penduduk", ["nik", "nama", "jenis_kelamin", "tanggal_lahir", "pekerjaan", "alamat", "kelurahan"], [...penduduk].sort((a, b) => a.nik.localeCompare(b.nik)).map((w) => [w.nik, w.nama, w.jk, w.lahir, w.pekerjaan, w.alamat, w.kelurahan]), HEADER)],
  ["02_pegawai.sql", insertSql("pegawai", ["id", "nik", "nama", "jabatan", "akun"], pegawai.map((p) => [p.id, p.warga.nik, p.warga.nama, p.jabatan, p.akun]), HEADER)],
  ["03_proyek.sql", insertSql("proyek", ["id", "nama", "pengembang", "kelurahan", "jenis"], proyek.map((p) => [p.id, p.nama, p.pengembang, p.kelurahan, p.jenis]), HEADER)],
  ["04_jadwal_inspeksi.sql", insertSql("jadwal_inspeksi", ["id", "id_proyek", "rujukan", "tanggal_rencana", "id_inspektur", "status", "hasil", "lokasi_berkas"], jadwal.map((j) => [j.id, j.idProyek, j.rujukan, j.tanggal, j.inspektur.id, j.status, j.hasil, j.lokasi]), HEADER)],
  ["05_log_perubahan.sql", insertSql("log_perubahan", ["id", "waktu", "akun_db", "terminal", "tabel", "id_baris", "kolom", "nilai_lama", "nilai_baru"], logs.map((l, i) => [i + 1, l.waktu, l.akun, l.terminal, "jadwal_inspeksi", l.idBaris, l.kolom, l.lama, l.baru]), HEADER)],
  ["06_akses_ruang.sql", insertSql("akses_ruang", ["id", "waktu", "id_pegawai", "pintu", "arah"], taps.map((t, i) => [i + 1, t.waktu, t.pegawai.id, t.pintu, t.arah]), HEADER)],
];
mkdirSync(OUT_DIR, { recursive: true });
for (const [name, sql] of files) writeFileSync(path.join(OUT_DIR, name), sql);

console.log("seed s2ch04 — selesai:");
console.log(`  penduduk         ${penduduk.length}`);
console.log(`  pegawai          ${pegawai.length}`);
console.log(`  proyek           ${proyek.length}`);
console.log(`  jadwal_inspeksi  ${jadwal.length} (dijadwalkan: ${jadwal.filter((j) => j.status === "dijadwalkan").length})`);
console.log(`  log_perubahan    ${logs.length} (malam itu: ${batch.length})`);
console.log(`  akses_ruang      ${taps.length}`);
console.log(`  id Tirtamaya     ${TIRTAMAYA.id}`);
