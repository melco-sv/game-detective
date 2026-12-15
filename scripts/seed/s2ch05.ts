#!/usr/bin/env -S npx tsx
/**
 * Generator data seed Season 2 · Bab 5 — "Sertifikat yang Berganti Nama"
 * (docs/04-season-2.md §6.5). Bab mode bukti: pemain hanya membaca.
 *
 * Deterministik (mulberry32, seed tetap). Hasil ditulis ke
 * content/chapters/s2-05-sertifikat-yang-berganti-nama/seed/*.sql dan DI-COMMIT.
 *
 * Pemakaian: `npm run content:seed:s2ch05` lalu `npm run content:build`.
 *
 * Rantai bukti (data tertanam):
 * - Enam bidang tanah di jalur rencana Jalan Lingkar Timur berganti pemilik
 *   pukul 02.00–03.00 oleh akun `svc_arsip`, TANPA akta peralihan. Cadangan
 *   bulanan (tanggal 1) masih menyimpan pemilik lamanya.
 * - Beberapa hari kemudian setiap "pemilik baru" (orang pinjaman nama)
 *   mengajukan sertifikat pengganti. Keenam permohonan itu memakai nomor
 *   telepon yang sama, 081322904471.
 * - Nomor itu hanya tercetak di foto kartu nama: Gunadi Wirasena, biro jasa.
 *   Nomor biro jasa lain (paling sering: Sulastri Handoko) sengaja ramai
 *   di permohonan sah sebagai pengecoh.
 *
 * Semua nama, NIK, NIB, nomor telepon, dan perusahaan FIKTIF.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const OUT_DIR = path.resolve(
  import.meta.dirname,
  "..",
  "..",
  "content",
  "chapters",
  "s2-05-sertifikat-yang-berganti-nama",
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

const rand = mulberry32(20261026);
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
// ─────────────────────────── kalender ───────────────────────────

const isWeekday = (iso: string) => {
  const dow = new Date(`${iso}T00:00:00Z`).getUTCDay();
  return dow !== 0 && dow !== 6;
};
function hariKerja(from: string, to: string): string[] {
  const out: string[] = [];
  const end = new Date(`${to}T00:00:00Z`);
  for (const d = new Date(`${from}T00:00:00Z`); d <= end; d.setUTCDate(d.getUTCDate() + 1)) {
    const iso = d.toISOString().slice(0, 10);
    if (isWeekday(iso)) out.push(iso);
  }
  return out;
}
function tambahHariKerja(tanggal: string, n: number): string {
  const d = new Date(`${tanggal}T00:00:00Z`);
  let left = n;
  while (left > 0) {
    d.setUTCDate(d.getUTCDate() + 1);
    if (isWeekday(d.toISOString().slice(0, 10))) left--;
  }
  return d.toISOString().slice(0, 10);
}
const jamKantor = () => hm(randInt(8 * 60 + 10, 15 * 60 + 40));
/** Data diambil Senin pagi 26 Oktober 2026. */
const HARI_DATA = hariKerja("2026-07-01", "2026-10-23");
const CADANGAN = ["2026-08-01", "2026-09-01", "2026-10-01"];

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
newPegawai("Sudarsono Adi", "L", "1968-05-09", "Jl. Merdeka No. 14", "Niagaraya", "Kepala Kantor Pertanahan", "sudarsono.a");
newPegawai("Lestiani Putri", "P", "1981-10-23", "Jl. Melati No. 40", "Banyu Asri", "Kepala Seksi Data dan Informasi", "lestiani.p");
const INDRA = newPegawai("Indra Permadi", "L", "1990-03-15", "Jl. Pahlawan No. 61", "Kali Jernih", "Petugas Pendaftaran", "indra.p");
const MELANI = newPegawai("Melani Sitorus", "P", "1993-12-01", "Jl. Seroja No. 7", "Sendang Mulyo", "Petugas Pendaftaran", "melani.s");
const WAHYUDI = newPegawai("Wahyudi Kartono", "L", "1986-07-28", "Jl. Nangka No. 33", "Candrawati", "Petugas Pendaftaran", "wahyudi.k");
const BONI = newPegawai("Bonifasius Lagu", "L", "1984-02-19", "Jl. Pelabuhan No. 52", "Pelabuhan Lama", "Petugas Ukur", "bonifasius.l");
newPegawai("Rahmi Fauziah", "P", "1997-09-04", "Jl. Cempaka No. 18", "Sekar Melati", "Staf Arsip (memakai akun svc_arsip)", null);
const PENDAFTARAN = [INDRA, MELANI, WAHYUDI];

