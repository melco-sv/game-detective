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

CREATE TABLE komponen (
  nama TEXT PRIMARY KEY,
  satuan TEXT,
  minimal REAL
);

CREATE TABLE periksa (
  id INTEGER PRIMARY KEY,
  waktu TEXT,
  kode_ronde TEXT,
  gerbong TEXT,
  komponen TEXT REFERENCES komponen(nama),
  nilai REAL,
  nik TEXT REFERENCES penduduk(nik)
);

CREATE TABLE sensor_kopling (
  id INTEGER PRIMARY KEY,
  tanggal TEXT,
  gerbong TEXT,
  nilai REAL
);
