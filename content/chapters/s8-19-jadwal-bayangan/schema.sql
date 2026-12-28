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

CREATE TABLE jadwal (
  id INTEGER PRIMARY KEY,
  no_ka TEXT,
  tanggal TEXT,
  jam TEXT,
  nik_pembuat TEXT REFERENCES penduduk(nik)
);

CREATE TABLE keberangkatan (
  id INTEGER PRIMARY KEY,
  id_jadwal INTEGER REFERENCES jadwal(id),
  waktu_nyata TEXT
);

CREATE TABLE honor_kru (
  id INTEGER PRIMARY KEY,
  id_jadwal INTEGER REFERENCES jadwal(id),
  nik_kru TEXT REFERENCES penduduk(nik),
  jumlah INTEGER
);
