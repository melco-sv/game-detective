/**
 * Level Mudah: "Festival Lampion Rawa Teratai" (docs/05-level.md).
 * Tiga minggu menjelang festival, delapan gangguan kecil. Tiap pelaku dibayar
 * lewat amplop bergambar bunga teratai; Bab 8 menemukan pemberinya.
 * Bab 9-12 (mudah-lanjutan.ts) menemukan orang di baliknya; Bab 13-16
 * (mudah-13-16.ts) terjadi dalam satu malam sesudah sidang; Bab 17-24
 * (mudah-akhir.ts) adalah kasus Pasar Apung sebulan kemudian.
 */
import { dt, hari, hm, numbered, table, world, type ChapterDef, type LevelDef, type Sql } from "./lib";
import { mudah13sampai16 } from "./mudah-13-16";
import { mudahLanjutan } from "./mudah-lanjutan";
import { mudahAkhir } from "./mudah-akhir";

const PENDUDUK_NIK = "FK penduduk.nik" as const;

// ─────────────────────────── Bab 1 ───────────────────────────
function bab1(): ChapterDef {
  const w = world(70101);
  const pelaku = w.orang("Karsono Wiguna", "L", "1975-04-12", "Kuli angkut", "Rawa Teratai");
  const wening = w.orang("Wening Astuti", "P", "1990-08-03", "Perajin lampion", "Rawa Teratai");
  const darto = w.orang("Darto Suwignyo", "L", "1968-01-20", "Penjaga gudang", "Rawa Teratai");
  const mirna = w.orang("Mirna Kusumawati", "P", "1984-11-09", "Pedagang", "Rawa Teratai");
  const lain = w.warga(26);
  const T = "2027-01-08";
  const buku: Sql[][] = [
    [T, darto.nama, darto.nik, "Jaga gudang", "15:00", "23:00", "senter"],
    [T, wening.nama, wening.nik, "Menyetor lampion", "16:10", "17:05", "kardus"],
    [T, mirna.nama, mirna.nik, "Mengambil kain bekas", "17:20", "18:10", "karung"],
    [T, lain[0]!.nama, lain[0]!.nik, "Mengantar beras panitia", "18:30", "19:15", "karung"],
    [T, pelaku.nama, pelaku.nik, "Merapikan rak", "19:40", "21:25", "karung"],
    [T, lain[1]!.nama, lain[1]!.nik, "Menghitung stok bambu", "19:05", "20:40", "buku catatan"],
  ];
  for (let d = -6; d <= 1; d++) {
    if (d === 0) continue;
    for (let k = w.int(3, 5); k > 0; k--) {
      const o = w.pick(lain);
      const m = w.int(540, 1200);
      buku.push([hari(T, d), o.nama, o.nik, w.pick(["Menyetor lampion", "Mengambil bambu", "Menghitung stok", "Membersihkan gudang"]), hm(m), hm(m + w.int(15, 100)), w.pick(["kardus", "karung", "tas", "tidak ada"])]);
    }
  }
  const laporan: Sql[][] = [
    [T, "Gudang Festival", "Kehilangan", "40 lampion teratai hilang. Tetangga melihat seseorang memanggul karung keluar gudang setelah pukul 20.00."],
    ["2027-01-05", "Gudang Festival", "Kerusakan", "Kunci pintu belakang macet, sudah diperbaiki."],
    [T, "Pasar Rawa Teratai", "Kehilangan", "Timbangan pedagang ikan hilang."],
    ["2027-01-07", "Balai Kampung", "Keributan", "Rebutan kursi rapat panitia."],
    ["2027-01-06", "Dermaga Kecil", "Kehilangan", "Dayung perahu lomba hanyut."],
    ["2027-01-09", "Balai Kampung", "Kehilangan", "Mikrofon rapat tertinggal di angkot."],
    ["2027-01-04", "Pasar Rawa Teratai", "Kerusakan", "Atap kios bocor."],
  ];
  return {
    slug: "lampion-yang-hilang-di-gudang",
    title: "Lampion yang Hilang di Gudang",
    tagline: "Empat puluh lampion lenyap dalam satu karung.",
    synopsis: "Tiga minggu menjelang Festival Lampion, 40 lampion teratai hilang dari gudang kampung. Buku gudang mencatat siapa yang masuk, kapan keluar, dan apa yang dibawanya.",
    minutes: 10,
    date: "2027-01-09",
    district: "Rawa Teratai",
    briefing: `
      **Rawa Teratai, Sabtu 9 Januari 2027 — 08.00 WIB**

      Selamat datang di Pos DID Rawa Teratai, kampung di tepi rawa yang setiap akhir Januari menyalakan seribu lampion. Hari ini hari pertamamu sebagai penyidik magang.

      Bu Ratih Kumala, kepala pos, sudah menunggu dengan dua gelas teh. "Semalam 40 lampion teratai hilang dari gudang festival," katanya. "Tiga minggu lagi festivalnya. Tanpa lampion itu, barisan pembuka tidak ada."

      Tegar, analis pos yang usianya tidak jauh darimu, memutar laptopnya ke arahmu. "Arsip laporan dan buku gudang sudah saya masukkan ke database. Kamu tinggal bertanya dengan SQL. Pelan-pelan saja, kita mulai dari laporannya."
    `,
    tables: [
      w.penduduk(),
      table("laporan", "Arsip Laporan", "dokumen", "Laporan warga yang masuk ke pos.", [
        ["id", "INTEGER", "Nomor laporan", "PK"],
        ["tanggal", "TEXT", "YYYY-MM-DD"],
        ["lokasi", "TEXT", "Tempat kejadian"],
        ["jenis", "TEXT", "Jenis laporan"],
        ["keterangan", "TEXT", "Uraian singkat"],
      ], numbered(laporan)),
      table("buku_gudang", "Buku Gudang", "buku", "Catatan orang yang masuk gudang festival dan barang bawaannya saat keluar.", [
        ["id", "INTEGER", "Nomor catatan", "PK"],
        ["tanggal", "TEXT", "YYYY-MM-DD"],
        ["nama", "TEXT", "Nama pengunjung"],
        ["nik", "TEXT", "NIK pengunjung", PENDUDUK_NIK],
        ["keperluan", "TEXT", "Keperluan"],
        ["jam_masuk", "TEXT", "HH:MM"],
        ["jam_keluar", "TEXT", "HH:MM"],
        ["bawaan", "TEXT", "Barang yang dibawa keluar"],
      ], numbered(buku)),
    ],
    steps: [
      {
        id: "laporan-gudang", title: "Baca laporannya", concepts: ["select", "where"], tables: ["laporan"], rows: 2,
        story: `"Jangan percaya cerita orang di warung," kata Bu Ratih. "Baca dulu yang tertulis. Semua laporan soal gudang itu, tampilkan."`,
        objective: "Tampilkan SEMUA kolom dari sheet laporan untuk lokasi 'Gudang Festival'.",
        starter: "SELECT * FROM laporan;",
        solution: `
          SELECT *
          FROM laporan
          WHERE lokasi = '«Gudang Festival»';`,
        mistakes: [["SELECT * FROM laporan", "Semua laporan ikut tampil. Saring dengan WHERE lokasi = '...'."], ["SELECT * FROM laporan WHERE jenis = 'Kehilangan'", "Itu semua laporan kehilangan di kampung. Yang dicari laporan dari satu lokasi: Gudang Festival."]],
        h1: "Cukup satu sheet dan satu syarat: tempat kejadiannya.",
        h2: "Sheet `laporan`, kolom `lokasi`. Teks ditulis di antara tanda kutip tunggal.",
        explain: ["`SELECT *` mengambil semua kolom.", "`WHERE lokasi = '...'` hanya menyisakan baris dari gudang."],
        done: "Lampion hilang pada 8 Januari. Saksi melihat seseorang memanggul karung setelah pukul 20.00.",
        note: "Laporan gudang festival",
      },
      {
        id: "tamu-malam-itu", title: "Siapa masuk gudang", concepts: ["select", "where"], tables: ["buku_gudang"], rows: 6, key: "nik",
        story: `Tegar membuka buku gudang. "Penjaganya rajin mencatat. Lihat siapa saja yang masuk pada hari lampion itu hilang."`,
        objective: "Siapa saja yang masuk gudang pada tanggal 2027-01-08? Tampilkan nama, nik, jam_keluar, dan bawaan dari buku_gudang.",
        solution: `
          SELECT nama, nik, jam_keluar, bawaan
          FROM buku_gudang
          WHERE tanggal = '«2027-01-08»';`,
        mistakes: [["SELECT nama, nik, jam_keluar, bawaan FROM buku_gudang", "Catatan dari hari lain ikut terbawa. Saring tanggalnya."]],
        h1: "Ambil beberapa kolom saja, lalu saring harinya.",
        h2: "Sheet `buku_gudang`, kolom `tanggal` dengan format `'YYYY-MM-DD'`.",
        explain: ["Nama kolom dipisah koma setelah `SELECT`.", "Tanggal ditulis sebagai teks: `'2027-01-08'`."],
        done: "Enam orang masuk hari itu. Barang bawaannya berbeda-beda.",
        note: "Pengunjung gudang 8 Januari",
      },
      {
        id: "karung", title: "Yang membawa karung", concepts: ["where"], tables: ["buku_gudang"], rows: 3, key: "nik",
        story: `"Saksi bilang karung," Bu Ratih mengingatkan. "Bukan kardus, bukan tas."`,
        objective: "Dari pengunjung tanggal 2027-01-08, tampilkan nama, nik, dan jam_keluar orang yang bawaannya 'karung'.",
        solution: `
          SELECT nama, nik, jam_keluar
          FROM buku_gudang
          WHERE tanggal = '2027-01-08'
            AND bawaan = '«karung»';`,
        mistakes: [["SELECT nama, nik, jam_keluar FROM buku_gudang WHERE bawaan = 'karung'", "Karung dari hari lain ikut tampil. Gabungkan dengan syarat tanggal memakai AND."]],
        h1: "Dua syarat harus benar bersamaan.",
        h2: "Pakai query sebelumnya, lalu tambahkan `AND` dan kolom `bawaan`.",
        explain: ["`AND` berarti kedua syarat wajib terpenuhi."],
        done: "Tiga orang keluar membawa karung. Sekarang cocokkan jamnya.",
        note: "Pembawa karung",
      },
      {
        id: "setelah-jam-delapan", title: "Setelah pukul delapan", concepts: ["where"], tables: ["buku_gudang"], rows: 1, key: "nama",
        story: `"Mirna mengambil kain bekas, itu sudah biasa," kata Tegar. "Tapi saksi melihatnya setelah pukul delapan malam. Siapa yang masih di sana?"`,
        objective: "Siapa yang keluar SETELAH pukul 20:00 pada 2027-01-08 dengan membawa karung? Tampilkan nama, nik, dan jam_keluar.",
        solution: `
          SELECT nama, nik, jam_keluar
          FROM buku_gudang
          WHERE tanggal = '2027-01-08'
            AND bawaan = 'karung'
            AND jam_keluar > '«20:00»';`,
        mistakes: [["SELECT nama, nik, jam_keluar FROM buku_gudang WHERE tanggal = '2027-01-08' AND jam_keluar > '20:00'", "Tidak semuanya membawa karung. Pertahankan syarat bawaannya."], ["SELECT nama, nik, jam_keluar FROM buku_gudang WHERE tanggal = '2027-01-08' AND bawaan = 'karung' AND jam_keluar < '20:00'", "Itu yang keluar SEBELUM pukul delapan. Balik tandanya."]],
        h1: "Jam berformat HH:MM bisa dibandingkan dengan > dan <.",
        h2: "Tambahkan syarat ketiga pada kolom `jam_keluar`.",
        explain: ["`jam_keluar > '20:00'` berarti lebih malam dari pukul delapan.", "Tiga syarat digabung dengan `AND`."],
        done: "Hanya satu nama yang tersisa. Saatnya mengajukan laporan.",
        note: "Keluar malam membawa karung",
      },
    ],
    culprit: pelaku.nama,
    wrong: [
      [mirna.nama, "Mirna memang membawa karung, tapi isinya kain bekas dan ia sudah pulang pukul 18.10."],
      [darto.nama, "Darto penjaga gudang. Ia pulang malam karena memang bertugas, dan hanya membawa senter."],
      [wening.nama, "Wening justru pembuat lampion itu. Ia datang untuk menyetor, dan keluar sore hari."],
    ],
    defaultWrong: "Orang ini tidak cocok dengan keterangan saksi: membawa karung dan keluar setelah pukul 20.00 pada 8 Januari.",
    subtitle: "Satu karung, satu jam, satu nama. Kasus pertamamu ditutup, Penyidik.",
    epilogue: `
      Karsono Wiguna membuka pintu rumahnya dengan wajah lelah. Keempat puluh lampion itu masih utuh di bawah dipannya, ditutup terpal.

      "Saya tidak menjualnya," katanya. "Saya cuma disuruh menyimpannya sampai festival lewat." Dari saku bajunya ia mengeluarkan amplop kosong. Di sudutnya ada cap kecil bergambar bunga teratai. Ia tidak tahu siapa pengirimnya; amplop itu sudah ada di bawah pintu.

      Sore harinya lampion-lampion itu kembali tergantung di gudang. Wening memeriksanya satu per satu sambil bersenandung.

      Bu Ratih menempelkan amplop itu di papan. "Orang mencuri untuk dijual, itu biasa," katanya. "Orang mencuri untuk *disimpan*, itu aneh. Simpan amplop ini baik-baik."
    `,
  };
}

