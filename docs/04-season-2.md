# 04 — Rancangan Season 2: "Data yang Dipalsukan"

> **Status:** rancangan v1 · 9 Desember 2026. Konsep disetujui user: Season 2 memakai **mode tulis** (rencana utama), bukan alternatif "Detektif Senior" yang baca-saja, dan hosting harus tetap gratis.
> **Dibangun:** Bab 1 sebagai percontohan (bagian 6). Bab 2–8 masih kerangka dan akan dirinci satu per satu.
> Keputusan yang mengikat dicatat di [`00-keputusan.md`](00-keputusan.md) bagian E. Bila dokumen ini bertentangan dengannya, `00-keputusan.md` yang berlaku.

---

## 1. Ringkasan

Season 1 mengajari pemain **membaca** data: 12 bab, 110 langkah, dan ke-26 konsep SELECT yang dikenali engine (dari `SELECT` sampai window function, recursive CTE, dan JSON). Engine-nya sengaja baca-saja. Karena itu Season 2 tidak bisa sekadar "SELECT lagi, tapi lebih susah". Yang belum pernah disentuh adalah separuh SQL lainnya: **mengubah dan membangun data**.

Di Season 2, datanya sendiri yang berbohong. Seseorang yang dijuluki **Tukang Hapus** menjual jasa menghapus dan mengubah catatan di sistem kota. DID mendapat akses tulis lewat perintah pengadilan, dan pemain menjadi orang yang memegang "pena"-nya: memulihkan catatan korban, lalu menjebak pelakunya.

| | Season 1 · Jaringan Sekar Arum | Season 2 · Data yang Dipalsukan |
|---|---|---|
| Peran | Penyidik baru yang membaca jejak | Penyidik forensik yang memulihkan data dan menjebak pelaku |
| Data | Saksi yang jujur | Bisa jadi sudah dipalsukan |
| SQL | Membaca: SELECT dari dasar sampai mahir | Menulis: INSERT, UPDATE, DELETE, transaksi, CREATE TABLE/VIEW/INDEX, constraint, trigger |
| Bentuk tugas | "Tampilkan kolom X dari sheet Y" | "Kembalikan aduan yang hilang", dinilai dari isi database |
| Risiko | Query salah tidak berdampak | Perintah salah mengubah data, dan perubahannya tersimpan |
| Akhir bab | Nama tersangka | Nama tersangka **dan** data korban sudah pulih |
| Suasana | Papan kasus, benang merah, amber | Ruang arsip dan server, toska dingin |

## 2. Rumus pembeda season

Season terasa baru bila empat hal ini berganti, sementara dunianya tetap:

1. **Peran pemain** (kata kerjanya): membaca → memperbaiki dan menjebak.
2. **Materi SQL**: DQL → DML, DDL, dan TCL.
3. **Aturan dan risiko**: perintah pemain punya akibat yang tersimpan.
4. **Musuh besar dan tema**: jaringan pencuci uang → orang dalam yang memalsukan data.

**Yang tetap sama:** Kota Wiralaga, DID, Bu Laras dan Gilang, petunjuk 4 level, Asisten Otomatis, Buku Saku, Buku Catatan, sheet buatan, skor 1.000 per bab, laporan berupa nama, dan semuanya gratis. Rumus yang sama bisa dipakai untuk Season 3.

## 3. Cerita besar

**Pembuka.** Season 1 ditutup dengan Anjani Rukmasari bicara empat jam. Salah satu julukan yang ia sebut berulang kali: *Tukang Hapus*. "Kalau ada catatan yang merepotkan, kami kirim nomornya. Besoknya catatan itu tidak pernah ada." Tidak ada yang tahu siapa dia, kecuali bahwa ia bekerja dengan data kota. Pengadilan memberi DID **akses tulis** ke beberapa sistem kota untuk memulihkan catatan yang dihapus, dengan syarat setiap perubahan tercatat dan diawasi Pusat Data Kota Wiralaga (PDKW).

