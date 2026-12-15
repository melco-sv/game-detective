# 04 — Rancangan Season 2: "Data yang Dipalsukan"

> **Status:** rancangan v1 · 9 Desember 2026. Konsep disetujui user: Season 2 memakai **mode tulis** (rencana utama), bukan alternatif "Detektif Senior" yang baca-saja, dan hosting harus tetap gratis.
> **Dibangun:** Bab 1–8 (bagian 6.1–6.8), semuanya mode bukti. Season 2 lengkap.
> **Perubahan 10 Desember 2026 (keputusan user):** Season 2 tetap 8 bab dengan tingkat **2 pemula (Bab 1–2), 4 menengah (Bab 3–6), 2 mahir (Bab 7–8)**. Empat bab menengah yang sudah dibuat digeser dari Bab 1–4 menjadi Bab 3–6, dan dua bab pemula baru ditulis di depannya.
> **Perubahan 10 Desember 2026 (keputusan user):** Season 2 dimulai sebagai **investigasi bebas** (mode bukti, bagian 4.0): semua foto bukti terbuka sejak awal, pemain menganalisis sendiri, dan kasus ditutup lewat laporan. Mode tulis (4.1–4.3) **ditunda**: kodenya tetap di engine, tapi belum dipakai bab mana pun.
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

**Nada dan batas.** Aturan B6 tetap berlaku. Bab 1–6 tanpa kekerasan. Kekerasan di luar layar baru boleh mulai Bab 7 dan harus berlabel "Tema Dewasa".

## 4. Mekanik baru

### 4.0 Mode bukti: investigasi bebas (berlaku sekarang)

- Bab menulis `mode: bukti`. Bab berisi **satu** langkah "kasus" tanpa validator. Pertanyaannya (objective) adalah pertanyaan kasus, misalnya "Siapa yang …?".
- **Daftar Bukti** menggantikan Daftar Misi. Semua foto (`evidence`, maksimal 8) terbuka sejak awal. Tiap foto punya `caption`, `note` (siapa yang memotret dan di mana, bukan instruksi), dan `alt` untuk pembaca layar. Foto bisa diperbesar dan digeser dengan tombol panah.
- Query pemain **tidak dinilai**: hasil hanya ditampilkan, tanpa "benar" atau "salah", dan tidak menambah hitungan gagal. Hanya SELECT (tanpa `sandbox`).
- **Bantuan** tetap 4 level dengan potongan yang sama. Petunjuk boleh menyorot bagian foto (`focus`: indeks foto dan area dalam persen). Petunjuk 1 gratis dan sebaiknya berupa arah cerita ditambah sorotan foto. Nama tabel baru muncul di Petunjuk 2.
- **Skor:** laporan benar menutup kasus. Poin = 1.000 dikurangi potongan bantuan, lalu dikurangi 10% per salah tuduh.
- Foto dibuat dengan skrip (`scripts/seed/s2chNN-bukti.ts`) yang memeriksa setiap fakta yang tergambar terhadap seed bab. Build menolak SVG tanpa viewBox, SVG berisi skrip atau tautan luar, dan SVG beratribut ganda.

### 4.1 Mode tulis (ditunda)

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

Semua bab memakai mode bukti (hanya SELECT). Kolom "Materi SQL" adalah teknik yang dibutuhkan untuk memecahkan kasusnya.

