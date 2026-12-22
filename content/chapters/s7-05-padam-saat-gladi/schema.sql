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

CREATE TABLE log_panel (
  id INTEGER PRIMARY KEY,
  waktu TEXT,
  panel TEXT,
  aksi TEXT,
  no_kartu TEXT
);

CREATE TABLE kartu_panel (
  no_kartu TEXT PRIMARY KEY,
  nama TEXT,
  nik TEXT REFERENCES penduduk(nik),
  tanggal_pinjam TEXT,
  tanggal_kembali TEXT
);