**Struktur.** Tiap bab adalah kasus sendiri dengan pelaku sendiri: seseorang yang membayar atau memakai jasa Tukang Hapus. Epilog tiap bab membuka satu kepingan tentang Tukang Hapus (julukan → akun layanan → jam kerja → terminal → orang). Bab 8 menutup musim dengan jebakan.

**Tokoh tetap:**
- **Bu Laras Wibisono**, Kepala Unit DID.
- **Gilang**, Analis Data; menulis petunjuk di panel Bantuan.
- **Nadia Pramesti** (baru), Kepala Seksi Integritas Data PDKW. Ia yang memberi dan mengawasi akses tulis DID. Sikapnya membantu, tapi semua jejak Tukang Hapus lewat sistem yang ia jaga.

**Usulan awal identitas Tukang Hapus** (bisa diubah sebelum Bab 5 ditulis): **Bramantyo Setiaji**, administrator basis data senior PDKW yang menyusun jadwal pemeliharaan malam, saat pencatatan audit dimatikan. Di Bab 8 jebakan pemain menangkap akun Nadia, tapi jejak terminalnya menunjuk Bramantyo. Gema dari Bab 1: akun bukan orang.

**Nada dan batas.** Aturan B6 tetap berlaku. Bab 1–4 tanpa kekerasan. Kekerasan di luar layar baru boleh mulai Bab 5 dan harus berlabel "Tema Dewasa".

## 4. Mekanik baru

### 4.1 Mode tulis

- Tiap bab Season 2 menyatakan perintah tulis yang diizinkan (`sandbox.allow`). Izinnya bertambah per bab: Bab 1 hanya `INSERT`; Bab 2 menambah `UPDATE`, `DELETE`, dan transaksi; dan seterusnya.
- Database bab adalah salinan di browser pemain. Perubahan tersimpan otomatis di perangkat pemain (IndexedDB) dan tetap ada setelah halaman dimuat ulang.
- **Kembalikan ke awal langkah:** database kembali ke kondisi tepat setelah langkah sebelumnya selesai. Di Bab 1 gratis. Usulan mulai Bab 2: memulihkan dari cadangan memotong 10% poin langkah, sementara `BEGIN … ROLLBACK` tetap gratis. Inilah pelajaran utamanya: pakai transaksi.
- Season 1 tidak berubah: tetap baca-saja.

### 4.2 Penilaian langkah tulis

Langkah tulis dinilai dari **isi database**, bukan dari hasil query. Setelah perintah tulis berhasil, game menjalankan *query pemeriksa* tersembunyi lalu membandingkan sidiknya dengan sidik kondisi yang benar. Query pemeriksa mencakup seluruh isi tabel yang relevan, jadi baris berlebih atau salah ketik ikut terdeteksi. Langkah baca di bab yang sama tetap dinilai seperti Season 1, terhadap kondisi data saat itu.

Menjalankan SELECT di tengah langkah tulis tidak dihitung salah: hasilnya tampil, lalu Asisten mengingatkan bahwa langkah ini selesai setelah perubahan yang benar tersimpan.

### 4.3 Kasus ditutup setelah korban dipulihkan

Laporan tetap berupa nama (A4). Bedanya, bab Season 2 bisa mewajibkan langkah pemulihan selesai dulu (`report.requireSteps`). Laporan yang diajukan sebelum itu ditolak dengan pesan ramah, tanpa dihitung salah tuduh.

### 4.4 Jebakan (Bab 8)

Pemain menulis `TRIGGER` dan tabel audit, lalu game "memutar malam": skrip si Tukang Hapus dijalankan di database pemain. Jebakan berhasil bila tabel audit pemain menangkap jejaknya. Rinciannya ditulis saat Bab 8 dirancang.

## 5. Rangka 8 bab

