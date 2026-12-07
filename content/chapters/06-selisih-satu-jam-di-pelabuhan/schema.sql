-- Bab 6 — Selisih Satu Jam di Pelabuhan
-- Latar: Kota Wiralaga (fiktif), Distrik Pesisir Baruna, Pelabuhan Baruna. Malam kejadian Selasa 21 Juli 2026.
-- Semua data FIKTIF (nama, NIK, pelabuhan, pulau, kapal, perusahaan). NIK berawalan 99.
-- Data seed dihasilkan oleh scripts/seed/ch06.ts.
-- Catatan zona waktu: semua kolom waktu memakai WIB, KECUALI jadwal_kapal yang mencatat
-- waktu setempat pelabuhan asal (lihat pelabuhan.zona_waktu).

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

-- Keterangan yang diambil penyidik pada 22 Juli 2026.
CREATE TABLE keterangan_saksi (
  id                    INTEGER PRIMARY KEY,
  nik                   TEXT NOT NULL REFERENCES penduduk(nik),
  peran                 TEXT NOT NULL,
  urusan_dengan_korban  TEXT,                -- NULL bila tidak ada
  keterangan            TEXT NOT NULL
);

CREATE TABLE pelabuhan (
  kode        TEXT PRIMARY KEY,              -- 'BRN' = Pelabuhan Baruna
  nama        TEXT NOT NULL,
  pulau       TEXT NOT NULL,
  zona_waktu  TEXT NOT NULL CHECK (zona_waktu IN ('WIB', 'WITA', 'WIT'))  -- WITA = WIB+1, WIT = WIB+2
);

-- Pelayaran antarpulau. KEDUA kolom waktu dicatat dalam waktu setempat pelabuhan ASAL.
CREATE TABLE jadwal_kapal (
  id                INTEGER PRIMARY KEY,
  nama_kapal        TEXT NOT NULL,
  jenis             TEXT NOT NULL,           -- 'Penumpang', 'Roro', 'Kargo'
  pelabuhan_asal    TEXT NOT NULL REFERENCES pelabuhan(kode),
  pelabuhan_tujuan  TEXT NOT NULL REFERENCES pelabuhan(kode),
  waktu_berangkat   TEXT NOT NULL,           -- 'YYYY-MM-DD HH:MM:SS', waktu setempat pelabuhan asal
  waktu_tiba        TEXT NOT NULL            -- 'YYYY-MM-DD HH:MM:SS', waktu setempat pelabuhan asal
);

CREATE TABLE manifes_penumpang (
  id         INTEGER PRIMARY KEY,
  id_jadwal  INTEGER NOT NULL REFERENCES jadwal_kapal(id),
  nik        TEXT NOT NULL REFERENCES penduduk(nik),
  kelas      TEXT NOT NULL                   -- 'Ekonomi', 'Bisnis', 'VIP'
);

-- Kontainer yang dibongkar di Pelabuhan Baruna dan hasil pemeriksaannya.
CREATE TABLE manifes_kargo (
  id               INTEGER PRIMARY KEY,
  id_jadwal        INTEGER NOT NULL REFERENCES jadwal_kapal(id),
  nomor_kontainer  TEXT NOT NULL UNIQUE,
  pengirim         TEXT NOT NULL,
  forwarder        TEXT NOT NULL,
  isi_deklarasi    TEXT NOT NULL,
  berat_kg         INTEGER NOT NULL,
  status_periksa   TEXT NOT NULL,            -- 'lolos', 'ditahan', 'menunggu'
  nik_pemeriksa    TEXT REFERENCES penduduk(nik),  -- NULL bila belum diperiksa
  waktu_periksa    TEXT,                     -- WIB; NULL bila belum diperiksa
  waktu_keluar     TEXT                      -- WIB; kontainer keluar gerbang pelabuhan. NULL = masih di pelabuhan
);

-- Absensi petugas pelabuhan. Shift: P = 07.00-15.00, S = 15.00-23.00, M = 23.00-07.00.
CREATE TABLE shift_petugas (
  id            INTEGER PRIMARY KEY,
  nik           TEXT NOT NULL REFERENCES penduduk(nik),
  jabatan       TEXT NOT NULL,
  lokasi_tugas  TEXT NOT NULL,
  tanggal       TEXT NOT NULL,               -- 'YYYY-MM-DD', tanggal mulai shift
  kode_shift    TEXT NOT NULL CHECK (kode_shift IN ('P', 'S', 'M')),
  jam_masuk     TEXT NOT NULL,               -- 'YYYY-MM-DD HH:MM:SS' (WIB)
  jam_keluar    TEXT                         -- NULL bila petugas lupa absen pulang
);

-- Setiap tap kartu akses di pintu gudang (WIB).
CREATE TABLE akses_gudang (
  id               INTEGER PRIMARY KEY,
  waktu            TEXT NOT NULL,            -- 'YYYY-MM-DD HH:MM:SS' (WIB)
  nik              TEXT NOT NULL REFERENCES penduduk(nik),  -- pemilik kartu
  gudang           TEXT NOT NULL,
  aksi             TEXT NOT NULL CHECK (aksi IN ('masuk', 'keluar', 'buka segel')),
  nomor_kontainer  TEXT                      -- hanya terisi untuk 'buka segel'
);

-- Rekaman CCTV Pelabuhan Baruna yang sudah ditandai petugas (WIB).
CREATE TABLE cctv_pelabuhan (
  id             INTEGER PRIMARY KEY,
  waktu          TEXT NOT NULL,              -- 'YYYY-MM-DD HH:MM:SS' (WIB)
  lokasi_kamera  TEXT NOT NULL,
  nik_terlihat   TEXT REFERENCES penduduk(nik)  -- NULL bila wajah tidak dikenali
);
