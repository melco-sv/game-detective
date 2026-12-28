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

CREATE TABLE kartu_langganan (
  nomor TEXT PRIMARY KEY,
  nik_pemilik TEXT REFERENCES penduduk(nik),
  tanggal_terbit TEXT
);

CREATE TABLE isi_saldo (
  id INTEGER PRIMARY KEY,
  nomor_kartu TEXT REFERENCES kartu_langganan(nomor),
  waktu TEXT,
  jumlah INTEGER,
  nik_operator TEXT REFERENCES penduduk(nik),
  kanal TEXT
);
