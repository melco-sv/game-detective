-- Bab 8 — Sang Dalang
-- Latar: Kota Wiralaga (fiktif). Malam kejadian Minggu 26 Juli 2026, rumah aman DID di Wiralaga Tengah.
-- Semua data FIKTIF (nama, NIK, nomor, IMEI, BTS, operator, perusahaan). NIK berawalan 99.
-- Data seed dihasilkan oleh scripts/seed/ch08.ts. Semua waktu WIB.

-- Ringkasan tujuh kasus sebelumnya.
CREATE TABLE arsip_kasus (
  bab                INTEGER PRIMARY KEY,
  judul              TEXT NOT NULL,
  distrik            TEXT NOT NULL,
  nama_pelaku        TEXT NOT NULL,
  nik_pelaku         TEXT NOT NULL,
  nomor_hp_pelaku    TEXT NOT NULL,
  tanggal_kejadian   TEXT NOT NULL,            -- 'YYYY-MM-DD HH:MM:SS'
  tanggal_ditangkap  TEXT NOT NULL,            -- 'YYYY-MM-DD HH:MM:SS'
  cangkang_terkait   TEXT,                     -- perusahaan cangkang yang muncul di kasus itu, NULL bila tidak ada
  nilai_kerugian     INTEGER                   -- rupiah; NULL bila tidak bisa dinilai dengan uang
);

CREATE TABLE laporan_kejadian (
  id          INTEGER PRIMARY KEY,
  tanggal     TEXT NOT NULL,                   -- 'YYYY-MM-DD'
  distrik     TEXT NOT NULL,
  lokasi      TEXT NOT NULL,
  jenis       TEXT NOT NULL,
  keterangan  TEXT NOT NULL
);

CREATE TABLE penduduk (
  nik            TEXT PRIMARY KEY,             -- 16 digit, fiktif (awalan 99)
  nama           TEXT NOT NULL,
  jenis_kelamin  TEXT NOT NULL CHECK (jenis_kelamin IN ('L', 'P')),
  tanggal_lahir  TEXT NOT NULL,                -- 'YYYY-MM-DD'
  pekerjaan      TEXT,
  alamat         TEXT,
  kelurahan      TEXT NOT NULL,
  no_kk          TEXT NOT NULL,
  nomor_hp       TEXT                          -- nomor pribadi; NULL bila tidak punya
);

-- Menara seluler (Base Transceiver Station).
CREATE TABLE bts (
  bts_id     TEXT PRIMARY KEY,                 -- 'BTS-001'
  nama       TEXT NOT NULL,
  distrik    TEXT NOT NULL,
  kelurahan  TEXT NOT NULL
);

-- Akta perusahaan. Direktur tidak selalu pemilik.
CREATE TABLE perusahaan (
  id               TEXT PRIMARY KEY,           -- 'PR-001'
  nama             TEXT NOT NULL,
  jenis            TEXT NOT NULL,              -- 'PT', 'CV', 'Instansi'
  nik_direktur     TEXT REFERENCES penduduk(nik),
  alamat           TEXT NOT NULL,
  tanggal_berdiri  TEXT NOT NULL               -- 'YYYY-MM-DD'
);

-- Siapa memiliki berapa persen saham sebuah perusahaan. Pemilik bisa orang atau perusahaan lain.
CREATE TABLE kepemilikan_perusahaan (
  id             INTEGER PRIMARY KEY,
  perusahaan_id  TEXT NOT NULL REFERENCES perusahaan(id),
  pemilik_tipe   TEXT NOT NULL CHECK (pemilik_tipe IN ('orang', 'perusahaan')),
  pemilik_id     TEXT NOT NULL,                -- NIK bila 'orang', id perusahaan bila 'perusahaan'
  persen         INTEGER NOT NULL
);

-- Registrasi nomor seluler. Nomor bisa didaftarkan atas KTP orang lain.
CREATE TABLE kartu_sim (
  nomor             TEXT PRIMARY KEY,
  nik_terdaftar     TEXT REFERENCES penduduk(nik),       -- NULL bila atas nama perusahaan
  perusahaan_id     TEXT REFERENCES perusahaan(id),      -- NULL bila atas nama orang
  operator_seluler  TEXT NOT NULL,
  tanggal_aktif     TEXT NOT NULL                        -- 'YYYY-MM-DD'
);

-- Riwayat SIM yang terpasang di tiap ponsel (dikenali dari IMEI).
CREATE TABLE perangkat_sim (
  id            INTEGER PRIMARY KEY,
  imei          TEXT NOT NULL,
  nomor         TEXT NOT NULL,
  waktu_pasang  TEXT NOT NULL                  -- 'YYYY-MM-DD HH:MM:SS'
);

-- Gabungan log panggilan tiga operator, 1 Mei - 27 Juli 2026 pagi.
-- bts_id = menara yang melayani si penelepon (nomor_asal) saat panggilan dimulai.
CREATE TABLE log_telepon_besar (
  id            INTEGER PRIMARY KEY,
  waktu         TEXT NOT NULL,                 -- 'YYYY-MM-DD HH:MM:SS'
  nomor_asal    TEXT NOT NULL,
  nomor_tujuan  TEXT NOT NULL,
  durasi_detik  INTEGER NOT NULL,
  bts_id        TEXT NOT NULL REFERENCES bts(bts_id)
);

CREATE INDEX idx_log_asal ON log_telepon_besar(nomor_asal, waktu);
CREATE INDEX idx_log_tujuan ON log_telepon_besar(nomor_tujuan, waktu);
CREATE INDEX idx_perangkat_imei ON perangkat_sim(imei);
CREATE INDEX idx_perangkat_nomor ON perangkat_sim(nomor);
CREATE INDEX idx_milik_perusahaan ON kepemilikan_perusahaan(perusahaan_id);
