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

CREATE TABLE tersangka (
  bab INTEGER PRIMARY KEY,
  nik TEXT REFERENCES penduduk(nik),
  peran TEXT
);

CREATE TABLE telepon (
  id INTEGER PRIMARY KEY,
  waktu TEXT,
  nik_penelepon TEXT REFERENCES penduduk(nik),
  nik_penerima TEXT REFERENCES penduduk(nik),
  durasi_detik INTEGER
);

CREATE TABLE pengiriman (
  id INTEGER PRIMARY KEY,
  tanggal TEXT
);

CREATE TABLE pintu_koleksi (
  id INTEGER PRIMARY KEY,
  nik TEXT REFERENCES penduduk(nik),
  waktu TEXT
);
