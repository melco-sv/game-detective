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

CREATE TABLE pelaku_camar (
  bab INTEGER PRIMARY KEY,
  nik TEXT REFERENCES penduduk(nik),
  ulah TEXT
);

CREATE TABLE voucher (
  kode TEXT PRIMARY KEY,
  tanggal TEXT,
  nik_penerima TEXT REFERENCES penduduk(nik),
  nik_penyetuju TEXT REFERENCES penduduk(nik)
);

CREATE TABLE wewenang_voucher (
  nik TEXT PRIMARY KEY,
  jabatan TEXT
);
