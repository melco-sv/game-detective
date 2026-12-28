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

CREATE TABLE sesi (
  id INTEGER PRIMARY KEY,
  tanggal TEXT,
  jam TEXT,
  stasiun TEXT,
  kapasitas INTEGER
);

CREATE TABLE pemilik_nomor (
  nomor_hp TEXT PRIMARY KEY,
  nik TEXT REFERENCES penduduk(nik)
);

CREATE TABLE akun (
  id INTEGER PRIMARY KEY,
  nama_akun TEXT,
  nomor_hp TEXT REFERENCES pemilik_nomor(nomor_hp),
  dibuat TEXT
);

CREATE TABLE pesanan (
  id INTEGER PRIMARY KEY,
  sesi_id INTEGER REFERENCES sesi(id),
  akun_id INTEGER REFERENCES akun(id),
  kursi INTEGER,
  waktu TEXT
);

CREATE TABLE pindai (
  id INTEGER PRIMARY KEY,
  pesanan_id INTEGER REFERENCES pesanan(id),
  waktu TEXT,
  masuk INTEGER
);
