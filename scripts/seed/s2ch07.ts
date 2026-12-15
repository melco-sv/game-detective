#!/usr/bin/env -S npx tsx
/**
 * Generator data seed Season 2 · Bab 7 — "Isi Tabel pada Hari Selasa"
 * (docs/04-season-2.md §6.7). Bab mode bukti tingkat mahir: pemain hanya membaca.
 *
 * Deterministik (mulberry32, seed tetap). Hasil ditulis ke
 * content/chapters/s2-07-isi-tabel-pada-hari-selasa/seed/*.sql dan DI-COMMIT.
 *
 * Pemakaian: `npm run content:seed:s2ch07` lalu `npm run content:build`.
 *
 * Rantai bukti (data tertanam):
 * - Evaluasi teknis enam paket tender pengendalian banjir DITUTUP Selasa
 *   17 November 2026 pukul 15.00 (hanya di foto berita acara). Isi
 *   `nilai_teknis` pada saat itu harus disusun ulang dari `log_nilai`
 *   (nilai terakhir per penawaran+kriteria sebelum batas waktu).
 * - Pemenang (total nilai tertinggi per paket) Selasa vs sekarang berbeda di
 *   DUA paket:
 *   · Paket 2: sah, lewat sanggahan yang diputus Pokja 19 November (hanya di
 *     foto jawaban sanggahan). CV Sumber Pompa Nusantara naik ke peringkat 1.
 *   · Paket 5: akun `svc_arsip` pada Rabu 18 November 02.xx menaikkan nilai
 *     PT Tirta Daya Mekanika dan menurunkan PT Banyu Prima Teknik.
 *   `svc_arsip` juga mengubah sedikit nilai peserta peringkat bawah di paket
 *   lain (pengalih perhatian) tanpa mengubah pemenangnya.
 * - Direktur PT Tirta Daya Mekanika (Agus Setiabudi) hanya nama pinjaman.
 *   Pemegang saham 85% (hanya di foto akta): Rudianto Gozali.
 *
 * Semua nama, NIK, NPWP, dan perusahaan FIKTIF.
 */
import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";

const OUT_DIR = path.resolve(import.meta.dirname, "..", "..", "content", "chapters", "s2-07-isi-tabel-pada-hari-selasa", "seed");
const SEED = 20261123;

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

const RUDIANTO = newWarga("Rudianto Gozali", "L", "1968-10-02", "Wiraswasta", "Jl. Niaga Raya No. 8", "Niagaraya");
const AGUS = newWarga("Agus Setiabudi", "L", "1991-04-27", "Karyawan swasta", "Jl. Sawo No. 61", "Gerbang Timur");
const YOSEF = newWarga("Yosef Tanoto", "L", "1975-01-15", "Wiraswasta", "Jl. Anggrek No. 3", "Candrawati");
const MELINDA = newWarga("Melinda Kosasih", "P", "1980-07-09", "Wiraswasta", "Jl. Kenanga No. 27", "Banyu Asri");
newWarga("Hendra Kosasih", "L", "1978-12-21", "Wiraswasta", "Jl. Kenanga No. 27", "Banyu Asri");
newWarga("Nadia Pramesti", "P", "1988-02-11", "Pegawai negeri", "Jl. Cempaka No. 12", "Kembang Arum");
newWarga("Bramantyo Setiaji", "L", "1976-09-30", "Pegawai negeri", "Jl. Delima No. 45", "Sendang Mulyo");

interface Pegawai {
  warga: Warga;
  jabatan: string;
  akun: string;
}
const POKJA: Pegawai[] = [
  { warga: newWarga("Bambang Suharto", "L", "1971-03-08", "Pegawai negeri", "Jl. Merdeka No. 19", "Tirtamaya"), jabatan: "Ketua Pokja Pemilihan", akun: "bambang.s" },
  { warga: newWarga("Fitria Anggraeni", "P", "1986-06-23", "Pegawai negeri", "Jl. Mawar No. 50", "Sekar Melati"), jabatan: "Anggota Pokja Pemilihan", akun: "fitria.a" },
  { warga: newWarga("Dodi Kurniawan", "L", "1983-11-14", "Pegawai negeri", "Jl. Seroja No. 7", "Kali Jernih"), jabatan: "Anggota Pokja Pemilihan", akun: "dodi.k" },
];
for (let i = 0; i < 120; i++) newLatar();
const latar = penduduk.slice(-120);

// ─────────────────────────── paket & penyedia ───────────────────────────

