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

CREATE TABLE manifes_asal (
  no_kontainer TEXT PRIMARY KEY,
  tanggal TEXT,
  isi TEXT
);

CREATE TABLE bongkar (
  no_kontainer TEXT PRIMARY KEY,
  waktu TEXT
);

CREATE TABLE muat_kapal (
  no_kontainer TEXT PRIMARY KEY,
  kapal TEXT
);

CREATE TABLE kendaraan (
  plat TEXT PRIMARY KEY,
  nik_pemilik TEXT REFERENCES penduduk(nik)
);

CREATE TABLE gerbang_utara (
  id INTEGER PRIMARY KEY,
  waktu TEXT,
  plat TEXT REFERENCES kendaraan(plat),
  no_kontainer TEXT
);

CREATE TABLE gerbang_selatan (
  id INTEGER PRIMARY KEY,
  waktu TEXT,
  plat TEXT REFERENCES kendaraan(plat),
  no_kontainer TEXT
);
