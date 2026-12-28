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

CREATE TABLE titik (
  urut INTEGER PRIMARY KEY,
  nama TEXT,
  km REAL,
  pencatat TEXT
);

CREATE TABLE perjalanan (
  id INTEGER PRIMARY KEY,
  tanggal TEXT,
  jenis TEXT,
  nik_masinis TEXT REFERENCES penduduk(nik)
);

CREATE TABLE lintasan (
  id INTEGER PRIMARY KEY,
  perjalanan_id INTEGER REFERENCES perjalanan(id),
  urut INTEGER REFERENCES titik(urut),
  waktu TEXT
);

CREATE TABLE suntingan (
  id INTEGER PRIMARY KEY,
  lintasan_id INTEGER REFERENCES lintasan(id),
  waktu TEXT,
  nik TEXT REFERENCES penduduk(nik),
  alasan TEXT
);