const PAKET: [string, number][] = [
  ["Pengadaan Pompa Portabel Kali Jernih", 2_400_000_000],
  ["Rehabilitasi Pintu Air Sendang Mulyo", 3_100_000_000],
  ["Normalisasi Saluran Banyu Asri", 4_750_000_000],
  ["Pembangunan Tanggul Kali Jernih Hilir", 8_900_000_000],
  ["Pembangunan Rumah Pompa Tirtamaya", 12_600_000_000],
  ["Sistem Peringatan Dini Banjir", 1_850_000_000],
];
interface Penyedia {
  id: number;
  nama: string;
  npwp: string;
  direktur: Warga;
}
const penyedia: Penyedia[] = [];
function addPenyedia(nama: string, direktur: Warga): Penyedia {
  const p: Penyedia = { id: penyedia.length + 1, nama, npwp: `99.${randInt(100, 999)}.${randInt(100, 999)}.${randInt(1, 9)}-${randInt(100, 999)}.000`, direktur };
  penyedia.push(p);
  return p;
}
const usedDirektur = new Set<Warga>();
function direkturLatar(): Warga {
  for (;;) {
    const w = pick(latar);
    if (!usedDirektur.has(w)) {
      usedDirektur.add(w);
      return w;
    }
  }
}
const TIRTA = addPenyedia("PT Tirta Daya Mekanika", AGUS);
const BANYU = addPenyedia("PT Banyu Prima Teknik", YOSEF);
const SUMBER = addPenyedia("CV Sumber Pompa Nusantara", MELINDA);
const GEMILANG = addPenyedia("PT Gemilang Hidro Utama", direkturLatar());
const LAIN = [
  "CV Karya Bangun Sejati", "PT Wiralaga Konstruksi", "PT Anugerah Teknik Mandiri", "CV Mitra Air Lestari",
  "PT Delta Rekayasa", "PT Samudra Pompa Indonesia", "CV Cahaya Tirta", "PT Bina Sarana Hidro",
  "CV Andalan Jaya Teknik", "PT Inti Tata Air", "PT Nusa Hidrolika", "CV Sentosa Abadi Teknik",
].map((n) => addPenyedia(n, direkturLatar()));

// ─────────────────────────── penawaran & nilai pada Selasa 15.00 ───────────────────────────

const KRITERIA = ["metode kerja", "pengalaman", "peralatan", "personel"] as const;
type Kriteria = (typeof KRITERIA)[number];
interface Penawaran {
  id: number;
  paket: number; // 1..6
  p: Penyedia;
  harga: number;
  selasa: Record<Kriteria, number>;
}
const penawaran: Penawaran[] = [];
const nilai = (a: [number, number, number, number]): Record<Kriteria, number> => ({ "metode kerja": a[0], pengalaman: a[1], peralatan: a[2], personel: a[3] });
const acak = (lo: number, hi: number) => nilai([randInt(lo, hi), randInt(lo, hi), randInt(lo, hi), randInt(lo, hi)]);
const total = (v: Record<Kriteria, number>) => KRITERIA.reduce((s, k) => s + v[k], 0);

for (let pk = 1; pk <= PAKET.length; pk++) {
  const pagu = PAKET[pk - 1]![1];
  const tawar = (p: Penyedia, v: Record<Kriteria, number>) =>
    penawaran.push({ id: penawaran.length + 1, paket: pk, p, harga: Math.round((pagu * (0.82 + rand() * 0.16)) / 1e6) * 1e6, selasa: v });
  const peserta = [...LAIN].sort(() => rand() - 0.5);
  if (pk === 5) {
    tawar(BANYU, nilai([86, 84, 88, 85]));
    tawar(TIRTA, nilai([82, 83, 84, 86]));
    for (const p of peserta.slice(0, 3)) tawar(p, acak(60, 79));
  } else if (pk === 2) {
    tawar(GEMILANG, nilai([84, 80, 83, 82]));
    tawar(SUMBER, nilai([83, 70, 84, 85]));
    for (const p of peserta.slice(0, 2)) tawar(p, acak(60, 78));
  } else {
    for (const p of peserta.slice(0, randInt(4, 5))) tawar(p, acak(60, 90));
    // Jarak juara 1 dan 2 minimal 6 poin, supaya perubahan kecil tidak menggeser pemenang.
    const urut = penawaran.filter((t) => t.paket === pk).sort((a, b) => total(b.selasa) - total(a.selasa));
    const gap = total(urut[0]!.selasa) - total(urut[1]!.selasa);
    if (gap < 6) {
      for (const k of KRITERIA) urut[1]!.selasa[k] -= 2;
    }
  }
}
// Acak urutan id penawaran di dalam tiap paket (pemenang tidak selalu id terkecil).
penawaran.sort((a, b) => a.paket - b.paket || rand() - 0.5);
penawaran.forEach((t, i) => (t.id = i + 1));

