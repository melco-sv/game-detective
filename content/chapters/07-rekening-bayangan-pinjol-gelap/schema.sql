-- Bab 7 — Rekening Bayangan Pinjol Gelap
-- Latar: Kota Wiralaga (fiktif), Distrik Niagaraya. Malam kejadian Selasa 21 Juli 2026.
-- Semua data FIKTIF (nama, NIK, bank, aplikasi, perusahaan, merek ponsel). NIK berawalan 99.
-- Data seed dihasilkan oleh scripts/seed/ch07.ts. Semua waktu WIB.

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
  no_kk          TEXT NOT NULL,
  nomor_hp       TEXT                        -- NULL bila tidak punya nomor terdaftar
);

-- Keterangan yang diambil penyidik pada 22-23 Juli 2026.
CREATE TABLE keterangan_saksi (
  id                    INTEGER PRIMARY KEY,
  nik                   TEXT NOT NULL REFERENCES penduduk(nik),
  peran                 TEXT NOT NULL,
  urusan_dengan_korban  TEXT,                -- NULL bila tidak ada
  keterangan            TEXT NOT NULL
);

-- Aduan warga soal PinjamSekejap. Ringkasan ditulis petugas, tanpa kutipan ancaman.
CREATE TABLE aduan_warga (
  id           INTEGER PRIMARY KEY,
  tanggal      TEXT NOT NULL,                -- 'YYYY-MM-DD'
  nik_pelapor  TEXT NOT NULL REFERENCES penduduk(nik),
  kategori     TEXT NOT NULL,                -- 'tagihan fiktif', 'teror kontak', 'data bocor'
  kerugian_rp  INTEGER NOT NULL,             -- uang yang sudah terlanjur dibayar pelapor
  ringkasan    TEXT NOT NULL
);

-- Pegawai PinjamSekejap dan akun kerja mereka di dasbor internal.
CREATE TABLE pegawai (
  nik            TEXT PRIMARY KEY REFERENCES penduduk(nik),
  akun_kerja     TEXT NOT NULL UNIQUE,       -- dipakai di log_login.akun (jenis_akun 'staf')
  divisi         TEXT NOT NULL,
  jabatan        TEXT NOT NULL,
  tanggal_masuk  TEXT NOT NULL
);

CREATE TABLE perangkat (
  device_id         TEXT PRIMARY KEY,        -- 'DV-XXXXXX'
  jenis             TEXT NOT NULL,           -- 'ponsel', 'laptop', 'PC', 'tablet'
  merek             TEXT NOT NULL,
  model             TEXT NOT NULL,
  pertama_terlihat  TEXT NOT NULL            -- 'YYYY-MM-DD'
);

-- Riwayat pemasangan kartu SIM ke perangkat (data operator seluler).
CREATE TABLE kartu_sim (
  id                INTEGER PRIMARY KEY,
  nomor             TEXT NOT NULL,
  nik_terdaftar     TEXT NOT NULL REFERENCES penduduk(nik),  -- KTP yang dipakai registrasi
  operator_seluler  TEXT NOT NULL,
  device_id         TEXT NOT NULL REFERENCES perangkat(device_id),
  waktu_pasang      TEXT NOT NULL            -- 'YYYY-MM-DD HH:MM:SS'
);

CREATE TABLE rekening (
  nomor_rekening  TEXT PRIMARY KEY,
  bank            TEXT NOT NULL,
  nik_pemilik     TEXT REFERENCES penduduk(nik),  -- NULL untuk badan usaha
  nama_pemilik    TEXT NOT NULL,
  jenis           TEXT NOT NULL,             -- 'pribadi', 'usaha', 'badan usaha'
  tanggal_buka    TEXT NOT NULL              -- 'YYYY-MM-DD'
);

-- Pengajuan pinjaman di aplikasi PinjamSekejap (Januari-Juli 2026).
CREATE TABLE aplikasi_pinjaman (
  id               INTEGER PRIMARY KEY,
  nik_pemohon      TEXT NOT NULL REFERENCES penduduk(nik),
  waktu_pengajuan  TEXT NOT NULL,            -- 'YYYY-MM-DD HH:MM:SS'
  nominal          INTEGER NOT NULL,
  tenor_hari       INTEGER NOT NULL,
  status           TEXT NOT NULL,            -- 'cair', 'ditolak'
  rekening_tujuan  TEXT REFERENCES rekening(nomor_rekening),  -- NULL bila ditolak
  device_id        TEXT NOT NULL REFERENCES perangkat(device_id)
);

-- Mutasi rekening 1-22 Juli 2026.
CREATE TABLE transaksi (
  id              INTEGER PRIMARY KEY,
  nomor_rekening  TEXT NOT NULL REFERENCES rekening(nomor_rekening),
  waktu           TEXT NOT NULL,             -- 'YYYY-MM-DD HH:MM:SS'
  jenis           TEXT NOT NULL CHECK (jenis IN ('masuk', 'keluar')),
  nominal         INTEGER NOT NULL,
  rekening_lawan  TEXT,                      -- NULL bila tunai/antarbank tanpa data
  keterangan      TEXT NOT NULL
);

-- Log login gabungan: dasbor internal PinjamSekejap (jenis_akun 'staf', akun = akun_kerja)
-- dan mobile banking (jenis_akun 'rekening', akun = nomor_rekening). Server audit terpisah.
CREATE TABLE log_login (
  id            INTEGER PRIMARY KEY,
  waktu         TEXT NOT NULL,               -- 'YYYY-MM-DD HH:MM:SS'
  akun          TEXT NOT NULL,
  jenis_akun    TEXT NOT NULL CHECK (jenis_akun IN ('staf', 'rekening')),
  device_id     TEXT NOT NULL REFERENCES perangkat(device_id),
  lokasi_ip     TEXT NOT NULL,               -- perkiraan distrik dari alamat IP
  aktivitas     TEXT NOT NULL,
  jumlah_baris  INTEGER                      -- hanya untuk 'ekspor data' dan 'hapus log'
);