// ─────────────────────────── Bab 2 ───────────────────────────
function bab2(): ChapterDef {
  const w = world(70202);
  const pelaku = w.orang("Yanuar Prakosa", "L", "1989-02-17", "Pembuat spanduk", "Rawa Teratai");
  const bendahara = w.orang("Sulastri Ningtyas", "P", "1971-06-30", "Bendahara panitia", "Rawa Teratai");
  const tukang = w.orang("Jumadi Wiyono", "L", "1966-09-14", "Tukang kayu", "Rawa Teratai");
  const bakri = w.orang("Bakri Alamsyah", "L", "1980-12-05", "Pemilik toko cat", "Tirtamaya");
  const lain = w.warga(14);
  const kas: Sql[][] = [];
  const kuitansi: Sql[][] = [];
  let id = 0;
  const keluar = (tgl: string, ket: string, jumlah: number, toko: string, penerima: string) => {
    id++;
    kas.push([id, tgl, "keluar", ket, jumlah]);
    kuitansi.push([`KW-${String(id).padStart(3, "0")}`, id, tgl, toko, penerima]);
  };
  const masuk = (tgl: string, ket: string, jumlah: number) => {
    id++;
    kas.push([id, tgl, "masuk", ket, jumlah]);
  };
  masuk("2026-12-20", "Sumbangan warga RW 1", 4_200_000);
  masuk("2026-12-21", "Sumbangan warga RW 2", 3_850_000);
  keluar("2026-12-22", "Bambu lampion", 1_250_000, "UD Bambu Asri", tukang.nama);
  keluar("2026-12-23", "Cat lampion", 450_000, "Toko Warna Jaya", bendahara.nama);
  keluar("2026-12-24", "Konsumsi rapat", 380_000, "Warung Bu Tin", lain[0]!.nama);
  masuk("2026-12-28", "Bantuan kelurahan", 7_500_000);
  keluar("2026-12-29", "Cat lampion", 475_000, "Toko Warna Jaya", bendahara.nama);
  keluar("2026-12-30", "Sewa panggung (uang muka)", 3_000_000, "CV Panggung Ria", bendahara.nama);
  keluar("2027-01-02", "Cat lampion", 1_850_000, "Toko Warna Jaya", tukang.nama);
  keluar("2027-01-03", "Kertas minyak", 620_000, "Toko Sumber Kertas", lain[1]!.nama);
  keluar("2027-01-05", "Cat lampion", 2_400_000, "Toko Warna Jaya", pelaku.nama);
  keluar("2027-01-06", "Paku dan kawat", 185_000, "UD Bambu Asri", tukang.nama);
  keluar("2027-01-07", "Cat lampion", 1_600_000, "Toko Cat Mandiri", lain[2]!.nama);
  keluar("2027-01-08", "Konsumsi rapat", 410_000, "Warung Bu Tin", lain[0]!.nama);
  masuk("2027-01-09", "Sumbangan pedagang pasar", 2_900_000);
  keluar("2027-01-10", "Cat lampion", 430_000, "Toko Warna Jaya", bendahara.nama);
  keluar("2027-01-11", "Sewa pengeras suara", 1_500_000, "Suara Merdu Audio", lain[3]!.nama);
  return {
    slug: "kas-panitia-yang-menyusut",
    title: "Kas Panitia yang Menyusut",
    tagline: "Harga cat naik empat kali lipat. Tokonya sedang tutup.",
    synopsis: "Uang kas panitia festival lebih cepat habis dari rencana. Di antara puluhan pengeluaran ada satu kuitansi dari toko yang hari itu tidak buka.",
    minutes: 12,
    date: "2027-01-12",
    district: "Rawa Teratai",
    briefing: `
      **Rawa Teratai, Selasa 12 Januari 2027 — 16.30 WIB**

      Bu Sulastri, bendahara panitia, datang ke pos sambil memeluk buku kas. Matanya merah. "Saya hitung tiga kali. Uangnya kurang dari rencana, padahal semua ada kuitansinya."

      Bu Ratih menenangkannya. "Kalau semua ada kuitansinya, berarti salah satu kuitansinya bohong."

      "Buku kas dan kuitansi sudah saya ketik semua," kata Tegar. "Satu hal lagi dari pasar: Toko Warna Jaya tutup tanggal 4 sampai 6 Januari. Pemiliknya, Pak Bakri, menikahkan anaknya." Ia menoleh ke arahmu. "Mulai dari pengeluaran yang paling besar?"
    `,
    tables: [
      w.penduduk(),
      table("kas", "Buku Kas", "bank", "Uang masuk dan keluar kas panitia.", [
        ["id", "INTEGER", "Nomor catatan", "PK"],
        ["tanggal", "TEXT", "YYYY-MM-DD"],
        ["jenis", "TEXT", "'masuk' atau 'keluar'"],
        ["keterangan", "TEXT", "Untuk apa"],
        ["jumlah", "INTEGER", "Rupiah"],
      ], kas),
      table("kuitansi", "Kuitansi", "dokumen", "Bukti untuk setiap uang keluar.", [
        ["nomor", "TEXT", "Nomor kuitansi", "PK"],
        ["kas_id", "INTEGER", "Nomor catatan di buku kas", "FK kas.id"],
        ["tanggal", "TEXT", "Tanggal belanja (YYYY-MM-DD)"],
        ["toko", "TEXT", "Nama toko"],
        ["pembeli", "TEXT", "Yang berbelanja dan menerima uang"],
      ], kuitansi),
    ],
    steps: [
      {
        id: "lima-terbesar", title: "Lima pengeluaran terbesar", concepts: ["where", "order-by", "limit"], tables: ["kas"], rows: 5, ordered: true,
        story: `"Uang besar meninggalkan jejak besar," kata Bu Ratih. "Tunjukkan lima pengeluaran terbesar, dari yang paling mahal."`,
        objective: "Tampilkan 5 catatan kas berjenis 'keluar' dengan jumlah TERBESAR, urut dari yang terbesar. Kolom: id, tanggal, keterangan, jumlah.",
        solution: `
          SELECT id, tanggal, keterangan, jumlah
          FROM kas
          WHERE jenis = '«keluar»'
          ORDER BY «jumlah DESC»
          LIMIT «5»;`,
        mistakes: [["SELECT id, tanggal, keterangan, jumlah FROM kas ORDER BY jumlah DESC LIMIT 5", "Uang masuk ikut tampil. Saring dulu jenisnya."], ["SELECT id, tanggal, keterangan, jumlah FROM kas WHERE jenis = 'keluar' ORDER BY jumlah LIMIT 5", "Itu lima yang paling kecil. Tambahkan DESC."]],
        h1: "Saring uang keluar, urutkan, lalu ambil beberapa baris teratas.",
        h2: "Sheet `kas`: `WHERE`, lalu `ORDER BY jumlah DESC`, lalu `LIMIT`.",
        explain: ["`DESC` mengurutkan dari besar ke kecil.", "`LIMIT 5` mengambil lima baris pertama."],
        done: "Panggung memang mahal. Tapi cat lampion muncul tiga kali di daftar teratas?",
        note: "Lima pengeluaran terbesar",
      },
      {
        id: "cat-mahal", title: "Cat yang terlalu mahal", concepts: ["where"], tables: ["kas"], rows: 3, key: "id",
        story: `Bu Sulastri mengernyit. "Sekali beli cat paling-paling empat ratus ribuan."`,
        objective: "Cari pembelian 'Cat lampion' yang jumlahnya lebih dari 1000000. Tampilkan id, tanggal, dan jumlah.",
        solution: `
          SELECT id, tanggal, jumlah
          FROM kas
          WHERE keterangan = '«Cat lampion»'
            AND jumlah > «1000000»;`,
        mistakes: [["SELECT id, tanggal, jumlah FROM kas WHERE keterangan = 'Cat lampion'", "Pembelian cat yang wajar ikut tampil. Batasi jumlahnya."], ["SELECT id, tanggal, jumlah FROM kas WHERE jumlah > 1000000", "Semua transaksi besar ikut tampil. Yang dicari hanya cat lampion."]],
        h1: "Satu syarat untuk nama barangnya, satu lagi untuk harganya.",
        h2: "Sheet `kas`, kolom `keterangan` dan `jumlah`. Angka ditulis tanpa titik dan tanpa kutip.",
        explain: ["Teks memakai kutip tunggal, angka tidak.", "`>` berarti lebih besar dari."],
        done: "Tiga pembelian cat mencurigakan. Catat nomor id-nya: 9, 11, dan 13.",
        note: "Tiga pembelian cat yang mahal",
      },
      {
        id: "tiga-kuitansi", title: "Tiga kuitansi", concepts: ["where", "in"], tables: ["kuitansi", "kas"], rows: 3, key: "nomor",
        story: `"Setiap uang keluar ada kuitansinya," kata Tegar. "Ambil tiga kuitansi untuk tiga catatan itu sekaligus. Ada cara yang lebih singkat daripada tiga kali OR."`,
        objective: "Tampilkan nomor, tanggal, toko, dan pembeli dari kuitansi yang kas_id-nya 9, 11, atau 13.",
        solution: `
          SELECT nomor, tanggal, toko, pembeli
          FROM kuitansi
          WHERE kas_id IN («9, 11, 13»);`,
        pass: ["SELECT * FROM kuitansi WHERE kas_id = 9 OR kas_id = 11 OR kas_id = 13"],
        mistakes: [["SELECT nomor, tanggal, toko, pembeli FROM kuitansi WHERE toko = 'Toko Warna Jaya'", "Itu semua kuitansi dari satu toko. Cari berdasarkan tiga nomor kas_id."]],
        h1: "Cocokkan satu kolom dengan beberapa nilai sekaligus.",
        h2: "Sheet `kuitansi`, kolom `kas_id`, kata kunci `IN (...)`.",
        explain: ["`IN (9, 11, 13)` sama dengan tiga syarat yang digabung `OR`."],
        done: "Tiga pembeli, dua toko. Ingat kata Tegar soal toko yang tutup?",
        note: "Kuitansi pembelian cat",
      },
      {
        id: "toko-tutup", title: "Belanja di toko tutup", concepts: ["where", "between"], tables: ["kuitansi"], rows: 1, key: "pembeli",
        story: `"Harga cat memang bisa naik kalau belinya banyak," kata Bu Ratih. "Tapi tidak ada orang yang bisa belanja di toko yang tutup."`,
        objective: "Toko Warna Jaya tutup 2027-01-04 sampai 2027-01-06. Cari kuitansi dari 'Toko Warna Jaya' di rentang tanggal itu. Tampilkan nomor, tanggal, dan pembeli.",
        solution: `
          SELECT nomor, tanggal, pembeli
          FROM kuitansi
          WHERE toko = '«Toko Warna Jaya»'
            AND tanggal BETWEEN '«2027-01-04»' AND '«2027-01-06»';`,
        mistakes: [["SELECT nomor, tanggal, pembeli FROM kuitansi WHERE tanggal BETWEEN '2027-01-04' AND '2027-01-06'", "Ada kuitansi dari toko lain yang memang buka. Saring nama tokonya."], ["SELECT nomor, tanggal, pembeli FROM kuitansi WHERE toko = 'Toko Warna Jaya'", "Toko itu buka di hari lain. Batasi ke tanggal saat tokonya tutup."]],
        h1: "Gabungkan nama toko dengan rentang tanggal tutupnya.",
        h2: "Sheet `kuitansi`: kolom `toko`, dan `tanggal BETWEEN ... AND ...`.",
        explain: ["`BETWEEN a AND b` mencakup kedua batasnya.", "Tanggal `YYYY-MM-DD` bisa dibandingkan langsung sebagai teks."],
        done: "Satu kuitansi ditulis pada hari toko itu kosong. Nama pembelinya jelas.",
        note: "Kuitansi dari toko yang tutup",
      },
    ],
    culprit: pelaku.nama,
    wrong: [
      [tukang.nama, "Jumadi membeli cat dua kali lipat untuk panggung dan gapura. Tokonya buka hari itu, dan barangnya ada."],
      [bendahara.nama, "Bu Sulastri yang melaporkan kasus ini. Semua belanjanya wajar dan tokonya buka."],
      [bakri.nama, "Pak Bakri sedang menikahkan anaknya. Ia bahkan tidak tahu ada kuitansi atas nama tokonya."],
      [lain[2]!.nama, "Pembelian ini dari Toko Cat Mandiri, yang buka seperti biasa."],
    ],
    defaultWrong: "Orang ini tidak punya kuitansi dari toko yang sedang tutup.",
    subtitle: "Kuitansi bisa dicetak sendiri. Hari libur toko tidak.",
    epilogue: `
      Yanuar Prakosa punya mesin cetak spanduk di teras rumahnya. Di tempat sampah sebelahnya, Tegar menemukan lima lembar kuitansi *Toko Warna Jaya* yang gagal cetak.

      "Uangnya masih ada," kata Yanuar cepat-cepat, lalu menyerahkan Rp2.400.000 di dalam amplop. Amplopnya bercap bunga teratai. "Ada yang menaruh amplop ini di mesin cetak saya, isinya tiga ratus ribu dan secarik pesan: *kosongkan kas mereka sedikit demi sedikit*. Saya tidak tahu itu dari siapa."

      Bu Ratih menempelkan amplop kedua di sebelah amplop Karsono. Capnya sama persis.

      "Lampion, lalu uang," gumamnya. "Ada yang tidak ingin festival ini jadi."
    `,
  };
}

