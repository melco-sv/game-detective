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

CREATE TABLE kereta (
  id TEXT PRIMARY KEY,
  nama TEXT,
  berangkat TEXT,
  tujuan TEXT
);

CREATE TABLE tiket (
  kode TEXT PRIMARY KEY,
  nik TEXT REFERENCES penduduk(nik),
  kereta_id TEXT REFERENCES kereta(id),
  tanggal TEXT
);

CREATE TABLE bagasi (
  id INTEGER PRIMARY KEY,
  kode_tiket TEXT REFERENCES tiket(kode),
  warna TEXT,
  berat_kg INTEGER
);

CREATE TABLE pengambilan (
  bagasi_id INTEGER PRIMARY KEY,
  nik_pengambil TEXT REFERENCES penduduk(nik),
  waktu TEXT
);