| Bab | Tingkat | Judul | Materi SQL | Kasus | Kepingan Tukang Hapus |
|---|---|---|---|---|---|
| 1 | Pemula | Kamera Tidak Pernah Lupa | `WHERE`, `LIKE` dengan `_`, `ORDER BY` | Rekaman tilang SUV yang menerobos lampu merah di depan SD hilang dari sistem | Penghapusan dilakukan dari dalam jaringan kota, dengan akun yang sah |
| 2 | Pemula | Meteran yang Berjalan Mundur | `JOIN` sederhana, `GROUP BY`, `COUNT` | Petugas catat meter menulis "taksiran" untuk pelanggan niaga; foto meterannya dihapus dari server | Dua klien, satu nomor telepon "Hapus"; DID meminta perintah pengadilan |
| 3 | Menengah | Berkas yang Tak Pernah Tercatat | anti-join, `EXISTS`, rentang waktu, `HAVING` | Aduan warga soal rumah retak tidak pernah diketik; operator memakai akun rekan yang cuti | Pelaku menyebut julukan "Tukang Hapus" |
| 4 | Menengah | Satu Perintah Tanpa WHERE | JOIN log, irisan himpunan | Semua jadwal inspeksi satu proyek tiba-tiba "selesai" | Akun layanan `svc_arsip` muncul |
| 5 | Menengah | Sertifikat yang Berganti Nama | Bandingkan cadangan dengan data aktif (set-ops, `EXISTS`) | Pemilik bidang tanah berganti tanpa akta | Semua perubahan terjadi pukul 02.00–03.00 |
| 6 | Menengah | Satu Wajah, Tujuh Beasiswa | Pembersihan data (`TRIM`/`REPLACE`), `GROUP BY` + `HAVING` | Tujuh penerima beasiswa dengan ejaan berbeda, satu rekening | Rekening yayasan "dompet bersama"; tarik tunai di ATM Gedung PDKW |
| 7 | Mahir | Isi Tabel pada Hari Selasa | Menyusun ulang isi tabel di masa lalu dari log perubahan (`ROW_NUMBER`/`RANK` OVER, CTE) | Pemenang tender rumah pompa diubah sesudah evaluasi ditutup | Kartu gedung Nadia muncul di setiap malam itu |
| 8 | Mahir | Jebakan untuk Tukang Hapus | CTE tanggal malam, JOIN lintas log (kartu, parkir, kendaraan), `date()`/`time()` | Finale: umpan 7731 dihapus; kartu menunjuk Nadia, mobil menunjuk pelaku | Identitas terungkap: Bramantyo Setiaji |

Ide lama "Tabel yang Menolak Berbohong" (DDL) dan "Sejuta Baris Sebelum Subuh" (index) ditunda bersama mode tulis.

Season 1 juga awalnya dirancang 8 bab sebelum menjadi 12. Jumlah ini bisa bertambah bila datanya memang menuntut.

**Catatan Bab 6.** Sejuta baris bisa membuat berkas database mendekati batas 25 MiB per berkas di Cloudflare Pages. Tabel besarnya dibangkitkan di browser dari resep data yang tetap (seed), sehingga yang diunduh tetap kecil.

## 6.1 Bab 1: Kamera Tidak Pernah Lupa (mode bukti, pemula)

Selasa 29 September 2026. Pembuka season: Nadia Pramesti diperkenalkan dan kotak "Yang baru di Season 2" tampil di briefing bab ini. Jumat 25 September 06:52 sebuah SUV hitam menerobos lampu merah di Simpang Melati saat siswa SD Negeri 3 menyeberang; rekaman ETLE-nya dicetak petugas Dishub, lalu hilang dari sistem. Data: `scripts/seed/s2ch01.ts`; foto: `scripts/seed/s2ch01-bukti.ts`.

| Tabel | Isi |
|---|---|
| `pelanggaran_etle` | Rekaman kamera tilang 20–28 September, nomor berurutan (4471 dihapus) |
| `kendaraan` | Registrasi kendaraan dan NIK pemilik |
| `penduduk` | Data penduduk |

| # | Foto | Yang bisa disimpulkan |
|---|---|---|
| 1 | Cetakan ETLE | Nomor 4471, SUV hitam, plat terbaca `WL 17?8 R?` |
| 2 | Layar SI-ETLE | Nomor 4471 "tidak ditemukan" |
| 3 | Surat kepala sekolah | Kronologi; ada foto satpam |
| 4 | Foto satpam | Stiker "Warga Kembang Arum" (hanya di foto) |

