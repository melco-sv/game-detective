-- Season 2 · Bab 3 — Berkas yang Tak Pernah Tercatat (docs/04-season-2.md §6.3).
-- Bab mode tulis: pemain boleh INSERT. Aturan tabel di bawah (PRIMARY KEY,
-- NOT NULL, CHECK, FOREIGN KEY, DEFAULT) sengaja menjadi bagian dari pelajaran.

CREATE TABLE penduduk (
  nik TEXT PRIMARY KEY,
  nama TEXT NOT NULL,
  jenis_kelamin TEXT NOT NULL CHECK (jenis_kelamin IN ('L', 'P')),
  tanggal_lahir TEXT NOT NULL,
  pekerjaan TEXT,
  alamat TEXT,
  kelurahan TEXT
);

CREATE TABLE pegawai (
  id INTEGER PRIMARY KEY,
  nik TEXT NOT NULL REFERENCES penduduk (nik),
  nama TEXT NOT NULL,
  jabatan TEXT NOT NULL,
  akun TEXT UNIQUE
);

CREATE TABLE buku_akses (
  id INTEGER PRIMARY KEY,
  petugas TEXT NOT NULL,
  instansi TEXT NOT NULL,
  keperluan TEXT NOT NULL,
  waktu TEXT NOT NULL
);

CREATE TABLE aduan (
  nomor_tanda_terima TEXT PRIMARY KEY,
  waktu_terima TEXT NOT NULL,
  nik_pelapor TEXT NOT NULL REFERENCES penduduk (nik),
  kategori TEXT NOT NULL CHECK (kategori IN ('jalan', 'sampah', 'air', 'bangunan', 'kebisingan', 'lainnya')),
  isi TEXT NOT NULL,
  loket INTEGER,
  status TEXT NOT NULL DEFAULT 'baru' CHECK (status IN ('baru', 'diproses', 'selesai')),
  dicatat_oleh TEXT NOT NULL
);

CREATE TABLE register_loket (
  nomor_tanda_terima TEXT PRIMARY KEY,
  tanggal TEXT NOT NULL,
  jam TEXT NOT NULL,
  loket INTEGER NOT NULL,
  nik_pelapor TEXT NOT NULL,
  nama_pelapor TEXT NOT NULL,
  kategori TEXT NOT NULL,
  ringkasan TEXT NOT NULL
);

CREATE TABLE log_sesi (
  id INTEGER PRIMARY KEY,
  akun TEXT NOT NULL,
  loket INTEGER NOT NULL,
  masuk TEXT NOT NULL,
  keluar TEXT NOT NULL
);

CREATE TABLE absensi (
  tanggal TEXT NOT NULL,
  id_pegawai INTEGER NOT NULL REFERENCES pegawai (id),
  status TEXT NOT NULL CHECK (status IN ('hadir', 'cuti', 'sakit', 'dinas')),
  PRIMARY KEY (tanggal, id_pegawai)
);

CREATE TABLE akses_ruang (
  id INTEGER PRIMARY KEY,
  waktu TEXT NOT NULL,
  id_pegawai INTEGER NOT NULL REFERENCES pegawai (id),
  pintu TEXT NOT NULL
);
