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

CREATE TABLE lapak (
  nomor INTEGER PRIMARY KEY,
  nama_lapak TEXT,
  nik_pemilik TEXT REFERENCES penduduk(nik)
);

CREATE TABLE beli (
  id INTEGER PRIMARY KEY,
  waktu TEXT,
  lapak INTEGER REFERENCES lapak(nomor),
  barang TEXT,
  bahan TEXT,
  berat_kg REAL,
  harga INTEGER
);

CREATE TABLE jual (
  id INTEGER PRIMARY KEY,
  beli_id INTEGER REFERENCES beli(id),
  waktu TEXT,
  harga_jual INTEGER,
  pembeli TEXT
);