// Biro jasa (kartu nama hanya di foto) — semuanya penduduk Wiralaga.
const GUNADI = newWarga("Gunadi Wirasena", "L", "1977-04-11", "Wiraswasta", "Jl. Niaga Raya No. 205", "Niagaraya");
const SULASTRI = newWarga("Sulastri Handoko", "P", "1975-08-30", "Wiraswasta", "Jl. Merdeka No. 88", "Niagaraya");
const ROBBY = newWarga("Robby Tanoto", "L", "1983-01-17", "Wiraswasta", "Jl. Candrawati Raya No. 9", "Candrawati");
const HASAN = newWarga("Hasan Basri", "L", "1970-06-06", "Wiraswasta", "Jl. Gerbang Timur No. 77", "Gerbang Timur");
newWarga("Melinda Kusumawati", "P", "1979-03-21", "Notaris/PPAT", "Jl. Pahlawan No. 2", "Kali Jernih");
newWarga("Bramantyo Setiaji", "L", "1980-07-07", "Pegawai negeri", "Jl. Niaga Raya No. 140", "Niagaraya");
const TELP = {
  gunadi: "081322904471",
  sulastri: "081233451102",
  robby: "085744102296",
  hasan: "082177650034",
};
const BIRO_SAH: [string, number][] = [
  [TELP.sulastri, 6],
  [TELP.robby, 3],
  [TELP.hasan, 3],
];
const PPAT = ["Melinda Kusumawati, S.H., M.Kn.", "Antonius Wibisana, S.H.", "Rr. Kartini Larasati, S.H., M.Kn."];

// Korban & orang pinjaman nama.
const JALUR = ["Gerbang Timur", "Pelabuhan Lama"];
const WIRYO = newWarga("Wiryo Hadisaputro", "L", "1952-11-02", "Pensiunan", "Jl. Gerbang Timur No. 31", "Gerbang Timur");
const KORBAN = [
  newWarga("Suwarni Atmaja", "P", "1949-02-14", "Pensiunan", "Jl. Gerbang Timur No. 12", "Gerbang Timur"),
  newWarga("Lukas Rumbewas", "L", "1958-09-09", "Nelayan", "Jl. Pelabuhan No. 88", "Pelabuhan Lama"),
  newWarga("Siti Masitoh", "P", "1961-05-25", "Pedagang", "Jl. Pelabuhan No. 4", "Pelabuhan Lama"),
  newWarga("Haryono Sastro", "L", "1947-12-30", "Petani", "Jl. Gerbang Timur No. 58", "Gerbang Timur"),
  WIRYO,
  newWarga("Martha Sinaga", "P", "1955-07-07", "Ibu rumah tangga", "Jl. Pelabuhan No. 61", "Pelabuhan Lama"),
];
const NOMINE = [
  newWarga("Rudi Hartanto", "L", "1996-03-03", "Buruh", "Jl. Pelabuhan No. 109", "Pelabuhan Lama"),
  newWarga("Yeni Marlina", "P", "1999-10-10", "Mahasiswa", "Jl. Seroja No. 90", "Sendang Mulyo"),
  newWarga("Agus Triyono", "L", "1991-01-21", "Sopir", "Jl. Pelabuhan No. 17", "Pelabuhan Lama"),
  newWarga("Dewi Sartika Lubis", "P", "1994-06-12", "Buruh", "Jl. Kali Jernih No. 44", "Kali Jernih"),
  newWarga("Bayu Aji Pamungkas", "L", "1998-08-18", "Buruh", "Jl. Nangka No. 101", "Kali Jernih"),
  newWarga("Nurul Hidayah", "P", "1997-02-02", "Penjahit", "Jl. Pelabuhan No. 23", "Pelabuhan Lama"),
];
const MALAM: [string, string][] = [
  ["2026-09-10", "02:14"],
  ["2026-09-24", "02:41"],
  ["2026-10-08", "02:07"],
  ["2026-10-13", "02:33"],
  ["2026-10-16", "02:17"],
  ["2026-10-21", "02:52"],
];

