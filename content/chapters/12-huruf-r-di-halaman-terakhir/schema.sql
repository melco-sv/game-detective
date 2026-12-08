-- Bab 12 — Huruf R di Halaman Terakhir
-- Latar: Kota Wiralaga (fiktif). Penyidikan Senin 28 September 2026, Divisi Investigasi Data.
-- Semua data FIKTIF (nama, NIK, nomor HP, IMEI, nomor rekening, nama perusahaan). NIK berawalan 99.
-- Data seed dihasilkan oleh scripts/seed/ch12.ts. Semua waktu WIB.

CREATE TABLE penduduk (
  nik            TEXT PRIMARY KEY,             -- 16 digit, fiktif (awalan 99)
  nama           TEXT NOT NULL,
  jenis_kelamin  TEXT NOT NULL CHECK (jenis_kelamin IN ('L', 'P')),
  tanggal_lahir  TEXT NOT NULL,                -- 'YYYY-MM-DD'
  pekerjaan      TEXT,
  alamat         TEXT,
  kelurahan      TEXT NOT NULL,
  no_kk          TEXT NOT NULL,
  nomor_hp       TEXT
);

-- Salinan ketik buku catatan hitam Wisnu Adinegoro. Ditulis tangan: nomor HP berformat macam-macam.
CREATE TABLE catatan_wisnu (
  id            INTEGER PRIMARY KEY,
  halaman       INTEGER NOT NULL,
  tanggal       TEXT NOT NULL,                 -- 'YYYY-MM-DD'
  arah          TEXT NOT NULL CHECK (arah IN ('masuk', 'keluar')),
  pihak         TEXT NOT NULL,                 -- inisial / sebutan, apa adanya
  perkara       TEXT NOT NULL,                 -- nomor urut perkara ('-' bila bukan perkara)
  jumlah_juta   INTEGER NOT NULL,              -- dalam JUTA rupiah
  keterangan    TEXT,
  nomor_kontak  TEXT                           -- apa adanya; NULL bila tidak ditulis
);

CREATE TABLE sesi_lelang (
  id       INTEGER PRIMARY KEY,
  nama     TEXT NOT NULL,
  tanggal  TEXT NOT NULL,                      -- 'YYYY-MM-DD'
  lokasi   TEXT NOT NULL
);

CREATE TABLE peserta_lelang (
  nomor_peserta   TEXT PRIMARY KEY,            -- 'S1-001'
  sesi_id         INTEGER NOT NULL REFERENCES sesi_lelang(id),
  nik             TEXT NOT NULL REFERENCES penduduk(nik),
  tanggal_daftar  TEXT NOT NULL,               -- 'YYYY-MM-DD'
  nomor_kontak    TEXT NOT NULL                -- ditulis tangan di formulir pendaftaran
);

CREATE TABLE perusahaan (
  id               TEXT PRIMARY KEY,           -- 'PR-001'
  nama             TEXT NOT NULL,
  jenis            TEXT NOT NULL,              -- 'PT' atau 'CV'
  tanggal_berdiri  TEXT NOT NULL,              -- 'YYYY-MM-DD'
  kelurahan        TEXT NOT NULL
);

-- Pemegang saham bisa orang (pemegang_nik) atau perusahaan lain (pemegang_perusahaan_id); salah satunya NULL.
CREATE TABLE kepemilikan_saham (
  perusahaan_id           TEXT NOT NULL REFERENCES perusahaan(id),
  pemegang_nik            TEXT REFERENCES penduduk(nik),
  pemegang_perusahaan_id  TEXT REFERENCES perusahaan(id),
  persen                  REAL NOT NULL,      -- 0-100
  CHECK ((pemegang_nik IS NULL) <> (pemegang_perusahaan_id IS NULL))
);

CREATE TABLE pengurus_perusahaan (
  perusahaan_id  TEXT NOT NULL REFERENCES perusahaan(id),
  nik            TEXT NOT NULL REFERENCES penduduk(nik),
  jabatan        TEXT NOT NULL,
  mulai          TEXT NOT NULL,                -- 'YYYY-MM-DD'
  selesai        TEXT                          -- NULL bila masih menjabat
);

-- Kartu SIM perorangan (nik terisi) atau korporat (perusahaan_id terisi).
CREATE TABLE kartu_sim (
  nomor_hp            TEXT PRIMARY KEY,
  nik                 TEXT REFERENCES penduduk(nik),
  perusahaan_id       TEXT REFERENCES perusahaan(id),
  operator            TEXT NOT NULL,
  jenis               TEXT NOT NULL,           -- 'prabayar' atau 'pascabayar'
  tanggal_registrasi  TEXT NOT NULL            -- 'YYYY-MM-DD'
);

-- Kapan sebuah nomor terpasang di sebuah ponsel (IMEI). Ponsel dual-SIM bisa memuat dua nomor sekaligus.
CREATE TABLE log_perangkat (
  id        INTEGER PRIMARY KEY,
  imei      TEXT NOT NULL,                     -- 15 digit
  nomor_hp  TEXT NOT NULL REFERENCES kartu_sim(nomor_hp),
  mulai     TEXT NOT NULL,                     -- 'YYYY-MM-DD'
  selesai   TEXT                               -- NULL bila masih terpasang
);

CREATE TABLE rekening (
  nomor_rekening  TEXT PRIMARY KEY,
  bank            TEXT NOT NULL,
  nik_pemilik     TEXT REFERENCES penduduk(nik),       -- NULL untuk rekening perusahaan
  perusahaan_id   TEXT REFERENCES perusahaan(id),      -- NULL untuk rekening perorangan
  nama_pemilik    TEXT NOT NULL,
  tanggal_buka    TEXT NOT NULL,                       -- 'YYYY-MM-DD'
  status          TEXT NOT NULL CHECK (status IN ('aktif', 'dibekukan', 'ditutup'))
);

CREATE TABLE transfer (
  id               INTEGER PRIMARY KEY,
  waktu            TEXT NOT NULL,              -- 'YYYY-MM-DD HH:MM:SS'
  rekening_asal    TEXT NOT NULL REFERENCES rekening(nomor_rekening),
  rekening_tujuan  TEXT NOT NULL REFERENCES rekening(nomor_rekening),
  nominal          INTEGER NOT NULL,           -- rupiah
  berita           TEXT NOT NULL
);

CREATE TABLE kunjungan_rutan (
  id                 INTEGER PRIMARY KEY,
  waktu              TEXT NOT NULL,            -- 'YYYY-MM-DD HH:MM:SS'
  nik_pengunjung     TEXT NOT NULL REFERENCES penduduk(nik),
  nama_warga_binaan  TEXT NOT NULL,
  hubungan           TEXT NOT NULL,            -- 'keluarga', 'kuasa hukum', 'teman'
  keperluan          TEXT NOT NULL
);

CREATE INDEX idx_penduduk_hp ON penduduk(nomor_hp);
CREATE INDEX idx_saham_perusahaan ON kepemilikan_saham(perusahaan_id);
CREATE INDEX idx_pengurus_nik ON pengurus_perusahaan(nik);
CREATE INDEX idx_perangkat_imei ON log_perangkat(imei);
CREATE INDEX idx_perangkat_hp ON log_perangkat(nomor_hp);
CREATE INDEX idx_transfer_asal ON transfer(rekening_asal, waktu);
CREATE INDEX idx_transfer_tujuan ON transfer(rekening_tujuan, waktu);
CREATE INDEX idx_kunjungan_binaan ON kunjungan_rutan(nama_warga_binaan);
