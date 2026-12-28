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

CREATE TABLE panitia (
  id INTEGER PRIMARY KEY,
  nik TEXT REFERENCES penduduk(nik),
  jabatan TEXT
);

CREATE TABLE tersangka (
  bab INTEGER PRIMARY KEY,
  nik TEXT REFERENCES penduduk(nik),
  peran TEXT
);

CREATE TABLE perusahaan (
  id INTEGER PRIMARY KEY,
  nama TEXT,
  nik_direktur TEXT REFERENCES penduduk(nik),
  induk_id INTEGER REFERENCES perusahaan(id)
);

CREATE TABLE polis (
  id INTEGER PRIMARY KEY,
  gerbong TEXT,
  tanggal TEXT,
  nilai_juta INTEGER,
  penerima_id INTEGER REFERENCES perusahaan(id)
);

CREATE TABLE transfer (
  id INTEGER PRIMARY KEY,
  tanggal TEXT,
  perusahaan_id INTEGER REFERENCES perusahaan(id),
  nik_penerima TEXT REFERENCES penduduk(nik),
  jumlah INTEGER
);

CREATE TABLE kas_tunai (
  id INTEGER PRIMARY KEY,
  tanggal TEXT,
  perusahaan_id INTEGER REFERENCES perusahaan(id),
  nik_penerima TEXT REFERENCES penduduk(nik),
  jumlah INTEGER
);

CREATE TABLE latihan (
  tanggal TEXT PRIMARY KEY,
  lama_menit INTEGER
);

CREATE TABLE pintu_gerbong (
  id INTEGER PRIMARY KEY,
  waktu TEXT,
  gerbong TEXT,
  nik TEXT REFERENCES penduduk(nik)
);
