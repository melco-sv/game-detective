#!/usr/bin/env -S npx tsx
/**
 * Generator data seed Season 2 · Bab 8 — "Jebakan untuk Tukang Hapus"
 * (docs/04-season-2.md §6.8). Finale, mode bukti tingkat mahir: pemain hanya membaca.
 *
 * Deterministik (mulberry32, seed tetap). Hasil ditulis ke
 * content/chapters/s2-08-jebakan-untuk-tukang-hapus/seed/*.sql dan DI-COMMIT.
 *
 * Pemakaian: `npm run content:seed:s2ch08` lalu `npm run content:build`.
 *
 * Rantai bukti (data tertanam):
 * - Umpan DID: temuan pemeriksaan no. 7731. Selasa 1 Desember 02:31 akun
 *   `svc_arsip` menghapusnya dari terminal SRV-02 (Ruang Server).
 * - Kartu yang masuk Lobi 01:52 dan Ruang Server 01:58: K-0388, terdaftar atas
 *   nama Nadia Pramesti. Nadia semalaman di ruang DID (hanya di foto), dan
 *   kartunya sekarang K-0412. K-0388 adalah kartu lama yang dilaporkan hilang
 *   2 Juli; penonaktifannya tugas Bramantyo Setiaji (hanya di foto), tapi
 *   statusnya masih 'aktif'.
 * - Malam 18 November (Bab 7) polanya sama: K-0388, svc_arsip, ATM.
 * - Parkir: di kedua malam itu, satu-satunya mobil yang masuk antara 00.00 dan
 *   05.00 adalah WL 3316 KB (masuk ±01.50, keluar ±03.10), milik Bramantyo.
 *   Pengecoh: Teddy Halim datang 00.40 tanggal 26 November (gangguan jaringan,
 *   tidak ada aktivitas svc_arsip); operator jaga malam masuk ±21.45.
 *
 * Semua nama, NIK, plat, dan nomor FIKTIF.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const OUT_DIR = path.resolve(import.meta.dirname, "..", "..", "content", "chapters", "s2-08-jebakan-untuk-tukang-hapus", "seed");
const SEED = 20261201;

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

const rand = mulberry32(SEED);
const randInt = (min: number, max: number): number => min + Math.floor(rand() * (max - min + 1));
function pick<T>(arr: readonly T[]): T {
  const v = arr[Math.floor(rand() * arr.length)];
  if (v === undefined) throw new Error("pick dari array kosong");
  return v;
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
// ─────────────────────────── pegawai PDKW ───────────────────────────

interface Pegawai {
  warga: Warga;
  jabatan: string;
  akun: string | null;
  kartu: string;
  plat: string;
  merek: string;
  warna: string;
}
const pg = (nama: string, jk: "L" | "P", lahir: string, alamat: string, kel: string, jabatan: string, akun: string | null, kartu: string, plat: string, merek: string, warna: string): Pegawai => ({
  warga: newWarga(nama, jk, lahir, "Pegawai negeri", alamat, kel),
  jabatan,
  akun,
  kartu,
  plat,
  merek,
  warna,
});
const HARTAWAN = pg("Hartawan Sudibyo", "L", "1966-05-04", "Jl. Pahlawan No. 2", "Candrawati", "Kepala Pusat Data Kota Wiralaga", "hartawan.s", "K-0101", "WL 1180 HS", "Nayaka", "Hitam");
const BRAM = pg("Bramantyo Setiaji", "L", "1976-09-30", "Jl. Delima No. 45", "Sendang Mulyo", "Administrator Basis Data Senior; Pengelola Sistem Akses Gedung", "bramantyo.s", "K-0102", "WL 3316 KB", "Arunika", "Abu-abu");
const NADIA = pg("Nadia Pramesti", "P", "1988-02-11", "Jl. Cempaka No. 12", "Kembang Arum", "Kepala Seksi Integritas Data", "nadia.p", "K-0412", "WL 5521 NP", "Saka", "Putih");
const TEDDY = pg("Teddy Halim", "L", "1984-08-17", "Jl. Anggrek No. 20", "Niagaraya", "Administrator Jaringan", "teddy.h", "K-0150", "WL 2044 TH", "Kalingga", "Merah");
const YULI = pg("Yuliana Putri", "P", "1995-03-29", "Jl. Mawar No. 4", "Sekar Melati", "Staf Integritas Data", "yuliana.p", "K-0413", "WL 6672 YP", "Kelana", "Biru");
const OPERATOR = [
  pg("Rina Marlina", "P", "1992-10-10", "Jl. Nangka No. 31", "Tirtamaya", "Operator NOC", "rina.m", "K-0230", "WL 7715 RM", "Saka", "Silver"),
  pg("Fajar Nugroho", "L", "1990-01-22", "Jl. Sawo No. 8", "Banyu Asri", "Operator NOC", "fajar.n", "K-0231", "WL 4409 FN", "Lintas", "Hitam"),
  pg("Sinta Dewi", "P", "1993-06-06", "Jl. Seroja No. 15", "Kali Jernih", "Operator NOC", "sinta.d", "K-0232", "WL 8830 SD", "Bimasena", "Putih"),
];
const SATPAM = [
  pg("Paimin Wiyoto", "L", "1972-12-01", "Jl. Pelabuhan No. 77", "Pelabuhan Lama", "Satpam", null, "K-0901", "WL 3901 PW", "Garuda Motor", "Hitam"),
  pg("Gatot Subekti", "L", "1979-04-14", "Jl. Gerbang Timur No. 3", "Gerbang Timur", "Satpam", null, "K-0902", "WL 3902 GS", "Saka", "Merah"),
];
const PEGAWAI = [HARTAWAN, BRAM, NADIA, TEDDY, YULI, ...OPERATOR, ...SATPAM];
const SIANG = [HARTAWAN, BRAM, NADIA, TEDDY, YULI];
newWarga("Rudianto Gozali", "L", "1968-10-02", "Wiraswasta", "Jl. Niaga Raya No. 8", "Niagaraya");
newWarga("Wahono Prabowo", "L", "1969-03-15", "Wiraswasta", "Ruko Niaga Square Blok B-7", "Niagaraya");
for (let i = 0; i < 100; i++) newLatar();
const latar = penduduk.slice(-100);

const KARTU_LAMA_NADIA = "K-0388";
const kartu: [string, Warga, string, "aktif" | "nonaktif"][] = [
  ...PEGAWAI.map((p): [string, Warga, string, "aktif" | "nonaktif"] => [p.kartu, p.warga, p === NADIA ? "2026-07-03" : `20${pick(["21", "22", "23", "24"])}-${pad(randInt(1, 12))}-${pad(randInt(1, 28))}`, "aktif"]),
  [KARTU_LAMA_NADIA, NADIA.warga, "2023-02-13", "aktif"], // seharusnya dinonaktifkan sejak Juli
  ["K-0149", TEDDY.warga, "2022-05-09", "nonaktif"], // kartu lama Teddy: dinonaktifkan dengan benar
];

interface Kendaraan {
  plat: string;
  merek: string;
  warna: string;
  pemilik: Warga;
}
const kendaraan: Kendaraan[] = PEGAWAI.map((p) => ({ plat: p.plat, merek: p.merek, warna: p.warna, pemilik: p.warga }));
const MEREK = ["Kalingga", "Arunika", "Saka", "Bimasena", "Nayaka", "Lintas"];
const WARNA = ["Hitam", "Putih", "Silver", "Abu-abu", "Merah", "Biru"];
const HURUF = "ABCDEFGHJKLMNPRSTUVWXYZ";
while (kendaraan.length < PEGAWAI.length + 30) {
  const plat = `WL ${randInt(1000, 9999)} ${HURUF[randInt(0, HURUF.length - 1)]}${HURUF[randInt(0, HURUF.length - 1)]}`;
  if (kendaraan.some((k) => k.plat === plat)) continue;
  kendaraan.push({ plat, merek: pick(MEREK), warna: pick(WARNA), pemilik: pick(latar) });
}
const tamu = kendaraan.slice(PEGAWAI.length);

// ─────────────────────────── kejadian harian ───────────────────────────

interface Akses {
  waktu: string;
  kartu: string;
  pintu: string;
}
interface Parkir {
  waktu: string;
  plat: string;
  arah: "masuk" | "keluar";
}
interface LogDb {
  waktu: string;
  akun: string;
  terminal: string;
  perintah: string;
}
interface Atm {
  waktu: string;
  rek: string;
  jenis: string;
  jumlah: number;
}
const akses: Akses[] = [];
const parkir: Parkir[] = [];
const logDb: LogDb[] = [];
const atm: Atm[] = [];

const hariKe = (i: number) => {
  const d = new Date(Date.UTC(2026, 10, 2 + i));
  return { iso: d.toISOString().slice(0, 10), dow: d.getUTCDay() };
};
const jam = (tgl: string, min: number) => `${tgl} ${hm(min)}`;
const JUMLAH_HARI = 30; // 2 November – 1 Desember
const PERINTAH_SIANG = ["ANALYZE", "REINDEX aduan.idx_aduan_waktu", "BACKUP pertanahan KE nas-02", "VACUUM", "CHECKPOINT", "BACKUP layanan KE nas-01"];
/** Malam operator jaga: malam tanggal (i) ke (i+1). */
const operatorMalam = (i: number) => OPERATOR[i % OPERATOR.length]!;
const satpamMalam = (i: number) => SATPAM[i % SATPAM.length]!;

