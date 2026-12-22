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

CREATE TABLE laporan (
  id INTEGER PRIMARY KEY,
  tanggal TEXT,
  lokasi TEXT,
  jenis TEXT,
  keterangan TEXT
);

CREATE TABLE buku_gudang (
  id INTEGER PRIMARY KEY,
  tanggal TEXT,
  nama TEXT,
  nik TEXT REFERENCES penduduk(nik),
  keperluan TEXT,
  jam_masuk TEXT,
  jam_keluar TEXT,
  bawaan TEXT
);
