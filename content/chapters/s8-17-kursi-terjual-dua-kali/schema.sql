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
  id_perjalanan TEXT PRIMARY KEY,
  tanggal TEXT,
  rute TEXT,
  jam TEXT
);

CREATE TABLE tiket (
  id INTEGER PRIMARY KEY,
  id_perjalanan TEXT REFERENCES perjalanan(id_perjalanan),
  gerbong INTEGER,
  no_kursi TEXT,
  nik_penumpang TEXT REFERENCES penduduk(nik),
  waktu_beli TEXT,
  kanal TEXT,
  nik_petugas TEXT REFERENCES penduduk(nik)
);
