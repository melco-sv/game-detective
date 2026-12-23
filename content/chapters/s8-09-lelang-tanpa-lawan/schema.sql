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

CREATE TABLE lot (
  id INTEGER PRIMARY KEY,
  barang TEXT,
  harga_awal INTEGER
);

CREATE TABLE peserta (
  nomor INTEGER PRIMARY KEY,
  nik TEXT REFERENCES penduduk(nik),
  nik_staf TEXT REFERENCES penduduk(nik)
);

CREATE TABLE penawaran (
  id INTEGER PRIMARY KEY,
  lot_id INTEGER REFERENCES lot(id),
  nomor_peserta INTEGER REFERENCES peserta(nomor),
  jumlah INTEGER,
  waktu TEXT
);