// Data ditarik Selasa 1 Desember pukul 07.00: hari terakhir yang lengkap adalah 30 November.
for (let i = 0; i < JUMLAH_HARI - 1; i++) {
  const { iso, dow } = hariKe(i);
  const kerja = dow >= 1 && dow <= 5;
  if (kerja) {
    for (const p of SIANG) {
      if (rand() < 0.08) continue; // cuti / dinas luar
      const masuk = randInt(7 * 60 + 5, 8 * 60 + 30);
      parkir.push({ waktu: jam(iso, masuk), plat: p.plat, arah: "masuk" });
      akses.push({ waktu: jam(iso, masuk + randInt(2, 5)), kartu: p.kartu, pintu: "Lobi" });
      if ((p === BRAM || p === TEDDY) && rand() < 0.7) akses.push({ waktu: jam(iso, randInt(9 * 60, 15 * 60)), kartu: p.kartu, pintu: "Ruang Server" });
      if (rand() < 0.4) akses.push({ waktu: jam(iso, randInt(9 * 60, 15 * 60)), kartu: p.kartu, pintu: "NOC" });
      parkir.push({ waktu: jam(iso, randInt(16 * 60, 18 * 60 + 30)), plat: p.plat, arah: "keluar" });
    }
    for (let n = randInt(1, 3); n > 0; n--) {
      const p = pick([BRAM, TEDDY, BRAM]);
      logDb.push({ waktu: jam(iso, randInt(9 * 60, 16 * 60)), akun: p.akun!, terminal: pick(["SRV-01", "SRV-03", "ADM-04"]), perintah: pick(PERINTAH_SIANG) });
    }
    for (let n = randInt(4, 9); n > 0; n--) {
      const k = pick(tamu);
      const m = randInt(8 * 60, 14 * 60);
      parkir.push({ waktu: jam(iso, m), plat: k.plat, arah: "masuk" });
      parkir.push({ waktu: jam(iso, m + randInt(30, 180)), plat: k.plat, arah: "keluar" });
    }
  }
  for (let n = randInt(2, 5); n > 0; n--) atm.push({ waktu: jam(iso, randInt(8 * 60, 20 * 60)), rek: `${randInt(1, 9)}${randInt(100000000, 999999999)}`, jenis: pick(["tarik tunai", "tarik tunai", "cek saldo"]), jumlah: pick([100_000, 200_000, 500_000, 1_000_000]) });

  // Jaga malam: operator NOC dan satpam, masuk ±21.45, pulang ±06.10 besok.
  const besok = hariKe(i + 1).iso;
  const op = operatorMalam(i);
  const sp = satpamMalam(i);
  const m = randInt(21 * 60 + 35, 21 * 60 + 50);
  parkir.push({ waktu: jam(iso, m), plat: op.plat, arah: "masuk" });
  akses.push({ waktu: jam(iso, m + 3), kartu: op.kartu, pintu: "Lobi" });
  akses.push({ waktu: jam(iso, m + 5), kartu: op.kartu, pintu: "NOC" });
  parkir.push({ waktu: jam(iso, m + randInt(2, 8)), plat: sp.plat, arah: "masuk" });
  akses.push({ waktu: jam(iso, m + 10), kartu: sp.kartu, pintu: "Lobi" });
  // Patroli satpam 00.30 dan 03.40 (keduanya di luar jam umpan).
  akses.push({ waktu: jam(besok, randInt(25, 35)), kartu: sp.kartu, pintu: "Ruang Server" });
  akses.push({ waktu: jam(besok, randInt(3 * 60 + 35, 3 * 60 + 45)), kartu: sp.kartu, pintu: "Ruang Server" });
  // Operator memeriksa ruang server sekitar 01.20.
  akses.push({ waktu: jam(besok, randInt(75, 85)), kartu: op.kartu, pintu: "Ruang Server" });
  {
    parkir.push({ waktu: jam(besok, randInt(6 * 60 + 5, 6 * 60 + 20)), plat: op.plat, arah: "keluar" });
    parkir.push({ waktu: jam(besok, randInt(6 * 60 + 5, 6 * 60 + 20)), plat: sp.plat, arah: "keluar" });
  }
}

