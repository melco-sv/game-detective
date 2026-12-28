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

CREATE TABLE kios (
  id_kios TEXT PRIMARY KEY,
  nama_kios TEXT,
  nik_pemilik TEXT REFERENCES penduduk(nik),
  rekening_resmi TEXT
);

CREATE TABLE rekening (
  no_rekening TEXT PRIMARY KEY,
  nik_pemilik TEXT REFERENCES penduduk(nik),
  bank TEXT
);

CREATE TABLE transaksi_qr (
  id INTEGER PRIMARY KEY,
  waktu TEXT,
  id_kios TEXT REFERENCES kios(id_kios),
  rekening_tujuan TEXT,
  jumlah INTEGER
);
