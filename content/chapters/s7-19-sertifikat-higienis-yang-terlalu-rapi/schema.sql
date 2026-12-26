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

CREATE TABLE kios (
  id_kios TEXT PRIMARY KEY,
  nama_usaha TEXT,
  nik_pemilik TEXT REFERENCES penduduk(nik),
  no_sertifikat TEXT
);

CREATE TABLE sertifikat_resmi (
  no_sertifikat TEXT PRIMARY KEY,
  tanggal_terbit TEXT,
  nik_pemohon TEXT REFERENCES penduduk(nik)
);

CREATE TABLE log_cetak (
  id INTEGER PRIMARY KEY,
  no_sertifikat TEXT,
  waktu TEXT,
  nik_operator TEXT REFERENCES penduduk(nik)
);
