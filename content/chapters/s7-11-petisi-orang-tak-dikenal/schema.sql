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

CREATE TABLE pengumpul (
  id INTEGER PRIMARY KEY,
  nama TEXT,
  nik TEXT REFERENCES penduduk(nik)
);

CREATE TABLE petisi (
  id INTEGER PRIMARY KEY,
  nama TEXT,
  nik TEXT,
  pilihan TEXT,
  pengumpul_id INTEGER REFERENCES pengumpul(id)
);