// ─────────────────────────── Bab 3 ───────────────────────────
function bab3(): ChapterDef {
  const w = world(70303);
  const pelaku = w.orang("Sri Wahyuningtyas", "P", "1982-05-21", "Pedagang kue", "Rawa Teratai");
  const sri2 = w.orang("Sri Rejeki", "P", "1955-03-08", "Pembuat dodol", "Rawa Teratai");
  const sri3 = w.orang("Sri Hartati", "P", "1993-10-27", "Guru", "Tirtamaya");
  const teguh = w.orang("Teguh Prayoga", "L", "1996-07-15", "Juru foto", "Rawa Teratai");
  const lain = w.warga(40);
  const nomor = (depan: string, belakang: string) => `${depan}${w.int(100000, 999999)}${belakang}`;
  const kontak: Sql[][] = [
    ["085731902244", pelaku.nama, "2027-01-02"],
    [nomor("0857", "44"), teguh.nama, "2024-05-11"],
    [nomor("0857", "44"), lain[0]!.nama, "2023-02-19"],
    [nomor("0812", "44"), sri3.nama, "2021-08-30"],
    [nomor("0813", "07"), sri2.nama, "2019-04-02"],
  ];
  for (const o of lain.slice(1, 30)) kontak.push([nomor(w.pick(["0812", "0813", "0821", "0857", "0896"]), w.pick(["10", "23", "31", "58", "76", "92"])), o.nama, `20${w.int(19, 26)}-${w.pick(["02", "05", "09", "11"])}-1${w.int(0, 9)}`]);
  const isi = ["Besok kerja bakti jam 7 ya", "Siapa yang punya tangga?", "Dodol tahun ini enak sekali", "Jangan lupa iuran kampung", "Ada yang lihat kucing saya?", "Rapat panitia pindah ke balai", "Hujan, jemuran diangkat", "Ada jual gula pasir murah?", "Lampionnya cantik-cantik"];
  const pesan: Sql[][] = [];
  for (let i = 0; i < 60; i++) pesan.push([dt("2027-01-12", i * 47 + w.int(0, 40)), String(w.pick(kontak.slice(5))[0]), w.pick(isi)]);
  pesan.push(["2027-01-13 21:14", "085731902244", "Rahasia dodol Mak Sri: 3 kg gula aren, daun pandan, aduk 6 jam. Silakan disebar"]);
  pesan.push(["2027-01-13 21:16", "085731902244", "Kunci rasanya gula aren dari Kali Jernih, bukan gula pasir"]);
  pesan.push(["2027-01-13 10:02", String(kontak[8]![0]), "Dodol pakai gula aren memang beda ya rasanya"]);
  const dapur: Sql[][] = [
    ["2027-01-11", sri2.nama, "Memasak dodol"],
    ["2027-01-11", teguh.nama, "Memotret untuk poster festival"],
    ["2027-01-12", pelaku.nama, "Memotret buku resep untuk arsip"],
    ["2027-01-12", sri3.nama, "Mengantar daun pandan"],
    ["2027-01-10", lain[0]!.nama, "Mengantar kayu bakar"],
    ["2027-01-12", lain[4]!.nama, "Membeli dodol"],
    ["2027-01-13", lain[6]!.nama, "Mencuci kuali"],
    ["2027-01-09", lain[7]!.nama, "Mengantar gula aren"],
  ];
  return {
    slug: "resep-dodol-yang-bocor",
    title: "Resep Dodol yang Bocor",
    tagline: "Resep 60 tahun tersebar dalam dua menit.",
    synopsis: "Resep rahasia dodol Mak Sri, andalan lomba kuliner festival, tersebar di grup kampung. Nomor pengirimnya baru, tapi potongan teksnya bisa dilacak.",
    minutes: 12,
    date: "2027-01-14",
    district: "Rawa Teratai",
    briefing: `
      **Rawa Teratai, Kamis 14 Januari 2027 — 07.15 WIB**

      Mak Sri Rejeki duduk di kursi pos tanpa berkata apa-apa. Dodolnya sudah enam puluh tahun memenangi lomba festival, dan sejak semalam resepnya dibaca seluruh kampung.

      "Tersebar di grup warga," bisik Tegar. "Pengirimnya memakai nomor yang tidak dikenal siapa pun. Saya sudah mengekspor pesan grup, daftar kontak dari konter pulsa, dan buku tamu dapur Mak Sri."

      Bu Ratih menyodorkan tisu kepada Mak Sri, lalu menoleh kepadamu. "Kita tidak tahu kalimat persisnya. Kita hanya tahu *potongannya*. SQL bisa mencari potongan kata."
    `,
    tables: [
      w.penduduk(),
      table("pesan_grup", "Pesan Grup Warga", "telepon", "Pesan di grup warga Rawa Teratai.", [
        ["id", "INTEGER", "Nomor pesan", "PK"],
        ["waktu", "TEXT", "YYYY-MM-DD HH:MM"],
        ["nomor_hp", "TEXT", "Nomor pengirim"],
        ["isi", "TEXT", "Isi pesan"],
      ], numbered(pesan)),
      table("kontak", "Data Konter Pulsa", "telepon", "Pemilik nomor HP menurut konter pulsa kampung.", [
        ["nomor_hp", "TEXT", "Nomor HP", "PK"],
        ["nama", "TEXT", "Nama pemilik"],
        ["tanggal_aktif", "TEXT", "Tanggal nomor diaktifkan"],
      ], w.shuffle(kontak)),
      table("tamu_dapur", "Buku Tamu Dapur", "buku", "Orang yang masuk dapur Mak Sri.", [
        ["id", "INTEGER", "Nomor catatan", "PK"],
        ["tanggal", "TEXT", "YYYY-MM-DD"],
        ["nama", "TEXT", "Nama tamu"],
        ["keperluan", "TEXT", "Keperluan"],
      ], numbered(dapur)),
    ],
    steps: [
      {
        id: "potongan-resep", title: "Potongan resep", concepts: ["where", "like"], tables: ["pesan_grup"], rows: 3, key: "id",
        story: `"Rahasia dodol saya cuma satu," kata Mak Sri akhirnya. "Gula aren." Tegar mengetik cepat. "Cari pesan yang memuat kata itu."`,
        objective: "Tampilkan id, waktu, nomor_hp, dan isi dari pesan_grup yang isinya MEMUAT kata 'gula aren'.",
        solution: `
          SELECT id, waktu, nomor_hp, isi
          FROM pesan_grup
          WHERE isi LIKE '«%gula aren%»';`,
        mistakes: [["SELECT id, waktu, nomor_hp, isi FROM pesan_grup WHERE isi LIKE '%gula%'", "Pesan soal gula pasir ikut tampil. Cari dua kata lengkapnya: gula aren."], ["SELECT id, waktu, nomor_hp, isi FROM pesan_grup WHERE isi = 'gula aren'", "Tanda = mencari isi yang persis sama. Pakai LIKE dengan % di kedua sisi."]],
        h1: "Kamu hanya tahu sebagian isi pesannya. Ada kata kunci khusus untuk itu.",
        h2: "Sheet `pesan_grup`, kolom `isi`, `LIKE` dengan tanda `%`.",
        explain: ["`%` berarti teks apa saja, berapa pun panjangnya.", "`'%gula aren%'` cocok bila kata itu ada di mana pun."],
        done: "Dua pesan membocorkan resep, dari nomor yang sama. Satu lagi hanya memuji rasanya.",
        note: "Pesan yang memuat gula aren",
      },
      {
        id: "nomor-mirip", title: "Nomor 0857 berakhiran 44", concepts: ["like"], tables: ["kontak"], rows: 3, key: "nomor_hp",
        story: `"Banyak warga menyimpan nomor itu dengan salah," kata Tegar. "Yang mereka ingat: depannya 0857, belakangnya 44. Siapa saja pemilik nomor seperti itu?"`,
        objective: "Tampilkan nomor_hp, nama, dan tanggal_aktif dari kontak yang nomornya diawali '0857' DAN diakhiri '44'.",
        solution: `
          SELECT nomor_hp, nama, tanggal_aktif
          FROM kontak
          WHERE nomor_hp LIKE '«0857%44»';`,
        mistakes: [["SELECT nomor_hp, nama, tanggal_aktif FROM kontak WHERE nomor_hp LIKE '0857%'", "Awalannya benar, tapi akhiran 44 belum disaring."], ["SELECT nomor_hp, nama, tanggal_aktif FROM kontak WHERE nomor_hp LIKE '%44'", "Akhirannya benar, tapi awalan 0857 belum disaring."]],
        h1: "Tanda % juga bisa diletakkan di tengah.",
        h2: "Sheet `kontak`, kolom `nomor_hp`: awalan, lalu `%`, lalu akhiran.",
        explain: ["`'0857%44'` berarti diawali 0857, bebas di tengah, diakhiri 44."],
        done: "Tiga pemilik. Salah satu nomornya baru aktif minggu lalu.",
        note: "Pemilik nomor 0857…44",
      },
      {
        id: "tamu-memotret", title: "Yang memotret di dapur", concepts: ["like"], tables: ["tamu_dapur"], rows: 2, key: "nama",
        story: `Mak Sri menghela napas. "Buku resep saya tidak pernah keluar dapur." Bu Ratih mengangguk. "Berarti ada yang memotretnya di dalam."`,
        objective: "Tampilkan tanggal, nama, dan keperluan dari tamu_dapur yang keperluannya diawali kata 'Memotret'.",
        solution: `
          SELECT tanggal, nama, keperluan
          FROM tamu_dapur
          WHERE keperluan LIKE '«Memotret%»';`,
        mistakes: [["SELECT tanggal, nama, keperluan FROM tamu_dapur WHERE keperluan LIKE '%dodol%'", "Itu tamu yang urusannya dengan dodol. Cari yang keperluannya memotret."]],
        h1: "Awalan kata: tanda % cukup di belakang.",
        h2: "Sheet `tamu_dapur`, kolom `keperluan`.",
        explain: ["`'Memotret%'` cocok dengan semua teks yang diawali Memotret."],
        done: "Teguh memotret untuk poster. Seorang lagi memotret buku resep 'untuk arsip'. Arsip siapa?",
        note: "Tamu yang memotret di dapur",
      },
      {
        id: "sri-yang-mana", title: "Sri yang mana?", concepts: ["where", "like"], tables: ["penduduk"], rows: 1, key: "nama",
        story: `"Kampung ini punya banyak Sri," kata Tegar. "Pastikan orangnya. Tetangga bilang ia berjualan kue."`,
        objective: "Dari penduduk, tampilkan nik, nama, dan pekerjaan orang yang namanya diawali 'Sri' dan pekerjaannya 'Pedagang kue'.",
        solution: `
          SELECT nik, nama, pekerjaan
          FROM penduduk
          WHERE nama LIKE '«Sri%»'
            AND pekerjaan = '«Pedagang kue»';`,
        mistakes: [["SELECT nik, nama, pekerjaan FROM penduduk WHERE nama LIKE 'Sri%'", "Ada beberapa Sri. Tambahkan syarat pekerjaannya."]],
        h1: "Gabungkan pencarian potongan nama dengan satu syarat pasti.",
        h2: "Sheet `penduduk`: kolom `nama` memakai `LIKE`, kolom `pekerjaan` memakai `=`.",
        explain: ["`LIKE` dan `=` boleh digabung dengan `AND`."],
        done: "Satu Sri tersisa: nomornya baru, ia memotret buku resep, dan ia saingan di lomba yang sama.",
        note: "Sri si pedagang kue",
      },
    ],
    culprit: pelaku.nama,
    wrong: [
      [sri2.nama, "Mak Sri adalah pemilik resepnya. Ia korban di kasus ini."],
      [sri3.nama, "Sri Hartati hanya mengantar daun pandan. Nomornya berawalan 0812, bukan 0857."],
      [teguh.nama, "Teguh memotret dodol untuk poster atas permintaan panitia. Nomornya bukan pengirim pesan itu."],
      [lain[0]!.nama, "Nomornya memang mirip, tapi ia hanya mengantar kayu bakar dan tidak memotret apa pun."],
    ],
    defaultWrong: "Orang ini tidak cocok dengan tiga petunjuk: nomor 0857…44, memotret di dapur, dan pedagang kue.",
    subtitle: "Dua kata cukup untuk membocorkan resep, dan cukup untuk menemukan pembocornya.",
    epilogue: `
      Sri Wahyuningtyas menangis bahkan sebelum ditanya. Ia sudah sebelas kali kalah dari dodol Mak Sri. Ketika ada amplop bercap teratai di kiosnya, berisi kartu SIM baru dan uang dua ratus ribu, ia tidak berpikir panjang.

      Mak Sri datang ke kiosnya sore itu. Semua orang menahan napas. Perempuan tua itu mencicipi kue Sri, mengunyah lama, lalu berkata, "Kurang santan. Besok ke dapur saya."

      Lomba dodol tetap diadakan. Tahun ini mereka mendaftar sebagai satu tim.

      Di pos, amplop ketiga menempel di papan. "Pengirimnya tahu persis kelemahan setiap orang," kata Bu Ratih. "Berarti ia mengenal kampung ini dengan baik."
    `,
  };
}

