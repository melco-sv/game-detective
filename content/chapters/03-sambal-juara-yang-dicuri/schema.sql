-- Bab 3 — Sambal Juara yang Dicuri
-- Latar: Kota Wiralaga (fiktif), Distrik Candrawati, Festival Kuliner Wiralaga 11-19 Juli 2026.
-- Semua data FIKTIF. NIK berawalan 99. Data seed dihasilkan oleh scripts/seed/ch03.ts.

CREATE TABLE laporan_kejadian (
  id          INTEGER PRIMARY KEY,
  tanggal     TEXT NOT NULL,                 -- 'YYYY-MM-DD'
  distrik     TEXT NOT NULL,
  lokasi      TEXT NOT NULL,
  jenis       TEXT NOT NULL,
  keterangan  TEXT NOT NULL
);

CREATE TABLE penduduk (
  nik            TEXT PRIMARY KEY,           -- 16 digit, fiktif (awalan 99)
  nama           TEXT NOT NULL,
  jenis_kelamin  TEXT NOT NULL CHECK (jenis_kelamin IN ('L', 'P')),
  tanggal_lahir  TEXT NOT NULL,              -- 'YYYY-MM-DD'
  pekerjaan      TEXT,
  alamat         TEXT,
  kelurahan      TEXT NOT NULL,
  no_kk          TEXT NOT NULL,              -- nomor Kartu Keluarga; satu keluarga = satu no_kk
  nomor_hp       TEXT                        -- NULL bila tidak punya nomor terdaftar
);

CREATE TABLE peserta_lomba (
  id_peserta   INTEGER PRIMARY KEY,
  nama_stan    TEXT NOT NULL,
  kategori     TEXT NOT NULL,
  nik_pemilik  TEXT NOT NULL REFERENCES penduduk(nik),
  nomor_meja   TEXT NOT NULL,
  status       TEXT NOT NULL                 -- 'Finalis', 'Gugur', 'Didiskualifikasi'
);

CREATE TABLE kartu_akses (
  kartu_id      TEXT PRIMARY KEY,            -- mis. 'KJ-03'
  nik_pemegang  TEXT NOT NULL REFERENCES penduduk(nik),
  peran         TEXT NOT NULL,               -- 'Juri', 'Panitia Logistik', 'Relawan', ...
  area_akses    TEXT NOT NULL
);

-- Setiap tap kartu di pintu dapur festival. Tap ditolak tetap tercatat.
CREATE TABLE log_akses_dapur (
  id        INTEGER PRIMARY KEY,
  waktu     TEXT NOT NULL,                   -- 'YYYY-MM-DD HH:MM' (WIB)
  pintu     TEXT NOT NULL,
  kartu_id  TEXT NOT NULL REFERENCES kartu_akses(kartu_id),
  hasil     TEXT NOT NULL CHECK (hasil IN ('diterima', 'ditolak'))
);

-- Rekaman CCTV yang sudah ditandai petugas. Kamera pintu dinamai sama dengan pintunya.
CREATE TABLE cctv_dapur (
  id            INTEGER PRIMARY KEY,
  waktu         TEXT NOT NULL,               -- 'YYYY-MM-DD HH:MM' (WIB)
  lokasi        TEXT NOT NULL,
  nik_terlihat  TEXT REFERENCES penduduk(nik) -- NULL bila wajah tidak dikenali
);

CREATE TABLE log_telepon (
  id            INTEGER PRIMARY KEY,
  waktu         TEXT NOT NULL,               -- 'YYYY-MM-DD HH:MM' (WIB)
  nomor_asal    TEXT NOT NULL,
  nomor_tujuan  TEXT NOT NULL,
  durasi_detik  INTEGER NOT NULL
);
