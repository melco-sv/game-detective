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

CREATE TABLE kamera (
  id_kamera TEXT PRIMARY KEY,
  peron TEXT
);

CREATE TABLE padam (
  id INTEGER PRIMARY KEY,
  id_kamera TEXT REFERENCES kamera(id_kamera),
  mulai TEXT,
  selesai TEXT
);

CREATE TABLE insiden (
  id INTEGER PRIMARY KEY,
  waktu TEXT,
  peron TEXT,
  jenis TEXT
);

CREATE TABLE servis (
  id INTEGER PRIMARY KEY,
  id_kamera TEXT REFERENCES kamera(id_kamera),
  mulai TEXT,
  selesai TEXT,
  nik_teknisi TEXT REFERENCES penduduk(nik)
);
