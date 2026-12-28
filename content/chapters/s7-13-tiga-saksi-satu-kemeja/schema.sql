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

CREATE TABLE tamu_syukuran (
  nomor INTEGER PRIMARY KEY,
  nama TEXT,
  nik TEXT REFERENCES penduduk(nik),
  asal TEXT,
  baju TEXT,
  alas_kaki TEXT,
  datang TEXT,
  pulang TEXT,
  bawaan_pulang TEXT
);
