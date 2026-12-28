/**
 * Level Mudah, Bab 9-12: "Empat hari sesudah festival" (docs/05-level.md).
 * Handoyo tertangkap, tetapi status kawasan budaya masih harus disidangkan
 * Rabu 3 Februari 2027. Seseorang merusak bukti-buktinya satu per satu.
 */
import { dt, hari, numbered, pad, table, world, type ChapterDef, type Sql } from "./lib";

const NIK = "FK penduduk.nik" as const;

// ─────────────────────────── Bab 9 ───────────────────────────
function bab9(): ChapterDef {
  const w = world(70909);
  const pelaku = w.orang("Joko Pramudito", "L", "1987-03-05", "Petugas parkir", "Rawa Teratai");
  const mbakTin = w.orang("Kustinah Wardani", "P", "1968-12-11", "Petugas parkir", "Rawa Teratai");
  const beni = w.orang("Beni Kurniawan", "L", "2003-06-17", "Petugas parkir", "Tirtamaya");
  const oma = w.orang("Marta Lekatompessy", "P", "1975-10-02", "Petugas parkir", "Rawa Teratai");
  w.warga(14);
  const T = "2027-01-30";
  const TARIF: Record<string, number> = { motor: 5000, mobil: 10000, bus: 25000 };
  const pos: [string, { nik: string }, number][] = [["Utara", mbakTin, 46], ["Utara", beni, 34], ["Selatan", pelaku, 92], ["Dermaga", oma, 40]];
  const karcis: Sql[][] = [];
  const total = new Map<string, number>();
  for (const [gerbang, o, n] of pos)
    for (let i = 0; i < n; i++) {
      const x = w.rand();
      const jenis = x < 0.68 ? "motor" : x < 0.93 ? "mobil" : "bus";
      const tarif = TARIF[jenis] as number;
      karcis.push([dt(T, 930 + w.int(0, 280)), gerbang, o.nik, jenis, tarif]);
      total.set(o.nik, (total.get(o.nik) ?? 0) + tarif);
    }
  const t = (o: { nik: string }) => total.get(o.nik) as number;
  const setoran: Sql[][] = [
    [mbakTin.nik, mbakTin.nama, t(mbakTin)],
    [beni.nik, beni.nama, t(beni) - 10000],
    [pelaku.nik, pelaku.nama, 265000],
    [oma.nik, oma.nama, t(oma)],
  ];
  return {
    slug: "parkir-malam-festival",
    title: "Parkir Malam Festival",
    tagline: "Lapangan penuh sesak. Uangnya bilang sepi.",
    synopsis: "Handoyo sudah ditangkap, tetapi status kawasan budaya kampung masih harus disidangkan. Laporan parkir mengatakan festivalnya sepi, dan setumpuk potongan karcis mengatakan sebaliknya.",
    minutes: 13,
    date: "2027-01-31",
    district: "Rawa Teratai",
    briefing: `
      **Rawa Teratai, Minggu 31 Januari 2027 — 08.30 WIB**

      Bau minyak lampion masih menempel di udara. Seharusnya hari ini semua orang beristirahat.

      "Belum bisa," kata Bu Ratih sambil mengangkat sepucuk surat. "Status kawasan budaya kita disidangkan hari Rabu, pukul sepuluh. Kita harus membuktikan festival ini *ramai*. Dan menurut laporan parkir, festival semalam sepi."

      Tegar tertawa. "Sepi? Saya parkir di kebun orang." Ia menuangkan sekarung potongan karcis ke meja. "Setiap kendaraan dapat karcis, dan setiap karcis punya tarif. Semalaman saya mengetik ini."

      "Kalau begitu," kata Bu Ratih, "kita jumlahkan sendiri."
    `,
    tables: [
      w.penduduk(),
      table("karcis", "Potongan Karcis", "kendaraan", "Karcis parkir yang diberikan ke tiap kendaraan pada malam festival.", [
        ["nomor", "INTEGER", "Nomor karcis", "PK"],
        ["waktu", "TEXT", "YYYY-MM-DD HH:MM"],
        ["gerbang", "TEXT", "Gerbang masuk"],
        ["nik_petugas", "TEXT", "NIK petugas parkir", NIK],
        ["jenis", "TEXT", "'motor', 'mobil', atau 'bus'"],
        ["tarif", "INTEGER", "Rupiah"],
      ], numbered(karcis, 0, 501)),
      table("setoran", "Setoran Parkir", "bank", "Uang yang diserahkan tiap petugas ke bendahara.", [
        ["nik", "TEXT", "NIK petugas", "PK"],
        ["nama", "TEXT", "Nama petugas"],
        ["jumlah", "INTEGER", "Uang yang disetor (rupiah)"],
      ], setoran),
    ],
    steps: [
      {
        id: "total-karcis", title: "Seramai apa?", concepts: ["aggregate"], tables: ["karcis"], rows: 1,
        story: `"Dua angka saja dulu," kata Bu Ratih. "Berapa kendaraan, dan berapa uang seharusnya."`,
        objective: "Dari sheet karcis, tampilkan jumlah kendaraan dan TOTAL tarifnya dalam satu baris.",
        solution: `
          SELECT COUNT(*) AS kendaraan, «SUM(tarif)» AS total
          FROM karcis;`,
        mistakes: [["SELECT COUNT(*) AS kendaraan, COUNT(tarif) AS total FROM karcis", "COUNT hanya menghitung baris. Untuk menjumlahkan uang, pakai SUM."], ["SELECT COUNT(*) AS kendaraan, AVG(tarif) AS total FROM karcis", "AVG itu rata-rata. Yang diminta jumlah seluruhnya."]],
        h1: "Satu fungsi menghitung baris, satu lagi menjumlahkan angkanya.",
        h2: "Sheet `karcis`: `COUNT(*)` dan `SUM(tarif)`.",
        explain: ["`SUM(kolom)` menjumlahkan semua angka di kolom itu.", "Tanpa `GROUP BY`, seluruh sheet dianggap satu kelompok."],
        done: `${karcis.length} kendaraan dalam satu malam. Itu bukan festival yang sepi.`,
        note: "Jumlah kendaraan dan uang parkir",
      },
      {
        id: "per-gerbang", title: "Gerbang tersibuk", concepts: ["group-by", "aggregate", "order-by"], tables: ["karcis"], rows: 3, ordered: true,
        story: `"Ada tiga gerbang," kata Tegar. "Saya masuk lewat Selatan, dan antreannya sampai ke jembatan."`,
        objective: "Untuk tiap gerbang, tampilkan jumlah kendaraan dan total tarifnya, urut dari total TERBESAR.",
        solution: `
          SELECT gerbang, COUNT(*) AS kendaraan, SUM(tarif) AS total
          FROM karcis
          GROUP BY «gerbang»
          ORDER BY «total DESC»;`,
        mistakes: [["SELECT gerbang, COUNT(*) AS kendaraan, SUM(tarif) AS total FROM karcis GROUP BY gerbang ORDER BY total", "Urutannya dari yang terkecil. Tambahkan DESC."], ["SELECT jenis, COUNT(*) AS kendaraan, SUM(tarif) AS total FROM karcis GROUP BY jenis ORDER BY total DESC", "Itu per jenis kendaraan. Kelompokkan per gerbang."]],
        h1: "Buat satu kelompok per gerbang, lalu hitung dan jumlahkan isinya.",
        h2: "`GROUP BY gerbang`, `COUNT(*)`, `SUM(tarif)`, lalu `ORDER BY`.",
        explain: ["`COUNT` dan `SUM` boleh dipakai bersama; keduanya dihitung per kelompok."],
        done: "Karcis ada. Sekarang lihat berapa yang benar-benar sampai ke bendahara.",
        note: "Pendapatan per gerbang",
      },
      {
        id: "karcis-dan-setoran", title: "Karcis lawan setoran", concepts: ["join", "group-by", "aggregate"], tables: ["karcis", "setoran"], rows: 4,
        story: `Bu Sulastri membawa buku setoran. "Setiap petugas menyerahkan uangnya sendiri-sendiri," katanya. "Saya hanya menghitung yang mereka beri."`,
        objective: "Untuk tiap petugas, tampilkan nama, total tarif karcisnya, dan jumlah yang ia setor.",
        solution: `
          SELECT s.nama, SUM(k.tarif) AS seharusnya, s.jumlah AS disetor
          FROM setoran AS s
          JOIN karcis AS k ON k.nik_petugas = «s.nik»
          GROUP BY «s.nik, s.nama, s.jumlah»;`,
        mistakes: [["SELECT s.nama, SUM(s.jumlah) AS seharusnya, s.jumlah AS disetor FROM setoran AS s JOIN karcis AS k ON k.nik_petugas = s.nik GROUP BY s.nik, s.nama, s.jumlah", "Setoran ikut terjumlah sekali untuk setiap karcis. Yang dijumlahkan adalah tarif karcisnya."]],
        h1: "Sambungkan karcis dengan setoran lewat petugasnya, lalu kelompokkan per petugas.",
        h2: "`karcis.nik_petugas` cocok dengan `setoran.nik`; `GROUP BY` petugas dan `SUM(k.tarif)`.",
        explain: ["Setelah `JOIN`, satu petugas punya banyak baris, satu untuk tiap karcis.", "`GROUP BY` melipatnya kembali menjadi satu baris per petugas."],
        done: "Dua orang pas. Beni kurang sepuluh ribu. Satu lagi kurangnya jauh sekali.",
        note: "Karcis dibandingkan setoran",
      },
      {
        id: "selisih-besar", title: "Bukan salah kembalian", concepts: ["join", "group-by", "having", "aggregate"], tables: ["karcis", "setoran"], rows: 1, key: "nama",
        story: `"Salah memberi kembalian sepuluh ribu, itu wajar," kata Bu Ratih. "Saring yang tidak wajar. Untuk menyaring hasil hitungan, WHERE tidak bisa. Pakai **HAVING**."`,
        objective: "Siapa petugas yang setorannya kurang LEBIH DARI 50000 dari total karcisnya? Tampilkan nama dan selisihnya.",
        solution: `
          SELECT s.nama, SUM(k.tarif) - s.jumlah AS selisih
          FROM setoran AS s
          JOIN karcis AS k ON k.nik_petugas = s.nik
          GROUP BY s.nik, s.nama, s.jumlah
          HAVING «SUM(k.tarif) - s.jumlah» > «50000»;`,
        mistakes: [["SELECT s.nama, SUM(k.tarif) - s.jumlah AS selisih FROM setoran AS s JOIN karcis AS k ON k.nik_petugas = s.nik GROUP BY s.nik, s.nama, s.jumlah HAVING SUM(k.tarif) - s.jumlah > 0", "Beni ikut tampil karena salah kembalian. Naikkan batasnya ke 50000."]],
        h1: "Pakai query tadi, kurangkan kedua angkanya, lalu saring kelompoknya.",
        h2: "`HAVING` ditulis setelah `GROUP BY` dan boleh memuat `SUM`.",
        explain: ["`WHERE` menyaring baris sebelum dihitung.", "`HAVING` menyaring kelompok setelah dihitung."],
        done: "Lebih dari separuh pendapatan gerbang tersibuk menguap di tangan satu orang.",
        note: "Setoran yang kurang banyak",
      },
    ],
    culprit: pelaku.nama,
    wrong: [
      [beni.nama, "Beni hanya kurang sepuluh ribu karena salah memberi kembalian. Ia sudah menggantinya pagi ini."],
      [mbakTin.nama, "Setoran Bu Kustinah pas sampai ke rupiah terakhir."],
      [oma.nama, "Setoran Bu Marta sama persis dengan jumlah karcisnya."],
    ],
    defaultWrong: "Orang ini bukan petugas parkir yang setorannya jauh lebih kecil daripada karcisnya.",
    subtitle: "Ia menyembunyikan setengah festival di dalam tas pinggang.",
    epilogue: `
      Joko Pramudito mengeluarkan tas pinggang yang nyaris tidak bisa ditutup. Uangnya masih utuh.

      "Saya disuruh melapor sepi," katanya. "Uangnya boleh saya simpan, asal laporannya sepi." Tidak ada amplop kali ini, tidak ada cap teratai. Hanya seseorang yang menelepon dengan suara sopan sekali.

      "Handoyo di dalam sel sejak semalam," kata Tegar pelan. "Bukan dia yang menelepon."

      Bu Ratih menatap papan yang baru saja ia bersihkan. Lalu ia menancapkan paku baru.

      "Sidangnya tiga hari lagi," katanya. "Dan ada yang masih ingin kita kalah."
    `,
  };
}