// ─────────────────────────── Bab 4 ───────────────────────────
function bab4(): ChapterDef {
  const w = world(70404);
  const pelaku = w.orang("Bagus Trihandoko", "L", "1994-01-09", "Montir perahu", "Rawa Teratai");
  const manto = w.orang("Manto Sudarsono", "L", "1961-08-25", "Nelayan", "Rawa Teratai");
  const rendi = w.orang("Rendi Kurniadi", "L", "1999-11-30", "Mahasiswa", "Tirtamaya");
  const ningsih = w.orang("Ningsih Wulandari", "P", "1987-04-18", "Guru olahraga", "Rawa Teratai");
  const lain = w.warga(18);
  const namaPerahu = ["Bangau Putih", "Teratai Emas", "Ikan Gabus", "Capung Merah", "Kuntul Perak", "Kodok Ijo", "Naga Rawa", "Belibis", "Buaya Tidur", "Kepiting Batu"];
  const perahu: Sql[][] = namaPerahu.map((n, i) => [i + 1, n, `Tim RT ${i + 1}`, i === 6 ? "bocor" : i === 2 ? "patah" : i === 4 ? "cat pudar" : "baik"]);
  const T = "2027-01-17";
  const kunci: Sql[][] = [
    [dt(T, 18 * 60 + 20), manto.nama, manto.nik, "Mengikat perahu"],
    [dt(T, 20 * 60 + 5), ningsih.nama, ningsih.nik, "Mengambil pelampung"],
    [dt(T, 23 * 60 + 40), pelaku.nama, pelaku.nik, "Memeriksa mesin"],
    [dt(T, 28 * 60 + 15), lain[0]!.nama, lain[0]!.nik, "Berangkat mencari ikan"],
    [dt(T, 17 * 60 + 10), rendi.nama, rendi.nik, "Latihan dayung"],
    [dt(T, 30 * 60 + 30), lain[1]!.nama, lain[1]!.nik, "Latihan dayung"],
  ];
  for (let d = -5; d < 0; d++) for (let k = 0; k < 4; k++) {
    const o = w.pick([...lain, manto, pelaku, rendi]);
    kunci.push([dt(hari(T, d), w.int(300, 1300)), o.nama, o.nik, w.pick(["Latihan dayung", "Mengikat perahu", "Mencari ikan", "Mengecat perahu"])]);
  }
  const alat: Sql[][] = [
    ["2027-01-16", "bor", pelaku.nama, pelaku.nik],
    ["2027-01-15", "gergaji", rendi.nama, rendi.nik],
    ["2027-01-17", "bor", lain[2]!.nama, lain[2]!.nik],
    ["2027-01-10", "bor", manto.nama, manto.nik],
    ["2027-01-11", "gergaji", lain[3]!.nama, lain[3]!.nik],
    ["2027-01-16", "palu", ningsih.nama, ningsih.nik],
    ["2027-01-17", "kuas", lain[0]!.nama, lain[0]!.nik],
    ["2027-01-15", "tang", manto.nama, manto.nik],
    ["2027-01-14", "meteran", lain[5]!.nama, lain[5]!.nik],
  ];
  return {
    slug: "perahu-nomor-tujuh",
    title: "Perahu Nomor Tujuh",
    tagline: "Naga Rawa bocor semalam sebelum latihan akhir.",
    synopsis: "Dua perahu lomba rusak sebelum gladi. Lubangnya bulat sempurna, buatan alat. Buku kunci dermaga dan daftar pinjam alat menyimpan nama yang sama.",
    minutes: 12,
    date: "2027-01-18",
    district: "Rawa Teratai",
    briefing: `
      **Dermaga Rawa Teratai, Senin 18 Januari 2027 — 06.45 WIB**

      Perahu lomba nomor tujuh, *Naga Rawa*, tenggelam sampai ke bibirnya. Pak Manto menunjuk lubang di lambungnya: bulat, rapi, sebesar ibu jari.

      "Ini bukan karang," kata Bu Ratih sambil jongkok. "Karang tidak punya mata bor."

      "Dermaga dikunci setiap malam," kata Tegar. "Siapa pun yang masuk harus mengambil kunci di pos ronda dan ditulis di buku. Alat-alat pertukangan juga dipinjam dari balai kampung, ada daftarnya."

      Bu Ratih berdiri dan membersihkan lututnya. "Perahunya masih utuh kemarin pukul enam sore. Mulai dari situ."
    `,
    tables: [
      w.penduduk(),
      table("perahu", "Perahu Lomba", "dokumen", "Perahu peserta lomba dan kondisinya pagi ini.", [
        ["nomor", "INTEGER", "Nomor perahu", "PK"],
        ["nama", "TEXT", "Nama perahu"],
        ["tim", "TEXT", "Tim pemilik"],
        ["kondisi", "TEXT", "'baik', 'bocor', 'patah', atau 'cat pudar'"],
      ], perahu),
      table("buku_kunci", "Buku Kunci Dermaga", "buku", "Pengambilan kunci dermaga di pos ronda.", [
        ["id", "INTEGER", "Nomor catatan", "PK"],
        ["waktu", "TEXT", "Kunci diambil (YYYY-MM-DD HH:MM)"],
        ["nama", "TEXT", "Pengambil kunci"],
        ["nik", "TEXT", "NIK", PENDUDUK_NIK],
        ["keperluan", "TEXT", "Keperluan"],
      ], numbered(kunci)),
      table("pinjam_alat", "Pinjaman Alat", "dokumen", "Alat pertukangan yang dipinjam dari balai kampung.", [
        ["id", "INTEGER", "Nomor pinjaman", "PK"],
        ["tanggal", "TEXT", "YYYY-MM-DD"],
        ["alat", "TEXT", "Nama alat"],
        ["nama", "TEXT", "Peminjam"],
        ["nik", "TEXT", "NIK", PENDUDUK_NIK],
      ], numbered(alat)),
    ],
    steps: [
      {
        id: "perahu-rusak", title: "Perahu yang rusak", concepts: ["where", "in"], tables: ["perahu"], rows: 2, key: "nomor",
        story: `"Sebelum menyelidiki, hitung korbannya," kata Bu Ratih. "Cat pudar tidak dihitung. Itu ulah matahari."`,
        objective: "Tampilkan nomor, nama, tim, dan kondisi perahu yang kondisinya 'bocor' atau 'patah'.",
        solution: `
          SELECT nomor, nama, tim, kondisi
          FROM perahu
          WHERE kondisi IN ('«bocor»', '«patah»');`,
        mistakes: [["SELECT nomor, nama, tim, kondisi FROM perahu WHERE kondisi <> 'baik'", "Perahu dengan cat pudar ikut terhitung. Sebutkan dua kondisi yang dicari."]],
        h1: "Dua nilai yang diterima untuk satu kolom.",
        h2: "Sheet `perahu`, kolom `kondisi`, `IN (...)`.",
        explain: ["Nilai teks di dalam `IN` masing-masing diberi kutip."],
        done: "Dua perahu. Ikan Gabus patah dayungnya sejak minggu lalu, tapi Naga Rawa baru semalam.",
        note: "Perahu yang rusak",
      },
      {
        id: "semalam-di-dermaga", title: "Semalam di dermaga", concepts: ["between"], tables: ["buku_kunci"], rows: 4, key: "nik",
        story: `"Dari pukul enam sore sampai pukul lima pagi," kata Pak Manto. "Setelah itu saya sudah di sini."`,
        objective: "Siapa yang mengambil kunci antara '2027-01-17 18:00' dan '2027-01-18 05:00'? Tampilkan waktu, nama, nik, dan keperluan.",
        solution: `
          SELECT waktu, nama, nik, keperluan
          FROM buku_kunci
          WHERE waktu BETWEEN '«2027-01-17 18:00»' AND '«2027-01-18 05:00»';`,
        mistakes: [["SELECT waktu, nama, nik, keperluan FROM buku_kunci WHERE waktu >= '2027-01-17 18:00'", "Orang yang datang setelah pukul lima pagi ikut tampil. Beri batas akhirnya."], ["SELECT waktu, nama, nik, keperluan FROM buku_kunci WHERE waktu LIKE '2027-01-17%'", "Itu seharian penuh tanggal 17, dan melewatkan dini hari tanggal 18."]],
        h1: "Rentang waktunya melewati tengah malam, jadi tulis tanggal dan jamnya sekaligus.",
        h2: "Sheet `buku_kunci`, kolom `waktu`, `BETWEEN ... AND ...`.",
        explain: ["Teks `YYYY-MM-DD HH:MM` urut sesuai waktu, jadi aman dibandingkan."],
        done: "Empat orang mengambil kunci malam itu.",
        note: "Pengambil kunci dermaga",
      },
      {
        id: "peminjam-alat", title: "Alat yang bisa melubangi", concepts: ["in", "between"], tables: ["pinjam_alat"], rows: 3, key: "nik",
        story: `Tegar memasukkan jarinya ke lubang itu. "Bor. Atau gergaji lubang. Pinjamannya pasti belum lama."`,
        objective: "Siapa yang meminjam 'bor' atau 'gergaji' antara 2027-01-15 dan 2027-01-17? Tampilkan tanggal, alat, nama, dan nik.",
        solution: `
          SELECT tanggal, alat, nama, nik
          FROM pinjam_alat
          WHERE alat IN («'bor', 'gergaji'»)
            AND tanggal BETWEEN '«2027-01-15»' AND '«2027-01-17»';`,
        mistakes: [["SELECT tanggal, alat, nama, nik FROM pinjam_alat WHERE alat IN ('bor', 'gergaji')", "Pinjaman lama ikut tampil. Batasi ke tiga hari terakhir."], ["SELECT tanggal, alat, nama, nik FROM pinjam_alat WHERE tanggal BETWEEN '2027-01-15' AND '2027-01-17'", "Palu dan kuas tidak bisa membuat lubang bulat. Saring alatnya."]],
        h1: "Gabungkan daftar alat dengan rentang tanggal.",
        h2: "Sheet `pinjam_alat`: `alat IN (...)` dan `tanggal BETWEEN ...`.",
        explain: ["Dua jenis syarat digabung dengan `AND`."],
        done: "Tiga peminjam. Apakah salah satunya ada di dermaga malam itu?",
        note: "Peminjam bor dan gergaji",
      },
      {
        id: "dua-daftar", title: "Ada di dua daftar", concepts: ["in", "between", "subquery"], tables: ["buku_kunci", "pinjam_alat"], rows: 1, key: "nama",
        story: `"Punya bor bukan kejahatan. Datang ke dermaga juga bukan," kata Bu Ratih. "Yang saya cari orang yang melakukan *keduanya*."`,
        objective: "Dari pengambil kunci antara '2027-01-17 18:00' dan '2027-01-18 05:00', siapa yang NIK-nya juga ada di daftar peminjam 'bor' atau 'gergaji'? Tampilkan waktu, nama, dan nik. (Kamu boleh menyalin NIK dari langkah sebelumnya, atau menaruh query di dalam IN.)",
        solution: `
          SELECT waktu, nama, nik
          FROM buku_kunci
          WHERE waktu BETWEEN '2027-01-17 18:00' AND '2027-01-18 05:00'
            AND nik IN (
              SELECT «nik»
              FROM pinjam_alat
              WHERE alat IN ('bor', 'gergaji')
                AND tanggal BETWEEN '«2027-01-15»' AND '«2027-01-17»'
            );`,
        pass: [`SELECT * FROM buku_kunci WHERE waktu BETWEEN '2027-01-17 18:00' AND '2027-01-18 05:00' AND nik = '${pelaku.nik}'`],
        mistakes: [["SELECT waktu, nama, nik FROM buku_kunci WHERE waktu BETWEEN '2027-01-17 18:00' AND '2027-01-18 05:00' AND nik IN (SELECT nik FROM pinjam_alat)", "Peminjam palu, kuas, dan tang ikut lolos. Saring alatnya di dalam kurung."]],
        h1: "Orangnya muncul di hasil langkah 2 dan juga di hasil langkah 3.",
        h2: "Mulai dari query langkah 2, lalu tambahkan `AND nik IN (...)` berisi tiga NIK dari langkah 3.",
        explain: ["`IN` bisa diisi daftar nilai, atau sebuah query di dalam kurung.", "Query di dalam kurung dijalankan lebih dulu dan menghasilkan daftar NIK."],
        done: "Satu orang memegang bor dan kunci dermaga di malam yang sama.",
        note: "Ada di dermaga dan memegang bor",
      },
    ],
    culprit: pelaku.nama,
    wrong: [
      [manto.nama, "Pak Manto mengikat perahu pada pukul 18.20 seperti biasa. Pinjaman bornya sudah seminggu lalu."],
      [ningsih.nama, "Bu Ningsih mengambil pelampung untuk anak didiknya. Ia hanya meminjam palu."],
      [rendi.nama, "Rendi meminjam gergaji untuk tugas kuliah, dan pulang sebelum pukul enam sore."],
      [lain[2]!.nama, "Ia memang meminjam bor, tapi tidak pernah mengambil kunci dermaga malam itu."],
    ],
    defaultWrong: "Orang ini tidak ada di kedua daftar: pengambil kunci dermaga malam itu dan peminjam bor atau gergaji.",
    subtitle: "Memeriksa mesin, katanya. Perahu dayung tidak punya mesin.",
    epilogue: `
      "Memeriksa mesin?" ulang Pak Manto di depan Bagus Trihandoko. "Ini perahu *dayung*, Gus."

      Bagus tertawa pahit, lalu menyerah. Amplop teratai itu ia temukan di kotak perkakasnya. Lima ratus ribu untuk satu lubang kecil. Ia pikir lomba hanya akan diundur, tidak dibatalkan.

      Ia menghabiskan dua malam berikutnya menambal lambung Naga Rawa tanpa dibayar. Tambalannya lebih kuat dari kayu aslinya.

      Di papan pos, amplop keempat membuat barisan itu terlihat seperti daftar. Lampion. Uang. Resep. Perahu. "Satu per satu mata acara," kata Tegar. "Yang belum disentuh tinggal malam puncaknya."
    `,
  };
}