for (let i = 0; i < 260; i++) newLatar();
const TOKOH = new Set<string>([
  ...pegawai.map((p) => p.warga.nik),
  GUNADI.nik, SULASTRI.nik, ROBBY.nik, HASAN.nik,
  ...KORBAN.map((w) => w.nik),
  ...NOMINE.map((w) => w.nik),
]);
const LATAR = penduduk.filter((w) => !TOKOH.has(w.nik) && w.nama !== "Melinda Kusumawati" && w.nama !== "Bramantyo Setiaji");

// ─────────────────────────── bidang tanah ───────────────────────────

interface Bidang {
  nib: string;
  noSertifikat: string;
  kelurahan: string;
  alamat: string;
  luas: number;
  pemilik: Warga;
  diubahPada: string;
  diubahOleh: string;
}
const bidang: Bidang[] = [];
/** Urutan NIB per kode kecamatan (beberapa kelurahan berbagi kode). */
const urutKel = new Map<string, number>();
function newBidang(kel: string, alamat: string, pemilik: Warga, paddedNo = true): Bidang {
  const kec = pad(kecOf(kel));
  const seq = (urutKel.get(kec) ?? 0) + randInt(3, 40);
  urutKel.set(kec, seq);
  const b: Bidang = {
    nib: `WRL-${kec}-${pad(seq, 5)}`,
    noSertifikat: paddedNo ? `SHM ${kec}.${pad(seq, 5)}` : `SHM ${kec}.${seq}`,
    kelurahan: kel,
    alamat,
    luas: randInt(6, 60) * 10,
    pemilik,
    diubahPada: `${randInt(2019, 2025)}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))} ${jamKantor()}`,
    diubahOleh: pick(["migrasi_2019", "indra.p", "melani.s", "wahyudi.k", "bonifasius.l"]),
  };
  bidang.push(b);
  return b;
}

const bidangKorban = KORBAN.map((w) => newBidang(w.kelurahan, w.alamat, w));
const pemilikLatar = [...LATAR];
for (let i = 0; i < 190; i++) {
  const w = pemilikLatar[i % pemilikLatar.length] as Warga;
  newBidang(rand() < 0.3 ? pick(JALUR) : w.kelurahan, `${pick(JALAN)} No. ${randInt(1, 150)}`, w, rand() < 0.85);
}
bidang.sort((a, b) => a.nib.localeCompare(b.nib));
const lain = bidang.filter((b) => !bidangKorban.includes(b));

// ─────────────────────────── peristiwa ───────────────────────────