// ─────────────────────────── Bab 10 ───────────────────────────
function bab10(): ChapterDef {
  const w = world(71010);
  const pelaku = w.orang("Surya Dinata", "L", "1979-08-08", "Fotografer", "Niagaraya");
  const profesor = w.orang("Hendrawati Soebroto", "P", "1959-02-27", "Dosen sejarah", "Candrawati");
  const satpam = w.orang("Yance Rumaropen", "L", "1995-05-30", "Karyawan swasta", "Pelabuhan Lama");
  const lama = w.orang("Fajar Nugroho", "L", "1998-01-14", "Mahasiswa", "Tirtamaya");
  const lain = w.warga(16);
  const M = "2027-01-31";
  const tamu: Sql[][] = [
    ["09", lama.nama, lama.nik, "2027-01-29", M],
    ["09", pelaku.nama, pelaku.nik, M, "2027-02-02"],
    ["03", profesor.nama, profesor.nik, "2027-01-28", "2027-02-04"],
    ["05", satpam.nama, satpam.nik, "2027-01-30", "2027-02-01"],
    ["01", lain[0]!.nama, lain[0]!.nik, "2027-01-30", "2027-02-01"],
    ["02", lain[1]!.nama, lain[1]!.nik, "2027-01-29", "2027-02-02"],
    ["06", lain[2]!.nama, lain[2]!.nik, "2027-01-31", "2027-02-01"],
    ["03", lain[3]!.nama, lain[3]!.nik, "2027-01-25", "2027-01-27"],
    ["04", lain[4]!.nama, lain[4]!.nik, "2027-01-28", M],
    ["05", lain[5]!.nama, lain[5]!.nik, "2027-01-27", "2027-01-29"],
    ["07", lain[6]!.nama, lain[6]!.nik, "2027-01-30", M],
    ["04", lain[7]!.nama, lain[7]!.nik, "2027-02-01", "2027-02-03"],
    ["08", lain[8]!.nama, lain[8]!.nik, "2027-02-01", "2027-02-02"],
  ];
  const log: Sql[][] = [
    [dt(M, 21 * 60 + 12), "Ruang Arsip", "K-03-A"],
    [dt(M, 22 * 60 + 5), "Ruang Arsip", "K-05-B"],
    [dt(M, 23 * 60 + 48), "Ruang Arsip", "K-09-A"],
    [dt(M, 25 * 60 + 31), "Ruang Arsip", "K-09-A"],
    [dt(M, 27 * 60 + 2), "Ruang Arsip", "K-09-A"],
    [dt(M, 21 * 60 + 40), "Dapur", "K-02-A"],
    [dt(M, 22 * 60 + 30), "Pintu Depan", "K-01-A"],
    [dt(M, 24 * 60 + 10), "Pintu Depan", "K-06-A"],
    [dt(M, 23 * 60 + 5), "Dapur", "K-09-A"],
    [dt("2027-01-30", 15 * 60 + 20), "Ruang Arsip", "K-09-A"],
    [dt("2027-02-01", 9 * 60), "Ruang Arsip", "K-02-A"],
  ];
  for (let i = 0; i < 40; i++) log.push([dt("2027-01-28", w.int(400, 4 * 1440 - 400)), w.pick(["Pintu Depan", "Dapur", "Teras"]), `K-0${w.int(1, 9)}-${w.pick(["A", "B"])}`]);
  return {
    slug: "album-foto-yang-kosong",
    title: "Album Foto yang Kosong",
    tagline: "Tiga kali ke ruang arsip dalam satu malam.",
    synopsis: "Foto-foto festival tahun 1952 lenyap dari ruang arsip penginapan kampung. Kode kartu kamar menyimpan nomor kamar di tengahnya, kalau kita tahu cara memotongnya.",
    minutes: 14,
    date: "2027-02-01",
    district: "Rawa Teratai",
    briefing: `
      **Penginapan Teratai, Senin 1 Februari 2027 — 07.00 WIB**

      Album itu masih ada di raknya. Hanya isinya yang tidak. Dua belas foto festival tahun 1952, bukti tertua bahwa kampung ini sudah menyalakan lampion sejak dulu, tinggal bekas lem.

      "Semalam pukul sembilan masih lengkap," kata pemilik penginapan. "Saya sendiri yang menunjukkannya ke tamu."

      "Ruang arsip dibuka dengan kartu kamar," kata Tegar. "Log-nya hanya mencatat kode kartu, misalnya \`K-07-A\`. Angka di tengahnya nomor kamar, huruf di belakangnya kartu pertama atau kedua."

      Bu Ratih menutup album kosong itu pelan-pelan. "Sidangnya lusa. Siapa yang menginap di sini semalam?"
    `,
    tables: [
      w.penduduk(),
      table("tamu", "Buku Tamu Penginapan", "buku", "Tamu Penginapan Teratai.", [
        ["id", "INTEGER", "Nomor catatan", "PK"],
        ["kamar", "TEXT", "Nomor kamar, dua angka ('01' sampai '09')"],
        ["nama", "TEXT", "Nama tamu"],
        ["nik", "TEXT", "NIK tamu", NIK],
        ["masuk", "TEXT", "Tanggal masuk (YYYY-MM-DD)"],
        ["keluar", "TEXT", "Tanggal keluar (YYYY-MM-DD)"],
      ], numbered(tamu, 3)),
      table("log_pintu", "Log Pintu", "kamera", "Pintu penginapan yang dibuka dengan kartu kamar.", [
        ["id", "INTEGER", "Nomor log", "PK"],
        ["waktu", "TEXT", "YYYY-MM-DD HH:MM"],
        ["pintu", "TEXT", "Pintu yang dibuka"],
        ["kode_kartu", "TEXT", "K-<nomor kamar>-<kartu>, mis. K-07-A"],
      ], numbered(log)),
    ],
    steps: [
      {
        id: "tamu-semalam", title: "Menginap semalam", concepts: ["where"], tables: ["tamu"], rows: 6, key: "nik",
        story: `"Tamu yang pulang kemarin siang tidak dihitung," kata Bu Ratih. "Yang datang pagi ini juga tidak."`,
        objective: "Siapa yang menginap pada malam 2027-01-31? Mereka masuk pada atau sebelum tanggal itu, dan keluar SETELAH tanggal itu. Tampilkan kamar, nama, dan nik.",
        solution: `
          SELECT kamar, nama, nik
          FROM tamu
          WHERE masuk «<=» '2027-01-31'
            AND keluar «>» '2027-01-31';`,
        mistakes: [["SELECT kamar, nama, nik FROM tamu WHERE masuk = '2027-01-31'", "Tamu yang sudah datang beberapa hari sebelumnya terlewat. Pakai <=."], ["SELECT kamar, nama, nik FROM tamu WHERE masuk <= '2027-01-31' AND keluar >= '2027-01-31'", "Tamu yang pulang siang itu ikut tampil. Mereka tidak tidur di sana malamnya."]],
        h1: "Pikirkan dua syarat: sudah datang, dan belum pulang.",
        h2: "Sheet `tamu`: bandingkan `masuk` dan `keluar` dengan tanggal malam itu.",
        explain: ["`<=` berarti lebih kecil atau sama dengan.", "Tanggal `YYYY-MM-DD` bisa dibandingkan langsung."],
        done: "Enam kamar terisi malam itu.",
        note: "Tamu malam 31 Januari",
      },
      {
        id: "potong-kode", title: "Memotong kode kartu", concepts: ["string-fn", "between", "where"], tables: ["log_pintu"], rows: 5,
        story: `"Kita butuh nomor kamarnya saja," kata Tegar. "\`substr(teks, mulai, panjang)\` memotong teks. Hurufnya dihitung dari satu."`,
        objective: "Tampilkan waktu dan nomor kamar (dua angka di tengah kode_kartu) untuk pintu 'Ruang Arsip' antara '2027-01-31 21:00' dan '2027-02-01 05:00'.",
        solution: `
          SELECT waktu, substr(kode_kartu, «3», «2») AS kamar
          FROM log_pintu
          WHERE pintu = 'Ruang Arsip'
            AND waktu BETWEEN '«2027-01-31 21:00»' AND '«2027-02-01 05:00»';`,
        mistakes: [["SELECT waktu, kode_kartu AS kamar FROM log_pintu WHERE pintu = 'Ruang Arsip' AND waktu BETWEEN '2027-01-31 21:00' AND '2027-02-01 05:00'", "Kodenya masih utuh. Potong bagian tengahnya dengan substr."], ["SELECT waktu, substr(kode_kartu, 1, 2) AS kamar FROM log_pintu WHERE pintu = 'Ruang Arsip' AND waktu BETWEEN '2027-01-31 21:00' AND '2027-02-01 05:00'", "Itu dua huruf pertama, 'K-'. Nomor kamar mulai dari huruf ketiga."]],
        h1: "Hitung huruf pada K-07-A: nomor kamarnya mulai dari huruf keberapa?",
        h2: "`substr(kode_kartu, 3, 2)` pada sheet `log_pintu`, lalu saring pintu dan waktunya.",
        explain: ["`substr(teks, 3, 2)` mulai dari huruf ketiga, sepanjang dua huruf."],
        done: "Lima kali dibuka, dari tiga kamar. Nomor 09 muncul berulang.",
        note: "Kamar yang membuka ruang arsip",
      },
      {
        id: "tiga-tamu", title: "Tiga tamu", concepts: ["join", "string-fn", "between", "distinct"], tables: ["log_pintu", "tamu"], rows: 3, key: "nama",
        story: `"Hati-hati," kata Bu Ratih. "Kamar 09 dipakai dua tamu berbeda minggu ini. Jangan menuduh orang yang sudah pulang."`,
        objective: "Tampilkan nama (tanpa pengulangan) tamu yang membuka 'Ruang Arsip' malam itu. Sambungkan potongan kode dengan kamar, dan pertahankan syarat menginap dari langkah 1.",
        solution: `
          SELECT DISTINCT t.nama
          FROM log_pintu AS l
          JOIN tamu AS t ON t.kamar = «substr(l.kode_kartu, 3, 2)»
          WHERE l.pintu = 'Ruang Arsip'
            AND l.waktu BETWEEN '2027-01-31 21:00' AND '2027-02-01 05:00'
            AND t.masuk <= '«2027-01-31»'
            AND t.keluar > '«2027-01-31»';`,
        mistakes: [["SELECT DISTINCT t.nama FROM log_pintu AS l JOIN tamu AS t ON t.kamar = substr(l.kode_kartu, 3, 2) WHERE l.pintu = 'Ruang Arsip' AND l.waktu BETWEEN '2027-01-31 21:00' AND '2027-02-01 05:00'", "Tamu lama di kamar yang sama ikut tertuduh. Tambahkan syarat menginap malam itu."]],
        h1: "JOIN tidak harus memakai kolom utuh. Potongan teks pun bisa dicocokkan.",
        h2: "`JOIN tamu ON t.kamar = substr(l.kode_kartu, 3, 2)`, lalu syarat dari langkah 1 dan 2.",
        explain: ["Fungsi seperti `substr` boleh dipakai di dalam `ON`.", "Syarat tanggal membuang tamu lama yang pernah memakai kamar itu."],
        done: "Seorang dosen sejarah, seorang karyawan, dan seorang fotografer.",
        note: "Tamu yang masuk ruang arsip",
      },
      {
        id: "berkali-kali", title: "Bolak-balik", concepts: ["join", "string-fn", "group-by", "having", "aggregate"], tables: ["log_pintu", "tamu"], rows: 1, key: "nama",
        story: `"Bu Hendrawati melihat album pukul sembilan bersama saya," kata pemilik penginapan. "Mas Yance salah pintu, mencari toilet." Bu Ratih menatap log itu. "Orang tidak salah pintu tiga kali."`,
        objective: "Dari ketiga tamu itu, siapa yang membuka 'Ruang Arsip' LEBIH DARI SEKALI malam itu? Tampilkan nama dan berapa kali.",
        solution: `
          SELECT t.nama, COUNT(*) AS kali
          FROM log_pintu AS l
          JOIN tamu AS t ON t.kamar = substr(l.kode_kartu, 3, 2)
          WHERE l.pintu = 'Ruang Arsip'
            AND l.waktu BETWEEN '2027-01-31 21:00' AND '2027-02-01 05:00'
            AND t.masuk <= '2027-01-31'
            AND t.keluar > '2027-01-31'
          GROUP BY «t.nama»
          HAVING «COUNT(*) > 1»;`,
        mistakes: [["SELECT t.nama, COUNT(*) AS kali FROM log_pintu AS l JOIN tamu AS t ON t.kamar = substr(l.kode_kartu, 3, 2) WHERE l.pintu = 'Ruang Arsip' AND l.waktu BETWEEN '2027-01-31 21:00' AND '2027-02-01 05:00' AND t.masuk <= '2027-01-31' AND t.keluar > '2027-01-31' GROUP BY t.nama", "Yang masuk sekali ikut tampil. Saring dengan HAVING."]],
        h1: "Kelompokkan per nama, hitung, lalu saring hitungannya.",
        h2: "Ganti `DISTINCT` dengan `GROUP BY t.nama`, lalu `HAVING COUNT(*) > 1`.",
        explain: ["`HAVING` menyaring kelompok, seperti di kasus parkir."],
        done: "Tiga kali sebelum subuh, dan ia membawa kamera.",
        note: "Tamu yang bolak-balik ke arsip",
      },
    ],
    culprit: pelaku.nama,
    wrong: [
      [profesor.nama, "Bu Hendrawati melihat album itu pukul sembilan ditemani pemilik penginapan. Setelah itu ia tidak kembali."],
      [satpam.nama, "Yance hanya sekali membuka pintu itu karena mencari toilet."],
      [lama.nama, "Fajar memang pernah menempati kamar 09, tapi ia sudah pulang siang harinya."],
    ],
    defaultWrong: "Orang ini tidak berulang kali membuka ruang arsip pada malam 31 Januari.",
    subtitle: "Seorang fotografer yang datang untuk menghapus foto.",
    epilogue: `
      Surya Dinata menyimpan kedua belas foto itu di antara lembaran koran. Ia fotografer sungguhan, dan itu rupanya yang membuatnya tidak sanggup membuangnya.

      "Saya diminta membakarnya," katanya. "Saya sudah memegang koreknya. Tapi lihat ini." Ia menunjuk salah satu foto: anak-anak tahun 1952 berdiri di tepi rawa, memegang lampion kertas. Di belakang mereka, seorang perempuan muda memegang selembar surat besar bercap lilin.

      Tegar mendekatkan kaca pembesar. "Itu surat tanah?"

      "Yang meminta ini menelepon saya dengan sopan sekali," kata Surya. "Katanya, *dokumen hukum lebih penting daripada kenangan*."

      Bu Ratih mencatat kalimat itu. "Orang biasa tidak bicara seperti itu," gumamnya.
    `,
  };
}

