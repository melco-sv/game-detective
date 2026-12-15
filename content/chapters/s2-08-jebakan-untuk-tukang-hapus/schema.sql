-- Season 2 · Bab 8 — Jebakan untuk Tukang Hapus (docs/04-season-2.md §6.8).
-- Bab mode bukti tingkat mahir (finale): pemain hanya membaca.

CREATE TABLE penduduk (
  nik           TEXT PRIMARY KEY,
  nama          TEXT NOT NULL,
  jenis_kelamin TEXT NOT NULL CHECK (jenis_kelamin IN ('L', 'P')),
  tanggal_lahir TEXT NOT NULL,
  pekerjaan     TEXT NOT NULL,
  alamat        TEXT NOT NULL,
  kelurahan     TEXT NOT NULL
);

CREATE TABLE pegawai_pdkw (
  id       INTEGER PRIMARY KEY,
  nik      TEXT NOT NULL REFERENCES penduduk (nik),
  nama     TEXT NOT NULL,
  jabatan  TEXT NOT NULL,
  akun     TEXT UNIQUE
);

CREATE TABLE kartu_akses (
  no_kartu      TEXT PRIMARY KEY,
  nik_pemegang  TEXT NOT NULL REFERENCES penduduk (nik),
  terbit        TEXT NOT NULL,
  status        TEXT NOT NULL CHECK (status IN ('aktif', 'nonaktif'))
);

CREATE TABLE akses_gedung (
  id        INTEGER PRIMARY KEY,
  waktu     TEXT NOT NULL,
  no_kartu  TEXT NOT NULL REFERENCES kartu_akses (no_kartu),
  pintu     TEXT NOT NULL
);

CREATE TABLE kendaraan (
  plat         TEXT PRIMARY KEY,
  merek        TEXT NOT NULL,
  warna        TEXT NOT NULL,
  nik_pemilik  TEXT NOT NULL REFERENCES penduduk (nik)
);

CREATE TABLE parkir_gedung (
  id     INTEGER PRIMARY KEY,
  waktu  TEXT NOT NULL,
  plat   TEXT NOT NULL REFERENCES kendaraan (plat),
  arah   TEXT NOT NULL CHECK (arah IN ('masuk', 'keluar'))
);

CREATE TABLE log_basis_data (
  id        INTEGER PRIMARY KEY,
  waktu     TEXT NOT NULL,
  akun      TEXT NOT NULL,
  terminal  TEXT NOT NULL,
  perintah  TEXT NOT NULL
);

CREATE TABLE atm_lobi (
  id           INTEGER PRIMARY KEY,
  waktu        TEXT NOT NULL,
  no_rekening  TEXT NOT NULL,
  jenis        TEXT NOT NULL,
  jumlah       INTEGER NOT NULL
);