// ─────────────────────────── Bab 5 ───────────────────────────
function bab5(): ChapterDef {
  const w = world(70505);
  const pelaku = w.orang("Endah Puspitasari", "P", "1986-12-02", "Teknisi listrik lepas", "Rawa Teratai");
  const suryo = w.orang("Suryo Atmojo", "L", "1970-02-14", "Teknisi kelurahan", "Rawa Teratai");
  const pipit = w.orang("Pipit Maharani", "P", "1998-09-19", "Penata cahaya", "Niagaraya");
  const lain = w.warga(16);
  const pemegang = [suryo, pipit, ...lain.slice(0, 5), pelaku, ...lain.slice(5, 8)];
  const kartu: Sql[][] = pemegang.map((o, i) => [`KP-${String(i + 1).padStart(2, "0")}`, o.nama, o.nik, `2026-12-${10 + i}`, i === 0 || i === 7 || i === 9 ? null : `2027-01-${10 + (i % 8)}`]);
  // KP-01 Suryo (belum kembali, memang bertugas), KP-08 pelaku (belum kembali), KP-10 (belum kembali, tidak dipakai)
  const T = "2027-01-22";
  const log: Sql[][] = [
    [`${T} 19:31`, "Panggung Utama", "mati", "KP-08"],
    [`${T} 19:33`, "Lampion Barat", "mati", "KP-08"],
    [`${T} 19:34`, "Lampion Timur", "mati", null],
    [`${T} 19:36`, "Dapur Umum", "mati", null],
    [`${T} 20:10`, "Parkir", "mati", "KP-02"],
    [`${T} 19:58`, "Dapur Umum", "nyala", "KP-01"],
    [`${T} 20:02`, "Panggung Utama", "nyala", "KP-01"],
    [`${T} 20:04`, "Lampion Barat", "nyala", "KP-01"],
    [`${T} 20:05`, "Lampion Timur", "nyala", "KP-01"],
    [`${T} 17:05`, "Panggung Utama", "nyala", "KP-02"],
    [`${T} 17:08`, "Parkir", "nyala", "KP-02"],
  ];
  for (let d = -8; d < 0; d++) for (let k = 0; k < 3; k++) {
    const p = w.pick(["Panggung Utama", "Lampion Barat", "Lampion Timur", "Dapur Umum", "Parkir"]);
    const no = w.pick(["KP-01", "KP-02", "KP-03", "KP-05"]);
    const m = w.int(480, 1100);
    log.push([dt(hari(T, d), m), p, "nyala", no], [dt(hari(T, d), m + w.int(20, 90)), p, "mati", w.rand() < 0.2 ? null : no]);
  }
  return {
    slug: "padam-saat-gladi",
    title: "Padam Saat Gladi",
    tagline: "Sebagian panel mati karena beban. Sebagian dimatikan orang.",
    synopsis: "Listrik padam di tengah gladi bersih. Log panel punya kolom kartu yang kadang kosong, dan justru yang kosong itu membedakan kecelakaan dari kesengajaan.",
    minutes: 12,
    date: "2027-01-23",
    district: "Rawa Teratai",
    briefing: `
      **Rawa Teratai, Sabtu 23 Januari 2027 — 09.00 WIB**

      Gladi bersih semalam berakhir gelap. Pukul setengah delapan lampu panggung mati, disusul barisan lampion, disusul dapur umum. Seorang anak menangis, dan panci bubur tumpah.

      "Panel kita punya pencatat," kata Tegar. "Kalau dimatikan orang, nomor kartunya tercatat. Kalau panelnya mati sendiri karena kelebihan beban, kolom kartunya *kosong*."

      "Kosong itu bukan nol, dan bukan spasi," tambah Bu Ratih sambil menulis di papan: **NULL**. "Artinya *tidak ada catatan*. Ada cara khusus untuk menanyakannya."
    `,
    tables: [
      w.penduduk(),
      table("log_panel", "Log Panel Listrik", "dokumen", "Panel yang dinyalakan atau mati di area festival.", [
        ["id", "INTEGER", "Nomor log", "PK"],
        ["waktu", "TEXT", "YYYY-MM-DD HH:MM"],
        ["panel", "TEXT", "Nama panel"],
        ["aksi", "TEXT", "'nyala' atau 'mati'"],
        ["no_kartu", "TEXT", "Kartu yang dipakai. NULL bila panel mati sendiri."],
      ], numbered(log)),
      table("kartu_panel", "Kartu Panel", "dokumen", "Kartu pembuka panel dan peminjamnya.", [
        ["no_kartu", "TEXT", "Nomor kartu", "PK"],
        ["nama", "TEXT", "Peminjam"],
        ["nik", "TEXT", "NIK peminjam", PENDUDUK_NIK],
        ["tanggal_pinjam", "TEXT", "YYYY-MM-DD"],
        ["tanggal_kembali", "TEXT", "YYYY-MM-DD. NULL bila belum dikembalikan."],
      ], kartu),
    ],
    steps: [
      {
        id: "yang-mati", title: "Panel yang mati", concepts: ["where", "like", "order-by"], tables: ["log_panel"], rows: 5, ordered: true,
        story: `"Susun dulu urutan padamnya," kata Bu Ratih. "Yang pertama mati biasanya yang paling jujur."`,
        objective: "Tampilkan waktu, panel, dan no_kartu dari log_panel dengan aksi 'mati' pada tanggal 2027-01-22, urut dari yang paling awal.",
        solution: `
          SELECT waktu, panel, no_kartu
          FROM log_panel
          WHERE aksi = '«mati»'
            AND waktu LIKE '«2027-01-22%»'
          ORDER BY «waktu»;`,
        mistakes: [["SELECT waktu, panel, no_kartu FROM log_panel WHERE waktu LIKE '2027-01-22%' ORDER BY waktu", "Panel yang dinyalakan ikut tampil. Saring aksinya."], ["SELECT waktu, panel, no_kartu FROM log_panel WHERE aksi = 'mati' ORDER BY waktu", "Padam dari hari lain ikut tampil. Saring tanggalnya dengan LIKE '2027-01-22%'."]],
        h1: "Kolom waktu berisi tanggal dan jam. Cocokkan bagian depannya saja.",
        h2: "Sheet `log_panel`: `aksi`, lalu `waktu LIKE 'tanggal%'`, lalu `ORDER BY waktu`.",
        explain: ["`LIKE '2027-01-22%'` cocok dengan semua jam di tanggal itu.", "`ORDER BY waktu` mengurutkan dari yang paling awal."],
        done: "Panggung mati lebih dulu. Beberapa baris punya nomor kartu, beberapa kosong.",
        note: "Urutan panel yang padam",
      },
      {
        id: "dimatikan-orang", title: "Dimatikan orang", concepts: ["null", "distinct"], tables: ["log_panel"], rows: 2,
        story: `"Lampion Timur dan Dapur Umum mati sendiri, kelebihan beban," kata Tegar. "Kesampingkan yang kosong. Kartu siapa saja yang benar-benar dipakai mematikan panel?"`,
        objective: "Tampilkan no_kartu (tanpa pengulangan) yang dipakai untuk aksi 'mati' pada 2027-01-22. Jangan ikutkan yang kosong (NULL).",
        solution: `
          SELECT «DISTINCT» no_kartu
          FROM log_panel
          WHERE aksi = 'mati'
            AND waktu LIKE '2027-01-22%'
            AND no_kartu IS «NOT NULL»;`,
        mistakes: [["SELECT DISTINCT no_kartu FROM log_panel WHERE aksi = 'mati' AND waktu LIKE '2027-01-22%'", "Masih ada baris kosong. Buang dengan IS NOT NULL."], ["SELECT DISTINCT no_kartu FROM log_panel WHERE waktu LIKE '2027-01-22%' AND no_kartu IS NOT NULL", "Kartu yang dipakai menyalakan ikut tampil. Saring aksi 'mati'."]],
        h1: "Nilai kosong tidak bisa dicari dengan tanda =. Ada pasangan kata khusus.",
        h2: "Kolom `no_kartu` dengan `IS NOT NULL`, dan `DISTINCT` agar tidak berulang.",
        explain: ["`IS NOT NULL` berarti ada isinya.", "`DISTINCT` membuang nilai yang sama."],
        done: "Dua kartu: KP-08 dan KP-02.",
        note: "Kartu yang mematikan panel",
      },
      {
        id: "belum-kembali", title: "Belum dikembalikan", concepts: ["null"], tables: ["kartu_panel"], rows: 3, key: "no_kartu",
        story: `"Aneh," kata Pak Suryo, teknisi kelurahan. "Semua kartu harusnya sudah dikembalikan sebelum gladi, kecuali punya saya."`,
        objective: "Tampilkan no_kartu, nama, dan nik dari kartu_panel yang tanggal_kembali-nya masih kosong.",
        solution: `
          SELECT no_kartu, nama, nik
          FROM kartu_panel
          WHERE tanggal_kembali «IS NULL»;`,
        mistakes: [["SELECT no_kartu, nama, nik FROM kartu_panel WHERE tanggal_kembali = NULL", "Tanda = tidak pernah cocok dengan NULL. Pakai IS NULL."], ["SELECT no_kartu, nama, nik FROM kartu_panel WHERE tanggal_kembali IS NOT NULL", "Itu yang SUDAH dikembalikan. Balik syaratnya."]],
        h1: "Belum dikembalikan berarti tanggalnya tidak pernah diisi.",
        h2: "Sheet `kartu_panel`, kolom `tanggal_kembali`, `IS NULL`.",
        explain: ["`= NULL` selalu gagal, karena NULL tidak sama dengan apa pun.", "`IS NULL` adalah cara yang benar."],
        done: "Tiga kartu masih di luar. Satu milik Pak Suryo, dan ia sedang menyalakan kembali panel-panel itu.",
        note: "Kartu yang belum kembali",
      },
      {
        id: "pemilik-kartu", title: "Kartu yang seharusnya tidak ada", concepts: ["where", "null"], tables: ["kartu_panel"], rows: 1, key: "nama",
        story: `"KP-02 milik penata cahaya. Ia mematikan lampu parkir setelah semua pulang, itu tugasnya," kata Bu Ratih. "Tinggal satu kartu yang mematikan panggung di tengah gladi."`,
        objective: "Dari dua kartu yang mematikan panel ('KP-02' dan 'KP-08'), siapa pemegang kartu yang belum dikembalikan? Tampilkan no_kartu, nama, dan nik.",
        solution: `
          SELECT no_kartu, nama, nik
          FROM kartu_panel
          WHERE no_kartu IN («'KP-02', 'KP-08'»)
            AND tanggal_kembali «IS NULL»;`,
        mistakes: [["SELECT no_kartu, nama, nik FROM kartu_panel WHERE no_kartu IN ('KP-02', 'KP-08')", "Dua nama. Yang satu sudah mengembalikan kartunya sesuai aturan. Tambahkan syarat IS NULL."]],
        h1: "Gabungkan temuan langkah 2 dan langkah 3.",
        h2: "Sheet `kartu_panel`: `no_kartu IN (...)` dan `tanggal_kembali IS NULL`.",
        explain: ["Syarat biasa dan syarat `IS NULL` boleh digabung dengan `AND`."],
        done: "Satu kartu, satu peminjam, dua panel yang mati dalam dua menit.",
        note: "Pemegang kartu KP-08",
      },
    ],
    culprit: pelaku.nama,
    wrong: [
      [suryo.nama, "Pak Suryo memang belum mengembalikan kartu karena ia teknisi tetap. Kartunya dipakai untuk MENYALAKAN panel."],
      [pipit.nama, "Pipit hanya mematikan lampu parkir pukul 20.10, sesuai tugasnya."],
      [String(kartu[9]![1]), "Kartunya memang belum kembali, tapi tidak pernah dipakai malam itu."],
    ],
    defaultWrong: "Kartu orang ini tidak dipakai mematikan panel saat gladi, atau sudah dikembalikan.",
    subtitle: "Kolom yang kosong pun bercerita, kalau kita tahu cara bertanya.",
    epilogue: `
      Endah Puspitasari tidak membantah. Kartu KP-08 masih tergantung di lehernya.

      "Saya hanya disuruh mematikan panggung dua menit," katanya. "Saya tidak tahu panel lain akan ikut tumbang karena beban." Ketika mendengar soal anak yang menangis dan panci yang tumpah, ia menunduk lama. Amplop bercap teratai itu ia serahkan tanpa diminta.

      Endah membayar kerugian dapur umum, lalu memasang pemutus arus baru di setiap panel. Gratis, dan kali ini dengan pengawasan Pak Suryo.

      "Kali ini amplopnya beda," kata Tegar sambil mengangkatnya ke cahaya. Di balik cap teratai itu samar-samar terlihat bekas tulisan pena: *termin 5*. Bu Ratih menatapnya lama. "Termin. Seperti pembayaran proyek."
    `,
  };
}

