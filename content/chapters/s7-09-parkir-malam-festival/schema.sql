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

CREATE TABLE karcis (
  nomor INTEGER PRIMARY KEY,
  waktu TEXT,
  gerbang TEXT,
  nik_petugas TEXT REFERENCES penduduk(nik),
  jenis TEXT,
  tarif INTEGER
);

CREATE TABLE setoran (
  nik TEXT PRIMARY KEY,
  nama TEXT,
  jumlah INTEGER
);