| Bab | Judul | Materi SQL | Kasus | Kepingan Tukang Hapus |
|---|---|---|---|---|
| 1 | Berkas yang Tak Pernah Tercatat | `INSERT … VALUES`, banyak baris, `INSERT … SELECT`, constraint dasar | Aduan warga soal rumah retak tidak pernah masuk sistem; operator memakai akun rekan yang sedang cuti | Pelaku menyebut julukan "Tukang Hapus" |
| 2 | Satu Perintah Tanpa WHERE | `UPDATE`, `DELETE`, `BEGIN`/`COMMIT`/`ROLLBACK` | Semua jadwal inspeksi satu proyek tiba-tiba "selesai" setelah satu UPDATE massal yang disebut salah ketik | Akun layanan `svc_arsip` muncul |
| 3 | Sertifikat yang Berganti Nama | Bandingkan cadangan dengan data aktif (`EXCEPT`, JOIN beda nilai), pulihkan dengan `UPDATE … FROM` | Pemilik bidang tanah berganti tanpa akta; cadangan bulanan menyimpan pemilik lama | Semua perubahan terjadi pukul 02.00–03.00 |
| 4 | Satu Wajah, Tujuh Beasiswa | Pembersihan data: `TRIM`/`LOWER`/`REPLACE` di `UPDATE`, hapus duplikat dengan `ROW_NUMBER`, `UPSERT` | Daftar penerima beasiswa berisi orang yang sama dengan ejaan berbeda; dananya cair ke satu rekening | Rekening penampung terhubung ke kontraktor Bab 1 |
| 5 | Tabel yang Menolak Berbohong | `CREATE TABLE`, `PRIMARY KEY`, `UNIQUE`, `CHECK`, `FOREIGN KEY` | Hasil uji laboratorium air minum dipalsukan; tabel rancangan pemain menolak data mustahil, dan baris yang ditolak membuka kedok pemalsu | Pemalsu menerima templat dari "orang PDKW" |
| 6 | Sejuta Baris Sebelum Subuh | `CREATE INDEX`, `EXPLAIN QUERY PLAN`, `CREATE VIEW` | Log akses jaringan PDKW berukuran sangat besar; tanpa index query terlalu lambat | Terminal fisik yang dipakai |
| 7 | Isi Tabel pada Hari Selasa | Menyusun ulang isi tabel di masa lalu dari log perubahan (window, recursive CTE) | Membuktikan siapa mengubah apa, dan kapan | Pola kerja yang menunjuk satu orang |
| 8 | Jebakan untuk Tukang Hapus | `CREATE TRIGGER`, tabel audit, data umpan | Finale: menjebak Tukang Hapus saat beraksi | Identitas terungkap |

Season 1 juga awalnya dirancang 8 bab sebelum menjadi 12. Jumlah ini bisa bertambah bila datanya memang menuntut.

**Catatan Bab 6.** Sejuta baris bisa membuat berkas database mendekati batas 25 MiB per berkas di Cloudflare Pages. Tabel besarnya dibangkitkan di browser dari resep data yang tetap (seed), sehingga yang diunduh tetap kecil.

## 6. Bab 1 (percontohan): Berkas yang Tak Pernah Tercatat

**Sinopsis.** Warga Perumahan Griya Tirtamaya sudah berkali-kali mengadu soal dinding rumah yang retak sejak tiang pancang proyek Tirtamaya Residence dipasang. Mereka memegang tanda terima, tapi di sistem Layanan Aduan Kota aduan mereka tidak pernah ada, jadi inspeksi tidak pernah dijadwalkan. DID memotret buku register kertas di tiap loket Graha Layanan Wiralaga.

**Latar:** Graha Layanan Wiralaga, Distrik Tirtamaya, 5 Oktober 2026.

**Sheet:**

| Tabel | Isi |
|---|---|
| `buku_akses` | Catatan akses resmi ke sistem aduan (wajib diisi DID sesuai perintah pengadilan) |
| `aduan` | Sistem Layanan Aduan Kota: tabel yang dipulihkan pemain. Punya `PRIMARY KEY`, `NOT NULL`, `CHECK`, dan `FOREIGN KEY` |
| `register_loket` | Salinan buku register kertas di tiap loket |
| `pegawai` | Pegawai Graha Layanan dan akun sistemnya |
| `log_sesi` | Login akun di terminal loket |
| `absensi` | Kehadiran harian pegawai (hadir, cuti, sakit, dinas) |
| `akses_ruang` | Tap kartu akses di pintu-pintu Graha Layanan |
| `penduduk` | Data penduduk (pelapor dan pegawai) |

