#!/usr/bin/env -S npx tsx
/**
 * Generator data seed Season 2 · Bab 6 — "Satu Wajah, Tujuh Beasiswa"
 * (docs/04-season-2.md §6.6). Bab mode bukti: pemain hanya membaca.
 *
 * Deterministik (mulberry32, seed tetap). Hasil ditulis ke
 * content/chapters/s2-06-satu-wajah-tujuh-beasiswa/seed/*.sql dan DI-COMMIT.
 *
 * Pemakaian: `npm run content:seed:s2ch06` lalu `npm run content:build`.
 *
 * Rantai bukti (data tertanam):
 * - 412 pencairan Beasiswa Wiralaga Cerdas, padahal sekolah hanya
 *   mengonfirmasi 405 siswa. Selisih 7 = satu "siswa" yang sama didaftarkan
 *   tujuh kali dengan ejaan nama, NIK, dan sekolah berbeda, tanggal lahir
 *   sama. NIK-nya tidak ada di data penduduk.
 * - Nomor rekening ketujuhnya ditulis berbeda-beda (strip, spasi, titik),
 *   tapi setelah dibersihkan sama: rekening Yayasan Pelita Ilmu Wiralaga.
 * - Sehari setelah pencairan, yayasan mentransfer 18 juta ke rekening
 *   Ratna Dewi Anggraini. Hubungan Ratna dengan pegawai Dinas Pendidikan
 *   HANYA ada di foto daftar tunjangan keluarga: istri Hendro Susilo.
 * - Pengecoh: bendahara yayasan Lilis Suryani (honor bulanan) adalah istri
 *   verifikator Yusuf Effendi; kakak-beradik sah berbagi rekening wali;
 *   pendaftaran ganda sah yang ditolak.
 *
 * Semua nama, NIK, rekening, dan lembaga FIKTIF.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const OUT_DIR = path.resolve(
  import.meta.dirname,
  "..",
  "..",
  "content",
  "chapters",
  "s2-06-satu-wajah-tujuh-beasiswa",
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

const rand = mulberry32(20261109);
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
// ─────────────────────────── tokoh ───────────────────────────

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
newPegawai("Purnama Sidi", "L", "1970-01-12", "Jl. Pahlawan No. 21", "Kali Jernih", "Kepala Bidang Kesejahteraan Siswa", "purnama.s");
const HENDRO = newPegawai("Hendro Susilo", "L", "1979-06-04", "Jl. Cempaka No. 44", "Sekar Melati", "Kepala Seksi Beasiswa", "hendro.s");
const ANITA = newPegawai("Anita Rahman", "P", "1988-09-19", "Jl. Melati No. 3", "Banyu Asri", "Verifikator Beasiswa", "anita.r");
const YUSUF = newPegawai("Yusuf Effendi", "L", "1985-04-27", "Jl. Seroja No. 15", "Sendang Mulyo", "Verifikator Beasiswa", "yusuf.e");
newPegawai("Tari Melinda", "P", "1998-12-08", "Jl. Mawar No. 12", "Tirtamaya", "Operator Data", "tari.m");
const VERIFIKATOR = [HENDRO, ANITA, YUSUF];

// Pasangan (hubungan keluarga HANYA di foto daftar tunjangan).
const RATNA = newWarga("Ratna Dewi Anggraini", "P", "1982-02-15", "Ibu rumah tangga", "Jl. Cempaka No. 44", "Sekar Melati");
const LILIS = newWarga("Lilis Suryani", "P", "1987-07-30", "Wiraswasta", "Jl. Seroja No. 15", "Sendang Mulyo");
newWarga("Sri Wahyuni Purnama", "P", "1972-05-05", "Guru", "Jl. Pahlawan No. 21", "Kali Jernih");
newWarga("Dedi Kurnia", "L", "1986-10-10", "Karyawan swasta", "Jl. Melati No. 3", "Banyu Asri");
// Pengurus yayasan & penyetor dari bab lain.
const WAHONO = newWarga("Wahono Prabowo", "L", "1958-08-08", "Pensiunan", "Jl. Niaga Raya No. 61", "Niagaraya");
const INDAH = newWarga("Indah Permatasari", "P", "1990-03-13", "Karyawan swasta", "Jl. Candrawati Raya No. 30", "Candrawati");
const JOHAN = newWarga("Johan Siswanto", "L", "1978-02-02", "Karyawan swasta", "Jl. Niaga Raya No. 17", "Niagaraya");
const GUNADI = newWarga("Gunadi Wirasena", "L", "1977-04-11", "Wiraswasta", "Jl. Niaga Raya No. 205", "Niagaraya");
newWarga("Bramantyo Setiaji", "L", "1980-07-07", "Pegawai negeri", "Jl. Niaga Raya No. 140", "Niagaraya");
for (let i = 0; i < 120; i++) newLatar();
const DEWASA = penduduk.filter((w) => w.lahir < "2000-01-01" && !pegawai.some((p) => p.warga === w));

// ─────────────────────────── siswa ───────────────────────────

const SEKOLAH = [
  "SMA Negeri 1 Wiralaga", "SMA Negeri 2 Wiralaga", "SMA Negeri 3 Wiralaga", "SMA Negeri 5 Wiralaga",
  "SMK Negeri 1 Wiralaga", "SMK Negeri 4 Wiralaga", "SMA Pelita Bangsa", "SMA Kristen Kali Jernih",
  "MA Negeri Sendang Mulyo", "SMK Bahari Pelabuhan Lama",
];
const siswa: Warga[] = [];
const usedNamaSiswa = new Set<string>();
while (siswa.length < 405) {
  const jk = rand() < 0.5 ? "L" : "P";
  const nama = `${pick(jk === "L" ? NAMA_L : NAMA_P)} ${pick(MARGA)}`;
  if (usedNama.has(nama) || usedNamaSiswa.has(nama) || /^Dimas Pr/.test(nama)) continue;
  usedNamaSiswa.add(nama);
  const kel = pick(KELURAHAN)[0];
  siswa.push(newWarga(nama, jk, randomLahir(2007, 2010), "Pelajar", `${pick(JALAN)} No. ${randInt(1, 120)}`, kel));
}

// ─────────────────────────── rekening ───────────────────────────

const BANK = ["Bank Wiralaga", "Bank Rakyat Wiralaga", "Bank Pesisir"];
interface Rekening {
  no: string;
  bank: string;
  atasNama: string;
  jenis: "perorangan" | "lembaga";
}
const rekening: Rekening[] = [];
const usedNo = new Set<string>();
function newRekening(atasNama: string, jenis: "perorangan" | "lembaga" = "perorangan", no?: string): Rekening {
  let n = no ?? `${randInt(1, 9)}${pad(randInt(0, 999999999), 9)}`;
  while (usedNo.has(n)) n = `${randInt(1, 9)}${pad(randInt(0, 999999999), 9)}`;
  usedNo.add(n);
  const r: Rekening = { no: n, bank: pick(BANK), atasNama, jenis };
  rekening.push(r);
  return r;
}
const YAYASAN = newRekening("Yayasan Pelita Ilmu Wiralaga", "lembaga", "7710045231");
YAYASAN.bank = "Bank Wiralaga";
const REK_RATNA = newRekening(RATNA.nama);
const REK_LILIS = newRekening(LILIS.nama);
const REK_WAHONO = newRekening(WAHONO.nama);
const REK_INDAH = newRekening(INDAH.nama);
const REK_JOHAN = newRekening(JOHAN.nama);
const REK_GUNADI = newRekening(GUNADI.nama);

/** Cara warga menulis nomor rekening di formulir: strip, spasi, titik, atau polos. */
function tulisRekening(no: string, gaya?: number): string {
  const g = gaya ?? weighted<number>([[0, 5], [1, 2], [2, 2], [3, 1], [4, 1]]);
  switch (g) {
    case 1: return `${no.slice(0, 4)}-${no.slice(4, 8)}-${no.slice(8)}`;
    case 2: return `${no.slice(0, 4)} ${no.slice(4, 8)} ${no.slice(8)}`;
    case 3: return `${no.slice(0, 3)}.${no.slice(3, 6)}.${no.slice(6)}`;
    case 4: return ` ${no} `;
    default: return no;
  }
}
/** Cara nama ditulis: rapi, huruf besar semua, spasi ganda, atau spasi di ujung. */
function tulisNama(nama: string, gaya?: number): string {
  const g = gaya ?? weighted<number>([[0, 12], [1, 2], [2, 1], [3, 1]]);
  if (g === 1) return nama.toUpperCase();
  if (g === 2) return nama.replace(" ", "  ");
  if (g === 3) return `${nama} `;
  return nama;
}

