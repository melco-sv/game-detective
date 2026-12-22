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

CREATE TABLE koleksi (
  no_inventaris TEXT PRIMARY KEY,
  nama TEXT,
  tahun_masuk INTEGER,
  nilai INTEGER,
  ruang TEXT
);

CREATE TABLE penimbangan (
  id INTEGER PRIMARY KEY,
  no_inventaris TEXT REFERENCES koleksi(no_inventaris),
  tanggal TEXT,
  berat_gram INTEGER
);

CREATE TABLE restorasi (
  id INTEGER PRIMARY KEY,
  no_inventaris TEXT REFERENCES koleksi(no_inventaris),
  tanggal_keluar TEXT,
  tanggal_kembali TEXT,
  nik_petugas TEXT REFERENCES penduduk(nik)
);