// ─────────────────────────── Bab 6 ───────────────────────────
function bab6(): ChapterDef {
  const w = world(70606);
  const pelaku = w.orang("Galih Permadi", "L", "2001-03-28", "Penjaga warnet", "Rawa Teratai");
  const wening = w.orang("Wening Astuti", "P", "1990-08-03", "Perajin lampion", "Rawa Teratai");
  const lasmi = w.orang("Lasmi Handayani", "P", "1979-05-05", "Kepala sekolah", "Rawa Teratai");
  const lain = w.warga(60);
  const peserta = [lasmi, lain[0]!, lain[1]!, wening, lain[2]!, lain[3]!];
  const judul = ["Kupu-kupu Rawa", "Istana Ikan", "Bulan Kembar", "Teratai Seribu Kelopak", "Naga Tidur", "Perahu Kertas"];
  const karya: Sql[][] = judul.map((j, i) => [i + 1, j, peserta[i]!.nama]);
  const pemilih = lain.slice(4, 56);
  const perangkat: Sql[][] = [
    ["HP-900", pelaku.nama, "Ponsel 'Kilat 5'"],
    ["HP-901", lasmi.nama, "Tablet sekolah"],
    ...pemilih.map((o, i): Sql[] => [`HP-${100 + i}`, o.nama, w.pick(["Ponsel 'Kilat 5'", "Ponsel 'Senja X'", "Ponsel 'Rawa 2'"])]),
  ];
  const suara: Sql[][] = [];
  const beri = (k: number, hp: string, t: string) => suara.push([t, k, hp]);
  pemilih.forEach((_, i) => beri([1, 2, 3, 4, 4, 5, 6, 1, 3][i % 9]!, `HP-${100 + i}`, dt("2027-01-24", w.int(480, 1260))));
  for (let i = 0; i < 18; i++) beri(1, "HP-901", dt("2027-01-25", 480 + i * 3)); // satu tablet dipakai 18 murid
  for (let i = 0; i < 74; i++) beri(3, "HP-900", dt("2027-01-25", 60 + Math.floor(i / 2)));
  for (let i = 0; i < 4; i++) beri(3, "HP-105", dt("2027-01-25", 700 + i * 9));
  const total3 = suara.filter((s) => s[1] === 3).length;
  return {
    slug: "suara-palsu-lomba-lampion",
    title: "Suara Palsu Lomba Lampion",
    tagline: "Delapan puluh lebih suara. Berapa orang?",
    synopsis: "Lomba lampion favorit dimenangi karya yang hampir tidak dikenal warga. Menghitung suaranya mudah; menghitung orangnya membuka kecurangan.",
    minutes: 13,
    date: "2027-01-26",
    district: "Rawa Teratai",
    briefing: `
      **Rawa Teratai, Selasa 26 Januari 2027 — 13.00 WIB**

      Pengumuman lomba lampion favorit berakhir dengan bisik-bisik. *Bulan Kembar* menang telak, padahal pembuatnya sendiri tampak bingung ketika namanya dipanggil. Lampion Wening, yang dipuji semua orang, hanya di urutan bawah.

      "Pemungutan suaranya lewat ponsel," kata Tegar. "Satu ponsel seharusnya satu suara. Aplikasinya lupa memeriksa itu."

      Bu Ratih mengangguk. "Jangan baca satu per satu, terlalu banyak. Suruh database *menghitung*."
    `,
    tables: [
      w.penduduk(),
      table("karya", "Karya Lomba", "dokumen", "Lampion peserta lomba.", [
        ["id", "INTEGER", "Nomor karya", "PK"],
        ["judul", "TEXT", "Judul lampion"],
        ["pembuat", "TEXT", "Nama pembuat"],
      ], karya),
      table("perangkat", "Data Perangkat", "telepon", "Pemilik ponsel dan tablet yang terdaftar.", [
        ["id_perangkat", "TEXT", "Nomor perangkat", "PK"],
        ["pemilik", "TEXT", "Nama pemilik"],
        ["model", "TEXT", "Model perangkat"],
      ], w.shuffle(perangkat)),
      table("suara", "Suara Masuk", "telepon", "Setiap suara yang diterima aplikasi.", [
        ["id", "INTEGER", "Nomor suara", "PK"],
        ["waktu", "TEXT", "YYYY-MM-DD HH:MM"],
        ["karya_id", "INTEGER", "Karya yang dipilih", "FK karya.id"],
        ["id_perangkat", "TEXT", "Ponsel yang dipakai", "FK perangkat.id_perangkat"],
      ], numbered(suara)),
    ],
    steps: [
      {
        id: "hitung-suara", title: "Hitung suaranya", concepts: ["aggregate", "where"], tables: ["suara", "karya"], rows: 1,
        story: `"*Bulan Kembar* itu karya nomor 3," kata Tegar. "Berapa suara yang masuk untuknya?"`,
        objective: "Hitung jumlah suara untuk karya_id 3. Hasilnya satu angka.",
        solution: `
          SELECT «COUNT(*)»
          FROM suara
          WHERE karya_id = «3»;`,
        mistakes: [["SELECT COUNT(*) FROM suara", "Itu seluruh suara untuk semua karya. Saring karya_id-nya."]],
        h1: "Biarkan database menghitung barisnya untukmu.",
        h2: "Sheet `suara`, `COUNT(*)`, dan `WHERE karya_id = ...`.",
        explain: ["`COUNT(*)` menghitung jumlah baris yang lolos saringan."],
        done: `${total3} suara. Kampung ini bahkan tidak punya sebanyak itu pemilih yang tertarik lampion.`,
        note: "Jumlah suara Bulan Kembar",
      },
      {
        id: "hitung-ponsel", title: "Hitung ponselnya", concepts: ["aggregate", "distinct"], tables: ["suara"], rows: 1,
        story: `"Suara banyak belum tentu orangnya banyak," kata Bu Ratih. "Dari berapa ponsel *berbeda* suara itu datang?"`,
        objective: "Hitung berapa id_perangkat BERBEDA yang memberi suara untuk karya_id 3. Hasilnya satu angka.",
        solution: `
          SELECT COUNT(«DISTINCT id_perangkat»)
          FROM suara
          WHERE karya_id = 3;`,
        mistakes: [["SELECT COUNT(id_perangkat) FROM suara WHERE karya_id = 3", "Ponsel yang sama terhitung berkali-kali. Tambahkan DISTINCT di dalam COUNT."]],
        h1: "Hitung nilai yang berbeda saja, bukan semua barisnya.",
        h2: "`COUNT(DISTINCT nama_kolom)` pada kolom `id_perangkat`.",
        explain: ["`DISTINCT` di dalam `COUNT` membuang pengulangan sebelum menghitung."],
        done: "Hanya belasan ponsel. Berarti ada yang memilih berkali-kali.",
        note: "Ponsel berbeda untuk Bulan Kembar",
      },
      {
        id: "ponsel-tersering", title: "Ponsel paling rajin", concepts: ["group-by", "aggregate", "order-by", "limit"], tables: ["suara"], rows: 3, ordered: true,
        story: `"Sekarang kelompokkan per ponsel," kata Tegar. "Setiap ponsel satu baris, lengkap dengan jumlah suaranya. Untuk semua karya, supaya adil."`,
        objective: "Dari SEMUA suara, tampilkan 3 id_perangkat dengan jumlah suara terbanyak, urut dari yang terbanyak. Kolom: id_perangkat dan jumlah suaranya.",
        solution: `
          SELECT id_perangkat, COUNT(*) AS jumlah
          FROM suara
          GROUP BY «id_perangkat»
          ORDER BY «jumlah DESC»
          LIMIT «3»;`,
        mistakes: [["SELECT id_perangkat, COUNT(*) AS jumlah FROM suara GROUP BY id_perangkat ORDER BY jumlah LIMIT 3", "Itu yang paling sedikit. Tambahkan DESC."], ["SELECT karya_id, COUNT(*) AS jumlah FROM suara GROUP BY karya_id ORDER BY jumlah DESC LIMIT 3", "Itu dihitung per karya. Kelompokkan per id_perangkat."]],
        h1: "Kelompokkan baris yang ponselnya sama, lalu hitung isi tiap kelompok.",
        h2: "`GROUP BY id_perangkat`, `COUNT(*)`, lalu urutkan dan batasi.",
        explain: ["`GROUP BY` membuat satu baris per ponsel.", "`COUNT(*) AS jumlah` memberi nama pada hasil hitungan supaya bisa dipakai di `ORDER BY`."],
        done: "Satu ponsel mengirim 74 suara. Yang kedua 18 suara, dari sebuah tablet.",
        note: "Tiga ponsel paling rajin",
      },
      {
        id: "pemilik-ponsel", title: "Pemilik ponsel", concepts: ["where"], tables: ["perangkat"], rows: 1, key: "pemilik",
        story: `"HP-901 itu tablet sekolah, dipakai bergantian delapan belas murid," kata Bu Ratih. "Jam delapan pagi, tiga menit sekali. Wajar. Tapi yang satu lagi menekan tombol dua kali semenit pukul satu dini hari."`,
        objective: "Siapa pemilik perangkat 'HP-900'? Tampilkan id_perangkat, pemilik, dan model dari sheet perangkat.",
        solution: `
          SELECT id_perangkat, pemilik, model
          FROM perangkat
          WHERE id_perangkat = '«HP-900»';`,
        mistakes: [["SELECT id_perangkat, pemilik, model FROM perangkat WHERE id_perangkat = 'HP-901'", "Itu tablet sekolah yang dipakai bergantian. Cari ponsel yang mengirim 74 suara."]],
        h1: "Pakai nomor perangkat teratas dari langkah sebelumnya.",
        h2: "Sheet `perangkat`, kolom `id_perangkat`.",
        explain: ["Kembali ke `WHERE` sederhana: satu nomor, satu pemilik."],
        done: "Penjaga warnet, pukul satu dini hari, 74 kali. Cocok.",
        note: "Pemilik HP-900",
      },
    ],
    culprit: pelaku.nama,
    wrong: [
      [lain[1]!.nama, "Ia pembuat Bulan Kembar, tapi ia sama bingungnya dengan semua orang. Ponselnya bukan pengirim suara itu."],
      [lasmi.nama, "Tablet sekolah milik Bu Lasmi dipakai bergantian oleh 18 murid, satu murid satu suara."],
      [wening.nama, "Wening justru dirugikan. Lampionnya kalah karena suara palsu itu."],
    ],
    defaultWrong: "Ponsel orang ini tidak mengirim suara dalam jumlah yang mencurigakan.",
    subtitle: "Tujuh puluh empat suara, satu jempol.",
    epilogue: `
      Galih Permadi menatap ponselnya seperti baru pertama kali melihatnya. "Saya tidak punya apa-apa dengan Bulan Kembar," katanya. "Pesannya cuma: *buat yang menang bukan Wening*."

      Suara dihitung ulang dengan aturan satu ponsel satu suara. *Teratai Seribu Kelopak* karya Wening naik ke urutan pertama. Pembuat Bulan Kembar menyalaminya paling dulu, dan tampak paling lega.

      Amplop keenam. *Termin 6*, begitu bekas tulisan di baliknya. Bu Ratih menyusun keenamnya menurut tanggal. "Jaraknya teratur. Ini bukan orang iseng. Ini orang dengan jadwal dan anggaran."

      "Dan sisa acaranya tinggal dua," kata Tegar. "Undian berhadiah, lalu malam lampion."
    `,
  };
}

