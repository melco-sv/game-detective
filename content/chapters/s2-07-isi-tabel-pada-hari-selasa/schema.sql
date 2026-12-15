-- Season 2 · Bab 7 — Isi Tabel pada Hari Selasa (docs/04-season-2.md §6.7).
-- Bab mode bukti tingkat mahir: pemain hanya membaca.

CREATE TABLE penduduk (
  nik           TEXT PRIMARY KEY,
  nama          TEXT NOT NULL,
  jenis_kelamin TEXT NOT NULL CHECK (jenis_kelamin IN ('L', 'P')),
  tanggal_lahir TEXT NOT NULL,
  pekerjaan     TEXT NOT NULL,
  alamat        TEXT NOT NULL,
  kelurahan     TEXT NOT NULL
);

CREATE TABLE pegawai (
  id       INTEGER PRIMARY KEY,
  nik      TEXT NOT NULL REFERENCES penduduk (nik),
  nama     TEXT NOT NULL,
  jabatan  TEXT NOT NULL,
  akun     TEXT NOT NULL UNIQUE
);

CREATE TABLE paket (
  id    INTEGER PRIMARY KEY,
  nama  TEXT NOT NULL,
  pagu  INTEGER NOT NULL
);

CREATE TABLE penyedia (
  id            INTEGER PRIMARY KEY,
  nama          TEXT NOT NULL UNIQUE,
  npwp          TEXT NOT NULL,
  nik_direktur  TEXT NOT NULL REFERENCES penduduk (nik)
);

CREATE TABLE penawaran (
  id           INTEGER PRIMARY KEY,
  id_paket     INTEGER NOT NULL REFERENCES paket (id),
  id_penyedia  INTEGER NOT NULL REFERENCES penyedia (id),
  harga        INTEGER NOT NULL
);

CREATE TABLE nilai_teknis (
  id_penawaran  INTEGER NOT NULL REFERENCES penawaran (id),
  kriteria      TEXT NOT NULL CHECK (kriteria IN ('metode kerja', 'pengalaman', 'peralatan', 'personel')),
  nilai         INTEGER NOT NULL CHECK (nilai BETWEEN 0 AND 100),
  PRIMARY KEY (id_penawaran, kriteria)
);

CREATE TABLE log_nilai (
  id            INTEGER PRIMARY KEY,
  waktu         TEXT NOT NULL,
  id_penawaran  INTEGER NOT NULL REFERENCES penawaran (id),
  kriteria      TEXT NOT NULL,
  nilai_lama    INTEGER,
  nilai_baru    INTEGER NOT NULL,
  akun          TEXT NOT NULL
);
