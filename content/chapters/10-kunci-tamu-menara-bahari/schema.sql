-- Bab 10 — Kunci Tamu di Menara Bahari
-- Latar: Kota Wiralaga (fiktif). Penyidikan Senin 24 Agustus 2026, Apartemen Menara Bahari, Tanjung Baruna.
-- Semua data FIKTIF (nama, NIK, merek, model, nomor seri, lapak). NIK berawalan 99.
-- Data seed dihasilkan oleh scripts/seed/ch10.ts. Semua waktu WIB.
-- Beberapa kolom menyimpan teks JSON (payload, info, izin, barang, spesifikasi): baca dengan
-- json_extract(kolom, '$.kunci'), kolom ->> '$.kunci', atau json_each(kolom).

CREATE TABLE laporan_kejadian (
  id               INTEGER PRIMARY KEY,
  tanggal_lapor    TEXT NOT NULL,              -- 'YYYY-MM-DD'
  unit             TEXT NOT NULL REFERENCES unit_apartemen(kode),
  nik_pelapor      TEXT NOT NULL REFERENCES penduduk(nik),
  jenis            TEXT NOT NULL,
  periode_mulai    TEXT,                       -- 'YYYY-MM-DD HH:MM:SS': sejak kapan unit ditinggal
  periode_selesai  TEXT,                       -- 'YYYY-MM-DD HH:MM:SS': kapan pemilik kembali
  keterangan       TEXT NOT NULL,
  barang           TEXT                        -- JSON array: [{"nama":..,"merek":..,"seri":..}]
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
  nomor_hp       TEXT
);

CREATE TABLE unit_apartemen (
  kode         TEXT PRIMARY KEY,               -- 'LL-NN': lantai-nomor, mis. '06-04'
  lantai       INTEGER NOT NULL,
  nomor        INTEGER NOT NULL,
  tipe         TEXT NOT NULL,
  nik_pemilik  TEXT NOT NULL REFERENCES penduduk(nik),
  alarm        INTEGER NOT NULL                -- 1 bila unit memasang alarm pintu
);

CREATE TABLE penghuni (
  nik     TEXT NOT NULL REFERENCES penduduk(nik),
  unit    TEXT NOT NULL REFERENCES unit_apartemen(kode),
  status  TEXT NOT NULL,                       -- 'pemilik', 'keluarga', 'penyewa'
  PRIMARY KEY (nik, unit)
);

CREATE TABLE kartu_akses (
  id              TEXT PRIMARY KEY,            -- 'KA-0101'
  nik             TEXT NOT NULL REFERENCES penduduk(nik),
  unit            TEXT REFERENCES unit_apartemen(kode),  -- NULL untuk staf gedung
  jenis           TEXT NOT NULL,
  tanggal_terbit  TEXT NOT NULL
);

CREATE TABLE akun_aplikasi (
  id             TEXT PRIMARY KEY,             -- 'P-0101' penghuni, 'ADM-01' pengelola, 'TK-01' teknisi
  nik            TEXT NOT NULL REFERENCES penduduk(nik),
  unit           TEXT REFERENCES unit_apartemen(kode),
  peran          TEXT NOT NULL,
  tanggal_daftar TEXT NOT NULL
);

CREATE TABLE sesi_login (
  id            INTEGER PRIMARY KEY,
  akun_id       TEXT NOT NULL REFERENCES akun_aplikasi(id),
  waktu         TEXT NOT NULL,                 -- 'YYYY-MM-DD HH:MM:SS'
  perangkat_id  TEXT NOT NULL,
  info          TEXT NOT NULL                  -- JSON: {"os":..,"model":..,"versi_app":..,"ip":..}
);

CREATE TABLE kunci_tamu (
  -- Sengaja TANPA tipe: kolom bertipe TEXT memaksa afinitas teks pada payload ->> '$.kode'
  -- saat dibandingkan, sehingga indeks ekspresi log_kunci tidak terpakai di subquery berkorelasi.
  kode            PRIMARY KEY,                 -- 'KT-12345'
  unit            TEXT NOT NULL REFERENCES unit_apartemen(kode),
  dibuat_oleh     TEXT NOT NULL REFERENCES akun_aplikasi(id),
  dibuat_pada     TEXT NOT NULL,
  berlaku_mulai   TEXT NOT NULL,
  berlaku_sampai  TEXT NOT NULL,
  izin            TEXT NOT NULL                -- JSON array, mis. ["buka","akses_lift"]
);

CREATE TABLE log_kunci (
  id       INTEGER PRIMARY KEY,
  waktu    TEXT NOT NULL,
  unit     TEXT NOT NULL REFERENCES unit_apartemen(kode),
  payload  TEXT NOT NULL                       -- JSON dari kunci pintar, mis. {"aksi":"buka","metode":"pin","baterai":81}
);

CREATE TABLE log_lift (
  id             INTEGER PRIMARY KEY,
  waktu          TEXT NOT NULL,
  kartu_id       TEXT NOT NULL,                -- kartu akses ('KA-...') atau kunci tamu ber-izin lift ('KT-...')
  lantai_asal    INTEGER NOT NULL,
  lantai_tujuan  INTEGER NOT NULL
);

CREATE TABLE lapak_daring (
  id          TEXT PRIMARY KEY,                -- 'LP-0001'
  nama_lapak  TEXT NOT NULL,
  nomor_hp    TEXT NOT NULL,
  kota        TEXT NOT NULL
);

CREATE TABLE iklan (
  id            INTEGER PRIMARY KEY,
  lapak_id      TEXT NOT NULL REFERENCES lapak_daring(id),
  waktu_tayang  TEXT NOT NULL,
  judul         TEXT NOT NULL,
  harga         INTEGER NOT NULL,              -- rupiah
  spesifikasi   TEXT NOT NULL                  -- JSON: {"kategori":..,"merek":..,"model":..,"seri":..,"kondisi":..}
);

CREATE INDEX idx_log_kunci_unit_waktu ON log_kunci(unit, waktu);
CREATE INDEX idx_log_lift_waktu ON log_lift(waktu);
CREATE INDEX idx_sesi_akun ON sesi_login(akun_id, waktu);
CREATE INDEX idx_sesi_perangkat ON sesi_login(perangkat_id);
-- Indeks ekspresi supaya pencarian kode kunci tamu di payload JSON tetap cepat,
-- baik ditulis json_extract(payload, '$.kode') maupun payload ->> '$.kode'.
CREATE INDEX idx_log_kunci_kode ON log_kunci(json_extract(payload, '$.kode'));
CREATE INDEX idx_log_kunci_kode2 ON log_kunci(payload ->> '$.kode');
