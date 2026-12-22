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

CREATE TABLE kupon (
  nomor INTEGER PRIMARY KEY,
  nik_pembeli TEXT REFERENCES penduduk(nik),
  nik_penjual TEXT REFERENCES penduduk(nik),
  waktu_jual TEXT
);

CREATE TABLE pemenang (
  urutan INTEGER PRIMARY KEY,
  hadiah TEXT,
  nomor_kupon INTEGER REFERENCES kupon(nomor)
);