// ─────────────────────────── malam-malam Tukang Hapus ───────────────────────────

const YAYASAN = "7710045231";
function malamHapus(tgl: string, t: { mobil: number; lobi: number; server: number; keluarLobi: number; mobilKeluar: number }, perintah: [number, string][], tarik: number[]): void {
  parkir.push({ waktu: jam(tgl, t.mobil), plat: BRAM.plat, arah: "masuk" });
  akses.push({ waktu: jam(tgl, t.lobi), kartu: KARTU_LAMA_NADIA, pintu: "Lobi" });
  akses.push({ waktu: jam(tgl, t.server), kartu: KARTU_LAMA_NADIA, pintu: "Ruang Server" });
  for (const [min, p] of perintah) logDb.push({ waktu: jam(tgl, min), akun: "svc_arsip", terminal: "SRV-02", perintah: p });
  akses.push({ waktu: jam(tgl, t.keluarLobi), kartu: KARTU_LAMA_NADIA, pintu: "Lobi" });
  for (const min of tarik) atm.push({ waktu: jam(tgl, min), rek: YAYASAN, jenis: "tarik tunai", jumlah: 5_000_000 });
  parkir.push({ waktu: jam(tgl, t.mobilKeluar), plat: BRAM.plat, arah: "keluar" });
}
const M = (h: number, m: number) => h * 60 + m;
malamHapus(
  "2026-11-18",
  { mobil: M(1, 55), lobi: M(2, 0), server: M(2, 4), keluarLobi: M(2, 47), mobilKeluar: M(3, 5) },
  [
    [M(2, 6), "LOGIN"],
    [M(2, 9), "UPDATE tender.nilai_teknis SET nilai = nilai + 2 WHERE id_penawaran = 11 AND kriteria = 'peralatan'"],
    [M(2, 14), "UPDATE tender.nilai_teknis SET nilai = 91 WHERE id_penawaran = 21 AND kriteria = 'metode kerja'"],
    [M(2, 17), "UPDATE tender.nilai_teknis SET nilai = nilai - 2 WHERE id_penawaran = 2 AND kriteria = 'personel'"],
    [M(2, 22), "UPDATE tender.nilai_teknis SET nilai = 79 WHERE id_penawaran = 24 AND kriteria = 'peralatan'"],
    [M(2, 31), "UPDATE tender.nilai_teknis SET nilai = 90 WHERE id_penawaran = 21 AND kriteria = 'personel'"],
    [M(2, 38), "UPDATE tender.nilai_teknis SET nilai = nilai + 2 WHERE id_penawaran = 27 AND kriteria = 'pengalaman'"],
    [M(2, 41), "LOGOUT"],
  ],
  [M(2, 52)]
);
malamHapus(
  "2026-12-01",
  { mobil: M(1, 47), lobi: M(1, 52), server: M(1, 58), keluarLobi: M(2, 44), mobilKeluar: M(3, 12) },
  [
    [M(2, 5), "LOGIN"],
    [M(2, 31), "DELETE FROM pengawasan.temuan_pemeriksaan WHERE id = 7731"],
    [M(2, 36), "DELETE FROM pengawasan.log_aplikasi WHERE waktu >= '2026-12-01 01:45'"],
    [M(2, 39), "LOGOUT"],
  ],
  [M(2, 47), M(2, 49)]
);
// Pengecoh: Teddy datang dini hari 26 November karena gangguan jaringan.
parkir.push({ waktu: "2026-11-26 00:40", plat: TEDDY.plat, arah: "masuk" });
akses.push({ waktu: "2026-11-26 00:43", kartu: TEDDY.kartu, pintu: "Lobi" });
akses.push({ waktu: "2026-11-26 00:46", kartu: TEDDY.kartu, pintu: "NOC" });
logDb.push({ waktu: "2026-11-26 01:12", akun: "teddy.h", terminal: "NOC-01", perintah: "RESTART layanan gateway-02" });
parkir.push({ waktu: "2026-11-26 02:58", plat: TEDDY.plat, arah: "keluar" });

