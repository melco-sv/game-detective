# 05 — Pilihan Level

Pemain memilih mau bermain di tingkat **Mudah**, **Sedang**, atau **Sulit**. Tiap level adalah cerita mandiri berisi 24 bab, dengan format Season 1: misi teks bertahap, petunjuk, lalu satu laporan pelaku.

| Level | Cerita | Pembimbing | Materi | Status |
|---|---|---|---|---|
| Mudah | Festival Lampion Rawa Teratai | Bu Ratih Kumala, Tegar | SELECT, WHERE, OR/NOT, ORDER BY, LIKE, NULL, SUM, COUNT, GROUP BY, HAVING, JOIN, LEFT JOIN, hitungan dan ROUND, REPLACE, subquery sederhana | 24 bab |
| Sedang | Jalur Malam Argo Wiralaga | Bu Meutia Rahman, Bayu | JOIN, LEFT JOIN, HAVING, waktu, subquery, CASE, self-join, himpunan, CTE, COALESCE, persen dan kecepatan, subquery berkorelasi, EXCEPT | 24 bab |
| Sulit | Sandi Menara Angin | (belum ditulis) | CTE, window, rekursif, EXISTS | Segera hadir |

Cerita Utama (Season 1 dan 2) tidak berubah.

## Alur

Bab 1–8 menangkap satu mata rantai per bab sampai dalangnya. Bab 9–12 mengejar orang di belakang dalang itu. Pada Bab 13–16 benda yang sudah diselamatkan hampir hilang sekali lagi. Bab 17–24 adalah kasus baru di tempat yang sama: tujuh gangguan kecil, tujuh pelaku yang dibayar dengan kupon atau voucher yang sama, dan Bab 24 menemukan orang yang menyetujui semuanya.

- **Mudah:** Bab 8 Handoyo Sasmita (pembayar amplop teratai), Bab 12 notaris Melani Widjaja (31 Januari – 3 Februari 2027). Bab 13–16 terjadi dalam satu malam, 3 Februari 2027: Lampion Pertama berpindah tangan dari pencuri ke tukang loak ke makelar, dan Bab 16 menemukan orang dalam yang mengosongkannya. Bab 17–24 (3 Maret – 3 April 2027): Pasar Apung digagalkan pelan-pelan oleh Tirto Hadinegoro, pemilik depot es. Epilog Bab 24 adalah perpisahan dengan Bu Ratih dan surat tugas ke Unit Rel, yang berkasnya dibaca dari awal (Sedang Bab 1, Februari 2027).
- **Sedang:** Bab 8 kurator Kurnia Adiwinata (penjual), Bab 12 Adrian Sastrowijoyo, "Kolektor" (pembeli). Bab 13–16 (19–30 April 2027) menjaga *Museum Berjalan*, pameran keliling dengan kereta: tiga orang bayaran menyiapkan kecelakaan, dan Bab 16 menemukan penyewanya. Bab 17–24 (3–29 Mei 2027): perjalanan perdana kereta wisata Camar Biru disabotase Wakil Direktur Harjanto Salim. Epilog Bab 24 adalah undangan ke Menara Angin, tempat level Sulit.

## Aturan

- Semua level terbuka sejak awal. Bab 1 tiap level tidak butuh syarat; Bab 2–24 terbuka setelah bab sebelumnya di level yang sama ditutup.
- Setelah bab terakhir sebuah level, tombol lanjut menuju Bab 1 level berikutnya bila sudah ada. Cerita Utama tidak pernah menyambung ke level, dan sebaliknya.
- Level tanpa bab tampil sebagai "Segera hadir" di pemilih.
- Secara teknis level adalah season 7 (Mudah), 8 (Sedang), 9 (Sulit), didefinisikan di `LEVELS` (`src/engine/content/season.ts`). Season 1–6 untuk cerita utama. Nomor 7–9 tidak ditampilkan ke pemain: labelnya "Mudah · Bab 1", nomor berkasnya `MD-01/DID`.

## Halaman

- Beranda, bagian "Pilih Level", dan bagian atas `/kasus`: `LevelPicker`.
- `/level/mudah`, `/level/sedang`, `/level/sulit`: papan kasus satu level.

## Mengubah atau menambah bab

Adegan perpisahan selalu berada di epilog bab terakhir level. Bila menambah bab, pindahkan adegan itu ke bab terakhir yang baru.

Isi bab ditulis di `scripts/seed/level/mudah.ts` dan `sedang.ts` (Bab 1–8), `mudah-lanjutan.ts` dan `sedang-lanjutan.ts` (Bab 9–12), `mudah-13-16.ts` dan `sedang-13-16.ts` (Bab 13–16), serta `mudah-akhir.ts` dan `sedang-akhir.ts` (Bab 17–24), lalu dibangkitkan ke `content/chapters/s7-*` dan `s8-*`. Jangan sunting folder hasilnya langsung.

```bash
npm run content:seed:level -- sedang --lihat   # bangkitkan + cetak hasil tiap langkah
npm run content:build
```

`content:build` mencatat bab baru di akhir `content/portrait-order.yaml`, supaya wajah pelaku di bab yang sudah terbit tidak berubah. Ikutkan berkas itu di commit yang sama.

Pembangkit berhenti bila jumlah baris solusi tidak sesuai, bila query salah yang didaftarkan ternyata lolos, atau bila langkah terakhir tidak memunculkan nama pelaku.

Untuk level Sulit: buat `scripts/seed/level/sulit.ts` yang mengekspor `sulit(): LevelDef` (season 9) dan daftarkan di `index.ts`.
