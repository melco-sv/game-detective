-- Season 2 · Bab 4 — Satu Perintah Tanpa WHERE (docs/04-season-2.md §6.4).
-- Bab mode bukti: pemain hanya membaca. Data Dinas Penataan Bangunan (DPB) Kota Wiralaga.

CREATE TABLE penduduk (
  nik TEXT PRIMARY KEY,
  nama TEXT NOT NULL,
  jenis_kelamin TEXT NOT NULL CHECK (jenis_kelamin IN ('L', 'P')),
  tanggal_lahir TEXT NOT NULL,
  pekerjaan TEXT,
  alamat TEXT,
  kelurahan TEXT
);

CREATE TABLE pegawai (
  id INTEGER PRIMARY KEY,
  nik TEXT NOT NULL REFERENCES penduduk (nik),
  nama TEXT NOT NULL,
  jabatan TEXT NOT NULL,
  akun TEXT UNIQUE
);

CREATE TABLE proyek (
  id INTEGER PRIMARY KEY,
  nama TEXT NOT NULL UNIQUE,
  pengembang TEXT NOT NULL,
  kelurahan TEXT NOT NULL,
  jenis TEXT NOT NULL
);

CREATE TABLE jadwal_inspeksi (
  id INTEGER PRIMARY KEY,
  id_proyek INTEGER NOT NULL REFERENCES proyek (id),
  rujukan TEXT NOT NULL,
  tanggal_rencana TEXT NOT NULL,
  id_inspektur INTEGER NOT NULL REFERENCES pegawai (id),
  status TEXT NOT NULL CHECK (status IN ('dijadwalkan', 'selesai', 'ditunda')),
  hasil TEXT,
  lokasi_berkas TEXT
);

CREATE TABLE log_perubahan (
  id INTEGER PRIMARY KEY,
  waktu TEXT NOT NULL,
  akun_db TEXT NOT NULL,
  terminal TEXT NOT NULL,
  tabel TEXT NOT NULL,
  id_baris INTEGER NOT NULL,
  kolom TEXT NOT NULL,
  nilai_lama TEXT,
  nilai_baru TEXT
);

CREATE TABLE akses_ruang (
  id INTEGER PRIMARY KEY,
  waktu TEXT NOT NULL,
  id_pegawai INTEGER NOT NULL REFERENCES pegawai (id),
  pintu TEXT NOT NULL,
  arah TEXT NOT NULL CHECK (arah IN ('masuk', 'keluar'))
);
