-- Bab 4 — Bantuan Banjir yang Tak Pernah Sampai
-- Latar: Kota Wiralaga (fiktif), Distrik Kembangsari, banjir 1 Juli 2026; posko bantuan 1-17 Juli 2026.
-- Semua data FIKTIF (nama, NIK, bank, rekening, perusahaan). NIK berawalan 99.
-- Data seed dihasilkan oleh scripts/seed/ch04.ts.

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

CREATE TABLE posko_bantuan (
  id_posko         INTEGER PRIMARY KEY,
  nama_posko       TEXT NOT NULL,
  kelurahan        TEXT NOT NULL,
  nik_koordinator  TEXT NOT NULL REFERENCES penduduk(nik),
  nik_bendahara    TEXT NOT NULL REFERENCES penduduk(nik)
);

-- Donasi yang masuk ke rekening/kotak posko. Donatur perusahaan dan 'Anonim' tidak punya NIK.
CREATE TABLE donasi_masuk (
  id            INTEGER PRIMARY KEY,
  tanggal       TEXT NOT NULL,               -- 'YYYY-MM-DD'
  nama_donatur  TEXT NOT NULL,
  nik_donatur   TEXT REFERENCES penduduk(nik),
  jumlah        INTEGER NOT NULL,            -- rupiah
  id_posko      INTEGER NOT NULL REFERENCES posko_bantuan(id_posko),
  metode        TEXT NOT NULL                -- 'Transfer', 'QRIS', 'Tunai'
);

-- Rekening bank (bank fiktif). Rekening lembaga/usaha tidak punya NIK pemilik.
CREATE TABLE rekening (
  no_rekening          TEXT PRIMARY KEY,
  bank                 TEXT NOT NULL,
  nik_pemilik          TEXT REFERENCES penduduk(nik),
  nama_pemilik         TEXT NOT NULL,
  nomor_hp_notifikasi  TEXT,                 -- nomor yang menerima SMS notifikasi transaksi
  tanggal_buka         TEXT NOT NULL         -- 'YYYY-MM-DD'
);

-- Daftar penerima bantuan per posko, diisi petugas posko.
CREATE TABLE penerima_bantuan (
  id_penerima     INTEGER PRIMARY KEY,
  nik             TEXT NOT NULL,             -- seperti yang ditulis petugas; belum tentu ada di penduduk
  nama            TEXT NOT NULL,
  alamat          TEXT NOT NULL,
  kelurahan       TEXT NOT NULL,
  id_posko        INTEGER NOT NULL REFERENCES posko_bantuan(id_posko),
  tanggal_daftar  TEXT NOT NULL,             -- 'YYYY-MM-DD'
  no_rekening     TEXT                       -- rekening untuk bantuan tunai; boleh rekening keluarga
);

-- Setiap penyaluran bantuan. Untuk jenis 'Tunai', uang ditransfer ke no_rekening_tujuan.
CREATE TABLE penyaluran (
  id                  INTEGER PRIMARY KEY,
  tanggal             TEXT NOT NULL,         -- 'YYYY-MM-DD'
  id_posko            INTEGER NOT NULL REFERENCES posko_bantuan(id_posko),
  id_penerima         INTEGER NOT NULL REFERENCES penerima_bantuan(id_penerima),
  jenis               TEXT NOT NULL,         -- 'Tunai', 'Sembako', 'Mi instan', 'Selimut', ...
  jumlah              INTEGER NOT NULL,      -- nilai rupiah
  no_rekening_tujuan  TEXT                   -- hanya terisi untuk 'Tunai'
);

-- Nota belanja/jasa logistik yang dibayar dari kas posko.
CREATE TABLE nota_logistik (
  id                   INTEGER PRIMARY KEY,
  tanggal              TEXT NOT NULL,        -- 'YYYY-MM-DD'
  id_posko             INTEGER NOT NULL REFERENCES posko_bantuan(id_posko),
  pemasok              TEXT NOT NULL,
  uraian               TEXT NOT NULL,
  jumlah               INTEGER NOT NULL,     -- rupiah
  no_rekening_pemasok  TEXT REFERENCES rekening(no_rekening),
  nik_penyetuju        TEXT NOT NULL REFERENCES penduduk(nik)
);
