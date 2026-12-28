/**
 * Data Buku Saku SQL (docs/03-design.md §3.16, docs/01-riset.md §3.4).
 * Kamus sintaks statis, gratis dan tidak memengaruhi skor — bukan bagian
 * dari pipeline konten bab (tidak perlu dibangun/di-hash), jadi cukup
 * modul TS biasa, bukan YAML+build-content.
 */
import type { SqlConcept } from "@/engine/content/types";

export type BukuSakuTopic =
  | "dasar"
  | "filter"
  | "join"
  | "agregasi"
  | "subquery"
  | "cte"
  | "window"
  | "tanggal-waktu"
  | "teks"
  | "json"
  | "menulis";

export const BUKU_SAKU_TOPICS: { id: BukuSakuTopic; label: string }[] = [
  { id: "dasar", label: "Dasar" },
  { id: "filter", label: "Filter" },
  { id: "join", label: "JOIN" },
  { id: "agregasi", label: "Agregasi" },
  { id: "subquery", label: "Subquery" },
  { id: "cte", label: "CTE" },
  { id: "window", label: "Window" },
  { id: "tanggal-waktu", label: "Tanggal & Waktu" },
  { id: "teks", label: "Teks" },
  { id: "json", label: "JSON" },
  { id: "menulis", label: "Menulis (INSERT)" },
];

export interface DialectNote {
  sqlite: string;
  postgresql?: string;
  mysql?: string;
}

export interface BukuSakuEntry {
  id: string;
  title: string;
  topic: BukuSakuTopic;
  concepts: SqlConcept[];
  description: string;
  example: string;
  dialect?: DialectNote;
}

