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

CREATE TABLE pembantu (
  bab INTEGER PRIMARY KEY,
  kasus TEXT,
  nama TEXT,
  nik TEXT REFERENCES penduduk(nik)
);

CREATE TABLE rekening (
  nomor TEXT PRIMARY KEY,
  nik TEXT REFERENCES penduduk(nik)
);

CREATE TABLE transfer (
  id INTEGER PRIMARY KEY,
  waktu TEXT,
  dari TEXT REFERENCES rekening(nomor),
  ke TEXT REFERENCES rekening(nomor),
  jumlah INTEGER,
  berita TEXT
);

CREATE TABLE permohonan_lahan (
  id INTEGER PRIMARY KEY,
  tanggal TEXT,
  nik_pemohon TEXT REFERENCES penduduk(nik),
  perusahaan TEXT,
  lokasi TEXT,
  luas_m2 INTEGER,
  status TEXT
);
