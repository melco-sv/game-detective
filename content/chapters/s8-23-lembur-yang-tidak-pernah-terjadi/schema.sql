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

CREATE TABLE lembur (
  id INTEGER PRIMARY KEY,
  nik TEXT REFERENCES penduduk(nik),
  tanggal TEXT,
  jam_mulai TEXT,
  jam_selesai TEXT,
  nik_pengesah TEXT REFERENCES penduduk(nik)
);

CREATE TABLE akses_gerbang (
  id INTEGER PRIMARY KEY,
  nik TEXT REFERENCES penduduk(nik),
  waktu TEXT,
  arah TEXT
);