Rantai: `id` 4471 tidak ada → `LIKE 'WL 17_8 R_'` = 6 kendaraan, 2 SUV hitam → rekaman 4472 memotret SUV Benny Halim di Pelabuhan Lama tiga menit kemudian → SUV satunya milik warga Kembang Arum.
**Pelaku:** Ronald Siswoyo. **Pengecoh:** Benny Halim. **Kepingan:** dihapus Sabtu dini hari dengan akun sah dari dalam jaringan kota.

## 6.2 Bab 2: Meteran yang Berjalan Mundur (mode bukti, pemula)

Kamis 1 Oktober 2026. Pada malam yang sama dengan penghapusan tilang, foto meteran PDAM Tirta Wiralaga untuk belasan pelanggan ikut hilang. Data: `scripts/seed/s2ch02.ts`; foto: `scripts/seed/s2ch02-bukti.ts`.

| Tabel | Isi |
|---|---|
| `catat_meter` | Angka meter, pemakaian, kode (N/T/K), dan petugas per bulan, Mei–September |
| `pelanggan` | Pelanggan rumah tangga dan niaga |
| `petugas_catat` | Petugas dan wilayahnya |
| `penduduk` | Data penduduk |

| # | Foto | Yang bisa disimpulkan |
|---|---|---|
| 1 | Meteran RM Dapur Sari Rasa | Meteran terbaca jelas, angka jauh di atas tagihan |
| 2 | Tagihan September | Kode T "tidak terbaca", pemakaian beberapa m³ |
| 3 | Meteran Laundry Kilat Bersih | Pola yang sama |
| 4 | Memo PDAM | Kode T untuk banjir Kali Jernih disetujui (hanya di foto) |

Rantai: catatan P-0312 → kode T sejak Juli oleh PC-04 → `JOIN pelanggan` + `GROUP BY kode_petugas` untuk kode T niaga: PC-04 jauh di atas yang lain → `petugas_catat`.
**Pelaku:** Joko Pramono. **Pengecoh:** Heru Kristanto (kode T terbanyak secara keseluruhan, karena banjir). **Kepingan:** dua klien memakai satu nomor "Hapus"; DID meminta perintah pengadilan (pembuka Bab 3).

## 6.3 Bab 3: Berkas yang Tak Pernah Tercatat (mode bukti)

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

**Daftar Bukti (mode bukti):**

| # | Foto | Yang bisa disimpulkan | Arah query |
|---|---|---|---|
| 1 | Tanda terima Bu Wartini | Aduan diterima Loket 3, 23-09 14.35 | — |
| 2 | Layar Sistem Layanan Aduan Kota | Nomornya tidak ada di sistem; login terminal tercatat | `aduan`, `log_sesi` |
| 3 | Buku register Loket 3 (sobek) | Register mencatat lebih banyak dari sistem | anti-join `register_loket` vs `aduan` |
| 4 | Formulir cuti Wulan Pertiwi | Pemilik akun `wulan.p` cuti 14–25 September | `log_sesi`, `absensi` |
| 5 | Bawah laci Loket 3 dan pintu Area Loket | Sandi bisa dibaca siapa pun; tap kartu tercatat | JOIN rentang waktu ke `akses_ruang`, `GROUP BY` + `HAVING` |

Rantai yang diharapkan: 7 tanda terima di register tidak ada di sistem → semuanya diterima saat `wulan.p` login di Loket 3 → keempat sesi itu jatuh di masa cuti Wulan → hanya satu kartu yang tap di Area Loket sebelum keempat login itu.

