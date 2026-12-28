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

CREATE TABLE kartu_bibit (
  id_kartu TEXT PRIMARY KEY,
  nik TEXT REFERENCES penduduk(nik),
  tanggal_terbit TEXT,
  loket TEXT
);

CREATE TABLE pengambilan (
  id INTEGER PRIMARY KEY,
  id_kartu TEXT REFERENCES kartu_bibit(id_kartu),
  tanggal TEXT,
  jumlah INTEGER
);
