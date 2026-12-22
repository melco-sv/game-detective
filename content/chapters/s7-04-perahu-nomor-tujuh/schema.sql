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

CREATE TABLE perahu (
  nomor INTEGER PRIMARY KEY,
  nama TEXT,
  tim TEXT,
  kondisi TEXT
);

CREATE TABLE buku_kunci (
  id INTEGER PRIMARY KEY,
  waktu TEXT,
  nama TEXT,
  nik TEXT REFERENCES penduduk(nik),
  keperluan TEXT
);

CREATE TABLE pinjam_alat (
  id INTEGER PRIMARY KEY,
  tanggal TEXT,
  alat TEXT,
  nama TEXT,
  nik TEXT REFERENCES penduduk(nik)
);