**Pelaku:** Bastian Kurniawan, staf arsip yang memakai akun operator Wulan Pertiwi selama Wulan cuti. Ia menerima aduan warga Griya Tirtamaya di Loket 3, memberi tanda terima, lalu tidak pernah mengetiknya ke sistem.
**Pengecoh:** Wulan Pertiwi (pemilik akun, sedang cuti), Darmaji Sutopo (koordinator loket, kartunya muncul sebelum dua dari empat login), Yanto Sugiharto (petugas kebersihan) dan Teguh Santoso (staf TI), masing-masing muncul sebelum satu login. Nama Bramantyo Setiaji (PDKW) muncul di `buku_akses` sebagai pemeliharaan basis data malam hari: benang musim, bukan pelaku bab ini.
**Modus:** Bastian dibayar Johan Siswanto, manajer proyek Tirtamaya Residence. Ia menelepon warga yang hendak mengadu dan menawarkan "jadwal khusus aduan bangunan" di Loket 3 selama Wulan cuti, membuka loket dengan kata sandi Wulan yang tertempel di bawah laci, memberi tanda terima asli, lalu tidak pernah mengetiknya.
**Menutup kasus:** laporan berisi nama Bastian Kurniawan. (Rancangan mode tulis lama memulihkan aduan dengan `INSERT` dulu. Itu ditunda bersama mode tulis.)
**Kepingan musim:** Bastian mengaku hanya disuruh "tidak mengetik". Aduan yang terlanjur masuk sistem "urusan orang Pusat Data. Mereka menyebutnya Tukang Hapus." Gilang lalu menemukan jadwal inspeksi yang merujuk nomor aduan yang sudah tidak ada di sistem, pembuka Bab 4.

## 6.4 Bab 4: Satu Perintah Tanpa WHERE (mode bukti)

Rabu 14 Oktober 2026. Inspeksi atas aduan Griya Tirtamaya baru dijadwalkan, tapi semalam sebelum hari pertama semua jadwal inspeksi Tirtamaya Residence berubah menjadi "selesai, Layak". Kepala Bidang menyebutnya salah ketik operator: satu UPDATE tanpa WHERE. Data: `scripts/seed/s2ch04.ts`; foto: `scripts/seed/s2ch04-bukti.ts` (keduanya memeriksa rantai bukti dan berhenti bila tidak cocok).

| Tabel | Isi |
|---|---|
| `jadwal_inspeksi` | Jadwal inspeksi Dinas Penataan Bangunan, isinya pagi 14 Oktober |
| `log_perubahan` | Setiap nilai yang berubah di `jadwal_inspeksi`: waktu, akun, terminal, kolom, nilai lama/baru |
| `proyek` | 24 proyek bangunan |
| `pegawai` | Pegawai dinas dan akun basis data pribadinya |
| `akses_ruang` | Tap kartu, dengan `arah` 'masuk'/'keluar' |
| `penduduk` | Data penduduk |

| # | Foto | Yang bisa disimpulkan (hanya ada di foto) | Arah query |
|---|---|---|---|
| 1 | Layar HP inspektur Fikri | Jadwal mulai 14 Oktober sudah "selesai" padahal belum dikerjakan | `jadwal_inspeksi` |
| 2 | Surat Kepala Bidang | Klaim: UPDATE tanpa WHERE mengubah SEMUA jadwal | `log_perubahan` malam itu, JOIN `proyek` |
| 3 | Inventaris terminal | DPB-ARSIP-02 ada di Ruang Arsip Lt. 2 | — |
| 4 | Berita acara sandi `svc_arsip` | Pemegang sandi: Agus Salim, Yudha Prakoso, Mirna Lestari, Rendi Saputra | — |
| 5 | Pintu Ruang Arsip Lt. 2 | Pintu mencatat masuk DAN keluar | subquery tap keluar pertama sesudah tap masuk |

Rantai yang diharapkan: perubahan 12 Oktober 19.42 hanya menyentuh 11 jadwal Tirtamaya (klaim "tanpa WHERE" bohong) → akun `svc_arsip` dari DPB-ARSIP-02 → pukul 19.42 yang masih di Ruang Arsip Lt. 2 hanya Yudha Prakoso dan satpam Sukardi Wiyono → hanya Yudha pemegang sandi.