// Rekening siswa: sendiri, atau rekening wali; beberapa kakak-beradik berbagi rekening wali.
const rekSiswa = new Map<Warga, Rekening>();
for (const s of siswa) {
  if (rekSiswa.has(s)) continue;
  const wali = rand() < 0.45 ? pick(DEWASA) : undefined;
  const r = newRekening(wali ? wali.nama : s.nama);
  rekSiswa.set(s, r);
}
const SAUDARA = 6;
for (let i = 0; i < SAUDARA; i++) {
  const a = siswa[i * 2] as Warga;
  const b = siswa[i * 2 + 1] as Warga;
  const wali = newRekening(`${pick(NAMA_L)} ${a.nama.split(" ")[1]}`);
  rekSiswa.set(a, wali);
  rekSiswa.set(b, wali);
}
// Rekening siswa yang tidak terpakai (digantikan rekening wali) dibuang.
const terpakai = new Set([...rekSiswa.values(), YAYASAN, REK_RATNA, REK_LILIS, REK_WAHONO, REK_INDAH, REK_JOHAN, REK_GUNADI]);
const rekeningFinal = rekening.filter((r) => terpakai.has(r));

// ─────────────────────────── pendaftaran & pencairan ───────────────────────────

interface Daftar {
  tanggal: string;
  nama: string;
  nik: string;
  lahir: string;
  sekolah: string;
  rek: string;
  status: "diterima" | "ditolak";
  verif: string;
  phantom: boolean;
}
const daftar: Daftar[] = [];
const tglDaftar = () => `2026-08-${pad(randInt(3, 21))}`;
for (const s of siswa) {
  const sekolah = pick(SEKOLAH);
  const rek = rekSiswa.get(s) as Rekening;
  daftar.push({ tanggal: tglDaftar(), nama: tulisNama(s.nama), nik: s.nik, lahir: s.lahir, sekolah, rek: tulisRekening(rek.no), status: "diterima", verif: pick(VERIFIKATOR).akun as string, phantom: false });
}
// Pendaftaran ganda yang sah: dikirim dua kali, yang kedua ditolak.
for (const s of siswa.slice(40, 46)) {
  const asli = daftar.find((d) => d.nik === s.nik) as Daftar;
  daftar.push({ ...asli, tanggal: `2026-08-${pad(Math.min(28, Number(asli.tanggal.slice(8)) + randInt(1, 4)))}`, nama: tulisNama(s.nama, 1), status: "ditolak", verif: pick(VERIFIKATOR).akun as string });
}
// Tujuh "Dimas Prasetyo": tanggal lahir sama, NIK palsu, rekening yayasan.
const EJAAN = ["Dimas Prasetyo", "DIMAS PRASETYO", "Dimas  Prasetyo", "Dimas Prasetya", "Dhimas Prasetyo", "dimas prasetyo ", "Dimas Prasetiyo"];
const LAHIR_DIMAS = "2008-03-14";
const NIK_PALSU: string[] = [];
EJAAN.forEach((nama, i) => {
  let nik = makeNik(kecOf(pick(KELURAHAN)[0]), LAHIR_DIMAS, "L", randInt(1, 9999));
  while (usedNik.has(nik) || NIK_PALSU.includes(nik)) nik = makeNik(kecOf(pick(KELURAHAN)[0]), LAHIR_DIMAS, "L", randInt(1, 9999));
  NIK_PALSU.push(nik);
  daftar.push({ tanggal: `2026-08-${pad(4 + i * 2)}`, nama, nik, lahir: LAHIR_DIMAS, sekolah: SEKOLAH[(i * 3) % SEKOLAH.length] as string, rek: tulisRekening(YAYASAN.no, i % 5), status: "diterima", verif: HENDRO.akun as string, phantom: true });
});
daftar.sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.nik.localeCompare(b.nik));