// ─────────────────────────── Bab 11 ───────────────────────────
function bab11(): ChapterDef {
  const w = world(71111);
  const pelaku = w.orang("Lilis Marlina", "P", "1991-09-23", "Petugas survei", "Tirtamaya");
  const lain3 = [w.orang("Rukmini Lestari", "P", "1969-09-02", "Penjual kupon", "Rawa Teratai"), w.orang("Teguh Prayoga", "L", "1996-07-15", "Juru foto", "Rawa Teratai"), w.orang("Marsudi Hartanto", "L", "1957-04-04", "Pensiunan", "Rawa Teratai")];
  const warga = w.warga(120);
  const petisi: Sql[][] = [];
  const tanda = (nama: string, nik: string, pilihan: string, p: number) => petisi.push([nama, nik, pilihan, p]);
  warga.forEach((o, i) => {
    const p = i < 40 ? 2 : i < 78 ? 3 : i < 100 ? 4 : 1;
    tanda(o.nama, o.nik, i % 9 === 0 ? "cabut" : "pertahankan", p);
  });
  // Tanda tangan palsu: NIK tidak terdaftar (23 dari Lilis, 2 salah tulis Pak Marsudi).
  const palsu = ["Asep Sunarya", "Budi Hartawan", "Ujang Ruslan", "Nining Suryani", "Tono Mulyadi", "Wati Rosdiana", "Dadang Sutisna"];
  for (let i = 0; i < 23; i++) tanda(palsu[i % 7]!, `997101${pad(w.int(1, 28))}0${w.int(1, 9)}${w.int(50, 99)}9${pad(i, 3)}`, "cabut", 1);
  tanda(warga[3]!.nama, `${warga[3]!.nik.slice(0, 12)}9901`, "pertahankan", 4);
  tanda(warga[8]!.nama, `${warga[8]!.nik.slice(0, 12)}9902`, "pertahankan", 4);
  // Orang sungguhan yang ditandatangankan berkali-kali oleh Lilis.
  for (let k = 0; k < 5; k++) for (let j = 0; j < 17; j++) tanda(warga[100 + k]!.nama, warga[100 + k]!.nik, "cabut", 1);
  // Satu warga lupa sudah tanda tangan.
  tanda(warga[50]!.nama, warga[50]!.nik, "pertahankan", 2);
  const cabut = petisi.filter((p) => p[2] === "cabut").length;
  const jaga = petisi.length - cabut;
  if (cabut <= jaga) throw new Error(`petisi: cabut ${cabut} harus lebih banyak dari ${jaga}`);
  return {
    slug: "petisi-orang-tak-dikenal",
    title: "Petisi Orang Tak Dikenal",
    tagline: "Mayoritas menolak festival. Sebagian tidak pernah ada.",
    synopsis: "Sehari sebelum sidang, muncul petisi berisi ratusan tanda tangan yang meminta status kawasan budaya dicabut. Cocokkan tanda tangannya dengan daftar penduduk.",
    minutes: 15,
    date: "2027-02-02",
    district: "Rawa Teratai",
    briefing: `
      **Rawa Teratai, Selasa 2 Februari 2027 — 15.00 WIB**

      Map tebal itu diantar kurir tepat setelah makan siang. Di dalamnya ada petisi warga: *Pertahankan* atau *Cabut* status kawasan budaya Rawa Teratai. Dan yang menang adalah *Cabut*.

      "Mustahil," kata Mak Sri. "Saya kenal semua orang di kampung ini. Siapa itu Asep Sunarya?"

      "Panitia sidang akan membaca angkanya, bukan namanya," kata Bu Ratih. "Kalau besok pagi angkanya masih begini, kita kalah."

      Tegar sudah mengetik. "Setiap tanda tangan ada NIK-nya. Yang NIK-nya tidak terdaftar bisa kita cari dengan **LEFT JOIN**: semua tanda tangan tetap tampil, dan yang tidak punya pasangan kolomnya kosong."
    `,
    tables: [
      w.penduduk(),
      table("pengumpul", "Pengumpul Tanda Tangan", "orang", "Relawan yang berkeliling membawa lembar petisi.", [
        ["id", "INTEGER", "Nomor pengumpul", "PK"],
        ["nama", "TEXT", "Nama"],
        ["nik", "TEXT", "NIK", NIK],
      ], [pelaku, ...lain3].map((o, i) => [i + 1, o.nama, o.nik])),
      table("petisi", "Lembar Petisi", "dokumen", "Setiap tanda tangan di petisi.", [
        ["id", "INTEGER", "Nomor tanda tangan", "PK"],
        ["nama", "TEXT", "Nama yang tertulis"],
        ["nik", "TEXT", "NIK yang tertulis (belum tentu terdaftar)"],
        ["pilihan", "TEXT", "'pertahankan' atau 'cabut'"],
        ["pengumpul_id", "INTEGER", "Yang mengumpulkan", "FK pengumpul.id"],
      ], w.shuffle(petisi).map((r, i) => [i + 1, ...r])),
    ],
    steps: [
      {
        id: "hasil-petisi", title: "Hasil di atas kertas", concepts: ["group-by", "aggregate"], tables: ["petisi"], rows: 2,
        story: `"Lihat dulu apa yang akan dibaca panitia besok," kata Bu Ratih.`,
        objective: "Tampilkan tiap pilihan dan jumlah tanda tangannya.",
        solution: `
          SELECT pilihan, COUNT(*) AS jumlah
          FROM petisi
          GROUP BY «pilihan»;`,
        mistakes: [["SELECT pengumpul_id, COUNT(*) AS jumlah FROM petisi GROUP BY pengumpul_id", "Itu per pengumpul. Kelompokkan menurut pilihannya."]],
        h1: "Satu baris untuk tiap pilihan, dengan hitungannya.",
        h2: "Sheet `petisi`: `GROUP BY pilihan` dan `COUNT(*)`.",
        explain: ["`GROUP BY` membuat satu kelompok untuk tiap nilai yang berbeda."],
        done: `Cabut ${cabut}, pertahankan ${jaga}. Sekarang periksa siapa mereka.`,
        note: "Hasil petisi di atas kertas",
      },
      {
        id: "tak-terdaftar", title: "Tidak terdaftar", concepts: ["left-join", "null"], tables: ["petisi", "penduduk"], rows: 25, key: "id",
        story: `"JOIN biasa membuang yang tidak cocok," kata Tegar. "Padahal justru yang tidak cocok itu yang kita cari."`,
        objective: "Tampilkan id, nama, dan pengumpul_id dari tanda tangan yang NIK-nya TIDAK ada di sheet penduduk.",
        solution: `
          SELECT p.id, p.nama, p.pengumpul_id
          FROM petisi AS p
          «LEFT JOIN» penduduk AS w ON w.nik = p.nik
          WHERE w.nik «IS NULL»;`,
        pass: ["SELECT id, nama, pengumpul_id FROM petisi WHERE nik NOT IN (SELECT nik FROM penduduk)"],
        mistakes: [["SELECT p.id, p.nama, p.pengumpul_id FROM petisi AS p JOIN penduduk AS w ON w.nik = p.nik", "Itu yang TERDAFTAR. JOIN biasa membuang yang tidak punya pasangan. Pakai LEFT JOIN."], ["SELECT p.id, p.nama, p.pengumpul_id FROM petisi AS p LEFT JOIN penduduk AS w ON w.nik = p.nik", "Semua tanda tangan masih tampil. Ambil yang pasangannya kosong dengan IS NULL."]],
        h1: "Tampilkan semua tanda tangan, lalu ambil yang tidak menemukan pasangan.",
        h2: "`petisi LEFT JOIN penduduk` lewat `nik`, lalu `WHERE w.nik IS NULL`.",
        explain: ["`LEFT JOIN` mempertahankan semua baris sheet kiri.", "Baris tanpa pasangan mendapat NULL di kolom sheet kanan."],
        done: "Dua puluh lima tanda tangan dari orang yang tidak terdaftar.",
        note: "Tanda tangan tak terdaftar",
      },
      {
        id: "berulang", title: "Rajin sekali", concepts: ["group-by", "having", "aggregate"], tables: ["petisi"], rows: 6,
        story: `Mak Sri menunjuk satu lembar. "Ini nama tetangga saya. Delapan belas kali. Ia bahkan tidak bisa memegang pena, tangannya digips."`,
        objective: "Tampilkan nik yang muncul LEBIH DARI SEKALI di petisi, beserta jumlah kemunculannya.",
        solution: `
          SELECT nik, COUNT(*) AS jumlah
          FROM petisi
          GROUP BY «nik»
          HAVING «COUNT(*) > 1»;`,
        mistakes: [["SELECT nama, COUNT(*) AS jumlah FROM petisi GROUP BY nama HAVING COUNT(*) > 1", "Nama bisa sama untuk orang berbeda. Kelompokkan menurut nik."]],
        h1: "Kelompokkan per NIK, lalu ambil kelompok yang isinya lebih dari satu.",
        h2: "`GROUP BY nik` dan `HAVING COUNT(*) > 1`.",
        explain: ["Ini cara umum mencari data ganda."],
        done: "Satu orang tanda tangan dua kali, mungkin lupa. Lima orang lainnya belasan kali.",
        note: "NIK yang berulang di petisi",
      },
      {
        id: "pengumpul-palsu", title: "Siapa yang membawa lembarnya", concepts: ["join", "left-join", "null", "group-by", "order-by", "limit", "aggregate"], tables: ["petisi", "pengumpul", "penduduk"], rows: 1, key: "nama",
        story: `"Orang yang tidak ada tidak bisa tanda tangan sendiri," kata Bu Ratih. "Lembar itu dibawa seseorang."`,
        objective: "Siapa pengumpul dengan tanda tangan TAK TERDAFTAR terbanyak? Tampilkan nama pengumpul dan jumlahnya, satu baris teratas saja.",
        solution: `
          SELECT g.nama, COUNT(*) AS palsu
          FROM petisi AS p
          LEFT JOIN penduduk AS w ON w.nik = p.nik
          JOIN pengumpul AS g ON g.id = «p.pengumpul_id»
          WHERE w.nik IS NULL
          GROUP BY «g.id, g.nama»
          ORDER BY «palsu DESC»
          LIMIT 1;`,
        mistakes: [["SELECT g.nama, COUNT(*) AS palsu FROM petisi AS p LEFT JOIN penduduk AS w ON w.nik = p.nik JOIN pengumpul AS g ON g.id = p.pengumpul_id WHERE w.nik IS NULL GROUP BY g.id, g.nama ORDER BY palsu LIMIT 1", "Itu yang paling SEDIKIT: Pak Marsudi yang salah menulis dua NIK. Tambahkan DESC."]],
        h1: "Lanjutkan langkah 2: sambungkan pengumpulnya, lalu hitung per orang.",
        h2: "Tambahkan `JOIN pengumpul`, `GROUP BY`, `ORDER BY ... DESC`, dan `LIMIT 1`.",
        explain: ["`LEFT JOIN` dan `JOIN` boleh dipakai bersama dalam satu query."],
        done: "Dua puluh tiga orang khayalan, semuanya lewat tangan yang sama.",
        note: "Pengumpul tanda tangan palsu",
      },
    ],
    culprit: pelaku.nama,
    wrong: [
      [lain3[2]!.nama, "Pak Marsudi salah menulis dua NIK karena matanya sudah kabur. Orangnya benar-benar ada."],
      [lain3[0]!.nama, "Bu Rukmini hanya punya satu warga yang lupa dan tanda tangan dua kali."],
      [lain3[1]!.nama, "Semua tanda tangan yang dikumpulkan Teguh terdaftar."],
    ],
    defaultWrong: "Orang ini tidak mengumpulkan tanda tangan palsu.",
    subtitle: "Ia menciptakan dua puluh tiga warga dalam satu sore.",
    epilogue: `
      Lilis Marlina petugas survei bayaran. Ia bahkan belum pernah ke Rawa Teratai sebelum minggu ini.

      "Targetnya dua ratus tanda tangan," katanya. "Saya baru dapat dua puluh yang asli. Orang-orang di sini malah mengajak saya makan dodol." Ia menunduk. "Kliennya menelepon tiap malam. Sopan. Selalu bilang *mohon berkasnya dilengkapi*."

      Setelah tanda tangan palsu dibuang, *Pertahankan* menang telak.

      Tegar menuliskan tiga kalimat di papan: *laporkan sepi*, *dokumen hukum lebih penting daripada kenangan*, *mohon berkasnya dilengkapi*. "Ini bukan cara bicara pengusaha," katanya. "Ini cara bicara orang yang setiap hari bekerja dengan berkas."

      Bu Ratih melihat jam. "Sidangnya sembilan belas jam lagi."
    `,
  };
}

