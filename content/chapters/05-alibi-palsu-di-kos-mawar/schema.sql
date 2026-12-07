-- Bab 5 — Alibi Palsu di Kos Mawar
-- Latar: Kota Wiralaga (fiktif), Distrik Wiyatapura. Malam kejadian Senin 20 Juli 2026.
-- Semua data FIKTIF (nama, NIK, nomor HP, tempat, aplikasi). NIK berawalan 99.
-- Data seed dihasilkan oleh scripts/seed/ch05.ts.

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
  alamat         TEXT,                       -- alamat sesuai KTP
  kelurahan      TEXT NOT NULL,
  no_kk          TEXT NOT NULL,
  nomor_hp       TEXT                        -- NULL bila tidak punya nomor terdaftar
);

CREATE TABLE penghuni_kos (
  nomor_kamar   TEXT PRIMARY KEY,            -- 'A01'..'C20'; lantai A = lantai dasar
  nik           TEXT NOT NULL REFERENCES penduduk(nik),
  tanggal_masuk TEXT NOT NULL,               -- 'YYYY-MM-DD'
  sewa_bulanan  INTEGER NOT NULL,            -- rupiah
  tunggakan     INTEGER NOT NULL             -- rupiah; 0 bila lunas
);

-- Keterangan yang diambil penyidik pada 21 Juli 2026.
CREATE TABLE keterangan_saksi (
  id                INTEGER PRIMARY KEY,
  nik               TEXT NOT NULL REFERENCES penduduk(nik),
  peran             TEXT NOT NULL,           -- 'Penghuni', 'Penjaga kos'
  urusan_malam_itu  TEXT,                    -- urusan dengan korban malam itu; NULL bila tidak ada
  keterangan        TEXT NOT NULL            -- pengakuan saksi tentang keberadaannya
);

-- Setiap tap kartu di gerbang depan Kos Mawar.
CREATE TABLE akses_gerbang_kos (
  id     INTEGER PRIMARY KEY,
  waktu  TEXT NOT NULL,                      -- 'YYYY-MM-DD HH:MM' (WIB)
  nik    TEXT NOT NULL REFERENCES penduduk(nik),
  arah   TEXT NOT NULL CHECK (arah IN ('masuk', 'keluar'))
);

-- Sesi HP yang tersambung ke WiFi publik di Wiyatapura.
CREATE TABLE login_wifi (
  id             INTEGER PRIMARY KEY,
  nomor_hp       TEXT NOT NULL,
  lokasi         TEXT NOT NULL,
  waktu_mulai    TEXT NOT NULL,              -- 'YYYY-MM-DD HH:MM'
  waktu_selesai  TEXT NOT NULL
);

-- Order aplikasi ojek OjekKita (fiktif).
CREATE TABLE order_ojekkita (
  id                INTEGER PRIMARY KEY,
  waktu_pesan       TEXT NOT NULL,           -- 'YYYY-MM-DD HH:MM'
  nomor_hp_pemesan  TEXT NOT NULL,
  titik_jemput      TEXT NOT NULL,
  titik_tujuan      TEXT NOT NULL,
  status            TEXT NOT NULL            -- 'selesai', 'batal'
);

-- Rekaman CCTV publik dan usaha di Wiyatapura yang sudah ditandai petugas.
CREATE TABLE cctv_wiyatapura (
  id            INTEGER PRIMARY KEY,
  waktu         TEXT NOT NULL,               -- 'YYYY-MM-DD HH:MM'
  lokasi        TEXT NOT NULL,
  nik_terlihat  TEXT REFERENCES penduduk(nik) -- NULL bila wajah tidak dikenali
);

-- Transaksi dompet digital DompetRia (fiktif). Pembayaran memakai sidik jari pemilik akun.
CREATE TABLE transaksi_dompetria (
  id        INTEGER PRIMARY KEY,
  waktu     TEXT NOT NULL,                   -- 'YYYY-MM-DD HH:MM'
  nomor_hp  TEXT NOT NULL,                   -- akun DompetRia = nomor HP
  merchant  TEXT NOT NULL,
  lokasi    TEXT NOT NULL,
  jumlah    INTEGER NOT NULL                 -- rupiah
);
