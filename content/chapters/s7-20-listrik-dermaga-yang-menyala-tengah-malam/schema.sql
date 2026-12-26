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

CREATE TABLE bacaan (
  id INTEGER PRIMARY KEY,
  tanggal TEXT,
  jam INTEGER,
  wh INTEGER
);

CREATE TABLE log_panel (
  id INTEGER PRIMARY KEY,
  tanggal TEXT,
  jam_buka TEXT,
  nik TEXT REFERENCES penduduk(nik),
  keperluan TEXT
);
