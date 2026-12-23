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

CREATE TABLE tamu (
  id INTEGER PRIMARY KEY,
  kamar TEXT,
  nama TEXT,
  nik TEXT REFERENCES penduduk(nik),
  masuk TEXT,
  keluar TEXT
);

CREATE TABLE log_pintu (
  id INTEGER PRIMARY KEY,
  waktu TEXT,
  pintu TEXT,
  kode_kartu TEXT
);
