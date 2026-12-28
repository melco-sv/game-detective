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

CREATE TABLE barang (
  id INTEGER PRIMARY KEY,
  deskripsi TEXT,
  lokasi TEXT,
  tanggal_temu TEXT
);

CREATE TABLE klaim (
  id INTEGER PRIMARY KEY,
  id_barang INTEGER REFERENCES barang(id),
  nik_pengklaim TEXT REFERENCES penduduk(nik),
  waktu TEXT,
  diserahkan TEXT,
  nik_petugas TEXT REFERENCES penduduk(nik)
);