**Pelaku:** Yudha Prakoso, Kepala Seksi Pengawasan, atas permintaan Hendrawan Kusuma (direktur PT Graha Tirta Lestari). Ia sendiri yang melaporkan "salah ketik operator" kepada Kepala Bidang.
**Pengecoh:** Rendi Saputra (operator yang disalahkan; perubahan terakhirnya 16.31 dari terminalnya sendiri), Mirna Lestari (pemegang sandi, keluar Ruang Arsip 19.18), Agus Salim (pemegang sandi, tidak di gedung), Sukardi Wiyono (satpam di dalam ruangan, tanpa sandi), Sumarni Rahayu, Fikri Ramadhan.
**Kepingan musim:** akun `svc_arsip` dibuat PDKW pada Juli untuk tujuh dinas dengan nama yang sama, termasuk Kantor Pertanahan (pembuka Bab 5). Log tidak sempat "dirapikan" karena Nadia membekukan pemeliharaan malam sejak perintah pengadilan.

## 6.5 Bab 5: Sertifikat yang Berganti Nama (mode bukti)

Senin 26 Oktober 2026. Pak Wiryo Hadisaputro memegang sertifikat asli, tapi sistem Kantor Pertanahan mencatat tanahnya atas nama orang lain, tanpa akta, tepat sebelum ganti rugi Jalan Lingkar Timur dibayar. Data: `scripts/seed/s2ch05.ts`; foto: `scripts/seed/s2ch05-bukti.ts`.

| Tabel | Isi |
|---|---|
| `bidang_tanah` | Data aktif; hanya perubahan terakhir (`diubah_pada`, `diubah_oleh`) |
| `cadangan_bidang_tanah` | Salinan seluruh bidang pada 1 Agustus, 1 September, 1 Oktober |
| `akta_peralihan` | Akta PPAT: dasar sah pergantian pemilik |
| `permohonan` | Permohonan layanan di loket, dengan nomor `telepon` (angka saja) |
| `pegawai`, `penduduk` | Pegawai Kantor Pertanahan; data penduduk |

| # | Foto | Yang bisa disimpulkan (hanya ada di foto) |
|---|---|---|
| 1 | Sertifikat asli Pak Wiryo | NIB dan pemilik sebenarnya |
| 2 | Layar pengecekan | Pemilik tercatat berganti, 16-10 02:17 oleh `svc_arsip` |
| 3 | Pengumuman Seksi Data | Cadangan tiap tanggal 1; tanpa akta = tidak sah; pemeliharaan 02.00–03.00, dibekukan sejak 5/10 |
| 4 | Papan kartu nama biro jasa | Nama pemilik tiap nomor telepon |
| 5 | Peta Jalan Lingkar Timur | Motif: ganti rugi mulai 2 November kepada pemegang hak tercatat |

Rantai yang diharapkan: cadangan 1 September vs data aktif, buang yang punya akta → 6 bidang korban (semua `svc_arsip`, 02.00–03.00) → permohonan "sertifikat pengganti" keenamnya memakai 081322904471 → kartu nama Gunadi Wirasena.

**Pelaku:** Gunadi Wirasena, biro jasa, memakai enam orang pinjaman nama. **Pengecoh:** Sulastri Handoko (nomor paling sering di semua permohonan, semuanya sah), Robby Tanoto, Hasan Basri, keenam nama pinjaman, PPAT Melinda Kusumawati, staf arsip pemakai `svc_arsip` jam kantor.
**Kepingan musim:** semua perubahan 02.00–03.00, empat di antaranya SETELAH pemeliharaan malam dibekukan. Bayaran ke rekening sebuah yayasan beasiswa (pembuka Bab 6).

## 6.6 Bab 6: Satu Wajah, Tujuh Beasiswa (mode bukti)

Senin 9 November 2026. Rekening Yayasan Pelita Ilmu Wiralaga (tujuan setoran Gunadi) juga menerima pencairan Beasiswa Wiralaga Cerdas. Inspektorat: 412 pencairan, 405 siswa dikonfirmasi. Data: `scripts/seed/s2ch06.ts`; foto: `scripts/seed/s2ch06-bukti.ts`. Materi: pembersihan data dengan `TRIM`/`LOWER`/`REPLACE`, `GROUP BY` + `HAVING`.

