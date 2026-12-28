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

CREATE TABLE jadwal (
  id INTEGER PRIMARY KEY,
  tanggal TEXT,
  jam TEXT,
  judul TEXT
);

CREATE TABLE siaran (
  id INTEGER PRIMARY KEY,
  id_jadwal INTEGER REFERENCES jadwal(id),
  waktu_siar TEXT
);

CREATE TABLE shift_pagi (
  id INTEGER PRIMARY KEY,
  tanggal TEXT,
  peran TEXT,
  nik_petugas TEXT REFERENCES penduduk(nik)
);
