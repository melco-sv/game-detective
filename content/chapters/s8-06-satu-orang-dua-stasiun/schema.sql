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

CREATE TABLE presensi (
  id INTEGER PRIMARY KEY,
  tanggal TEXT,
  nik TEXT REFERENCES penduduk(nik),
  stasiun TEXT,
  mulai TEXT,
  selesai TEXT,
  dicatat_oleh TEXT REFERENCES penduduk(nik)
);
