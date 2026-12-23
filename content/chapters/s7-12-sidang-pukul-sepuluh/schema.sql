-- Dihasilkan oleh scripts/seed/level (npm run content:seed:level). Jangan diedit manual.
CREATE TABLE penduduk (
  nik TEXT PRIMARY KEY,
  nama TEXT,
  jenis_kelamin TEXT,
  tanggal_lahir TEXT,
  pekerjaan TEXT,
  alamat TEXT,
  kelurahan TEXT
);

CREATE TABLE tiga_kasus (
  bab INTEGER PRIMARY KEY,
  nama TEXT,
  nik TEXT REFERENCES penduduk(nik)
);

CREATE TABLE saham (
  id INTEGER PRIMARY KEY,
  perusahaan TEXT,
  nik TEXT REFERENCES penduduk(nik),
  persen INTEGER
);

CREATE TABLE telepon (
  id INTEGER PRIMARY KEY,
  waktu TEXT,
  nik_penelepon TEXT REFERENCES penduduk(nik),
  nik_penerima TEXT REFERENCES penduduk(nik)
);

CREATE TABLE pinjam_arsip (
  id INTEGER PRIMARY KEY,
  dokumen TEXT,
  nik TEXT REFERENCES penduduk(nik),
  tanggal_pinjam TEXT,
  tanggal_kembali TEXT
);
