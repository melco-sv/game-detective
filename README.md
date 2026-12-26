# Detektif SQL

**Main di sini: <https://game-detective.pages.dev>**

Game web detektif berbahasa Indonesia, gratis penuh, untuk desktop. Pemain mencari tersangka dengan menulis query SQL, bab demi bab, dari `SELECT` sederhana hingga CTE rekursif. Target: mahasiswa, calon data analyst, dan gamer.

## Dokumen perencanaan

| File | Isi |
|---|---|
| [docs/00-keputusan.md](docs/00-keputusan.md) | **Sumber kebenaran.** Keputusan produk, konflik yang sudah diselesaikan, pertanyaan terbuka |
| [docs/01-riset.md](docs/01-riset.md) | Perbandingan 14 game sejenis, pola puzzle anti-tebak, kurikulum SQL, sistem bantuan, 8 bab di kota fiktif Wiralaga |
| [docs/02-arsitektur.md](docs/02-arsitektur.md) | Stack (Next.js + SQLite WASM di Web Worker), konten-sebagai-data, sandbox, validasi, skor, struktur folder, roadmap |
| [docs/03-design.md](docs/03-design.md) | Design system "Berkas Malam", spesifikasi layar, animasi penangkapan, **prompt Google Stitch** (bagian 7) + DESIGN.md (Lampiran A) |
| [docs/04-season-2.md](docs/04-season-2.md) | Rancangan Season 2 "Data yang Dipalsukan": mode tulis (INSERT, UPDATE, …), rangka 8 bab, Bab 1 percontohan, dan rancangan teknisnya |
| [docs/05-level.md](docs/05-level.md) | Pilihan level Mudah / Sedang / Sulit: tiga cerita mandiri, aturan kunci, dan cara membuat babnya |

## Menjalankan proyek

Prasyarat: Node.js ≥ 22.13 (dibutuhkan `node:sqlite` untuk build konten; versi dikunci di `.node-version`).

```bash
npm install
npm run dev
```

Perintah lain:

```bash
npm test              # Vitest — domain/engine (272 test saat ini)
npm run typecheck      # tsc --noEmit
npm run lint            # ESLint (batas lapisan engine/ ditegakkan)
npm run content:build   # bangun content/chapters/* -> public/generated/
npm run content:verify  # sama, tanpa menulis berkas (dipakai CI)
npm run content:seed:ch02  # bangkitkan ulang seed SQL Bab 2 (deterministik, scripts/seed/ch02.ts)
npm run content:seed:ch03  # bangkitkan ulang seed SQL Bab 3 (deterministik, scripts/seed/ch03.ts)
npm run content:seed:ch04  # bangkitkan ulang seed SQL Bab 4 (deterministik, scripts/seed/ch04.ts)
npm run content:seed:ch05  # bangkitkan ulang seed SQL Bab 5 (deterministik, scripts/seed/ch05.ts)
npm run content:seed:ch06  # bangkitkan ulang seed SQL Bab 6 (deterministik, scripts/seed/ch06.ts)
npm run content:seed:ch07  # bangkitkan ulang seed SQL Bab 7 (deterministik, scripts/seed/ch07.ts)
npm run content:seed:ch08  # bangkitkan ulang seed SQL Bab 8 (deterministik, scripts/seed/ch08.ts)
npm run content:seed:ch09  # bangkitkan ulang seed SQL Bab 9 (deterministik, scripts/seed/ch09.ts)
npm run content:seed:ch10  # bangkitkan ulang seed SQL Bab 10 (deterministik, scripts/seed/ch10.ts)
npm run content:seed:ch11  # bangkitkan ulang seed SQL Bab 11 (deterministik, scripts/seed/ch11.ts)
npm run content:seed:ch12  # bangkitkan ulang seed SQL Bab 12 (deterministik, scripts/seed/ch12.ts)
npm run build            # next build (output: 'export')
```

## Status pengembangan

