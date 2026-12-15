-- Season 2 · Bab 6 — Satu Wajah, Tujuh Beasiswa (docs/04-season-2.md §6.6).
-- Bab mode bukti: pemain hanya membaca. Data Dinas Pendidikan Kota Wiralaga dan mutasi rekening yayasan.

CREATE TABLE penduduk (
  nik TEXT PRIMARY KEY,
  nama TEXT NOT NULL,
  jenis_kelamin TEXT NOT NULL CHECK (jenis_kelamin IN ('L', 'P')),
  tanggal_lahir TEXT NOT NULL,
  pekerjaan TEXT,
  alamat TEXT,
  kelurahan TEXT
);

CREATE TABLE pegawai (
  id INTEGER PRIMARY KEY,
  nik TEXT NOT NULL REFERENCES penduduk (nik),
  nama TEXT NOT NULL,
  jabatan TEXT NOT NULL,
  akun TEXT UNIQUE
);

CREATE TABLE pendaftar_beasiswa (
  id INTEGER PRIMARY KEY,
  tanggal_daftar TEXT NOT NULL,
  nama TEXT NOT NULL,
  nik TEXT NOT NULL,
  tanggal_lahir TEXT NOT NULL,
  sekolah TEXT NOT NULL,
  rekening TEXT NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('diterima', 'ditolak')),
  diverifikasi_oleh TEXT NOT NULL
);

CREATE TABLE pencairan (
  id INTEGER PRIMARY KEY,
  id_pendaftar INTEGER NOT NULL REFERENCES pendaftar_beasiswa (id),
  tanggal TEXT NOT NULL,
  jumlah INTEGER NOT NULL,
  rekening_tujuan TEXT NOT NULL
);

CREATE TABLE rekening (
  no_rekening TEXT PRIMARY KEY,
  bank TEXT NOT NULL,
  atas_nama TEXT NOT NULL,
  jenis TEXT NOT NULL CHECK (jenis IN ('perorangan', 'lembaga'))
);

CREATE TABLE mutasi_yayasan (
  id INTEGER PRIMARY KEY,
  waktu TEXT NOT NULL,
  arah TEXT NOT NULL CHECK (arah IN ('masuk', 'keluar')),
  jumlah INTEGER NOT NULL,
  rekening_lawan TEXT,
  keterangan TEXT NOT NULL
);