// ─────────────────────────── log nilai ───────────────────────────

interface Log {
  waktu: string;
  t: Penawaran;
  k: Kriteria;
  lama: number | null;
  baru: number;
  akun: string;
}
const log: Log[] = [];
const HARI_KERJA = [9, 10, 11, 12, 13, 16, 17];
function waktuAcak(hariMin: number): string {
  const hari = pick(HARI_KERJA.filter((h) => h >= hariMin));
  const maks = hari === 17 ? 14 * 60 + 59 : 16 * 60;
  return `2026-11-${pad(hari)} ${hm(randInt(8 * 60, maks))}:${pad(randInt(0, 59))}`;
}
for (const t of penawaran) {
  for (const k of KRITERIA) {
    const akhir = t.selasa[k];
    const revisi = weighted([[0, 5], [1, 4], [2, 2]] as const);
    const nilaiList: number[] = [];
    for (let r = 0; r < revisi; r++) {
      let v = akhir + randInt(-8, 8);
      if (v === akhir) v += 3;
      nilaiList.push(Math.min(98, Math.max(50, v)));
    }
    nilaiList.push(akhir);
    const waktu = nilaiList.map(() => waktuAcak(9)).sort();
    let lama: number | null = null;
    nilaiList.forEach((v, i) => {
      log.push({ waktu: waktu[i]!, t, k, lama, baru: v, akun: pick(POKJA).akun });
      lama = v;
    });
  }
}

// Sesudah batas waktu.
const terkini = (t: Penawaran, k: Kriteria) => {
  const rows = log.filter((l) => l.t === t && l.k === k).sort((a, b) => a.waktu.localeCompare(b.waktu));
  return rows[rows.length - 1]!.baru;
};
const ubah = (waktu: string, t: Penawaran, k: Kriteria, baru: number, akun: string) => log.push({ waktu, t, k, lama: terkini(t, k), baru, akun });
const tw = (p: Penyedia, pk: number) => penawaran.find((t) => t.p === p && t.paket === pk)!;

// Pengalih: peserta peringkat terakhir di paket 1, 3, 6 diubah ±2.
const terakhir = (pk: number) => penawaran.filter((t) => t.paket === pk).sort((a, b) => total(a.selasa) - total(b.selasa))[0]!;
ubah("2026-11-18 02:09:41", terakhir(3), "peralatan", terakhir(3).selasa.peralatan + 2, "svc_arsip");
ubah("2026-11-18 02:14:03", tw(TIRTA, 5), "metode kerja", 91, "svc_arsip");
ubah("2026-11-18 02:17:56", terakhir(1), "personel", terakhir(1).selasa.personel - 2, "svc_arsip");
ubah("2026-11-18 02:22:30", tw(BANYU, 5), "peralatan", 79, "svc_arsip");
ubah("2026-11-18 02:31:12", tw(TIRTA, 5), "personel", 90, "svc_arsip");
ubah("2026-11-18 02:38:47", terakhir(6), "pengalaman", terakhir(6).selasa.pengalaman + 2, "svc_arsip");
// Sanggahan paket 2 yang diterima Pokja (koreksi salah input).
ubah("2026-11-19 10:26:18", tw(SUMBER, 2), "pengalaman", 82, "bambang.s");
log.sort((a, b) => a.waktu.localeCompare(b.waktu));

// ─────────────────────────── pemeriksaan rantai bukti ───────────────────────────

function cek(cond: boolean, what: string): void {
  if (!cond) throw new Error(`Rantai bukti s2ch07 rusak: ${what}`);
}
const BATAS = "2026-11-17 15:00:00";
function nilaiPada(batas: string | null): Map<Penawaran, number> {
  const m = new Map<Penawaran, number>();
  for (const t of penawaran) {
    let s = 0;
    for (const k of KRITERIA) {
      const rows = log.filter((l) => l.t === t && l.k === k && (batas === null || l.waktu < batas));
      s += rows[rows.length - 1]!.baru;
    }
    m.set(t, s);
  }
  return m;
}
const pemenang = (m: Map<Penawaran, number>) =>
  PAKET.map((_, i) => {
    const urut = penawaran.filter((t) => t.paket === i + 1).sort((a, b) => m.get(b)! - m.get(a)!);
    cek(m.get(urut[0]!)! > m.get(urut[1]!)!, `tidak ada seri di paket ${i + 1}`);
    return urut[0]!.p;
  });