export const BUKU_SAKU_ENTRIES: BukuSakuEntry[] = [
  // ── Dasar ──────────────────────────────────────────────────────────
  {
    id: "select",
    title: "SELECT",
    topic: "dasar",
    concepts: ["select"],
    description: "Memilih kolom yang ingin ditampilkan dari sebuah tabel.",
    example: "SELECT nama, umur FROM penduduk;",
  },
  {
    id: "where",
    title: "WHERE",
    topic: "dasar",
    concepts: ["where"],
    description: "Menyaring baris berdasarkan syarat tertentu.",
    example: "SELECT * FROM penduduk WHERE umur >= 18;",
  },
  {
    id: "order-by",
    title: "ORDER BY",
    topic: "dasar",
    concepts: ["order-by"],
    description: "Mengurutkan hasil berdasarkan satu atau lebih kolom.",
    example: "SELECT * FROM penduduk ORDER BY umur DESC;",
  },
  {
    id: "limit",
    title: "LIMIT",
    topic: "dasar",
    concepts: ["limit"],
    description: "Membatasi jumlah baris yang dikembalikan.",
    example: "SELECT * FROM penduduk LIMIT 10;",
  },
  {
    id: "distinct",
    title: "DISTINCT",
    topic: "dasar",
    concepts: ["distinct"],
    description: "Menghapus baris duplikat dari hasil.",
    example: "SELECT DISTINCT distrik FROM penduduk;",
  },
  {
    id: "alias-kolom",
    title: "AS (alias)",
    topic: "dasar",
    concepts: ["select"],
    description: "Memberi nama sementara pada kolom atau tabel supaya hasil lebih mudah dibaca.",
    example: "SELECT nama AS nama_lengkap FROM penduduk p;",
  },
  {
    id: "hitungan-round",
    title: "Hitungan dan ROUND",
    topic: "dasar",
    concepts: ["select"],
    description:
      "Kolom boleh dihitung langsung dengan +, -, *, dan /. ROUND(angka) membulatkan ke bilangan bulat, ROUND(angka, 1) menyisakan satu angka di belakang koma. Bilangan bulat dibagi bilangan bulat membuang pecahannya, jadi kalikan 100.0 lebih dulu saat menghitung persen.",
    example: "SELECT barang, ROUND(harga / berat_kg) AS per_kilo FROM beli;",
    dialect: {
      sqlite: "7 / 2 = 3, tapi 7 / 2.0 = 3.5",
      postgresql: "Sama; ROUND(angka, 1) hanya untuk tipe numeric",
      mysql: "7 / 2 = 3.5; pakai DIV untuk membuang pecahannya",
    },
  },
  {
    id: "case",
    title: "CASE WHEN",
    topic: "dasar",
    concepts: ["case"],
    description: "Membuat kolom baru berdasarkan syarat kondisional, seperti if/else di SQL.",
    example: "SELECT nama, CASE WHEN umur >= 18 THEN 'dewasa' ELSE 'anak' END FROM penduduk;",
  },

  // ── Filter ─────────────────────────────────────────────────────────
  {
    id: "like",
    title: "LIKE",
    topic: "filter",
    concepts: ["like"],
    description: "Mencocokkan pola teks; % mewakili sembarang karakter (0 atau lebih).",
    example: "SELECT * FROM penduduk WHERE nama LIKE 'Budi%';",
    dialect: {
      sqlite: "Tidak peka huruf besar/kecil untuk huruf ASCII.",
      postgresql: "Peka huruf besar/kecil; pakai ILIKE untuk mengabaikan.",
      mysql: "Tergantung collation kolom (bawaan umumnya tidak peka).",
    },
  },
  {
    id: "in",
    title: "IN",
    topic: "filter",
    concepts: ["in"],
    description: "Memeriksa apakah nilai ada di dalam daftar.",
    example: "SELECT * FROM penduduk WHERE distrik IN ('Kota Lama', 'Pelabuhan');",
  },
  {
    id: "between",
    title: "BETWEEN",
    topic: "filter",
    concepts: ["between"],
    description: "Memeriksa apakah nilai berada dalam rentang (inklusif di kedua ujung).",
    example: "SELECT * FROM laporan_kejadian WHERE tanggal BETWEEN '2026-06-01' AND '2026-06-30';",
  },
  {
    id: "is-null",
    title: "IS NULL",
    topic: "filter",
    concepts: ["null"],
    description: "Memeriksa apakah kolom kosong (NULL). Tidak bisa memakai = NULL.",
    example: "SELECT * FROM penduduk WHERE alamat IS NULL;",
  },
  {
    id: "coalesce",
    title: "COALESCE / IFNULL",
    topic: "filter",
    concepts: ["null"],
    description:
      "Mengembalikan nilai pertama yang tidak NULL. Berguna untuk mengganti NULL dengan nilai pengganti sebelum dibandingkan atau dihitung, misalnya tanggal selesai yang masih kosong.",
    example: "SELECT nomor_hp, COALESCE(selesai, '9999-12-31') AS selesai FROM log_perangkat;",
    dialect: {
      sqlite: "COALESCE(a, b, ...) atau IFNULL(a, b)",
      postgresql: "COALESCE(a, b, ...)",
      mysql: "COALESCE(a, b, ...) atau IFNULL(a, b)",
    },
  },
  {
    id: "and-or-not",
    title: "AND / OR / NOT",
    topic: "filter",
    concepts: ["where"],
    description: "Menggabungkan beberapa syarat di WHERE. Gunakan tanda kurung bila mencampur AND dan OR.",
    example: "SELECT * FROM penduduk WHERE distrik = 'Kota Lama' AND umur >= 18;",
  },

  // ── JOIN ───────────────────────────────────────────────────────────
  {
    id: "inner-join",
    title: "INNER JOIN",
    topic: "join",
    concepts: ["join"],
    description: "Menggabungkan baris dari dua tabel yang nilainya cocok di kedua sisi.",
    example: "SELECT * FROM a JOIN b ON a.id = b.a_id;",
    dialect: { sqlite: "JOIN … ON dan USING (kolom) sama di SQLite, PostgreSQL, dan MySQL." },
  },
  {
    id: "left-join",
    title: "LEFT JOIN",
    topic: "join",
    concepts: ["left-join"],
    description: "Mengambil semua baris tabel kiri, walau tidak ada pasangan di tabel kanan (kolom kanan jadi NULL).",
    example: "SELECT * FROM a LEFT JOIN b ON a.id = b.a_id;",
  },
  {
    id: "full-outer-join",
    title: "FULL OUTER JOIN",
    topic: "join",
    concepts: ["set-ops"],
    description: "Mengambil semua baris dari kedua tabel, cocok atau tidak.",
    example: "SELECT * FROM a FULL OUTER JOIN b ON a.id = b.a_id;",
    dialect: {
      sqlite: "Ada sejak versi 3.39.",
      postgresql: "Ada.",
      mysql: "Tidak ada — gabungkan LEFT JOIN dan RIGHT JOIN dengan UNION.",
    },
  },
  {
    id: "alias-tabel",
    title: "Alias tabel",
    topic: "join",
    concepts: ["join"],
    description: "Memberi nama pendek pada tabel supaya query dengan banyak JOIN lebih ringkas dibaca.",
    example: "SELECT p.nama, l.jenis FROM penduduk p JOIN laporan_kejadian l ON p.nik = l.nik;",
  },
  {
    id: "using",
    title: "USING",
    topic: "join",
    concepts: ["join"],
    description: "Menyingkat ON saat nama kolom penghubung di kedua tabel sama persis.",
    example: "SELECT * FROM a JOIN b USING (id);",
  },
  {
    id: "self-join",
    title: "Self JOIN",
    topic: "join",
    concepts: ["self-join"],
    description: "Menggabungkan tabel dengan dirinya sendiri — biasa dipakai untuk data berjenjang seperti atasan-bawahan.",
    example: "SELECT a.nama, b.nama AS atasan FROM pegawai a JOIN pegawai b ON a.atasan_id = b.id;",
  },
  {
    id: "union-intersect-except",
    title: "UNION / INTERSECT / EXCEPT",
    topic: "join",
    concepts: ["set-ops"],
    description:
      "Menggabungkan hasil dua SELECT yang kolomnya sebanding. UNION = ada di salah satu (duplikat dibuang; UNION ALL mempertahankannya), INTERSECT = ada di keduanya, EXCEPT = ada di yang pertama tapi tidak di yang kedua.",
    example:
      "SELECT nik_pengunjung FROM kunjungan_rutan INTERSECT SELECT nik FROM pengurus_perusahaan;",
    dialect: {
      sqlite: "UNION, UNION ALL, INTERSECT, EXCEPT",
      postgresql: "Sama, ditambah INTERSECT ALL dan EXCEPT ALL",
      mysql: "UNION sejak lama; INTERSECT dan EXCEPT baru ada sejak 8.0.31",
    },
  },

  // ── Agregasi ───────────────────────────────────────────────────────
  {
    id: "count",
    title: "COUNT",
    topic: "agregasi",
    concepts: ["aggregate"],
    description: "Menghitung jumlah baris.",
    example: "SELECT COUNT(*) FROM penduduk;",
  },
  {
    id: "sum-avg-min-max",
    title: "SUM / AVG / MIN / MAX",
    topic: "agregasi",
    concepts: ["aggregate"],
    description: "Menjumlah, merata-rata, atau mencari nilai ekstrem dari sebuah kolom.",
    example: "SELECT AVG(umur) FROM penduduk;",
  },
  {
    id: "group-by",
    title: "GROUP BY",
    topic: "agregasi",
    concepts: ["group-by"],
    description: "Mengelompokkan baris sebelum diagregasi — satu baris hasil per kelompok.",
    example: "SELECT distrik, COUNT(*) FROM penduduk GROUP BY distrik;",
  },
  {
    id: "having",
    title: "HAVING",
    topic: "agregasi",
    concepts: ["having"],
    description: "Menyaring hasil SETELAH agregasi — WHERE tidak bisa memakai hasil agregat seperti COUNT(*).",
    example: "SELECT distrik, COUNT(*) AS jumlah FROM penduduk GROUP BY distrik HAVING COUNT(*) > 100;",
  },

  // ── Subquery ───────────────────────────────────────────────────────
  {
    id: "subquery",
    title: "Subquery",
    topic: "subquery",
    concepts: ["subquery"],
    description: "Query di dalam query — hasilnya dipakai sebagai masukan oleh query luar.",
    example: "SELECT * FROM penduduk WHERE nik IN (SELECT nik FROM laporan_kejadian);",
  },
  {
    id: "exists",
    title: "EXISTS",
    topic: "subquery",
    concepts: ["exists"],
    description: "Memeriksa apakah subquery mengembalikan minimal satu baris, tanpa peduli isinya.",
    example: "SELECT * FROM penduduk p WHERE EXISTS (SELECT 1 FROM laporan_kejadian l WHERE l.nik = p.nik);",
  },
  {
    id: "correlated-subquery",
    title: "Correlated subquery",
    topic: "subquery",
    concepts: ["correlated-subquery"],
    description: "Subquery yang merujuk kolom dari query luar, sehingga dijalankan ulang untuk setiap baris.",
    example: "SELECT nama FROM pegawai p WHERE gaji > (SELECT AVG(gaji) FROM pegawai WHERE distrik = p.distrik);",
  },

  // ── CTE ────────────────────────────────────────────────────────────
  {
    id: "cte",
    title: "WITH (CTE)",
    topic: "cte",
    concepts: ["cte"],
    description: "Memberi nama sementara pada subquery supaya query utama lebih mudah dibaca dan dipakai berkali-kali.",
    example: "WITH aktif AS (SELECT * FROM penduduk WHERE status = 'aktif') SELECT * FROM aktif;",
  },
  {
    id: "recursive-cte",
    title: "WITH RECURSIVE",
    topic: "cte",
    concepts: ["recursive-cte"],
    description: "CTE yang memanggil dirinya sendiri — dipakai untuk data hierarkis/berjenjang seperti struktur organisasi.",
    example:
      "WITH RECURSIVE turunan AS (SELECT id FROM pegawai WHERE id = 1 UNION ALL SELECT p.id FROM pegawai p JOIN turunan t ON p.atasan_id = t.id) SELECT * FROM turunan;",
  },

  // ── Window ─────────────────────────────────────────────────────────
  {
    id: "window-over",
    title: "OVER (window function)",
    topic: "window",
    concepts: ["window"],
    description: "Menghitung nilai lintas baris tanpa menyatukannya menjadi satu baris seperti GROUP BY.",
    example: "SELECT nama, gaji, RANK() OVER (ORDER BY gaji DESC) FROM pegawai;",
  },
  {
    id: "row-number",
    title: "ROW_NUMBER",
    topic: "window",
    concepts: ["window"],
    description: "Memberi nomor urut unik ke tiap baris dalam hasil, opsional per kelompok dengan PARTITION BY.",
    example: "SELECT nama, ROW_NUMBER() OVER (ORDER BY nama) FROM pegawai;",
  },
  {
    id: "lag-lead",
    title: "LAG dan LEAD",
    topic: "window",
    concepts: ["window"],
    description:
      "LAG(kolom) mengambil nilai dari baris SEBELUMNYA dalam urutan window, LEAD(kolom) dari baris SESUDAHNYA. Baris pertama tidak punya pendahulu, jadi LAG-nya NULL.",
    example:
      "SELECT waktu, LAG(waktu) OVER (PARTITION BY nomor_hp ORDER BY waktu) AS sebelumnya FROM sinyal;",
  },
  {
    id: "window-frame",
    title: "Bingkai window (ROWS / RANGE BETWEEN)",
    topic: "window",
    concepts: ["window"],
    description:
      "Membatasi baris yang ikut dihitung untuk setiap baris. ROWS BETWEEN 2 PRECEDING AND CURRENT ROW = baris ini dan dua sebelumnya. RANGE BETWEEN 600 PRECEDING AND CURRENT ROW = semua baris yang nilai ORDER BY-nya paling jauh 600 di bawah baris ini (mis. 600 detik bila diurutkan dengan unixepoch).",
    example:
      "SELECT nip, waktu, COUNT(*) OVER (PARTITION BY nip ORDER BY unixepoch(waktu) RANGE BETWEEN 600 PRECEDING AND CURRENT ROW) AS dalam_10_menit FROM akses_berkas;",
    dialect: {
      sqlite: "RANGE dengan angka butuh ORDER BY satu kolom numerik, mis. unixepoch(waktu)",
      postgresql: "RANGE BETWEEN INTERVAL '10 minutes' PRECEDING AND CURRENT ROW (ORDER BY kolom timestamp)",
      mysql: "RANGE BETWEEN INTERVAL 10 MINUTE PRECEDING AND CURRENT ROW (ORDER BY kolom datetime)",
    },
  },

  // ── Tanggal & Waktu ────────────────────────────────────────────────
  {
    id: "strftime",
    title: "strftime",
    topic: "tanggal-waktu",
    concepts: ["date-time"],
    description: "Mengambil atau memformat bagian dari tanggal/waktu, mis. tahun, bulan, atau jam.",
    example: "SELECT strftime('%Y', tanggal) FROM laporan_kejadian;",
    dialect: {
      sqlite: "strftime('%Y', tanggal)",
      postgresql: "EXTRACT(YEAR FROM tanggal)",
      mysql: "YEAR(tanggal)",
    },
  },
  {
    id: "date-now",
    title: "date('now')",
    topic: "tanggal-waktu",
    concepts: ["date-time"],
    description: "Mengambil tanggal hari ini (waktu UTC secara bawaan).",
    example: "SELECT date('now');",
    dialect: { sqlite: "date('now')", postgresql: "CURRENT_DATE", mysql: "CURDATE()" },
  },
  {
    id: "julianday",
    title: "julianday",
    topic: "tanggal-waktu",
    concepts: ["date-time"],
    description: "Mengubah tanggal jadi angka hari, berguna untuk menghitung selisih hari antar dua tanggal.",
    example: "SELECT julianday(tanggal_keluar) - julianday(tanggal_masuk) FROM buku_tamu;",
  },
  {
    id: "unixepoch",
    title: "unixepoch",
    topic: "tanggal-waktu",
    concepts: ["date-time"],
    description:
      "Mengubah tanggal-waktu jadi jumlah DETIK sejak 1970. Selisih dua waktu langsung dalam detik, dan cocok dipakai sebagai urutan window dengan RANGE.",
    example: "SELECT unixepoch(waktu_ambil) - unixepoch(waktu_titip) AS detik FROM titipan;",
    dialect: {
      sqlite: "unixepoch(waktu), atau CAST(strftime('%s', waktu) AS INTEGER) di versi lama",
      postgresql: "EXTRACT(EPOCH FROM waktu)",
      mysql: "UNIX_TIMESTAMP(waktu)",
    },
  },
  {
    id: "rentang-tumpang-tindih",
    title: "Rentang waktu yang tumpang tindih",
    topic: "tanggal-waktu",
    concepts: ["date-time", "self-join"],
    description:
      "Dua rentang [mulai, selesai] bertumpang tindih bila masing-masing mulai sebelum yang lain selesai: a.mulai < b.selesai AND b.mulai < a.selesai. Bila selesai boleh NULL (masih berlangsung), ganti dulu dengan COALESCE, karena perbandingan dengan NULL tidak pernah TRUE.",
    example:
      "SELECT b.nomor_hp FROM log_perangkat a JOIN log_perangkat b ON b.imei = a.imei AND b.id <> a.id WHERE a.mulai < COALESCE(b.selesai, '9999-12-31') AND b.mulai < COALESCE(a.selesai, '9999-12-31');",
  },

  // ── Teks ───────────────────────────────────────────────────────────
  {
    id: "concat",
    title: "Gabung teks ( || )",
    topic: "teks",
    concepts: ["string-fn"],
    description: "Menggabungkan dua teks atau lebih menjadi satu.",
    example: "SELECT nama || ' - ' || distrik FROM penduduk;",
    dialect: {
      sqlite: "nama || ' ' || kota",
      postgresql: "nama || ' ' || kota, atau CONCAT()",
      mysql: "CONCAT(nama, ' ', kota) — || berarti OR secara bawaan",
    },
  },
  {
    id: "upper-lower",
    title: "UPPER / LOWER",
    topic: "teks",
    concepts: ["string-fn"],
    description: "Mengubah teks menjadi huruf besar atau kecil semua.",
    example: "SELECT UPPER(nama) FROM penduduk;",
  },
  {
    id: "length",
    title: "LENGTH",
    topic: "teks",
    concepts: ["string-fn"],
    description: "Menghitung panjang sebuah teks.",
    example: "SELECT nama FROM penduduk WHERE LENGTH(nik) != 16;",
  },
  {
    id: "substr",
    title: "SUBSTR",
    topic: "teks",
    concepts: ["string-fn"],
    description: "Mengambil sebagian teks mulai dari posisi tertentu.",
    example: "SELECT SUBSTR(nik, 1, 4) AS kode_wilayah FROM penduduk;",
  },
  {
    id: "replace",
    title: "REPLACE",
    topic: "teks",
    concepts: ["string-fn"],
    description:
      "Mengganti semua kemunculan sebuah potongan teks. Tumpuk beberapa REPLACE untuk merapikan data yang diketik bebas, misalnya membuang strip, spasi, dan titik dari nomor HP.",
    example: "SELECT REPLACE(REPLACE(REPLACE(nomor_kontak, '-', ''), ' ', ''), '.', '') AS nomor FROM catatan_wisnu;",
  },

  // ── JSON ───────────────────────────────────────────────────────────
  {
    id: "json-extract",
    title: "json_extract",
    topic: "json",
    concepts: ["json"],
    description:
      "Mengambil satu nilai dari teks JSON memakai path: '$.kunci' untuk isi objek, '$[0]' untuk elemen pertama array, '$.a.b' untuk objek bersarang.",
    example: "SELECT json_extract(payload, '$.metode') AS metode FROM log_kunci;",
    dialect: {
      sqlite: "json_extract(kolom, '$.kunci') atau kolom ->> '$.kunci'",
      postgresql: "kolom ->> 'kunci' (kolom bertipe json/jsonb)",
      mysql: "JSON_UNQUOTE(JSON_EXTRACT(kolom, '$.kunci')) atau kolom ->> '$.kunci'",
    },
  },
  {
    id: "json-arrow",
    title: "Operator -> dan ->>",
    topic: "json",
    concepts: ["json"],
    description:
      "Singkatan json_extract. ->> menghasilkan nilai SQL biasa (teks/angka) yang siap dibandingkan; -> menghasilkan potongan JSON.",
    example: "SELECT payload ->> '$.aksi' FROM log_kunci WHERE payload ->> '$.baterai' < 20;",
  },
  {
    id: "json-each",
    title: "json_each",
    topic: "json",
    concepts: ["json"],
    description:
      "Membongkar array (atau objek) JSON menjadi baris-baris. Dipakai seperti tabel di FROM; isi tiap elemen ada di kolom value.",
    example: "SELECT k.kode, j.value AS izin FROM kunci_tamu AS k, json_each(k.izin) AS j;",
    dialect: {
      sqlite: "FROM t, json_each(t.kolom) AS j",
      postgresql: "FROM t, jsonb_array_elements_text(t.kolom) AS j(value)",
      mysql: "FROM t, JSON_TABLE(t.kolom, '$[*]' COLUMNS (value TEXT PATH '$')) AS j",
    },
  },
  {
    id: "json-array-length",
    title: "json_array_length",
    topic: "json",
    concepts: ["json"],
    description: "Menghitung jumlah elemen sebuah array JSON.",
    example: "SELECT kode, json_array_length(izin) AS jumlah_izin FROM kunci_tamu;",
  },

  // ── Menulis (Season 2, mode tulis) ─────────────────────────────────
  {
    id: "insert-values",
    title: "INSERT … VALUES",
    topic: "menulis",
    concepts: ["insert"],
    description:
      "Menambah satu baris baru. Sebutkan nama tabel dan kolom yang diisi, lalu nilainya di VALUES dengan urutan yang sama. Teks ditulis di antara tanda petik tunggal.",
    example: "INSERT INTO catatan (judul, isi)\nVALUES ('Saksi kedua', 'Melihat mobil putih pukul 21.10');",
  },
  {
    id: "insert-multi",
    title: "Beberapa baris sekaligus",
    topic: "menulis",
    concepts: ["insert"],
    description: "Satu INSERT bisa memuat beberapa baris: pisahkan tiap kurung nilai dengan koma.",
    example: "INSERT INTO catatan (judul, isi) VALUES\n  ('Saksi pertama', 'Mendengar teriakan'),\n  ('Saksi kedua', 'Melihat mobil putih');",
  },
  {
    id: "insert-select",
    title: "INSERT … SELECT",
    topic: "menulis",
    concepts: ["insert-select", "insert"],
    description:
      "Menyalin hasil SELECT ke tabel lain: setiap baris hasil menjadi satu baris baru. Urutan kolom SELECT harus sama dengan daftar kolom INSERT, dan kolom boleh diubah dulu (mis. lower, ||). Susun SELECT-nya dulu, periksa hasilnya, baru tambahkan INSERT di depannya.",
    example:
      "INSERT INTO arsip (nomor, judul, tahun)\nSELECT nomor, upper(judul), 2025\nFROM laporan\nWHERE nomor NOT IN (SELECT nomor FROM arsip);",
  },
  {
    id: "insert-default",
    title: "Kolom yang tidak disebut",
    topic: "menulis",
    concepts: ["insert"],
    description:
      "Kolom yang tidak disebut di INSERT diisi nilai DEFAULT-nya, atau NULL bila tidak punya DEFAULT. Kolom INTEGER PRIMARY KEY yang dikosongkan otomatis mendapat nomor berikutnya.",
    example: "-- id dan status terisi sendiri\nINSERT INTO tiket (judul) VALUES ('Lampu jalan mati');",
  },
  {
    id: "constraint",
    title: "Aturan tabel (constraint)",
    topic: "menulis",
    concepts: ["insert", "insert-select"],
    description:
      "PRIMARY KEY dan UNIQUE menolak nilai ganda, NOT NULL menolak nilai kosong, CHECK menolak nilai di luar aturan (huruf besar-kecil dibedakan), dan FOREIGN KEY menolak rujukan ke baris yang tidak ada. Bila satu baris saja melanggar, seluruh perintah dibatalkan dan tidak ada yang tersimpan.",
    example: "-- kolom kategori hanya menerima huruf kecil:\n-- 'Jalan' ditolak CHECK, 'jalan' diterima\nINSERT INTO tiket (judul, kategori) VALUES ('Jalan rusak', 'jalan');",
    dialect: {
      sqlite: "FOREIGN KEY aktif setelah PRAGMA foreign_keys = ON (di game ini sudah aktif)",
      postgresql: "FOREIGN KEY selalu aktif",
      mysql: "FOREIGN KEY aktif di tabel InnoDB",
    },
  },
  {
    id: "insert-or-ignore",
    title: "INSERT OR IGNORE",
    topic: "menulis",
    concepts: ["insert", "insert-select"],
    description:
      "Melewati baris yang bentrok dengan PRIMARY KEY atau UNIQUE, alih-alih membatalkan seluruh perintah. Baris lain tetap masuk.",
    example: "INSERT OR IGNORE INTO arsip (nomor, judul)\nSELECT nomor, judul FROM laporan;",
    dialect: {
      sqlite: "INSERT OR IGNORE INTO ...",
      postgresql: "INSERT INTO ... ON CONFLICT DO NOTHING",
      mysql: "INSERT IGNORE INTO ...",
    },
  },
];