**Langkah:**

| # | Judul | Jenis | Konsep |
|---|---|---|---|
| 1 | Tanda tangan di buku akses | Tulis | `INSERT … VALUES` satu baris |
| 2 | Tanda terima tanpa jejak | Baca | anti-join (`NOT EXISTS` / `LEFT JOIN … IS NULL` / `EXCEPT`) |
| 3 | Halaman yang sobek | Tulis | `INSERT` satu baris lengkap; `CHECK` dan `NOT NULL` |
| 4 | Tujuh aduan, sekali jalan | Tulis | `INSERT … SELECT` dengan transformasi kolom (wajib) |
| 5 | Akun yang sedang login | Baca | JOIN rentang waktu ke `log_sesi` |
| 6 | Pemilik akun tidak di kantor | Baca | JOIN ke `absensi` |
| 7 | Kartu yang masuk sebelum login | Baca | JOIN rentang waktu, `GROUP BY` + `HAVING` |

**Pelaku:** Bastian Kurniawan, staf arsip yang memakai akun operator Wulan Pertiwi selama Wulan cuti. Ia menerima aduan warga Griya Tirtamaya di Loket 3, memberi tanda terima, lalu tidak pernah mengetiknya ke sistem.
**Pengecoh:** Wulan Pertiwi (pemilik akun, sedang cuti), Darmaji Sutopo (koordinator loket, kartunya muncul sebelum dua dari empat login), Yanto Sugiharto (petugas kebersihan) dan Teguh Santoso (staf TI), masing-masing muncul sebelum satu login. Nama Bramantyo Setiaji (PDKW) muncul di `buku_akses` sebagai pemeliharaan basis data malam hari: benang musim, bukan pelaku bab ini.
**Modus:** Bastian dibayar Johan Siswanto, manajer proyek Tirtamaya Residence. Ia menelepon warga yang hendak mengadu dan menawarkan "jadwal khusus aduan bangunan" di Loket 3 selama Wulan cuti, membuka loket dengan kata sandi Wulan yang tertempel di bawah laci, memberi tanda terima asli, lalu tidak pernah mengetiknya.
**Syarat menutup kasus:** langkah 3 dan 4 selesai, artinya aduan warga sudah kembali ke sistem.
**Kepingan musim:** Bastian mengaku hanya disuruh "tidak mengetik". Aduan yang terlanjur masuk sistem "urusan orang Pusat Data. Mereka menyebutnya Tukang Hapus." Gilang lalu menemukan jadwal inspeksi yang merujuk nomor aduan yang sudah tidak ada di sistem, pembuka Bab 2.

## 7. Rancangan teknis

### 7.1 Format konten

```yaml
season: 2                 # default 1
order: 1                  # nomor bab DI DALAM season
sandbox:
  allow: [insert]         # perintah tulis yang diizinkan di bab ini
report:
  requireSteps: [aduan-bu-sumarni, pulihkan-aduan]
  requireStepsMessage: "…"
steps:
  - id: pulihkan-aduan
    validator:
      type: all
      of:
        - type: tableState
          check: SELECT … FROM aduan      # query pemeriksa, disamarkan di manifest
          solution: INSERT INTO aduan … # dijalankan saat build untuk kondisi yang benar
        - type: queryUses
          require: [insert-select]
          severity: block
          message: "…"
```

- Folder: Season 1 tetap `NN-slug` dengan id `chNN-slug`. Season 2 ke atas memakai `sS-NN-slug` dengan id `sS-chNN-slug`.
- Metadata season (judul, tagline, mode) ada di `content/seasons.yaml` dan dibangun menjadi `seasons.json`.
- Konsep baru: `insert` dan `insert-select`. Konsep perintah lain ditambah saat babnya ditulis.

### 7.2 Pipeline build

