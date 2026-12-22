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

CREATE TABLE pengirim (
  id INTEGER PRIMARY KEY,
  nama TEXT
);

CREATE TABLE manifes (
  id INTEGER PRIMARY KEY,
  tanggal TEXT,
  gerbong TEXT,
  pengirim_id INTEGER REFERENCES pengirim(id),
  berat_kg INTEGER
);

CREATE TABLE timbangan (
  id INTEGER PRIMARY KEY,
  tanggal TEXT,
  gerbong TEXT,
  berat_kg INTEGER
);

CREATE TABLE tugas_muat (
  id INTEGER PRIMARY KEY,
  tanggal TEXT,
  gerbong TEXT,
  nik TEXT REFERENCES penduduk(nik)
);
