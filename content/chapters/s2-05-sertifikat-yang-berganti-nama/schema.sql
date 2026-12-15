-- Season 2 · Bab 5 — Sertifikat yang Berganti Nama (docs/04-season-2.md §6.5).
-- Bab mode bukti: pemain hanya membaca. Data Kantor Pertanahan Kota Wiralaga.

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

CREATE TABLE bidang_tanah (
  nib TEXT PRIMARY KEY,
  no_sertifikat TEXT NOT NULL,
  kelurahan TEXT NOT NULL,
  alamat TEXT NOT NULL,
  luas_m2 INTEGER NOT NULL,
  nik_pemilik TEXT NOT NULL REFERENCES penduduk (nik),
  diubah_pada TEXT NOT NULL,
  diubah_oleh TEXT NOT NULL
);

CREATE TABLE cadangan_bidang_tanah (
  tanggal_cadangan TEXT NOT NULL,
  nib TEXT NOT NULL,
  no_sertifikat TEXT NOT NULL,
  kelurahan TEXT NOT NULL,
  alamat TEXT NOT NULL,
  luas_m2 INTEGER NOT NULL,
  nik_pemilik TEXT NOT NULL,
  PRIMARY KEY (tanggal_cadangan, nib)
);

CREATE TABLE akta_peralihan (
  no_akta TEXT PRIMARY KEY,
  tanggal TEXT NOT NULL,
  nib TEXT NOT NULL REFERENCES bidang_tanah (nib),
  nik_penjual TEXT NOT NULL REFERENCES penduduk (nik),
  nik_pembeli TEXT NOT NULL REFERENCES penduduk (nik),
  ppat TEXT NOT NULL
);

CREATE TABLE permohonan (
  id INTEGER PRIMARY KEY,
  tanggal TEXT NOT NULL,
  nib TEXT NOT NULL REFERENCES bidang_tanah (nib),
  jenis TEXT NOT NULL,
  nik_pemohon TEXT NOT NULL REFERENCES penduduk (nik),
  telepon TEXT NOT NULL
);
