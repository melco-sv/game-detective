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

CREATE TABLE surat_jalan (
  id INTEGER PRIMARY KEY,
  tanggal TEXT,
  no_surat TEXT,
  barang TEXT,
  berat_kg INTEGER,
  nik_petugas TEXT REFERENCES penduduk(nik)
);