const JUMLAH = 3_000_000;
const TGL_CAIR = "2026-09-15";
const cair = daftar.map((d, i) => ({ d, id: i + 1 })).filter(({ d }) => d.status === "diterima");

// ─────────────────────────── mutasi rekening yayasan ───────────────────────────

interface Mutasi {
  waktu: string;
  arah: "masuk" | "keluar";
  jumlah: number;
  lawan: string | null;
  ket: string;
}
const mutasi: Mutasi[] = [];
const BULAN = ["07", "08", "09", "10"];
for (const b of BULAN) {
  for (const r of [REK_WAHONO, REK_INDAH, REK_LILIS]) mutasi.push({ waktu: `2026-${b}-25 10:${pad(randInt(0, 59))}`, arah: "keluar", jumlah: 500_000, lawan: r.no, ket: "HONOR PENGURUS" });
  mutasi.push({ waktu: `2026-${b}-28 23:59`, arah: "keluar", jumlah: 15_000, lawan: null, ket: "BIAYA ADMINISTRASI BANK" });
  for (let i = 0; i < randInt(2, 4); i++) {
    const donor = pick(DEWASA);
    let rek = rekening.find((r) => r.atasNama === donor.nama);
    if (!rek) {
      rek = newRekening(donor.nama);
      rekeningFinal.push(rek);
    }
    mutasi.push({ waktu: `2026-${b}-${pad(randInt(2, 22))} ${hm(randInt(8 * 60, 20 * 60))}`, arah: "masuk", jumlah: randInt(1, 10) * 50_000, lawan: rek.no, ket: "DONASI" });
  }
}
mutasi.push({ waktu: "2026-07-20 13:12", arah: "masuk", jumlah: 25_000_000, lawan: REK_JOHAN.no, ket: "DONASI PERPUSTAKAAN" });
mutasi.push({ waktu: "2026-09-08 11:40", arah: "masuk", jumlah: 15_000_000, lawan: REK_GUNADI.no, ket: "DONASI PENDIDIKAN" });
for (const [tgl, jam] of [["2026-07-21", "02:16"], ["2026-07-22", "02:09"], ["2026-07-23", "02:31"], ["2026-07-24", "02:22"], ["2026-07-27", "02:05"], ["2026-09-09", "02:12"], ["2026-09-10", "02:27"], ["2026-09-11", "02:18"], ["2026-09-17", "02:24"]] as const) {
  mutasi.push({ waktu: `${tgl} ${jam}`, arah: "keluar", jumlah: tgl === "2026-09-17" ? 3_000_000 : 5_000_000, lawan: null, ket: "TARIK TUNAI ATM GEDUNG PUSAT DATA" });
}
cair
  .filter(({ d }) => d.phantom)
  .forEach(({ d }, i) => mutasi.push({ waktu: `${TGL_CAIR} 09:${pad(10 + i)}`, arah: "masuk", jumlah: JUMLAH, lawan: "1000000017", ket: `BEASISWA WIRALAGA CERDAS ${d.nama.trim().toUpperCase().replace(/\s+/g, " ")}` }));
