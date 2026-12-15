-- Season 2 · Bab 2 — Meteran yang Berjalan Mundur (docs/04-season-2.md §6.2).
-- Bab mode bukti tingkat pemula: pemain hanya membaca.

CREATE TABLE penduduk (
  nik           TEXT PRIMARY KEY,
  nama          TEXT NOT NULL,
  jenis_kelamin TEXT NOT NULL CHECK (jenis_kelamin IN ('L', 'P')),
  tanggal_lahir TEXT NOT NULL,
  pekerjaan     TEXT NOT NULL,
  alamat        TEXT NOT NULL,
  kelurahan     TEXT NOT NULL
);

CREATE TABLE petugas_catat (
  kode     TEXT PRIMARY KEY,
  nik      TEXT NOT NULL REFERENCES penduduk (nik),
  nama     TEXT NOT NULL,
  wilayah  TEXT NOT NULL
);

CREATE TABLE pelanggan (
  no_pelanggan  TEXT PRIMARY KEY,
  nama          TEXT NOT NULL,
  jenis         TEXT NOT NULL CHECK (jenis IN ('rumah tangga', 'niaga')),
  alamat        TEXT NOT NULL,
  kelurahan     TEXT NOT NULL
);

CREATE TABLE catat_meter (
  id            INTEGER PRIMARY KEY,
  no_pelanggan  TEXT NOT NULL REFERENCES pelanggan (no_pelanggan),
  bulan         TEXT NOT NULL,
  angka_meter   INTEGER NOT NULL,
  pemakaian_m3  INTEGER NOT NULL,
  kode          TEXT NOT NULL CHECK (kode IN ('N', 'T', 'K')),
  kode_petugas  TEXT NOT NULL REFERENCES petugas_catat (kode)
);