interface Akta {
  no: string;
  tanggal: string;
  nib: string;
  penjual: Warga;
  pembeli: Warga;
  ppat: string;
}
interface Permohonan {
  tanggal: string;
  nib: string;
  jenis: string;
  pemohon: Warga;
  telepon: string;
}
type Peristiwa = { waktu: string; jalankan: () => void };
const peristiwa: Peristiwa[] = [];
const akta: Akta[] = [];
const permohonan: Permohonan[] = [];
const teleponPribadi = new Map<string, string>();
function telPribadi(w: Warga): string {
  let t = teleponPribadi.get(w.nik);
  if (!t) {
    t = `08${pick(["12", "13", "21", "52", "57", "77", "78"])}${pad(randInt(0, 9999), 4)}${pad(randInt(0, 9999), 4)}`;
    teleponPribadi.set(w.nik, t);
  }
  return t;
}
const telBiro = (w: Warga) => (rand() < 0.55 ? weighted(BIRO_SAH) : telPribadi(w));
const dipakai = new Set<string>();
function ambilBidang(): Bidang {
  for (;;) {
    const b = pick(lain);
    if (!dipakai.has(b.nib)) {
      dipakai.add(b.nib);
      return b;
    }
  }
}

// Jual beli sah: akta PPAT dulu, lalu balik nama di sistem 1–6 hari kerja kemudian.
for (let i = 0; i < 28; i++) {
  const b = ambilBidang();
  const tAkta = pick(HARI_DATA.filter((d) => d <= "2026-10-14"));
  const tUbah = tambahHariKerja(tAkta, randInt(1, 6));
  const pembeli = pick(LATAR);
  const petugas = pick(PENDAFTARAN);
  const no = `${pad(randInt(1, 240), 3)}/${tAkta.slice(0, 4)}`;
  peristiwa.push({
    waktu: `${tUbah} ${jamKantor()}`,
    jalankan() {
      if (b.pemilik === pembeli) return;
      akta.push({ no: `${no}/${PPAT.indexOf(pick(PPAT)) + 1}-${pad(i + 1, 2)}`, tanggal: tAkta, nib: b.nib, penjual: b.pemilik, pembeli, ppat: pick(PPAT) });
      permohonan.push({ tanggal: tUbah, nib: b.nib, jenis: "balik nama", pemohon: pembeli, telepon: telBiro(pembeli) });
      b.pemilik = pembeli;
      b.diubahPada = this.waktu;
      b.diubahOleh = petugas.akun as string;
    },
  });
}
// Ukur ulang (luas berubah, pemilik tetap).
for (let i = 0; i < 7; i++) {
  const b = ambilBidang();
  const t = pick(HARI_DATA);
  peristiwa.push({
    waktu: `${t} ${jamKantor()}`,
    jalankan() {
      permohonan.push({ tanggal: t, nib: b.nib, jenis: "pengukuran ulang", pemohon: b.pemilik, telepon: telBiro(b.pemilik) });
      b.luas += randInt(-4, 4) * 5 || 5;
      b.diubahPada = this.waktu;
      b.diubahOleh = BONI.akun as string;
    },
  });
}
// Digitalisasi arsip: nomor sertifikat lama dirapikan (pemilik tetap), jam kantor, akun svc_arsip.
for (const b of lain.filter((x) => !/\.\d{5}$/.test(x.noSertifikat)).slice(0, 12)) {
  if (dipakai.has(b.nib)) continue;
  dipakai.add(b.nib);
  const t = pick(HARI_DATA.filter((d) => d >= "2026-08-03" && d <= "2026-10-09"));
  peristiwa.push({
    waktu: `${t} ${jamKantor()}`,
    jalankan() {
      const [kec, seq] = b.noSertifikat.replace("SHM ", "").split(".") as [string, string];
      b.noSertifikat = `SHM ${kec}.${pad(Number(seq), 5)}`;
      b.diubahPada = this.waktu;
      b.diubahOleh = "svc_arsip";
    },
  });
}
// Perubahan malam: pemilik diganti tanpa akta; lalu "pemilik baru" minta sertifikat pengganti.
bidangKorban.forEach((b, i) => {
  const [tgl, jam] = MALAM[i] as [string, string];
  const nomine = NOMINE[i] as Warga;
  peristiwa.push({
    waktu: `${tgl} ${jam}`,
    jalankan() {
      b.pemilik = nomine;
      b.diubahPada = this.waktu;
      b.diubahOleh = "svc_arsip";
      permohonan.push({ tanggal: tambahHariKerja(tgl, randInt(1, 3)), nib: b.nib, jenis: "sertifikat pengganti (hilang)", pemohon: nomine, telepon: TELP.gunadi });
    },
  });
});
// Pak Wiryo mengecek sertifikatnya sendiri (begitulah ketahuan).
permohonan.push({ tanggal: "2026-10-23", nib: (bidangKorban[4] as Bidang).nib, jenis: "pengecekan sertifikat", pemohon: WIRYO, telepon: telPribadi(WIRYO) });