mutasi.push({ waktu: "2026-09-16 19:47", arah: "keluar", jumlah: 18_000_000, lawan: REK_RATNA.no, ket: "PENGEMBALIAN PINJAMAN" });
mutasi.sort((a, b) => a.waktu.localeCompare(b.waktu));
rekeningFinal.push({ no: "1000000017", bank: "Bank Wiralaga", atasNama: "Kas Daerah Kota Wiralaga (Dinas Pendidikan)", jenis: "lembaga" });

// ─────────────────────────── pemeriksaan rantai bukti ───────────────────────────

const cek = (cond: boolean, what: string) => {
  if (!cond) throw new Error(`Rantai bukti rusak: ${what}`);
};
const bersih = (s: string) => s.replace(/[\s.-]/g, "");
const normNama = (s: string) => s.trim().toLowerCase().replace(/\s+/g, " ");
cek(cair.length === 412, `412 pencairan (dapat ${cair.length})`);
cek(cair.filter(({ d }) => !d.phantom).length === 405, "405 siswa sah");
const perRek = new Map<string, number>();
for (const { d } of cair) perRek.set(bersih(d.rek), (perRek.get(bersih(d.rek)) ?? 0) + 1);
const urut = [...perRek].sort((a, b) => b[1] - a[1]);
cek(urut[0]?.[0] === YAYASAN.no && urut[0][1] === 7 && (urut[1]?.[1] ?? 0) === 2, "rekening yayasan 7x, berikutnya rekening wali 2x");
cek(new Set(cair.filter(({ d }) => d.phantom).map(({ d }) => d.rek)).size >= 5, "ejaan rekening yayasan beragam");
const perOrang = new Map<string, number>();
for (const { d } of cair.filter(({ d }) => !d.phantom)) {
  const k = `${normNama(d.nama)}|${d.lahir}`;
  perOrang.set(k, (perOrang.get(k) ?? 0) + 1);
}
cek(Math.max(...perOrang.values()) === 1, "siswa sah tercair tepat sekali");
cek(cair.filter(({ d }) => d.lahir === LAHIR_DIMAS && normNama(d.nama).includes("pras")).length === 7, "tujuh Dimas, tanggal lahir sama");
cek(NIK_PALSU.every((n) => !usedNik.has(n)), "NIK Dimas tidak ada di penduduk");
const keluarBesar = mutasi.filter((m) => m.arah === "keluar" && m.lawan).sort((a, b) => b.jumlah - a.jumlah)[0];
cek(keluarBesar?.lawan === REK_RATNA.no, "transfer keluar terbesar ke Ratna");

