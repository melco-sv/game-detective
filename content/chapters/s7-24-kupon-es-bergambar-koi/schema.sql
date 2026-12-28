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

CREATE TABLE pelaku_pasar (
  bab INTEGER PRIMARY KEY,
  nik TEXT REFERENCES penduduk(nik),
  ulah TEXT
);

CREATE TABLE kupon_es (
  kode TEXT PRIMARY KEY,
  tanggal TEXT,
  nilai INTEGER,
  nik_kasir TEXT REFERENCES penduduk(nik),
  nik_otorisasi TEXT REFERENCES penduduk(nik)
);

CREATE TABLE penebusan (
  id INTEGER PRIMARY KEY,
  kode_kupon TEXT REFERENCES kupon_es(kode),
  nik_penebus TEXT REFERENCES penduduk(nik),
  tanggal TEXT
);