const selasa = nilaiPada(BATAS);
const kini = nilaiPada(null);
for (const t of penawaran) cek(selasa.get(t) === total(t.selasa), "nilai Selasa = rancangan");
const wSelasa = pemenang(selasa);
const wKini = pemenang(kini);
const beda = wSelasa.map((p, i) => (p !== wKini[i] ? i + 1 : 0)).filter(Boolean);
cek(JSON.stringify(beda) === "[2,5]", `pemenang berubah hanya di paket 2 dan 5 (dapat ${JSON.stringify(beda)})`);
cek(wSelasa[4] === BANYU && wKini[4] === TIRTA, "paket 5: Banyu Prima → Tirta Daya");
cek(wSelasa[1] === GEMILANG && wKini[1] === SUMBER, "paket 2: Gemilang → Sumber Pompa");
cek(log.filter((l) => l.waktu >= BATAS && l.akun !== "svc_arsip").every((l) => l.t.paket === 2), "perubahan sesudah batas oleh Pokja hanya paket 2");
cek(new Set(log.map((l) => l.waktu)).size === log.length, "waktu log unik");
cek(!log.some((l) => l.waktu >= "2026-11-17 15:00:00" && l.waktu < "2026-11-18 00:00:00"), "tidak ada perubahan Selasa sore");

// ─────────────────────────── tulis berkas ───────────────────────────

const HEADER = "-- Dihasilkan oleh scripts/seed/s2ch07.ts (npm run content:seed:s2ch07). Jangan diedit manual.";
const files: [string, string][] = [
  ["01_penduduk.sql", insertSql("penduduk", ["nik", "nama", "jenis_kelamin", "tanggal_lahir", "pekerjaan", "alamat", "kelurahan"], [...penduduk].sort((a, b) => a.nik.localeCompare(b.nik)).map((w) => [w.nik, w.nama, w.jk, w.lahir, w.pekerjaan, w.alamat, w.kelurahan]), HEADER)],
  ["02_pegawai.sql", insertSql("pegawai", ["id", "nik", "nama", "jabatan", "akun"], POKJA.map((p, i) => [i + 1, p.warga.nik, p.warga.nama, p.jabatan, p.akun]), HEADER)],
  ["03_paket.sql", insertSql("paket", ["id", "nama", "pagu"], PAKET.map(([n, pagu], i) => [i + 1, n, pagu]), HEADER)],
  ["04_penyedia.sql", insertSql("penyedia", ["id", "nama", "npwp", "nik_direktur"], penyedia.map((p) => [p.id, p.nama, p.npwp, p.direktur.nik]), HEADER)],
  ["05_penawaran.sql", insertSql("penawaran", ["id", "id_paket", "id_penyedia", "harga"], penawaran.map((t) => [t.id, t.paket, t.p.id, t.harga]), HEADER)],
  ["06_nilai_teknis.sql", insertSql("nilai_teknis", ["id_penawaran", "kriteria", "nilai"], penawaran.flatMap((t) => KRITERIA.map((k) => [t.id, k, terkini(t, k)])), HEADER)],
  ["07_log_nilai.sql", insertSql("log_nilai", ["id", "waktu", "id_penawaran", "kriteria", "nilai_lama", "nilai_baru", "akun"], log.map((l, i) => [i + 1, l.waktu, l.t.id, l.k, l.lama, l.baru, l.akun]), HEADER)],
];
mkdirSync(OUT_DIR, { recursive: true });
for (const [name, sql] of files) writeFileSync(path.join(OUT_DIR, name), sql);

console.log("seed s2ch07 — selesai:");
console.log(`  penduduk    ${penduduk.length}`);
console.log(`  penyedia    ${penyedia.length}`);
console.log(`  penawaran   ${penawaran.length}`);
console.log(`  log_nilai   ${log.length}`);
console.log(`  Selasa      ${wSelasa.map((p) => p.nama).join(" | ")}`);
console.log(`  Sekarang    ${wKini.map((p) => p.nama).join(" | ")}`);
console.log(`  Tirta p5 id ${tw(TIRTA, 5).id}, Banyu p5 id ${tw(BANYU, 5).id}, Sumber p2 id ${tw(SUMBER, 2).id}`);
console.log(`  RUDIANTO ${RUDIANTO.nik}`);
