-- Bab 9 — Lelang Terakhir di Sekar Arum
-- Latar: Kota Wiralaga (fiktif). Penyidikan Rabu 29 Juli 2026, dua hari setelah penangkapan Anjani Rukmasari.
-- Semua data FIKTIF (nama, NIK, rekening, bank, perusahaan, karya, pelukis). NIK berawalan 99.
-- Data seed dihasilkan oleh scripts/seed/ch09.ts. Semua waktu WIB.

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
  no_kk          TEXT NOT NULL,                -- anggota satu keluarga berbagi no_kk
  nomor_hp       TEXT
);

CREATE TABLE pegawai_galeri (
  nik            TEXT PRIMARY KEY REFERENCES penduduk(nik),
  jabatan        TEXT NOT NULL,
  tanggal_masuk  TEXT NOT NULL                 -- 'YYYY-MM-DD'
);

CREATE TABLE perusahaan (
  id     TEXT PRIMARY KEY,                     -- 'PR-001'
  nama   TEXT NOT NULL,
  jenis  TEXT NOT NULL                         -- 'PT' atau 'CV'
);

CREATE TABLE rekening (
  nomor_rekening  TEXT PRIMARY KEY,
  bank            TEXT NOT NULL,
  nik_pemilik     TEXT REFERENCES penduduk(nik),       -- KTP yang dipakai membuka rekening; NULL untuk perusahaan
  perusahaan_id   TEXT REFERENCES perusahaan(id),      -- NULL untuk rekening perorangan
  nama_pemilik    TEXT NOT NULL,                       -- nama yang tertera di rekening
  tanggal_buka    TEXT NOT NULL                        -- 'YYYY-MM-DD'
);

CREATE TABLE sesi_lelang (
  id               INTEGER PRIMARY KEY,
  nama             TEXT NOT NULL,
  tanggal          TEXT NOT NULL,              -- 'YYYY-MM-DD'
  lokasi           TEXT NOT NULL,
  nik_juru_lelang  TEXT NOT NULL REFERENCES penduduk(nik)
);

CREATE TABLE karya (
  id              INTEGER PRIMARY KEY,
  judul           TEXT NOT NULL,
  seniman         TEXT NOT NULL,               -- nama pelukis sebagaimana tertulis di katalog
  tahun_dibuat    INTEGER NOT NULL,
  media           TEXT NOT NULL,
  taksiran_bawah  INTEGER NOT NULL,            -- rupiah
  taksiran_atas   INTEGER NOT NULL,            -- rupiah
  nik_penaksir    TEXT NOT NULL REFERENCES penduduk(nik)
);

CREATE TABLE lot (
  id               INTEGER PRIMARY KEY,
  sesi_id          INTEGER NOT NULL REFERENCES sesi_lelang(id),
  nomor_lot        INTEGER NOT NULL,
  karya_id         INTEGER NOT NULL REFERENCES karya(id),
  harga_pembukaan  INTEGER NOT NULL
);

CREATE TABLE peserta_lelang (
  nomor_peserta        TEXT PRIMARY KEY,       -- 'S1-001'
  sesi_id              INTEGER NOT NULL REFERENCES sesi_lelang(id),
  nik                  TEXT NOT NULL REFERENCES penduduk(nik),
  tanggal_daftar       TEXT NOT NULL,          -- 'YYYY-MM-DD'
  rekening_pembayaran  TEXT NOT NULL REFERENCES rekening(nomor_rekening)
);

CREATE TABLE penawaran (
  id             INTEGER PRIMARY KEY,
  lot_id         INTEGER NOT NULL REFERENCES lot(id),
  nomor_peserta  TEXT NOT NULL REFERENCES peserta_lelang(nomor_peserta),
  waktu          TEXT NOT NULL,                -- 'YYYY-MM-DD HH:MM:SS'
  nominal        INTEGER NOT NULL
);

-- Lot yang laku. Lot yang tidak laku tidak punya baris di sini.
CREATE TABLE penjualan (
  lot_id             INTEGER PRIMARY KEY REFERENCES lot(id),
  nomor_peserta      TEXT NOT NULL REFERENCES peserta_lelang(nomor_peserta),
  harga_palu         INTEGER NOT NULL,         -- rupiah
  waktu_bayar        TEXT NOT NULL,            -- 'YYYY-MM-DD HH:MM:SS'
  rekening_pembayar  TEXT NOT NULL REFERENCES rekening(nomor_rekening)
);

-- Serah terima karya ke pembeli. Karya yang belum diambil tidak punya baris di sini.
CREATE TABLE pengambilan_karya (
  id            INTEGER PRIMARY KEY,
  lot_id        INTEGER NOT NULL REFERENCES lot(id),
  waktu_ambil   TEXT NOT NULL,                 -- 'YYYY-MM-DD HH:MM:SS'
  diambil_oleh  TEXT NOT NULL
);

-- Mutasi antarrekening empat bank, Januari-Juli 2026.
CREATE TABLE transfer (
  id               INTEGER PRIMARY KEY,
  waktu            TEXT NOT NULL,              -- 'YYYY-MM-DD HH:MM:SS'
  rekening_asal    TEXT NOT NULL REFERENCES rekening(nomor_rekening),
  rekening_tujuan  TEXT NOT NULL REFERENCES rekening(nomor_rekening),
  nominal          INTEGER NOT NULL,           -- rupiah
  berita           TEXT NOT NULL               -- keterangan yang ditulis pengirim
);

CREATE INDEX idx_transfer_asal ON transfer(rekening_asal, waktu);
CREATE INDEX idx_transfer_tujuan ON transfer(rekening_tujuan, waktu);
