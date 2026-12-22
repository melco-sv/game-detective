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

CREATE TABLE perjalanan (
  id INTEGER PRIMARY KEY,
  tanggal TEXT,
  nik_masinis TEXT REFERENCES penduduk(nik)
);

CREATE TABLE singgah (
  id INTEGER PRIMARY KEY,
  perjalanan_id INTEGER REFERENCES perjalanan(id),
  stasiun TEXT,
  jadwal_tiba TEXT,
  tiba TEXT,
  berangkat TEXT
);

CREATE TABLE sinyal (
  id INTEGER PRIMARY KEY,
  waktu TEXT,
  stasiun TEXT,
  lampu TEXT,
  nik_operator TEXT REFERENCES penduduk(nik)
);