const urut = <T extends { waktu: string }>(a: T[]) => a.sort((x, y) => x.waktu.localeCompare(y.waktu));
urut(akses);
urut(parkir);
urut(logDb);
urut(atm);

// ─────────────────────────── pemeriksaan rantai bukti ───────────────────────────

function cek(cond: boolean, what: string): void {
  if (!cond) throw new Error(`Rantai bukti s2ch08 rusak: ${what}`);
}
const dini = (w: string) => w.slice(11) < "05:00";
const malamSvc = [...new Set(logDb.filter((l) => l.akun === "svc_arsip").map((l) => l.waktu.slice(0, 10)))];
cek(JSON.stringify(malamSvc) === '["2026-11-18","2026-12-01"]', "svc_arsip hanya di dua malam");
cek(logDb.filter((l) => l.akun === "svc_arsip").every((l) => dini(l.waktu) && l.terminal === "SRV-02"), "svc_arsip dini hari di SRV-02");
cek(logDb.some((l) => l.waktu === "2026-12-01 02:31" && l.perintah.includes("7731")), "umpan 7731 dihapus 02:31");
cek(akses.filter((a) => a.kartu === KARTU_LAMA_NADIA).every((a) => malamSvc.includes(a.waktu.slice(0, 10)) && dini(a.waktu)), "K-0388 hanya di dua malam itu");
cek(!akses.some((a) => a.kartu === NADIA.kartu && a.waktu.startsWith("2026-12-01") && dini(a.waktu)), "kartu Nadia sekarang tidak dipakai malam umpan");
for (const tgl of malamSvc) {
  const masukDini = parkir.filter((p) => p.arah === "masuk" && p.waktu.startsWith(tgl) && dini(p.waktu));
  cek(masukDini.length === 1 && masukDini[0]!.plat === BRAM.plat, `${tgl}: satu-satunya mobil masuk dini hari = milik Bramantyo`);
  // Di ruang server sebelum LOGIN: tap terakhir harus K-0388.
  const login = logDb.find((l) => l.akun === "svc_arsip" && l.perintah === "LOGIN" && l.waktu.startsWith(tgl))!;
  const sebelum = akses.filter((a) => a.pintu === "Ruang Server" && a.waktu < login.waktu && a.waktu >= `${tgl} 00:00`);
  cek(sebelum[sebelum.length - 1]?.kartu === KARTU_LAMA_NADIA, `${tgl}: tap Ruang Server terakhir sebelum login = K-0388`);
}
cek(!akses.some((a) => a.kartu === BRAM.kartu && dini(a.waktu)), "kartu Bramantyo sendiri tidak pernah dipakai dini hari");
cek(![...akses, ...parkir, ...logDb, ...atm].some((x) => x.waktu > "2026-12-01 07:00"), "tidak ada data sesudah 1 Desember 07.00");
cek(atm.filter((a) => a.rek === YAYASAN).every((a) => malamSvc.includes(a.waktu.slice(0, 10))), "tarik tunai yayasan hanya di dua malam itu");
const opUmpan = operatorMalam(JUMLAH_HARI - 2);
const opSelasa = operatorMalam(15);
cek(hariKe(JUMLAH_HARI - 2).iso === "2026-11-30" && hariKe(15).iso === "2026-11-17", "indeks malam jaga");