// ─────────────────────────── Bab 7 ───────────────────────────
function bab7(): ChapterDef {
  const w = world(70707);
  const pelaku = w.orang("Ferdian Maulana", "L", "1992-06-11", "Penjual kupon", "Rawa Teratai");
  const penjual = [pelaku, w.orang("Rukmini Lestari", "P", "1969-09-02", "Penjual kupon", "Rawa Teratai"), w.orang("Paulus Wenda", "L", "1985-01-26", "Penjual kupon", "Tirtamaya")];
  const kerabat = [w.orang("Fanny Maulida", "P", "1995-02-07", "Karyawan swasta", "Rawa Teratai"), w.orang("Hasan Basri", "L", "1988-10-13", "Sopir", "Rawa Teratai"), w.orang("Nuraini Safitri", "P", "2000-12-22", "Mahasiswa", "Rawa Teratai")];
  const lain = w.warga(50);
  const kupon: Sql[][] = [];
  for (let i = 0; i < 90; i++) {
    const o = lain[i % lain.length]!;
    const s = penjual[i % 3]!;
    kupon.push([1001 + i, o.nik, s.nik, dt(hari("2027-01-18", Math.floor(i / 10)), 480 + ((i * 53) % 600))]);
  }
  // Penjualan ditutup 27 Januari pukul 18.00. Kupon 1091-1093 dijual sesudah undian ditarik (28 Januari 20.00).
  kerabat.forEach((o, i) => kupon.push([1091 + i, o.nik, pelaku.nik, `2027-01-28 21:${10 + i * 4}`]));
  // Satu kupon telat tapi tidak menang: dijual Rukmini 10 menit setelah tutup.
  kupon.push([1094, lain[7]!.nik, penjual[1]!.nik, "2027-01-27 18:10"]);
  const pemenang: Sql[][] = [
    [1, "Sepeda motor", 1091],
    [2, "Kulkas", 1092],
    [3, "Televisi", 1014],
    [4, "Sepeda lipat", 1093],
    [5, "Kipas angin", 1047],
    [6, "Beras 25 kg", 1072],
    [7, "Payung", 1033],
  ];
  return {
    slug: "undian-yang-diatur",
    title: "Undian yang Diatur",
    tagline: "Kupon pemenangnya dijual setelah undian ditarik.",
    synopsis: "Tiga hadiah utama undian festival jatuh ke kupon yang tidak pernah dilihat siapa pun. Untuk membuktikannya, dua sheet harus dibaca berdampingan.",
    minutes: 15,
    date: "2027-01-29",
    district: "Rawa Teratai",
    briefing: `
      **Rawa Teratai, Jumat 29 Januari 2027 — 10.20 WIB**

      Undian ditarik semalam pukul delapan. Hadiah utamanya sepeda motor, dan pagi ini belum ada yang mengenal pemenangnya.

      "Penjualan kupon ditutup Rabu tanggal 27 pukul enam sore," kata Bu Ratih. "Kalau ada kupon pemenang yang dijual setelah itu, berarti nomornya dibuat menyusul."

      "Masalahnya, daftar pemenang hanya berisi nomor kupon," kata Tegar. "Tanggal jualnya ada di sheet lain, nama pembelinya di sheet lain lagi." Ia tersenyum. "Waktunya kamu belajar **JOIN**: menyambung dua sheet lewat kolom yang sama. Saya sudah menulis contohnya di Buku Saku."
    `,
    tables: [
      w.penduduk(),
      table("kupon", "Kupon Terjual", "dokumen", "Setiap kupon undian yang terjual.", [
        ["nomor", "INTEGER", "Nomor kupon", "PK"],
        ["nik_pembeli", "TEXT", "NIK pembeli", PENDUDUK_NIK],
        ["nik_penjual", "TEXT", "NIK penjual", PENDUDUK_NIK],
        ["waktu_jual", "TEXT", "YYYY-MM-DD HH:MM"],
      ], kupon),
      table("pemenang", "Daftar Pemenang", "dokumen", "Hasil penarikan undian 28 Januari pukul 20.00.", [
        ["urutan", "INTEGER", "Urutan hadiah", "PK"],
        ["hadiah", "TEXT", "Nama hadiah"],
        ["nomor_kupon", "INTEGER", "Kupon yang menang", "FK kupon.nomor"],
      ], pemenang),
    ],
    steps: [
      {
        id: "sambung-kupon", title: "Sambungkan dua sheet", concepts: ["join"], tables: ["pemenang", "kupon"], rows: 7,
        story: `"Mulai dari yang sederhana," kata Tegar. "Setiap hadiah, tampilkan kapan kuponnya dijual."`,
        objective: "Gabungkan pemenang dengan kupon lewat nomor kuponnya. Tampilkan hadiah, nomor_kupon, dan waktu_jual.",
        starter: "SELECT * FROM pemenang;",
        solution: `
          SELECT p.hadiah, p.nomor_kupon, k.waktu_jual
          FROM pemenang AS p
          JOIN kupon AS k ON k.nomor = «p.nomor_kupon»;`,
        mistakes: [["SELECT p.hadiah, p.nomor_kupon, k.waktu_jual FROM pemenang AS p JOIN kupon AS k", "Tanpa ON, setiap hadiah dipasangkan dengan SEMUA kupon. Sambungkan lewat nomor kupon."]],
        h1: "Kedua sheet punya kolom yang isinya sama: nomor kupon.",
        h2: "`pemenang.nomor_kupon` cocok dengan `kupon.nomor`. Pola: `FROM a JOIN b ON a.x = b.y`.",
        explain: ["`AS p` memberi nama pendek pada sheet.", "`ON` menentukan kolom mana yang harus sama.", "`p.hadiah` berarti kolom hadiah dari sheet p."],
        done: "Sekarang terlihat: beberapa kupon dijual malam hari tanggal 28. Setelah undian.",
        note: "Hadiah dan waktu jual kupon",
      },
      {
        id: "setelah-tutup", title: "Dijual setelah tutup", concepts: ["join", "where"], tables: ["pemenang", "kupon"], rows: 3, key: "nomor_kupon",
        story: `"Penjualan ditutup tanggal 27 pukul 18.00," Bu Ratih mengulang. "Saring."`,
        objective: "Dari gabungan tadi, tampilkan hanya kupon pemenang yang waktu_jual-nya SETELAH '2027-01-27 18:00'. Kolom: hadiah, nomor_kupon, waktu_jual.",
        solution: `
          SELECT p.hadiah, p.nomor_kupon, k.waktu_jual
          FROM pemenang AS p
          JOIN kupon AS k ON k.nomor = p.nomor_kupon
          WHERE k.waktu_jual > '«2027-01-27 18:00»';`,
        mistakes: [["SELECT nomor AS nomor_kupon, waktu_jual FROM kupon WHERE waktu_jual > '2027-01-27 18:00'", "Ada satu kupon terlambat yang tidak menang apa-apa. Yang dicari hanya kupon pemenang."]],
        h1: "WHERE tetap bisa dipakai setelah JOIN.",
        h2: "Tambahkan `WHERE k.waktu_jual > '...'` di akhir query sebelumnya.",
        explain: ["`JOIN` menyambung dulu, `WHERE` menyaring hasil sambungannya."],
        done: "Motor, kulkas, sepeda lipat. Ketiganya dari kupon yang lahir setelah undian selesai.",
        note: "Kupon pemenang yang terlambat",
      },
      {
        id: "nama-pembeli", title: "Nama para pemenang", concepts: ["join", "where"], tables: ["pemenang", "kupon", "penduduk"], rows: 3, key: "nama",
        story: `"NIK saja tidak cukup untuk mengetuk pintu," kata Bu Ratih.`,
        objective: "Siapa nama pembeli ketiga kupon itu? Sambungkan juga ke penduduk lewat nik_pembeli. Tampilkan hadiah dan nama.",
        solution: `
          SELECT p.hadiah, w.nama
          FROM pemenang AS p
          JOIN kupon AS k ON k.nomor = p.nomor_kupon
          JOIN penduduk AS w ON w.nik = «k.nik_pembeli»
          WHERE k.waktu_jual > '2027-01-27 18:00';`,
        mistakes: [["SELECT p.hadiah, w.nama FROM pemenang AS p JOIN kupon AS k ON k.nomor = p.nomor_kupon JOIN penduduk AS w ON w.nik = k.nik_penjual WHERE k.waktu_jual > '2027-01-27 18:00'", "Itu nama PENJUALNYA. Simpan dulu, sekarang cari pembelinya."], ["SELECT p.hadiah, w.nama FROM pemenang AS p JOIN kupon AS k ON k.nomor = p.nomor_kupon JOIN penduduk AS w ON w.nik = k.nik_pembeli", "Semua pemenang ikut tampil. Pertahankan saringan waktunya."]],
        h1: "Kamu boleh memakai JOIN lebih dari sekali.",
        h2: "Tambahkan `JOIN penduduk AS w ON w.nik = k.nik_pembeli`.",
        explain: ["Setiap `JOIN` menambah satu sheet ke dalam gabungan."],
        done: "Tiga nama. Ketiganya mengaku hanya diminta meminjamkan KTP.",
        note: "Pembeli kupon palsu",
      },
      {
        id: "penjual-yang-sama", title: "Penjual yang sama", concepts: ["join", "distinct"], tables: ["pemenang", "kupon", "penduduk"], rows: 1, key: "nama",
        story: `"Tiga orang yang meminjamkan KTP tidak bisa mencetak kupon," kata Bu Ratih. "Siapa yang *menjual* ketiganya?"`,
        objective: "Tampilkan nama PENJUAL (tanpa pengulangan) dari ketiga kupon pemenang yang dijual setelah '2027-01-27 18:00'.",
        solution: `
          SELECT DISTINCT w.nama
          FROM pemenang AS p
          JOIN kupon AS k ON k.nomor = p.nomor_kupon
          JOIN penduduk AS w ON w.nik = «k.nik_penjual»
          WHERE k.waktu_jual > '2027-01-27 18:00';`,
        mistakes: [["SELECT DISTINCT w.nama FROM kupon AS k JOIN penduduk AS w ON w.nik = k.nik_penjual WHERE k.waktu_jual > '2027-01-27 18:00'", "Rukmini menjual satu kupon yang terlambat sepuluh menit, tapi kupon itu tidak menang. Ikutkan sheet pemenang."]],
        h1: "Query-nya hampir sama. Hanya kolom penyambung ke penduduk yang berubah.",
        h2: "Ganti `nik_pembeli` menjadi `nik_penjual`, dan pakai `DISTINCT`.",
        explain: ["Sheet `penduduk` bisa disambung lewat kolom NIK mana pun.", "`DISTINCT` menyatukan tiga baris yang sama."],
        done: "Satu penjual untuk ketiganya.",
        note: "Penjual kupon palsu",
      },
    ],
    culprit: pelaku.nama,
    wrong: [
      [penjual[1]!.nama, "Bu Rukmini memang melayani satu pembeli sepuluh menit setelah tutup, tapi kupon itu tidak menang apa pun."],
      [penjual[2]!.nama, "Paulus menjual semua kuponnya sebelum penjualan ditutup."],
      [kerabat[0]!.nama, "Fanny hanya meminjamkan KTP dan tidak tahu kuponnya dibuat menyusul. Cari yang menjualnya."],
      [kerabat[1]!.nama, "Hasan hanya meminjamkan KTP. Cari orang yang mencetak dan mencatat penjualannya."],
      [kerabat[2]!.nama, "Nuraini hanya meminjamkan KTP. Cari orang yang mencetak dan mencatat penjualannya."],
    ],
    defaultWrong: "Orang ini tidak menjual kupon pemenang setelah penjualan ditutup.",
    subtitle: "Dua sheet yang disambungkan, dan kebohongannya langsung terlihat.",
    epilogue: `
      Ferdian Maulana mencatat penjualan kupon palsunya sendiri, lengkap dengan jamnya. "Aplikasinya mengisi jam otomatis," keluhnya.

      Undian diulang di lapangan, disaksikan seluruh kampung. Motor itu dimenangi seorang penjual es yang sampai lupa menutup termosnya.

      Dari tas Ferdian, Bu Ratih mengambil amplop ketujuh. Di dalamnya terselip selembar bukti transfer.

      "Jadi amplop itu cuma uang muka," kata Bu Ratih. "Sisanya masuk lewat bank, dan enam orang lainnya tidak berani mengatakannya." Ia mengumpulkan ketujuh amplop dari papan. "Panggil mereka semua. Saya mau tahu nomor rekening mereka."
    `,
  };
}

