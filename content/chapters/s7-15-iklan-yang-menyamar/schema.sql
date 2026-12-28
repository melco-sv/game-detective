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

CREATE TABLE iklan (
  id INTEGER PRIMARY KEY,
  waktu TEXT,
  judul TEXT,
  harga INTEGER
);

CREATE TABLE loker (
  id INTEGER PRIMARY KEY,
  kode TEXT,
  waktu_buka TEXT,
  nik_pembuka TEXT REFERENCES penduduk(nik)
);
