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

CREATE TABLE promo (
  kode TEXT PRIMARY KEY,
  nama TEXT,
  diskon_persen INTEGER,
  berlaku_mulai TEXT,
  berlaku_sampai TEXT,
  kuota INTEGER
);

CREATE TABLE pembelian (
  id INTEGER PRIMARY KEY,
  kode_promo TEXT REFERENCES promo(kode),
  nik_pembeli TEXT REFERENCES penduduk(nik),
  waktu TEXT,
  harga_normal INTEGER,
  harga_bayar INTEGER,
  nik_petugas TEXT REFERENCES penduduk(nik)
);
