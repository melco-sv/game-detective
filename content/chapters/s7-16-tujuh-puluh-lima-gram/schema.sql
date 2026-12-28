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

CREATE TABLE timbang (
  id INTEGER PRIMARY KEY,
  waktu TEXT,
  tempat TEXT,
  keperluan TEXT,
  berat_gram INTEGER
);

CREATE TABLE pinjam_kunci (
  id INTEGER PRIMARY KEY,
  waktu_ambil TEXT,
  nik TEXT REFERENCES penduduk(nik),
  lama_menit INTEGER,
  keperluan TEXT
);

CREATE TABLE jadwal_tugas (
  id INTEGER PRIMARY KEY,
  nik TEXT REFERENCES penduduk(nik),
  tugas TEXT
);

CREATE TABLE pinjam_arsip (
  id INTEGER PRIMARY KEY,
  dokumen TEXT,
  nik TEXT REFERENCES penduduk(nik),
  tanggal_pinjam TEXT,
  tanggal_kembali TEXT
);