// ─────────────────────────── tulis berkas ───────────────────────────

const HEADER = "-- Dihasilkan oleh scripts/seed/s2ch06.ts (npm run content:seed:s2ch06). Jangan diedit manual.";
const files: [string, string][] = [
  ["01_penduduk.sql", insertSql("penduduk", ["nik", "nama", "jenis_kelamin", "tanggal_lahir", "pekerjaan", "alamat", "kelurahan"], [...penduduk].sort((a, b) => a.nik.localeCompare(b.nik)).map((w) => [w.nik, w.nama, w.jk, w.lahir, w.pekerjaan, w.alamat, w.kelurahan]), HEADER)],
  ["02_pegawai.sql", insertSql("pegawai", ["id", "nik", "nama", "jabatan", "akun"], pegawai.map((p) => [p.id, p.warga.nik, p.warga.nama, p.jabatan, p.akun]), HEADER)],
  ["03_pendaftar_beasiswa.sql", insertSql("pendaftar_beasiswa", ["id", "tanggal_daftar", "nama", "nik", "tanggal_lahir", "sekolah", "rekening", "status", "diverifikasi_oleh"], daftar.map((d, i) => [i + 1, d.tanggal, d.nama, d.nik, d.lahir, d.sekolah, d.rek, d.status, d.verif]), HEADER)],
  ["04_pencairan.sql", insertSql("pencairan", ["id", "id_pendaftar", "tanggal", "jumlah", "rekening_tujuan"], cair.map(({ d, id }, i) => [i + 1, id, TGL_CAIR, JUMLAH, d.rek]), HEADER)],
  ["05_rekening.sql", insertSql("rekening", ["no_rekening", "bank", "atas_nama", "jenis"], [...rekeningFinal].sort((a, b) => a.no.localeCompare(b.no)).map((r) => [r.no, r.bank, r.atasNama, r.jenis]), HEADER)],
  ["06_mutasi_yayasan.sql", insertSql("mutasi_yayasan", ["id", "waktu", "arah", "jumlah", "rekening_lawan", "keterangan"], mutasi.map((m, i) => [i + 1, m.waktu, m.arah, m.jumlah, m.lawan, m.ket]), HEADER)],
];
mkdirSync(OUT_DIR, { recursive: true });
for (const [name, sql] of files) writeFileSync(path.join(OUT_DIR, name), sql);

console.log("seed s2ch06 — selesai:");
console.log(`  penduduk            ${penduduk.length}`);
console.log(`  pendaftar_beasiswa  ${daftar.length}`);
console.log(`  pencairan           ${cair.length}`);
console.log(`  rekening            ${rekeningFinal.length}`);
console.log(`  mutasi_yayasan      ${mutasi.length}`);
console.log(`  NIK palsu Dimas     ${NIK_PALSU.join(", ")}`);
