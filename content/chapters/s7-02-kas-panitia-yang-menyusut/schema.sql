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

CREATE TABLE kas (
  id INTEGER PRIMARY KEY,
  tanggal TEXT,
  jenis TEXT,
  keterangan TEXT,
  jumlah INTEGER
);

CREATE TABLE kuitansi (
  nomor TEXT PRIMARY KEY,
  kas_id INTEGER REFERENCES kas(id),
  tanggal TEXT,
  toko TEXT,
  pembeli TEXT
);
