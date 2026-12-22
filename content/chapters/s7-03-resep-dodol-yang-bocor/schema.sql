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

CREATE TABLE pesan_grup (
  id INTEGER PRIMARY KEY,
  waktu TEXT,
  nomor_hp TEXT,
  isi TEXT
);

CREATE TABLE kontak (
  nomor_hp TEXT PRIMARY KEY,
  nama TEXT,
  tanggal_aktif TEXT
);

CREATE TABLE tamu_dapur (
  id INTEGER PRIMARY KEY,
  tanggal TEXT,
  nama TEXT,
  keperluan TEXT
);