| Tabel | Isi |
|---|---|
| `pendaftar_beasiswa` | Formulir diketik apa adanya: nama dan rekening tidak seragam, NIK tidak dicek |
| `pencairan` | 412 pencairan Rp3.000.000, `rekening_tujuan` disalin apa adanya |
| `rekening` | Pemilik rekening (angka saja) |
| `mutasi_yayasan` | Uang masuk/keluar rekening yayasan, Juli–Oktober |
| `pegawai`, `penduduk` | Pegawai Bidang Kesejahteraan Siswa; data penduduk |

| # | Foto | Yang bisa disimpulkan (hanya ada di foto) |
|---|---|---|
| 1 | Memo Inspektorat | 412 vs 405; cari pendaftar ganda dengan penulisan berbeda |
| 2 | Tiga formulir, satu wajah | Pas foto sama; ejaan, NIK, sekolah beda; rekening ditulis beda |
| 3 | Bukti transfer Gunadi | Rekening yayasan 771-004-5231 (sambungan dari Bab 5) |
| 4 | Papan nama yayasan | Pengurus: Wahono Prabowo, Indah Permatasari, Lilis Suryani |
| 5 | Daftar tunjangan keluarga | Pasangan tiap pegawai; Ratna Dewi Anggraini = istri Hendro Susilo |

Rantai yang diharapkan: rapikan `rekening_tujuan` → 7710045231 menerima 7 kali (rekening wali kakak-beradik paling banyak 2) → milik yayasan → keluar terbesar Rp18.000.000 ke Ratna Dewi Anggraini sehari setelah pencairan → daftar tunjangan: istri Hendro Susilo (juga verifikator ketujuh berkas).

**Pelaku:** Hendro Susilo, Kepala Seksi Beasiswa. **Pengecoh:** Ratna (pemilik rekening, bukan pegawai), Yusuf Effendi dan istrinya Lilis Suryani (bendahara yayasan, honor bulanan), pengurus lain, verifikator lain, Nyoman Susanto (siswa sah dengan tanggal lahir sama).
**Kepingan musim:** yayasan adalah "dompet bersama" para klien Tukang Hapus: setoran Johan Siswanto (Juli, Bab 3) dan Gunadi (September, Bab 5), lalu tarik tunai sekitar pukul 02.00 di ATM Gedung Pusat Data.

## 6.7 Bab 7: Isi Tabel pada Hari Selasa (mode bukti, mahir)

Senin 23 November 2026. Evaluasi teknis enam paket Tender Pengendalian Banjir 2027 (Dinas PU) ditutup Selasa 17 November pukul 15.00. Pengumuman Jumat berbeda di dua paket. Data: `scripts/seed/s2ch07.ts`; foto: `scripts/seed/s2ch07-bukti.ts`.

| Tabel | Isi |
|---|---|
| `log_nilai` | Setiap pengisian dan perubahan nilai (waktu, nilai lama/baru, akun) |
| `nilai_teknis` | Nilai terkini saja |
| `penawaran`, `paket`, `penyedia` | Peserta tender dan direktur menurut pendaftaran |
| `pegawai`, `penduduk` | Pokja Pemilihan; data penduduk |

| # | Foto | Yang bisa disimpulkan (hanya ada di foto) |
|---|---|---|
| 1 | Berita acara penutupan | Batas 17-11 15.00; pemenang = total nilai tertinggi; sesudahnya hanya lewat sanggahan |
| 2 | Jawaban sanggahan paket 2 | Koreksi pengalaman 70 → 82 untuk CV Sumber Pompa Nusantara sah; tidak ada sanggahan lain |
| 3 | Pengumuman LPSE | Pemenang menurut nilai terkini |
| 4 | Akta PT Tirta Daya Mekanika | Direktur Agus Setiabudi 15%, Rudianto Gozali 85% |
| 5 | Akta CV Sumber Pompa Nusantara | Pengecoh: pemilik pemenang sah paket 2 |

