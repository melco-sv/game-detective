-- Season 2 · Bab 1 — Kamera Tidak Pernah Lupa (docs/04-season-2.md §6.1).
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

CREATE TABLE kendaraan (
  plat         TEXT PRIMARY KEY,
  merek        TEXT NOT NULL,
  jenis        TEXT NOT NULL CHECK (jenis IN ('Sedan', 'SUV', 'Minibus', 'Pikap', 'Sepeda motor')),
  warna        TEXT NOT NULL,
  tahun        INTEGER NOT NULL,
  nik_pemilik  TEXT NOT NULL REFERENCES penduduk (nik)
);

CREATE TABLE pelanggaran_etle (
  id           INTEGER PRIMARY KEY,
  waktu        TEXT NOT NULL,
  kamera       TEXT NOT NULL,
  lokasi       TEXT NOT NULL,
  plat         TEXT NOT NULL REFERENCES kendaraan (plat),
  pelanggaran  TEXT NOT NULL,
  status       TEXT NOT NULL CHECK (status IN ('menunggu konfirmasi', 'terkonfirmasi', 'dibayar'))
);
