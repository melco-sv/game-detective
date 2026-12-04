-- Bab 2 — Kurir Hantu di Gerbang Tol
-- Latar: Kota Wiralaga (fiktif), Distrik Gerbang Timur. Semua data FIKTIF. NIK berawalan 99.
-- Data seed dihasilkan oleh scripts/seed/ch02.ts (deterministik, seed tetap).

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
  kelurahan      TEXT NOT NULL
);

-- Registrasi kendaraan. Plat diketik manual oleh petugas, jadi formatnya
-- tidak seragam: 'B 1234 XYZ', 'B1234XYZ', 'b 1234 xyz', 'B-1234-XYZ'.
CREATE TABLE kendaraan (
  id              INTEGER PRIMARY KEY,
  plat            TEXT NOT NULL,
  merek           TEXT NOT NULL,
  jenis           TEXT NOT NULL,
  warna           TEXT NOT NULL,
  tahun           INTEGER NOT NULL,
  nik_pemilik     TEXT REFERENCES penduduk(nik),  -- NULL = kendaraan perusahaan
  status          TEXT NOT NULL CHECK (status IN ('Aktif', 'Diblokir', 'Dilaporkan hilang')),
  tanggal_status  TEXT                             -- NULL bila status tidak pernah berubah
);

-- Rekaman kamera gerbang tol. Plat dibaca mesin dengan format seragam
-- 'B 1234 XYZ'; NULL bila kamera gagal membaca.
CREATE TABLE log_gerbang_tol (
  id            INTEGER PRIMARY KEY,
  waktu         TEXT NOT NULL,               -- 'YYYY-MM-DD HH:MM' (WIB)
  gerbang       TEXT NOT NULL,
  arah          TEXT NOT NULL CHECK (arah IN ('masuk', 'keluar')),
  plat_terbaca  TEXT,
  golongan      TEXT NOT NULL
);

-- Catatan parkir. Plat ditulis tangan petugas (tidak seragam).
CREATE TABLE log_parkir (
  id            INTEGER PRIMARY KEY,
  lokasi        TEXT NOT NULL,
  plat          TEXT NOT NULL,
  jenis_parkir  TEXT NOT NULL CHECK (jenis_parkir IN ('harian', 'inap')),
  waktu_masuk   TEXT NOT NULL,               -- 'YYYY-MM-DD HH:MM' (WIB)
  waktu_keluar  TEXT,                        -- NULL = kendaraan masih di dalam
  nik_penitip   TEXT                         -- KTP yang dititipkan (hanya parkir inap)
);

-- Kiriman ekspedisi Wiralaga Lintas Ekspres (Mei-Juli 2026).
CREATE TABLE laporan_ekspedisi (
  no_resi         TEXT PRIMARY KEY,
  tanggal         TEXT NOT NULL,             -- 'YYYY-MM-DD'
  pengirim        TEXT NOT NULL,
  penerima        TEXT NOT NULL,
  tujuan          TEXT NOT NULL,
  isi             TEXT NOT NULL,
  nilai_barang    INTEGER,                   -- rupiah; NULL = tidak dideklarasikan
  plat_armada     TEXT NOT NULL,
  sopir           TEXT NOT NULL,
  nik_sopir       TEXT NOT NULL,
  status          TEXT NOT NULL,
  klaim_asuransi  TEXT                       -- NULL = belum/tidak ada klaim
);