// ─────────────────────────── Bab 8 ───────────────────────────
function bab8(): ChapterDef {
  const w = world(70808);
  const pelaku = w.orang("Handoyo Sasmita", "L", "1964-07-07", "Wakil ketua panitia", "Rawa Teratai");
  const nama7: [string, "L" | "P", string, string][] = [
    ["Karsono Wiguna", "L", "1975-04-12", "Kuli angkut"], ["Yanuar Prakosa", "L", "1989-02-17", "Pembuat spanduk"], ["Sri Wahyuningtyas", "P", "1982-05-21", "Pedagang kue"],
    ["Bagus Trihandoko", "L", "1994-01-09", "Montir perahu"], ["Endah Puspitasari", "P", "1986-12-02", "Teknisi listrik lepas"], ["Galih Permadi", "L", "2001-03-28", "Penjaga warnet"], ["Ferdian Maulana", "L", "1992-06-11", "Penjual kupon"],
  ];
  const tujuh = nama7.map(([n, j, l, p]) => w.orang(n, j, l, p, "Rawa Teratai"));
  const koperasi = w.orang("Tatik Suharti", "P", "1973-03-15", "Ketua koperasi", "Rawa Teratai");
  const sulastri = w.orang("Sulastri Ningtyas", "P", "1971-06-30", "Bendahara panitia", "Rawa Teratai");
  const juragan = w.orang("Mahmud Effendi", "L", "1958-11-11", "Juragan ikan", "Pelabuhan Lama");
  const lain = w.warga(30);
  const pembantu = [
    ["Lampion yang Hilang di Gudang", tujuh[0]!], ["Kas Panitia yang Menyusut", tujuh[1]!], ["Resep Dodol yang Bocor", tujuh[2]!], ["Perahu Nomor Tujuh", tujuh[3]!],
    ["Padam Saat Gladi", tujuh[4]!], ["Suara Palsu Lomba Lampion", tujuh[5]!], ["Undian yang Diatur", tujuh[6]!],
  ] as const;
  const rek = new Map<string, string>();
  const rekening: Sql[][] = [];
  const buka = (o: { nik: string }, no: string) => {
    rek.set(o.nik, no);
    rekening.push([no, o.nik]);
  };
  tujuh.forEach((o, i) => buka(o, `7${i + 1}0${w.int(1000, 9999)}`));
  buka(pelaku, "8804417");
  buka(koperasi, "8801002");
  buka(sulastri, "8801555");
  buka(juragan, "8807321");
  lain.forEach((o) => buka(o, `6${w.int(100000, 999999)}`));
  const r = (o: { nik: string }) => rek.get(o.nik) as string;
  const transfer: Sql[][] = [];
  tujuh.forEach((o, i) => transfer.push([dt(hari("2027-01-07", i * 3), 600 + i * 41), r(pelaku), r(o), 150_000 + i * 50_000, `Teratai termin ${i + 1}`]));
  for (const i of [0, 1, 2, 3]) transfer.push([dt("2027-01-05", 540 + i * 7), r(koperasi), r(tujuh[i]!), 1_500_000, "Pinjaman koperasi"]);
  for (const i of [3, 5, 6]) transfer.push([dt("2027-01-12", 700 + i), r(juragan), r(tujuh[i]!), 900_000, "Upah angkut ikan"]);
  transfer.push([dt("2027-01-15", 800), r(sulastri), r(tujuh[1]!), 350_000, "Bayar spanduk"]);
  for (let i = 0; i < 70; i++) {
    const a = w.pick(lain);
    const b = w.pick(lain);
    if (a !== b) transfer.push([dt(hari("2027-01-03", w.int(0, 25)), w.int(480, 1200)), r(a), r(b), w.int(2, 80) * 25_000, w.pick(["Arisan", "Bayar utang", "Belanja", "Iuran", "Sewa perahu", "Beli bunga teratai"])]);
  }
  const lahan: Sql[][] = [
    ["2026-11-20", pelaku.nik, "PT Graha Teratai Indah", "Rawa sisi barat", 12500, "menunggu status kawasan budaya berakhir"],
    ["2026-10-02", juragan.nik, "UD Mina Segar", "Dermaga kecil", 300, "disetujui"],
    ["2026-12-01", lain[3]!.nik, "Warung Rawa", "Tepi jalan", 60, "disetujui"],
    ["2026-12-14", koperasi.nik, "Koperasi Teratai Mekar", "Balai lama", 220, "ditolak"],
  ];
  return {
    slug: "malam-seribu-lampion",
    title: "Malam Seribu Lampion",
    tagline: "Tujuh amplop, satu rekening.",
    synopsis: "Beberapa jam sebelum festival, ketujuh pelaku menyerahkan nomor rekening mereka. Satu orang mengirim uang kepada semuanya. Orang itu duduk di barisan panitia.",
    minutes: 18,
    date: "2027-01-30",
    district: "Rawa Teratai",
    briefing: `
      **Rawa Teratai, Sabtu 30 Januari 2027 — 14.00 WIB**

      Empat jam lagi matahari terbenam dan seribu lampion harus menyala. Di pos, tujuh orang duduk berjajar di bangku panjang: Karsono, Yanuar, Sri, Bagus, Endah, Galih, Ferdian. Tidak ada yang berani saling menatap.

      "Saya tidak akan memarahi kalian lagi," kata Bu Ratih. "Saya hanya butuh satu hal: nomor rekening."

      Tegar sudah menyiapkan databasenya. "Bank mengirim daftar transfer bulan ini. Dan kelurahan mengirim daftar permohonan lahan, entah kenapa Bu Ratih memintanya."

      "Karena orang tidak menghabiskan uang untuk menggagalkan pesta kampung tanpa alasan," jawab Bu Ratih. "Temukan orangnya dulu. Alasannya menyusul."
    `,
    tables: [
      w.penduduk(),
      table("pembantu", "Tujuh Kasus", "dokumen", "Pelaku tujuh kasus sebelumnya.", [
        ["bab", "INTEGER", "Nomor kasus", "PK"],
        ["kasus", "TEXT", "Judul kasus"],
        ["nama", "TEXT", "Nama pelaku"],
        ["nik", "TEXT", "NIK pelaku", PENDUDUK_NIK],
      ], pembantu.map(([k, o], i) => [i + 1, k, o.nama, o.nik])),
      table("rekening", "Rekening Bank", "bank", "Pemilik rekening di bank kampung.", [
        ["nomor", "TEXT", "Nomor rekening", "PK"],
        ["nik", "TEXT", "NIK pemilik", PENDUDUK_NIK],
      ], w.shuffle(rekening)),
      table("transfer", "Transfer Bulan Ini", "bank", "Transfer antar-rekening sepanjang Januari 2027.", [
        ["id", "INTEGER", "Nomor transfer", "PK"],
        ["waktu", "TEXT", "YYYY-MM-DD HH:MM"],
        ["dari", "TEXT", "Rekening pengirim", "FK rekening.nomor"],
        ["ke", "TEXT", "Rekening penerima", "FK rekening.nomor"],
        ["jumlah", "INTEGER", "Rupiah"],
        ["berita", "TEXT", "Berita transfer"],
      ], numbered(transfer)),
      table("permohonan_lahan", "Permohonan Lahan", "peta", "Permohonan memakai lahan di Rawa Teratai.", [
        ["id", "INTEGER", "Nomor permohonan", "PK"],
        ["tanggal", "TEXT", "YYYY-MM-DD"],
        ["nik_pemohon", "TEXT", "NIK pemohon", PENDUDUK_NIK],
        ["perusahaan", "TEXT", "Nama usaha"],
        ["lokasi", "TEXT", "Lokasi lahan"],
        ["luas_m2", "INTEGER", "Luas (meter persegi)"],
        ["status", "TEXT", "Status permohonan"],
      ], numbered(lahan)),
    ],
    steps: [
      {
        id: "tujuh-rekening", title: "Tujuh rekening", concepts: ["join"], tables: ["pembantu", "rekening"], rows: 7, key: "nomor",
        story: `Tujuh kertas kecil terkumpul di meja, sebagian tidak terbaca. "Ambil dari bank saja," kata Tegar.`,
        objective: "Tampilkan nama dan nomor rekening ketujuh orang di sheet pembantu, dengan menyambungkannya ke rekening lewat nik.",
        solution: `
          SELECT p.nama, r.nomor
          FROM pembantu AS p
          JOIN rekening AS r ON r.nik = «p.nik»;`,
        mistakes: [["SELECT nik AS nama, nomor FROM rekening", "Itu semua rekening di kampung. Sambungkan dengan sheet pembantu."]],
        h1: "Dua sheet, satu kolom yang sama.",
        h2: "`pembantu.nik` cocok dengan `rekening.nik`.",
        explain: ["`JOIN` hanya menyisakan baris yang punya pasangan di kedua sheet."],
        done: "Tujuh orang, tujuh rekening.",
        note: "Rekening tujuh pelaku",
      },
      {
        id: "uang-teratai", title: "Berita transfer", concepts: ["join", "like"], tables: ["pembantu", "rekening", "transfer"], rows: 7, key: "id",
        story: `"Di amplop tertulis *termin*," Bu Ratih mengingatkan. "Mungkin ia memakai kata yang sama di berita transfernya."`,
        objective: "Tampilkan id, dari, jumlah, dan berita dari transfer yang masuk ke rekening ketujuh orang itu dan beritanya memuat kata 'termin'.",
        solution: `
          SELECT t.id, t.dari, t.jumlah, t.berita
          FROM pembantu AS p
          JOIN rekening AS r ON r.nik = p.nik
          JOIN transfer AS t ON t.ke = «r.nomor»
          WHERE t.berita LIKE '«%termin%»';`,
        mistakes: [["SELECT t.id, t.dari, t.jumlah, t.berita FROM pembantu AS p JOIN rekening AS r ON r.nik = p.nik JOIN transfer AS t ON t.ke = r.nomor", "Pinjaman koperasi dan upah ikut tampil. Saring berita transfernya."], ["SELECT id, dari, jumlah, berita FROM transfer WHERE berita LIKE '%teratai%'", "Ada warga yang membeli bunga teratai sungguhan. Cari kata 'termin'."]],
        h1: "Lanjutkan sambungannya: dari orang, ke rekening, ke transfer yang masuk.",
        h2: "`transfer.ke` cocok dengan `rekening.nomor`; saring `berita` dengan `LIKE`.",
        explain: ["Kolom `ke` adalah penerima, kolom `dari` adalah pengirim.", "`LIKE` tetap dipakai setelah `JOIN`."],
        done: "Tujuh transfer bertuliskan 'Teratai termin', dan kolom pengirimnya sama semua.",
        note: "Transfer Teratai termin",
      },
      {
        id: "pengirim-semua", title: "Yang mengirim ke semua orang", concepts: ["join", "group-by", "aggregate", "distinct", "order-by"], tables: ["pembantu", "rekening", "transfer"], rows: 4, ordered: true,
        story: `"Pengacara akan bilang kita hanya mencari kata yang cocok," kata Bu Ratih. "Buktikan tanpa membaca beritanya. Untuk tiap pengirim, berapa orang dari tujuh ini yang ia kirimi uang?"`,
        objective: "Untuk tiap rekening pengirim (dari), hitung berapa rekening penerima BERBEDA dari ketujuh orang itu yang pernah ia kirimi uang. Kolom: dari dan jumlah penerimanya, urut dari yang terbanyak.",
        solution: `
          SELECT t.dari, COUNT(«DISTINCT t.ke») AS penerima
          FROM pembantu AS p
          JOIN rekening AS r ON r.nik = p.nik
          JOIN transfer AS t ON t.ke = r.nomor
          GROUP BY «t.dari»
          ORDER BY «penerima DESC»;`,
        mistakes: [["SELECT dari, COUNT(DISTINCT ke) AS penerima FROM transfer GROUP BY dari ORDER BY penerima DESC", "Itu untuk semua penerima di kampung. Batasi ke rekening tujuh orang itu dengan JOIN."], ["SELECT t.dari, SUM(t.jumlah) AS penerima FROM pembantu AS p JOIN rekening AS r ON r.nik = p.nik JOIN transfer AS t ON t.ke = r.nomor GROUP BY t.dari ORDER BY penerima DESC", "Itu jumlah UANGNYA, dan koperasi memang paling besar. Yang dicari jumlah ORANG yang dikirimi."]],
        h1: "Kelompokkan per pengirim, lalu hitung penerimanya yang berbeda.",
        h2: "Pakai sambungan langkah 2 tanpa `LIKE`, lalu `GROUP BY t.dari` dan `COUNT(DISTINCT t.ke)`.",
        explain: ["`GROUP BY t.dari` membuat satu baris per pengirim.", "`COUNT(DISTINCT t.ke)` menghitung orang, bukan jumlah transfer."],
        done: "Koperasi mengirim ke empat orang. Juragan ikan ke tiga. Hanya satu rekening yang mengirim ke ketujuhnya: 8804417.",
        note: "Pengirim ke ketujuh pelaku",
      },
      {
        id: "pemilik-rekening", title: "Pemilik 8804417", concepts: ["join", "where"], tables: ["rekening", "penduduk"], rows: 1, key: "nama",
        story: `Di luar, panitia mulai menggantung lampion. Bu Ratih menurunkan suaranya. "Siapa pemilik rekening itu?"`,
        objective: "Tampilkan nama dan pekerjaan pemilik rekening '8804417'.",
        solution: `
          SELECT w.nama, w.pekerjaan
          FROM rekening AS r
          JOIN penduduk AS w ON w.nik = «r.nik»
          WHERE r.nomor = '«8804417»';`,
        mistakes: [["SELECT w.nama, w.pekerjaan FROM rekening AS r JOIN penduduk AS w ON w.nik = r.nik WHERE r.nomor = '8801002'", "Itu rekening koperasi. Pilih rekening yang mengirim ke ketujuh orang."]],
        h1: "Dari nomor rekening ke NIK, dari NIK ke nama.",
        h2: "Sambungkan `rekening` dan `penduduk`, lalu saring `nomor`.",
        explain: ["Nomor rekening disimpan sebagai teks, jadi pakai kutip."],
        done: "Tegar terdiam. Orang itu sedang berdiri di atas panggung, mengatur kursi tamu kehormatan.",
        note: "Pemilik rekening 8804417",
      },
      {
        id: "alasannya", title: "Alasannya", concepts: ["join", "order-by", "limit"], tables: ["permohonan_lahan", "penduduk"], rows: 1, key: "nama",
        story: `"Sekarang alasannya," kata Bu Ratih. "Kampung ini berstatus kawasan budaya *karena* festivalnya. Kalau festivalnya gagal, status itu habis akhir bulan. Siapa yang mengincar lahan paling luas?"`,
        objective: "Tampilkan nama pemohon, perusahaan, luas_m2, dan status dari SATU permohonan lahan yang paling luas.",
        solution: `
          SELECT w.nama, l.perusahaan, l.luas_m2, l.status
          FROM permohonan_lahan AS l
          JOIN penduduk AS w ON w.nik = «l.nik_pemohon»
          ORDER BY «l.luas_m2 DESC»
          LIMIT «1»;`,
        mistakes: [["SELECT w.nama, l.perusahaan, l.luas_m2, l.status FROM permohonan_lahan AS l JOIN penduduk AS w ON w.nik = l.nik_pemohon ORDER BY l.luas_m2 LIMIT 1", "Itu lahan yang paling SEMPIT. Tambahkan DESC."], ["SELECT w.nama, l.perusahaan, l.luas_m2, l.status FROM permohonan_lahan AS l JOIN penduduk AS w ON w.nik = l.nik_pemohon", "Tampilkan satu saja: yang paling luas."]],
        h1: "Sambungkan nama, urutkan luasnya, ambil satu teratas.",
        h2: "Sheet `permohonan_lahan` dan `penduduk`; `ORDER BY luas_m2 DESC LIMIT 1`.",
        explain: ["Semua yang kamu pelajari di delapan kasus bertemu di sini: sambung, urut, batasi."],
        done: "Dua belas ribu meter persegi rawa, menunggu status budayanya berakhir. Nama pemohonnya sama.",
        note: "Permohonan lahan terluas",
      },
    ],
    culprit: pelaku.nama,
    culpritLabel: "Nama pengirim amplop teratai",
    wrong: [
      [koperasi.nama, "Bu Tatik mengirim pinjaman koperasi ke empat dari tujuh orang itu. Semuanya tercatat resmi, dan jumlahnya tidak pernah ia sembunyikan."],
      [juragan.nama, "Pak Mahmud membayar upah angkut ikan ke tiga orang. Permohonan dermaganya kecil dan sudah disetujui."],
      [sulastri.nama, "Bu Sulastri hanya membayar spanduk ke Yanuar. Ia sendiri korban di kasus kas panitia."],
      [tujuh[0]!.nama, "Karsono hanya salah satu penerima amplop. Cari pengirimnya."],
      [tujuh[6]!.nama, "Ferdian hanya salah satu penerima amplop. Cari pengirimnya."],
    ],
    defaultWrong: "Orang ini tidak mengirim uang kepada ketujuh pelaku.",
    subtitle: "Ia ingin kampung ini gelap. Malam itu seribu lampion menyala.",
    epilogue: `
      Handoyo Sasmita masih memegang daftar tamu ketika Bu Ratih naik ke panggung. Dua puluh tahun ia menjadi wakil ketua panitia. Ia hafal kelemahan setiap warga: siapa yang berutang, siapa yang selalu kalah lomba, siapa yang butuh kerja.

      "Rawa ini tidak menghasilkan apa-apa," katanya. "Saya hanya ingin mengubahnya jadi sesuatu." PT Graha Teratai Indah miliknya sudah menyiapkan denah enam puluh rumah. Yang menghalanginya hanya status kawasan budaya, dan status itu hanya bergantung pada satu malam dalam setahun.

      Pukul 18.24, tujuh orang yang siang tadi duduk di bangku pos berdiri berjajar di tepi rawa. Karsono memegang tangga. Endah menyalakan panel. Bagus mendayung Naga Rawa ke tengah. Sri dan Mak Sri membagikan dodol. Satu per satu, seribu lampion menyala dan rawa itu tampak seperti langit kedua.

      Bu Ratih berdiri di sampingmu dan membiarkan sunyi itu berlangsung lama. Lalu ponselnya berdering.

      Ia mendengarkan, mengangguk, dan menutupnya. "Status kawasan budaya kita tetap harus disidangkan hari Rabu," katanya. "Kita perlu bukti bahwa festival ini nyata." Ia menoleh ke mobil patroli yang membawa Handoyo pergi. "Dan tadi, sebelum pintunya ditutup, ia tersenyum. Orang yang kalah tidak tersenyum begitu."
    `,
  };
}

export const mudah = (): LevelDef => ({
  season: 7,
  difficulty: "pemula",
  chief: "Bu Ratih Kumala",
  chiefRole: "Kepala Pos, DID Rawa Teratai",
  helper: "Tegar",
  helperRole: "Analis pos; menulis petunjuk di panel Bantuan",
  chapters: [bab1(), bab2(), bab3(), bab4(), bab5(), bab6(), bab7(), bab8(), ...mudahLanjutan(), ...mudah13sampai16(), ...mudahAkhir()],
});