Mengikuti roadmap MVP di [docs/02-arsitektur.md §13.1](docs/02-arsitektur.md#131-mvp--bab-13-100-lokal-desktop-1024-px).

**Sudah ada, teruji:**
- Scaffold Next.js 16 (App Router) + TypeScript strict + Tailwind v4 dengan token desain dari 03-design §2.9, ESLint (`eslint-plugin-boundaries` menegakkan bahwa `src/engine` tidak boleh mengimpor React/Next/Dexie/infra), Vitest.
- **`src/engine/`** (domain TS murni, tanpa React/DOM): skema konten (§4.3-4.4), `QueryGuard` + tokenizer + `statementAtCursor` (§5.2 lapisan 1), deteksi konsep SQL (§6.3), kanonisasi & fingerprint hasil (§6.2), evaluator validator (`resultEquals`/`keyColumn`/`queryUses`/`all`/`any`/`custom`), validasi tersangka multi-slot dengan `group` (§6.5, B7), Asisten Otomatis (penerjemah error + diagnosis, §5.5/§6.4), mesin bantuan 4 level (§7), `ReportPolicy` (salah tuduh bertahap + jeda, §6.5), rumus skor (§9.2), penyamaran Petunjuk 4.
- **`scripts/build-content.ts`**: pipeline build konten penuh (parse+validasi Zod, bangun DB dengan `node:sqlite`, introspeksi skema, hitung fingerprint, jalankan `tests.yaml`, uji keunikan pelaku B2/B7, aturan label konten B6, kompresi gzip) → `public/generated/chapters/`.
- **`content/chapters/01-raibnya-batik-tulis-sang-maestro/`**: konten Bab 1 versi mini (4 step) dari 02-arsitektur §4.5, berhasil dibangun dan lolos semua `tests.yaml`.
- **`content/chapters/02-kurir-hantu-di-gerbang-tol/`**: Bab 2 lengkap (8 step: LIKE, IN, BETWEEN, IS NULL, DISTINCT, UPPER/REPLACE), ±13.000 baris data dari generator ber-seed `scripts/seed/ch02.ts`, lolos semua `tests.yaml`.
- **`content/chapters/03-sambal-juara-yang-dicuri/`**: Bab 3 lengkap (8 step: INNER JOIN dua dan tiga sheet, alias, JOIN dengan dua syarat), ±21.000 baris data dari generator ber-seed `scripts/seed/ch03.ts`, lolos semua `tests.yaml`.
- **`content/chapters/04-bantuan-banjir-yang-tak-pernah-sampai/`**: Bab 4 lengkap (9 step: COUNT/SUM, GROUP BY setelah JOIN, HAVING, COUNT(DISTINCT), HAVING dengan dua syarat), ±42.000 baris data dari generator ber-seed `scripts/seed/ch04.ts`, lolos semua `tests.yaml`.
- **`content/chapters/05-alibi-palsu-di-kos-mawar/`**: Bab 5 lengkap (9 step: subquery IN/skalar/berkorelasi, LEFT JOIN anti-join, NOT EXISTS, UNION, EXCEPT/INTERSECT), ±61.000 baris data dari generator ber-seed `scripts/seed/ch05.ts`, berlabel "Tema Dewasa", lolos semua `tests.yaml`.
- **`content/chapters/06-selisih-satu-jam-di-pelabuhan/`**: Bab 6 lengkap (10 step: COALESCE, fungsi tanggal, aritmetika durasi `julianday`, CASE untuk label dan konversi zona waktu WIB/WITA/WIT, CTE), ±91.000 baris data dari generator ber-seed `scripts/seed/ch06.ts`, berlabel "Tema Dewasa", lolos semua `tests.yaml`.
- **`content/chapters/07-rekening-bayangan-pinjol-gelap/`**: Bab 7 lengkap (10 step: window function ROW_NUMBER/RANK/DENSE_RANK, PARTITION BY, LAG/LEAD, SUM/COUNT OVER, running total, frame ROWS BETWEEN), ±142.000 baris data dari generator ber-seed `scripts/seed/ch07.ts`, berlabel "Tema Dewasa", lolos semua `tests.yaml`.
- **`content/chapters/08-sang-dalang/`**: Bab 8 lengkap (12 step: rangkuman teknik Bab 1-7, self-join log telepon, set-ops lintas tabel, recursive CTE rantai estafet pesan dengan jebakan siklus), ±100.000 baris data dari generator ber-seed `scripts/seed/ch08.ts`, laporan 3 nama (dalang + dua perantara yang boleh tertukar), berlabel "Tema Dewasa", lolos semua `tests.yaml`.
- **`content/chapters/09-lelang-terakhir-di-sekar-arum/`**: Bab 9 lengkap, penutup arc (10 step: LEFT JOIN anti-join, EXCEPT/INTERSECT, jendela waktu, recursive CTE pelacakan aliran dana berlapis dengan penjaga siklus `instr`, NOT EXISTS, self-join kartu keluarga), ±40.000 baris data dari generator ber-seed `scripts/seed/ch09.ts`, berlabel "Tema Dewasa", lolos semua `tests.yaml`.
- **`content/chapters/10-kunci-tamu-menara-bahari/`**: Bab 10 lengkap, pembuka arc baru (10 step: membaca kolom JSON dengan `json_extract`/`->>`, `json_each` untuk array JSON, NOT EXISTS + JSON, pivot `SUM(CASE ...)` + HAVING, CTE dengan join jendela waktu), konsep baru `json` di detektor konsep dan Buku Saku, ±100.000 baris data dari generator ber-seed `scripts/seed/ch10.ts`, tanpa kekerasan, lolos semua `tests.yaml`.
- **`content/chapters/11-titipan-untuk-para-saksi/`**: Bab 11 lengkap (10 step: LEFT JOIN + CASE, bingkai window `COUNT(*) OVER (... RANGE BETWEEN 600 PRECEDING AND CURRENT ROW)` dengan `unixepoch`, CTE + NOT EXISTS, subquery berkorelasi di SELECT, `LAG` untuk mendeteksi jeda, self-join rentang waktu untuk co-location sinyal ponsel + HAVING rasio), entri Buku Saku baru (LAG/LEAD, bingkai window, unixepoch), ±117.000 baris data dari generator ber-seed `scripts/seed/ch11.ts`, tanpa kekerasan, lolos semua `tests.yaml`.
- **`content/chapters/12-huruf-r-di-halaman-terakhir/`**: Bab 12 lengkap (10 step: `REPLACE` bertumpuk untuk menormalkan nomor tulisan tangan, LEFT JOIN kartu SIM korporat tanpa NIK, `WITH RECURSIVE` kepemilikan saham berlapis dengan persen efektif, `INTERSECT`, subquery berkorelasi dengan jendela tanggal, window di atas agregat `SUM(SUM(...)) OVER ()`, self-join rentang waktu tumpang tindih dengan `COALESCE`, capstone multi-CTE), entri Buku Saku baru (REPLACE, UNION/INTERSECT/EXCEPT, COALESCE/IFNULL, rentang tumpang tindih), ±23.000 baris data dari generator ber-seed `scripts/seed/ch12.ts`, tanpa kekerasan, lolos semua `tests.yaml`.
- Beranda (`/`, statistik bab & tantangan dihitung dari katalog hasil build) dan Papan Kasus minimal (`/kasus`, membaca katalog hasil build) — `next build` menghasilkan situs statis yang benar-benar memuat data Bab 1-12 dari pipeline konten.

**Deviasi yang disengaja dari dokumen** (dicatat di komentar kode):
- `scripts/build-content.ts` memakai `node:sqlite` (bawaan Node) untuk membangun DB saat build, bukan `@sqlite.org/sqlite-wasm` seperti runtime browser (ADR-02 aslinya minta mesin yang sama persis). Keduanya SQLite standar; risikonya ada di perilaku sangat spesifik-implementasi.
- Font display "Big Shoulders Display" sudah digabung Google Fonts menjadi "Big Shoulders" (tanpa varian "Display" berdiri sendiri) dan tidak tersedia lewat `next/font/google` versi ini. Dipakai fallback yang sudah tertulis di 03-design §2.2 sendiri: **Barlow Condensed**.

**Belum ada (menyusul, lihat M0-M13 di 02-arsitektur §13.1):**
- Mesin SQL di Web Worker (`@sqlite.org/sqlite-wasm` + Comlink + authorizer + watchdog) — lapisan sandbox 2-6.
- Penyimpanan Dexie/IndexedDB (progres, catatan, riwayat, draf).
- Halaman Briefing, Ruang Investigasi (editor CodeMirror, tabel hasil, panel Bantuan/Buku Saku), Buku Catatan, Formulir Laporan, Animasi Penangkapan, Ringkasan, Pengaturan, `DesktopGate`.
- Konten penuh Bab 1 (7 step, bukan versi mini 4 step).
- v1 (akun, sinkronisasi, leaderboard) — memang dijadwalkan setelah MVP.
