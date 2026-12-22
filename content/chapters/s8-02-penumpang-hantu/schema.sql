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

CREATE TABLE petugas_loket (
  loket INTEGER PRIMARY KEY,
  nik TEXT REFERENCES penduduk(nik),
  nama TEXT
);

CREATE TABLE tiket (
  kode TEXT PRIMARY KEY,
  tanggal TEXT,
  nik_penumpang TEXT,
  loket INTEGER REFERENCES petugas_loket(loket),
  harga INTEGER
);

CREATE TABLE scan_gerbang (
  kode_tiket TEXT PRIMARY KEY,
  waktu TEXT
);
