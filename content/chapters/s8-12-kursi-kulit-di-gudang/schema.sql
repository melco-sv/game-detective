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

CREATE TABLE tersangka (
  bab INTEGER PRIMARY KEY,
  nik TEXT REFERENCES penduduk(nik),
  peran TEXT
);

CREATE TABLE pembayaran (
  id INTEGER PRIMARY KEY,
  tanggal TEXT,
  nik_pengirim TEXT REFERENCES penduduk(nik),
  nik_penerima TEXT REFERENCES penduduk(nik),
  jumlah INTEGER
);

CREATE TABLE lelang (
  id INTEGER PRIMARY KEY,
  tanggal TEXT
);

CREATE TABLE pintu_gudang (
  id INTEGER PRIMARY KEY,
  waktu TEXT,
  nik TEXT REFERENCES penduduk(nik)
);

CREATE TABLE tamu_museum (
  id INTEGER PRIMARY KEY,
  tanggal TEXT,
  nik TEXT REFERENCES penduduk(nik),
  ruang TEXT
);
