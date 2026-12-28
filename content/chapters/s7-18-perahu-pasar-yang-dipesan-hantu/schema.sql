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

CREATE TABLE perahu (
  id_perahu TEXT PRIMARY KEY,
  nama TEXT,
  kapasitas INTEGER
);

CREATE TABLE pesanan (
  id INTEGER PRIMARY KEY,
  id_perahu TEXT REFERENCES perahu(id_perahu),
  tanggal_sewa TEXT,
  nik TEXT,
  nama TEXT,
  no_hp TEXT,
  waktu_pesan TEXT
);

CREATE TABLE kartu_sim (
  no_hp TEXT PRIMARY KEY,
  nik_pemilik TEXT REFERENCES penduduk(nik)
);
