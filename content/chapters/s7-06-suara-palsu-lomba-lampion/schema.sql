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

CREATE TABLE karya (
  id INTEGER PRIMARY KEY,
  judul TEXT,
  pembuat TEXT
);

CREATE TABLE perangkat (
  id_perangkat TEXT PRIMARY KEY,
  pemilik TEXT,
  model TEXT
);

CREATE TABLE suara (
  id INTEGER PRIMARY KEY,
  waktu TEXT,
  karya_id INTEGER REFERENCES karya(id),
  id_perangkat TEXT REFERENCES perangkat(id_perangkat)
);