// Permohonan latar: pengecekan, roya, sertifikat pengganti yang sah.
const JENIS_LATAR: [string, number][] = [
  ["pengecekan sertifikat", 10],
  ["roya", 3],
  ["sertifikat pengganti (hilang)", 1],
];
peristiwa.sort((a, b) => a.waktu.localeCompare(b.waktu));
const latarPermohonan: { tanggal: string; nib: string; jenis: string }[] = [];
for (let i = 0; i < 150; i++) {
  const b = pick(lain);
  latarPermohonan.push({ tanggal: pick(HARI_DATA), nib: b.nib, jenis: weighted(JENIS_LATAR) });
}

// Jalankan peristiwa berurutan, ambil cadangan tiap tanggal 1 pukul 00:30.
const cadangan: SqlValue[][] = [];
let idx = 0;
const pemilikPada = new Map<string, Map<string, Warga>>(); // tanggal -> nib -> pemilik (untuk permohonan latar)
const allDays = [...new Set([...HARI_DATA, ...CADANGAN])].sort();
for (const hari of allDays) {
  while (idx < peristiwa.length && (peristiwa[idx] as Peristiwa).waktu < `${hari} 00:30`) (peristiwa[idx++] as Peristiwa).jalankan();
  if (CADANGAN.includes(hari)) {
    for (const b of bidang) cadangan.push([hari, b.nib, b.noSertifikat, b.kelurahan, b.alamat, b.luas, b.pemilik.nik]);
  }
  pemilikPada.set(hari, new Map(bidang.map((b) => [b.nib, b.pemilik])));
}
while (idx < peristiwa.length) (peristiwa[idx++] as Peristiwa).jalankan();
for (const p of latarPermohonan) {
  const pemilik = pemilikPada.get(p.tanggal)?.get(p.nib);
  if (!pemilik) throw new Error("pemilik latar tidak ditemukan");
  permohonan.push({ ...p, pemohon: pemilik, telepon: telBiro(pemilik) });
}
permohonan.sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.nib.localeCompare(b.nib));
akta.sort((a, b) => a.tanggal.localeCompare(b.tanggal));

// ─────────────────────────── pemeriksaan rantai bukti ───────────────────────────

const cek = (cond: boolean, what: string) => {
  if (!cond) throw new Error(`Rantai bukti rusak: ${what}`);
};
const septPemilik = new Map(cadangan.filter((r) => r[0] === "2026-09-01").map((r) => [r[1] as string, r[6] as string]));
const berganti = bidang.filter((b) => septPemilik.get(b.nib) !== b.pemilik.nik);
const tanpaAkta = berganti.filter((b) => !akta.some((a) => a.nib === b.nib && a.pembeli === b.pemilik));
cek(tanpaAkta.length === 6 && tanpaAkta.every((b) => bidangKorban.includes(b)), "tepat 6 pergantian tanpa akta = bidang korban");
cek(berganti.length > 15, "cukup banyak pergantian sah sebagai latar");
cek(bidang.every((b) => {
  const jam = b.diubahPada.slice(11);
  return bidangKorban.includes(b) === (jam >= "00:00" && jam < "06:00");
}), "hanya bidang korban yang diubah dini hari");
cek(bidangKorban.every((b) => b.diubahPada.slice(11) >= "02:00" && b.diubahPada.slice(11) < "03:00"), "jam 02.00–03.00");
const pg = permohonan.filter((p) => p.telepon === TELP.gunadi);
cek(pg.length === 6 && pg.every((p) => bidangKorban.some((b) => b.nib === p.nib)), "nomor Gunadi tepat di 6 permohonan bidang korban");
const hitungTel = new Map<string, number>();
for (const p of permohonan) hitungTel.set(p.telepon, (hitungTel.get(p.telepon) ?? 0) + 1);
const teratas = [...hitungTel].sort((a, b) => b[1] - a[1])[0];
cek(teratas?.[0] === TELP.sulastri, "nomor paling sering = biro jasa Sulastri (pengecoh)");
cek(new Set(bidang.map((b) => b.nib)).size === bidang.length, "NIB unik");
cek(new Set(akta.map((a) => a.no)).size === akta.length, "nomor akta unik");

