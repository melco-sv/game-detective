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

CREATE TABLE pesanan_cetak (
  no_pesanan TEXT PRIMARY KEY,
  judul TEXT,
  nik_pemesan TEXT REFERENCES penduduk(nik),
  waktu_pesan TEXT,
  waktu_setuju TEXT
);

CREATE TABLE riwayat_ubah (
  id INTEGER PRIMARY KEY,
  no_pesanan TEXT REFERENCES pesanan_cetak(no_pesanan),
  waktu TEXT,
  nik_pengubah TEXT REFERENCES penduduk(nik),
  bagian TEXT,
  isi_baru TEXT
);

CREATE TABLE panitia (
  nik TEXT PRIMARY KEY,
  jabatan TEXT
);