// ─────────────────────────── tulis berkas ───────────────────────────

const HEADER = "-- Dihasilkan oleh scripts/seed/s2ch08.ts (npm run content:seed:s2ch08). Jangan diedit manual.";
const files: [string, string][] = [
  ["01_penduduk.sql", insertSql("penduduk", ["nik", "nama", "jenis_kelamin", "tanggal_lahir", "pekerjaan", "alamat", "kelurahan"], [...penduduk].sort((a, b) => a.nik.localeCompare(b.nik)).map((w) => [w.nik, w.nama, w.jk, w.lahir, w.pekerjaan, w.alamat, w.kelurahan]), HEADER)],
  ["02_pegawai_pdkw.sql", insertSql("pegawai_pdkw", ["id", "nik", "nama", "jabatan", "akun"], PEGAWAI.map((p, i) => [i + 1, p.warga.nik, p.warga.nama, p.jabatan, p.akun]), HEADER)],
  ["03_kartu_akses.sql", insertSql("kartu_akses", ["no_kartu", "nik_pemegang", "terbit", "status"], [...kartu].sort((a, b) => a[0].localeCompare(b[0])).map(([no, w, t, s]) => [no, w.nik, t, s]), HEADER)],
  ["04_akses_gedung.sql", insertSql("akses_gedung", ["id", "waktu", "no_kartu", "pintu"], akses.map((a, i) => [i + 1, a.waktu, a.kartu, a.pintu]), HEADER)],
  ["05_kendaraan.sql", insertSql("kendaraan", ["plat", "merek", "warna", "nik_pemilik"], [...kendaraan].sort((a, b) => a.plat.localeCompare(b.plat)).map((k) => [k.plat, k.merek, k.warna, k.pemilik.nik]), HEADER)],
  ["06_parkir_gedung.sql", insertSql("parkir_gedung", ["id", "waktu", "plat", "arah"], parkir.map((p, i) => [i + 1, p.waktu, p.plat, p.arah]), HEADER)],
  ["07_log_basis_data.sql", insertSql("log_basis_data", ["id", "waktu", "akun", "terminal", "perintah"], logDb.map((l, i) => [i + 1, l.waktu, l.akun, l.terminal, l.perintah]), HEADER)],
  ["08_atm_lobi.sql", insertSql("atm_lobi", ["id", "waktu", "no_rekening", "jenis", "jumlah"], atm.map((a, i) => [i + 1, a.waktu, a.rek, a.jenis, a.jumlah]), HEADER)],
];
mkdirSync(OUT_DIR, { recursive: true });
for (const [name, sql] of files) writeFileSync(path.join(OUT_DIR, name), sql);

console.log("seed s2ch08 — selesai:");
console.log(`  penduduk        ${penduduk.length}`);
console.log(`  akses_gedung    ${akses.length}`);
console.log(`  parkir_gedung   ${parkir.length}`);
console.log(`  log_basis_data  ${logDb.length}`);
console.log(`  atm_lobi        ${atm.length}`);
console.log(`  jaga 17/11: ${opSelasa.warga.nama} · jaga 30/11: ${opUmpan.warga.nama} / satpam ${satpamMalam(JUMLAH_HARI - 2).warga.nama}`);