Rantai: nilai Selasa = `nilai_baru` terakhir per (penawaran, kriteria) dengan `waktu < '2026-11-17 15:00'` (`ROW_NUMBER() OVER (... ORDER BY waktu DESC)`) → bandingkan peringkat Selasa vs kini (`RANK() OVER (PARTITION BY id_paket ...)`) → berubah di paket 2 (sanggahan sah) dan 5 (`svc_arsip`, 18-11 02.14–02.31) → PT Tirta Daya Mekanika → akta: Rudianto Gozali. `svc_arsip` juga mengubah ±2 nilai peserta terbawah paket 1, 3, 6 sebagai pengalih.

**Pelaku:** Rudianto Gozali. **Pengecoh:** Agus Setiabudi (direktur pinjaman), Yosef Tanoto (korban), Melinda/Hendra Kosasih (menang sah), Bambang Suharto (mengubah nilai sesudah batas, tapi sah).
**Kepingan musim:** Bu Laras meminta log kartu Gedung PDKW langsung dari keamanan gedung; di setiap malam yang dikenal, satu kartu masuk sebelum pukul 02.00: milik Nadia Pramesti. "Kartu bukan orang": Bab 8 memasang jebakan.

## 6.8 Bab 8: Jebakan untuk Tukang Hapus (mode bukti, mahir, finale)

Selasa 1 Desember 2026. DID memasang umpan: temuan pemeriksaan fiktif no. 7731, dipesan untuk dihapus lewat Rudianto Gozali (pesan ke nomor "Hapus" + transfer ke yayasan). Hanya Bu Laras, Gilang, dan Rudianto yang tahu; Nadia semalaman di ruang DID. Mode tulis tetap ditunda: jebakan diwujudkan sebagai data umpan, bukan `TRIGGER`. Data: `scripts/seed/s2ch08.ts`; foto: `scripts/seed/s2ch08-bukti.ts`.

| Tabel | Isi |
|---|---|
| `log_basis_data` | Perintah tulis (dari bank data cadangan): `svc_arsip` hanya pada 18-11 dan 1-12 dini hari, terminal SRV-02 |
| `akses_gedung`, `kartu_akses` | Tap kartu; K-0388 (kartu lama Nadia) masih `aktif` |
| `parkir_gedung`, `kendaraan` | Kamera plat gerbang parkir dan pemilik |
| `atm_lobi` | Tarik tunai rekening yayasan pada malam-malam itu |
| `pegawai_pdkw`, `penduduk` | Pegawai Pusat Data; data penduduk |

| # | Foto | Yang bisa disimpulkan (hanya ada di foto) |
|---|---|---|
| 1 | Rencana umpan | Nomor 7731, siapa yang tahu, Nadia tidak diberi tahu |
| 2 | Catatan jaga DID | Alibi Nadia; kartunya (K-0412) dipegang Gilang |
| 3 | Formulir kehilangan kartu | K-0388 hilang 2 Juli; "sudah dinonaktifkan" oleh Bramantyo |
| 4 | Kamera ATM lobi | Gantungan kunci mobil merek Arunika |
| 5 | Jadwal jaga malam | Operator NOC dan satpam yang wajar ada di gedung |

Rantai: `svc_arsip` menghapus 7731 pukul 02.31 → tap Ruang Server terakhir sebelum LOGIN = K-0388 → kartu lama Nadia, padahal Nadia di DID → tanggal-tanggal `svc_arsip` (CTE) → satu-satunya mobil masuk parkir sebelum 05.00 di kedua malam: WL 3316 KB, Arunika → pemilik Bramantyo Setiaji (penanda tangan formulir).

**Pelaku:** Bramantyo Setiaji (Tukang Hapus). **Pengecoh:** Nadia Pramesti (kartu lama), operator NOC dan satpam jaga, Teddy Halim (datang dini hari 26-11 tanpa aktivitas `svc_arsip`).
**Penutup musim:** semua klien dari Bab 1–7 membayar ke yayasan milik kakak ipar Bramantyo; `svc_arsip` dan K-0388 dinonaktifkan; data korban dipulihkan.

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