// ─────────────────────────── Bab 12 ───────────────────────────
function bab12(): ChapterDef {
  const w = world(71212);
  const pelaku = w.orang("Melani Widjaja", "P", "1970-05-16", "Notaris", "Candrawati");
  const handoyo = w.orang("Handoyo Sasmita", "L", "1964-07-07", "Wakil ketua panitia", "Rawa Teratai");
  const tiga = [w.orang("Joko Pramudito", "L", "1987-03-05", "Petugas parkir", "Rawa Teratai"), w.orang("Surya Dinata", "L", "1979-08-08", "Fotografer", "Niagaraya"), w.orang("Lilis Marlina", "P", "1991-09-23", "Petugas survei", "Tirtamaya")];
  const harun = w.orang("Harun Latief", "L", "1966-01-21", "Pengusaha bangunan", "Niagaraya");
  const rt = w.orang("Suparman Wiryo", "L", "1960-08-17", "Ketua RT", "Rawa Teratai");
  const lasmi = w.orang("Lasmi Handayani", "P", "1979-05-05", "Kepala sekolah", "Rawa Teratai");
  const vera = w.orang("Vera Oktaviani", "P", "1983-10-29", "Wiraswasta", "Banyu Asri");
  const lain = w.warga(30);
  const PT = "PT Graha Teratai Indah";
  const saham: Sql[][] = [
    [PT, handoyo.nik, 40], [PT, pelaku.nik, 35], [PT, harun.nik, 15], [PT, vera.nik, 10],
    ["UD Mina Segar", lain[0]!.nik, 60], ["UD Mina Segar", rt.nik, 40], ["CV Panggung Ria", lain[1]!.nik, 100],
  ];
  const tel: Sql[][] = [];
  const call = (a: { nik: string }, b: { nik: string }, d: number, m: number) => tel.push([dt(hari("2027-01-28", d), m), a.nik, b.nik]);
  tiga.forEach((o, i) => {
    call(pelaku, o, i + 1, 1170 + i * 13);
    call(pelaku, o, i + 2, 1200 + i * 7);
    call(rt, o, i, 480 + i * 90);
  });
  call(harun, tiga[0]!, 1, 640);
  call(vera, tiga[2]!, 2, 700);
  call(lasmi, tiga[1]!, 3, 560);
  for (let i = 0; i < 60; i++) {
    const a = w.pick(lain);
    const b = w.pick([...lain, ...tiga.slice(0, 2), lasmi]);
    if (a !== b) call(a, b, w.int(0, 5), w.int(420, 1300));
  }
  const pinjam: Sql[][] = [
    ["Akta Hibah Tanah Rawa 1952", pelaku.nik, "2026-11-18", null],
    ["Peta Rawa Sisi Barat", harun.nik, "2026-12-02", "2026-12-05"],
    ["Sejarah Rawa Teratai", lasmi.nik, "2027-01-11", null],
    ["Akta Pasar Lama 1961", vera.nik, "2026-10-08", "2026-10-15"],
    ["Daftar Warga 1950", rt.nik, "2027-01-04", "2027-01-06"],
    ["Peta Dermaga 1978", lain[2]!.nik, "2026-12-20", null],
    ["Akta Hibah Tanah Rawa 1952", handoyo.nik, "2026-09-01", "2026-09-03"],
    ["Notulen Rapat 1974", lain[4]!.nik, "2026-08-14", "2026-08-20"],
  ];
  return {
    slug: "sidang-pukul-sepuluh",
    title: "Sidang Pukul Sepuluh",
    tagline: "Tiga penelepon sopan. Satu orang.",
    synopsis: "Dua jam sebelum sidang, akta hibah yang menyatakan rawa itu milik warga tidak ada di lemarinya. Pemegang saham, log telepon, dan buku pinjam arsip menunjuk ke orang yang sama.",
    minutes: 18,
    date: "2027-02-03",
    district: "Rawa Teratai",
    briefing: `
      **Balai Kota, Rabu 3 Februari 2027 — 08.00 WIB**

      Foto tahun 1952 itu dibesarkan sampai sebesar pintu. Surat bercap lilin di tangan perempuan muda itu kini terbaca: *Akta Hibah Tanah Rawa untuk Seluruh Warga*.

      "Kalau akta aslinya ada, tidak ada yang bisa membeli rawa itu," kata Bu Ratih. "Dengan atau tanpa status." Ia menarik napas. "Dan lemari arsip kelurahan tempat menyimpannya kosong."

      Tegar membuka tiga sheet terakhir. "Pemegang saham PT Graha Teratai Indah. Log telepon tiga orang kemarin. Dan buku pinjam arsip."

      "Sidang mulai pukul sepuluh," kata Bu Ratih. "Kamu punya dua jam."
    `,
    tables: [
      w.penduduk(),
      table("tiga_kasus", "Tiga Kasus Terakhir", "dokumen", "Pelaku tiga kasus sesudah festival.", [
        ["bab", "INTEGER", "Nomor kasus", "PK"],
        ["nama", "TEXT", "Nama pelaku"],
        ["nik", "TEXT", "NIK", NIK],
      ], tiga.map((o, i) => [9 + i, o.nama, o.nik])),
      table("saham", "Pemegang Saham", "bank", "Pemegang saham perusahaan di Wiralaga.", [
        ["id", "INTEGER", "Nomor", "PK"],
        ["perusahaan", "TEXT", "Nama perusahaan"],
        ["nik", "TEXT", "NIK pemegang saham", NIK],
        ["persen", "INTEGER", "Bagian saham (%)"],
      ], w.shuffle(saham).map((r, i) => [i + 1, ...r])),
      table("telepon", "Log Telepon", "telepon", "Panggilan telepon 28 Januari – 2 Februari 2027.", [
        ["id", "INTEGER", "Nomor panggilan", "PK"],
        ["waktu", "TEXT", "YYYY-MM-DD HH:MM"],
        ["nik_penelepon", "TEXT", "NIK penelepon", NIK],
        ["nik_penerima", "TEXT", "NIK penerima", NIK],
      ], numbered(tel)),
      table("pinjam_arsip", "Buku Pinjam Arsip", "buku", "Dokumen yang dipinjam dari arsip kelurahan.", [
        ["id", "INTEGER", "Nomor pinjaman", "PK"],
        ["dokumen", "TEXT", "Judul dokumen"],
        ["nik", "TEXT", "NIK peminjam", NIK],
        ["tanggal_pinjam", "TEXT", "YYYY-MM-DD"],
        ["tanggal_kembali", "TEXT", "YYYY-MM-DD. NULL bila belum kembali."],
      ], numbered(pinjam, 2)),
    ],
    steps: [
      {
        id: "pemegang-saham", title: "Bukan milik sendiri", concepts: ["join", "where", "order-by"], tables: ["saham", "penduduk"], rows: 4, ordered: true,
        story: `"Handoyo selalu bilang *perusahaan saya*," kata Bu Ratih. "Mari lihat berapa persennya."`,
        objective: "Tampilkan nama dan persen saham semua pemegang saham 'PT Graha Teratai Indah', urut dari yang TERBESAR.",
        solution: `
          SELECT w.nama, s.persen
          FROM saham AS s
          JOIN penduduk AS w ON w.nik = «s.nik»
          WHERE s.perusahaan = '«PT Graha Teratai Indah»'
          ORDER BY «s.persen DESC»;`,
        mistakes: [["SELECT w.nama, s.persen FROM saham AS s JOIN penduduk AS w ON w.nik = s.nik ORDER BY s.persen DESC", "Perusahaan lain ikut tampil. Saring nama perusahaannya."]],
        h1: "Sambungkan nama, saring perusahaannya, urutkan.",
        h2: "`saham JOIN penduduk` lewat `nik`, `WHERE`, `ORDER BY persen DESC`.",
        explain: ["Urutannya selalu: `FROM`, `JOIN`, `WHERE`, `ORDER BY`."],
        done: "Hanya empat puluh persen. Tiga orang lain memegang sisanya.",
        note: "Pemegang saham PT Graha Teratai Indah",
      },
      {
        id: "penelepon-sopan", title: "Penelepon yang sopan", concepts: ["join", "group-by", "having", "aggregate"], tables: ["telepon", "tiga_kasus", "penduduk"], rows: 2, key: "nama",
        story: `"Joko, Surya, Lilis," Tegar menghitung dengan jari. "Ketiganya ditelepon orang yang sama."`,
        objective: "Siapa yang menelepon KETIGA orang di sheet tiga_kasus? Tampilkan nama penelepon dan jumlah orang berbeda yang ditelepon, hanya bila jumlahnya 3.",
        solution: `
          SELECT w.nama, COUNT(DISTINCT t.nik_penerima) AS orang
          FROM telepon AS t
          JOIN tiga_kasus AS k ON k.nik = «t.nik_penerima»
          JOIN penduduk AS w ON w.nik = «t.nik_penelepon»
          GROUP BY w.nik, w.nama
          HAVING «COUNT(DISTINCT t.nik_penerima)» = 3;`,
        mistakes: [["SELECT w.nama, COUNT(DISTINCT t.nik_penerima) AS orang FROM telepon AS t JOIN penduduk AS w ON w.nik = t.nik_penelepon GROUP BY w.nik, w.nama HAVING COUNT(DISTINCT t.nik_penerima) = 3", "Itu orang yang menelepon tiga orang SIAPA SAJA. Batasi penerimanya ke tiga_kasus."], ["SELECT w.nama, COUNT(DISTINCT t.nik_penerima) AS orang FROM telepon AS t JOIN tiga_kasus AS k ON k.nik = t.nik_penerima JOIN penduduk AS w ON w.nik = t.nik_penelepon GROUP BY w.nik, w.nama", "Yang menelepon satu atau dua orang ikut tampil. Saring dengan HAVING."]],
        h1: "Seperti Bab 8: hitung penerima yang berbeda untuk tiap penelepon.",
        h2: "`telepon` disambung ke `tiga_kasus` (penerima) dan `penduduk` (penelepon), lalu `HAVING ... = 3`.",
        explain: ["`COUNT(DISTINCT ...)` menghitung orang, bukan panggilan."],
        done: "Dua nama. Salah satunya Ketua RT, yang memang menelepon semua orang untuk kerja bakti.",
        note: "Penelepon ketiga pelaku",
      },
      {
        id: "belum-kembali", title: "Belum dikembalikan", concepts: ["null", "like", "join"], tables: ["pinjam_arsip", "penduduk"], rows: 2, key: "nama",
        story: `Petugas arsip menyodorkan buku pinjam. "Yang belum kembali tidak ada tanggalnya," katanya malu-malu. "Kami jarang menagih."`,
        objective: "Tampilkan nama peminjam dan dokumen yang judulnya memuat kata 'Rawa' dan BELUM dikembalikan.",
        solution: `
          SELECT w.nama, p.dokumen
          FROM pinjam_arsip AS p
          JOIN penduduk AS w ON w.nik = p.nik
          WHERE p.dokumen LIKE '«%Rawa%»'
            AND p.tanggal_kembali «IS NULL»;`,
        mistakes: [["SELECT w.nama, p.dokumen FROM pinjam_arsip AS p JOIN penduduk AS w ON w.nik = p.nik WHERE p.dokumen LIKE '%Rawa%'", "Yang sudah mengembalikan ikut tampil. Cari tanggal kembali yang kosong."], ["SELECT w.nama, p.dokumen FROM pinjam_arsip AS p JOIN penduduk AS w ON w.nik = p.nik WHERE p.tanggal_kembali IS NULL", "Dokumen lain ikut tampil. Saring judulnya dengan LIKE."]],
        h1: "Dua hal yang sudah kamu kuasai: potongan kata, dan kolom kosong.",
        h2: "`LIKE '%Rawa%'` dan `tanggal_kembali IS NULL`.",
        explain: ["`IS NULL` untuk yang belum terjadi, `LIKE` untuk yang hanya diketahui sebagian."],
        done: "Bu Lasmi meminjam buku sejarah untuk murid-muridnya. Yang satu lagi meminjam akta aslinya.",
        note: "Dokumen rawa yang belum kembali",
      },
      {
        id: "tiga-daftar", title: "Ada di tiga daftar", concepts: ["subquery", "in", "null", "group-by", "having", "aggregate"], tables: ["penduduk", "saham", "pinjam_arsip", "telepon", "tiga_kasus"], rows: 1, key: "nama",
        story: `Pukul 09.40. Bu Ratih merapikan kerahnya. "Satu query untuk dibaca di depan sidang. Pemegang saham, peminjam yang belum mengembalikan, dan penelepon. Siapa yang ada di *ketiganya*?"`,
        objective: "Tampilkan nama dan pekerjaan orang yang NIK-nya ada di tiga daftar: pemegang saham 'PT Graha Teratai Indah', peminjam arsip yang belum mengembalikan, dan penelepon ketiga orang di tiga_kasus.",
        solution: `
          SELECT nama, pekerjaan
          FROM penduduk
          WHERE nik IN (
              SELECT nik FROM saham
              WHERE perusahaan = 'PT Graha Teratai Indah'
            )
            AND nik IN (
              SELECT nik FROM pinjam_arsip
              WHERE tanggal_kembali «IS NULL»
            )
            AND nik IN (
              SELECT t.«nik_penelepon»
              FROM telepon AS t
              JOIN tiga_kasus AS k ON k.nik = t.nik_penerima
              GROUP BY t.nik_penelepon
              HAVING COUNT(DISTINCT t.nik_penerima) = «3»
            );`,
        mistakes: [["SELECT nama, pekerjaan FROM penduduk WHERE nik IN (SELECT nik FROM saham WHERE perusahaan = 'PT Graha Teratai Indah')", "Itu semua pemegang saham. Tambahkan dua daftar lainnya."], ["SELECT nama, pekerjaan FROM penduduk WHERE nik IN (SELECT nik FROM pinjam_arsip WHERE tanggal_kembali IS NULL)", "Itu semua peminjam yang belum mengembalikan. Tambahkan dua daftar lainnya."]],
        h1: "Tiga daftar NIK, masing-masing dari satu langkah sebelumnya.",
        h2: "Tiga syarat `nik IN (SELECT ...)` yang digabung dengan `AND`.",
        explain: ["Setiap `IN (SELECT ...)` adalah satu daftar.", "`AND` berarti orangnya harus ada di semua daftar."],
        done: "Satu nama. Pekerjaannya menjelaskan semua kalimat sopan itu.",
        note: "Ada di tiga daftar",
      },
    ],
    culprit: pelaku.nama,
    culpritLabel: "Nama orang di balik Handoyo",
    wrong: [
      [handoyo.nama, "Handoyo memang pemegang saham terbesar, tapi ia tidak menelepon ketiga orang itu, dan pinjaman aktanya sudah dikembalikan."],
      [harun.nama, "Harun memang pemegang saham, tapi ia hanya menelepon satu orang dan petanya sudah dikembalikan."],
      [rt.nama, "Pak Suparman menelepon semua orang untuk mengingatkan kerja bakti. Ia tidak punya saham di perusahaan itu."],
      [lasmi.nama, "Bu Lasmi meminjam buku sejarah untuk murid-muridnya, bukan akta tanah."],
      [vera.nama, "Vera pemegang saham kecil. Ia hanya menelepon satu orang, dan sudah mengembalikan pinjamannya."],
    ],
    defaultWrong: "Orang ini tidak ada di ketiga daftar sekaligus.",
    subtitle: "Ia menyimpan akta itu tiga bulan. Rawanya sudah menunggu sejak 1952.",
    epilogue: `
      Notaris Melani Widjaja duduk di barisan depan ruang sidang, siap memberi keterangan sebagai ahli. Aktanya ada di dalam tasnya sendiri, terlipat rapi di dalam map plastik.

      "Saya tidak merusaknya," katanya ketika Bu Ratih mengulurkan tangan. "Saya tidak pernah merusak dokumen." Itu mungkin satu-satunya hal jujur yang ia katakan pagi itu. Handoyo hanya butuh tanah. Melani-lah yang tahu bahwa tanah itu sudah lama ada pemiliknya.

      Sidang berlangsung sebelas menit. Akta 1952 dibacakan keras-keras. Mak Sri menangis ketika nama ibunya disebut: dialah perempuan muda di foto itu.

      Rawa Teratai milik semua orang yang tinggal di tepinya, dan akan selalu begitu.

      Di bawah cap lilinnya masih ada satu kalimat kecil yang belum pernah diperhatikan siapa pun. *Nama-nama kami tersimpan di dalam Lampion Pertama. Bukalah kalau rawa ini sudah aman.*

      "Lampion Pertama ada di lemari kaca Balai Kota," kata Tegar. "Saya lewat di depannya setiap bulan. Tidak ada yang tahu isinya."

      Siang itu juga Balai Kota setuju memulangkannya. Mak Sri akan membukanya tengah malam nanti, di depan seluruh kampung.

      "Malam ini tidak ada kasus," kata Bu Ratih sambil menggulung lengan baju untuk membantu dapur umum. "Malam ini kita syukuran."

      Tegar buru-buru mengetuk meja kayu tiga kali.
    `,
  };
}

export const mudahLanjutan = (): ChapterDef[] => [bab9(), bab10(), bab11(), bab12()];