// ─────────────────────────── tulis berkas ───────────────────────────

const HEADER = "-- Dihasilkan oleh scripts/seed/s2ch05.ts (npm run content:seed:s2ch05). Jangan diedit manual.";
const files: [string, string][] = [
  ["01_penduduk.sql", insertSql("penduduk", ["nik", "nama", "jenis_kelamin", "tanggal_lahir", "pekerjaan", "alamat", "kelurahan"], [...penduduk].sort((a, b) => a.nik.localeCompare(b.nik)).map((w) => [w.nik, w.nama, w.jk, w.lahir, w.pekerjaan, w.alamat, w.kelurahan]), HEADER)],
  ["02_pegawai.sql", insertSql("pegawai", ["id", "nik", "nama", "jabatan", "akun"], pegawai.map((p) => [p.id, p.warga.nik, p.warga.nama, p.jabatan, p.akun]), HEADER)],
  ["03_bidang_tanah.sql", insertSql("bidang_tanah", ["nib", "no_sertifikat", "kelurahan", "alamat", "luas_m2", "nik_pemilik", "diubah_pada", "diubah_oleh"], bidang.map((b) => [b.nib, b.noSertifikat, b.kelurahan, b.alamat, b.luas, b.pemilik.nik, b.diubahPada, b.diubahOleh]), HEADER)],
  ["04_cadangan_bidang_tanah.sql", insertSql("cadangan_bidang_tanah", ["tanggal_cadangan", "nib", "no_sertifikat", "kelurahan", "alamat", "luas_m2", "nik_pemilik"], cadangan, HEADER)],
  ["05_akta_peralihan.sql", insertSql("akta_peralihan", ["no_akta", "tanggal", "nib", "nik_penjual", "nik_pembeli", "ppat"], akta.map((a) => [a.no, a.tanggal, a.nib, a.penjual.nik, a.pembeli.nik, a.ppat]), HEADER)],
  ["06_permohonan.sql", insertSql("permohonan", ["id", "tanggal", "nib", "jenis", "nik_pemohon", "telepon"], permohonan.map((p, i) => [i + 1, p.tanggal, p.nib, p.jenis, p.pemohon.nik, p.telepon]), HEADER)],
];
mkdirSync(OUT_DIR, { recursive: true });
for (const [name, sql] of files) writeFileSync(path.join(OUT_DIR, name), sql);

console.log("seed s2ch05 — selesai:");
console.log(`  penduduk          ${penduduk.length}`);
console.log(`  bidang_tanah      ${bidang.length} (berganti pemilik sejak 1 Sep: ${berganti.length})`);
console.log(`  cadangan          ${cadangan.length}`);
console.log(`  akta_peralihan    ${akta.length}`);
console.log(`  permohonan        ${permohonan.length} (teratas: ${teratas?.[0]} x${teratas?.[1]})`);
console.log(`  NIB Pak Wiryo     ${(bidangKorban[4] as Bidang).nib}`);