- Database yang dikirim ke browser selalu kondisi awal.
- Untuk bab ber-`sandbox`, build menyimulasikan jalur kanonik pada salinan database: tiap langkah dikompilasi terhadap kondisi setelah langkah-langkah sebelumnya, lalu solusi langkah tulis diterapkan untuk menghitung sidik kondisi yang benar.
- Uji `tests.yaml` untuk langkah tulis dijalankan pada salinan sekali pakai dari kondisi awal langkah itu.
- Pemeriksaan tambahan: solusi harus benar-benar mengubah hasil pemeriksa; query Petunjuk 4 harus menghasilkan kondisi yang sama dengan solusi (dipakai untuk membangun ulang kondisi bila simpanan pemain hilang); semua perintah tulis harus lolos guard bab itu; `requireSteps` harus merujuk langkah yang ada.

### 7.3 Engine (Worker)

- Bab ber-`sandbox` dimuat tanpa flag `READONLY` (memakai `RESIZEABLE`) dan dengan `PRAGMA foreign_keys = ON`, sama seperti `node:sqlite` saat build.
- Authorizer hanya membuka aksi yang diizinkan bab itu (mis. `SQLITE_INSERT`), tetap menolak tabel `sqlite_*`, PRAGMA, ATTACH, dan DDL yang belum diizinkan. `SQLITE_DBCONFIG_DEFENSIVE` tetap aktif.
- Guard di main thread memakai daftar izin yang sama, dengan pesan yang menyebut apa saja yang boleh di bab itu.
- Hasil perintah tulis membawa jumlah baris yang berubah, tabel yang ditulisi, dan status transaksi.
- API baru: ekspor byte database (untuk disimpan) dan muat byte (untuk kembali ke awal langkah). Bila Worker dimulai ulang oleh watchdog, ia dimuat dari simpanan terakhir, bukan dari kondisi awal.

### 7.4 Penyimpanan

Tabel Dexie baru `sandboxes` (versi 3) per bab: byte database terkini, byte titik awal langkah (checkpoint), daftar langkah tulis yang sudah selesai, dan sha256 database awal. Saat bab dibuka, simpanan dipakai bila cocok dengan progres. Bila tidak cocok atau hilang, kondisi dibangun ulang dari database awal dengan menjalankan query Petunjuk 4 dari langkah-langkah tulis yang sudah selesai. "Ulangi Bab" menghapus simpanan ini.

### 7.5 Antarmuka

- Papan Kasus dikelompokkan per season, dengan judul dan tagline masing-masing. Season 2 memakai aksen toska.
- Bab 1 Season 2 baru terbuka setelah **semua** bab Season 1 ditutup (laporan benar). Bab S2 yang sudah pernah dimainkan tetap terbuka.
- Label bab menyebut season bila bukan Season 1 (mis. "S2 · Bab 01", nomor berkas "S2-01/DID").
- Ruang Investigasi bab ber-`sandbox` menampilkan badge "Mode tulis", tombol "Kembalikan ke awal langkah", dan banner hasil perintah tulis (mis. "7 baris ditambahkan ke aduan").
- Buku Saku mendapat topik baru "Menulis Data".
- Asisten Otomatis menerjemahkan error constraint (`UNIQUE`, `NOT NULL`, `CHECK`, `FOREIGN KEY`, jumlah nilai tidak cocok).

### 7.6 Hosting

Tetap situs statis di Cloudflare Pages tanpa server, database online, maupun Pages Functions. Batas paket gratis yang relevan (dokumentasi Cloudflare, diperbarui 28 November dan 3 Desember 2026): permintaan berkas statis tidak dibatasi, maksimal 25 MiB per berkas, 20.000 berkas per situs, dan 500 build per bulan.

## 8. Rencana kerja

1. **Bab 1 percontohan** (dokumen ini): mode tulis `INSERT`, penilaian kondisi, penyimpanan, Papan Kasus per season.
2. Uji main Bab 1, kumpulkan masukan, lalu rapikan mekaniknya.
3. Bab 2: izin `UPDATE`, `DELETE`, transaksi, dan aturan biaya pemulihan.
4. Bab 3–8 berurutan. Tiap bab baru boleh menambah jenis izin tulis dan konsep baru.

**Pertanyaan terbuka:** biaya "Kembalikan ke awal langkah" mulai Bab 2, jumlah akhir bab Season 2, dan identitas akhir Tukang Hapus.
