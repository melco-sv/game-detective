-- Bab 11 — Titipan untuk Para Saksi
-- Latar: Kota Wiralaga (fiktif). Penyidikan Senin 14 September 2026, Pengadilan Negeri Wiralaga.
-- Semua data FIKTIF (nama, NIK, NIP, nomor HP, nomor perkara). NIK berawalan 99.
-- Data seed dihasilkan oleh scripts/seed/ch11.ts. Semua waktu WIB.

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

CREATE TABLE bts (
  id         TEXT PRIMARY KEY,                 -- 'BTS-101'
  nama       TEXT NOT NULL,
  kelurahan  TEXT NOT NULL
);

CREATE TABLE loker (
  id           TEXT PRIMARY KEY,               -- 'LK-01'
  nama_lokasi  TEXT NOT NULL,
  kelurahan    TEXT NOT NULL,
  bts_id       TEXT NOT NULL REFERENCES bts(id) -- BTS terdekat
);

CREATE TABLE pegawai_pengadilan (
  nip            TEXT PRIMARY KEY,             -- 18 digit
  nik            TEXT NOT NULL REFERENCES penduduk(nik),
  jabatan        TEXT NOT NULL,
  mulai_tugas    TEXT NOT NULL,                -- 'YYYY-MM-DD'
  selesai_tugas  TEXT,                         -- NULL bila masih bertugas
  keterangan     TEXT                          -- alasan berhenti
);

CREATE TABLE perkara (
  id              INTEGER PRIMARY KEY,
  nomor           TEXT NOT NULL UNIQUE,        -- mis. '88/Pid.Sus/2026/PN Wrl'
  jenis_perkara   TEXT NOT NULL,
  nik_terdakwa    TEXT NOT NULL REFERENCES penduduk(nik),
  tanggal_daftar  TEXT NOT NULL,
  sidang_pertama  TEXT NOT NULL
);

CREATE TABLE saksi_perkara (
  perkara_id  INTEGER NOT NULL REFERENCES perkara(id),
  nik         TEXT NOT NULL REFERENCES penduduk(nik),
  jenis       TEXT NOT NULL,                   -- 'saksi fakta', 'saksi korban', 'saksi ahli'
  PRIMARY KEY (perkara_id, nik)
);

CREATE TABLE tim_perkara (
  perkara_id  INTEGER NOT NULL REFERENCES perkara(id),
  nip         TEXT NOT NULL REFERENCES pegawai_pengadilan(nip),
  peran       TEXT NOT NULL,                   -- 'Hakim Ketua', 'Hakim Anggota', 'Panitera Pengganti', 'Juru Sita'
  PRIMARY KEY (perkara_id, nip)
);

CREATE TABLE akses_berkas (
  id          INTEGER PRIMARY KEY,
  waktu       TEXT NOT NULL,                   -- 'YYYY-MM-DD HH:MM:SS'
  nip         TEXT NOT NULL REFERENCES pegawai_pengadilan(nip),
  perkara_id  INTEGER NOT NULL REFERENCES perkara(id),
  dokumen     TEXT NOT NULL
);

CREATE TABLE kartu_sim (
  nomor_hp            TEXT PRIMARY KEY,
  nik                 TEXT NOT NULL REFERENCES penduduk(nik),  -- NIK yang dipakai saat registrasi
  operator            TEXT NOT NULL,
  jenis               TEXT NOT NULL,           -- 'prabayar', 'pascabayar'
  tanggal_registrasi  TEXT NOT NULL
);

CREATE TABLE akun_titipin (
  id              TEXT PRIMARY KEY,            -- 'TP-12345'
  nomor_hp        TEXT NOT NULL,
  nama_tampilan   TEXT NOT NULL,
  jenis           TEXT NOT NULL,               -- 'pribadi', 'kurir'
  tanggal_daftar  TEXT NOT NULL
);

CREATE TABLE titipan (
  id             INTEGER PRIMARY KEY,
  loker_id       TEXT NOT NULL REFERENCES loker(id),
  kompartemen    INTEGER NOT NULL,
  ukuran         TEXT NOT NULL,                -- 'S', 'M', 'L'
  akun_pengirim  TEXT NOT NULL REFERENCES akun_titipin(id),
  hp_penerima    TEXT NOT NULL,                -- kode ambil dikirim lewat SMS ke nomor ini
  waktu_titip    TEXT NOT NULL,
  waktu_ambil    TEXT                          -- NULL bila belum diambil
);

CREATE TABLE sinyal (
  id        INTEGER PRIMARY KEY,
  nomor_hp  TEXT NOT NULL,
  waktu     TEXT NOT NULL,                     -- 'YYYY-MM-DD HH:MM:SS'
  bts_id    TEXT NOT NULL REFERENCES bts(id)
);

CREATE INDEX idx_penduduk_hp ON penduduk(nomor_hp);
CREATE INDEX idx_akses_nip_waktu ON akses_berkas(nip, waktu);
CREATE INDEX idx_kartu_sim_nik ON kartu_sim(nik);
CREATE INDEX idx_titipan_pengirim ON titipan(akun_pengirim);
CREATE INDEX idx_titipan_penerima ON titipan(hp_penerima);
CREATE INDEX idx_sinyal_bts_waktu ON sinyal(bts_id, waktu);
