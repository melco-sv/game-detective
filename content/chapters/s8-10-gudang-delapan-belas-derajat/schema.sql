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

CREATE TABLE unit (
  kode TEXT PRIMARY KEY,
  nik_penyewa TEXT REFERENCES penduduk(nik),
  isi TEXT
);

CREATE TABLE sensor (
  id INTEGER PRIMARY KEY,
  unit TEXT REFERENCES unit(kode),
  waktu TEXT,
  suhu REAL
);

CREATE TABLE akses (
  id INTEGER PRIMARY KEY,
  unit TEXT REFERENCES unit(kode),
  waktu TEXT,
  nik TEXT REFERENCES penduduk(nik)
);
