/**
 * Level Mudah, Bab 17-24: "Pasar Apung Rawa Teratai" (docs/05-level.md).
 * Sebulan menjelang pembukaan Pasar Apung (Sabtu 3 April 2027), tujuh gangguan
 * kecil menimpa kampung. Tiap pelaku menerima kupon es bergambar ikan koi dari
 * orang yang sama; Bab 24 menemukan penerbitnya.
 *
 * Bab ini ditulis berdiri sendiri: nomor babnya eksplisit (`order`), sehingga
 * aman digabung dengan bab 13-16 yang ditulis di berkas lain.
 */
import { dt, hari, numbered, pad, table, world, type ChapterDef, type Sql } from "./lib";

const NIK = "FK penduduk.nik" as const;

// ─────────────────────────── Bab 17 ───────────────────────────
function bab17(): ChapterDef {
  const w = world(71717, true);
  const pelaku = w.orang("Parman Sutrisno", "L", "1971-05-14", "Petani teratai", "Banyu Asri");
  const warsini = w.orang("Warsini Handayani", "P", "1966-02-27", "Pedagang", "Rawa Teratai");
  const slamet = w.orang("Slamet Riyadi", "L", "1959-09-09", "Pensiunan", "Rawa Teratai");
  const nurul = w.orang("Nurul Hidayati", "P", "1992-11-30", "Guru", "Tirtamaya");
  const bima = w.orang("Bima Aryasatya", "L", "2000-06-21", "Mahasiswa", "Kali Jernih");
  const lain = w.warga(30);
  const LOKET = ["Balai Kampung", "Dermaga Kecil", "Pos DID"];

  const kartu: Sql[][] = [];
  const ambil: Sql[][] = [];
  let no = 0;
  const terbit = (o: { nik: string }, tgl: string, loket: string) => {
    const id = `KB-${pad(++no, 3)}`;
    kartu.push([id, o.nik, tgl, loket]);
    return id;
  };
  const ambilBibit = (id: string, tgl: string, jumlah: number) => ambil.push([id, tgl, jumlah]);

  // Satu kartu per orang: paling banyak 3 kali ambil, 30 batang sekali ambil (maks 90).
  lain.forEach((o) => {
    const id = terbit(o, hari("2027-02-10", w.int(0, 12)), w.pick(LOKET));
    for (let k = w.int(1, 3); k > 0; k--) ambilBibit(id, hari("2027-02-24", w.int(0, 14) % 7), 30);
  });

  // Pemegang dua kartu.
  const p1 = terbit(pelaku, "2027-02-12", "Balai Kampung");
  const p2 = terbit(pelaku, "2027-02-19", "Dermaga Kecil");
  [0, 2, 4].forEach((d) => ambilBibit(p1, hari("2027-02-26", d), 30));
  [1, 3, 4].forEach((d) => ambilBibit(p2, hari("2027-02-26", d), 30));

  terbit(warsini, "2027-02-11", "Pos DID"); // kartu pertama hilang, tak pernah dipakai
  const w2 = terbit(warsini, "2027-02-20", "Pos DID");
  ambilBibit(w2, "2027-03-01", 30);
  ambilBibit(w2, "2027-03-02", 30);

  const s1 = terbit(slamet, "2027-02-13", "Balai Kampung");
  const s2 = terbit(slamet, "2027-02-14", "Balai Kampung"); // salah cetak, dua-duanya terpakai
  ambilBibit(s1, "2027-02-28", 30);
  ambilBibit(s2, "2027-03-01", 30);

  const n1 = terbit(nurul, "2027-02-15", "Dermaga Kecil");
  terbit(nurul, "2027-02-16", "Dermaga Kecil"); // kartu cadangan, tak dipakai
  [0, 2, 5].forEach((d) => ambilBibit(n1, hari("2027-02-25", d), 30));

  const b1 = terbit(bima, "2027-02-17", "Pos DID");
  const b2 = terbit(bima, "2027-02-22", "Pos DID");
  ambilBibit(b1, "2027-03-01", 30);
  ambilBibit(b2, "2027-03-02", 40);

  return {
    order: 17,
    slug: "kartu-bibit-yang-terbit-dua-kali",
    title: "Kartu Bibit yang Terbit Dua Kali",
    tagline: "Satu kartu, satu jatah. Tapi ada yang punya dua.",
    synopsis: "Menjelang Pasar Apung dibuka, Dinas Perikanan membagikan bibit teratai gratis, satu kartu per orang. Stoknya habis jauh lebih cepat daripada perkiraan.",
    minutes: 12,
    date: "2027-03-03",
    district: "Rawa Teratai",
    briefing: `
      **Rawa Teratai, Rabu 3 Maret 2027 — 08.15 WIB**

      Poster Pasar Apung sudah menempel di setiap tiang listrik: *Dibuka Sabtu, 3 April 2027.* Bu Ratih menunjuk salah satunya dari jendela pos dengan cangkir tehnya.

      "Dinas Perikanan membagi bibit teratai gratis supaya setiap kios punya bunga untuk dijual. Satu kartu per orang, paling banyak sembilan puluh batang." Ia meletakkan cangkirnya. "Stoknya habis sebelum separuh warga kebagian."

      Tegar sudah membuka dua sheet di layar. "Satu untuk kartu yang diterbitkan, satu untuk setiap pengambilan. Kalau ada yang tidak jujur, angkanya tidak akan pernah rapi."
    `,
    tables: [
      w.penduduk(),
      table("kartu_bibit", "Kartu Bibit", "dokumen", "Kartu pengambil bibit teratai gratis dari Dinas Perikanan.", [
        ["id_kartu", "TEXT", "Nomor kartu, mis. KB-001", "PK"],
        ["nik", "TEXT", "NIK pemegang kartu", NIK],
        ["tanggal_terbit", "TEXT", "YYYY-MM-DD"],
        ["loket", "TEXT", "Loket yang menerbitkan"],
      ], kartu),
      table("pengambilan", "Pengambilan Bibit", "buku", "Setiap kali pemegang kartu mengambil bibit.", [
        ["id", "INTEGER", "Nomor catatan", "PK"],
        ["id_kartu", "TEXT", "Kartu yang dipakai", "FK kartu_bibit.id_kartu"],
        ["tanggal", "TEXT", "YYYY-MM-DD"],
        ["jumlah", "INTEGER", "Batang bibit yang dibawa pulang"],
      ], numbered(ambil, 1)),
    ],
    steps: [
      {
        id: "bibit-keluar", title: "Berapa batang yang keluar?", concepts: ["aggregate"], tables: ["pengambilan"], rows: 1,
        story: `"Mulai dari angka besarnya," kata Bu Ratih. "Berapa kali orang datang mengambil, dan berapa batang seluruhnya?"`,
        objective: "Dari sheet pengambilan, tampilkan jumlah pengambilan dan TOTAL batang bibit yang sudah keluar, dalam satu baris.",
        solution: `
          SELECT COUNT(*) AS pengambilan, «SUM(jumlah)» AS batang
          FROM pengambilan;`,
        mistakes: [["SELECT COUNT(*) AS pengambilan, COUNT(jumlah) AS batang FROM pengambilan", "COUNT hanya menghitung baris. Untuk menjumlahkan batang bibit, pakai SUM."], ["SELECT COUNT(*) AS pengambilan, AVG(jumlah) AS batang FROM pengambilan", "AVG itu rata-rata sekali ambil. Yang diminta jumlah seluruhnya."]],
        h1: "Satu fungsi menghitung baris, satu lagi menjumlahkan angka.",
        h2: "Sheet `pengambilan`: `COUNT(*)` dan `SUM(jumlah)`.",
        explain: ["`COUNT(*)` menghitung banyak baris.", "`SUM(jumlah)` menjumlahkan semua angka di kolom itu."],
        done: `${ambil.length} kali pengambilan, ${ambil.reduce((a, r) => a + (r[2] as number), 0)} batang. Banyak, tapi belum tentu semuanya wajar.`,
        note: "Total bibit yang keluar",
      },
      {
        id: "kartu-ganda", title: "Siapa yang punya lebih dari satu?", concepts: ["group-by", "having", "aggregate"], tables: ["kartu_bibit"], rows: 5, key: "nik",
        story: `"Aturannya satu kartu per orang," kata Tegar. "Kalau sistemnya jujur, tiap NIK muncul sekali di sheet kartu. Hitung berapa kartu tiap NIK, lalu saring yang lebih dari satu dengan **HAVING**."`,
        objective: "Tampilkan nik dan jumlah kartu untuk orang yang memegang LEBIH DARI SATU kartu bibit.",
        solution: `
          SELECT nik, COUNT(*) AS kartu
          FROM kartu_bibit
          GROUP BY «nik»
          HAVING COUNT(*) «> 1»;`,
        mistakes: [["SELECT nik, COUNT(*) AS kartu FROM kartu_bibit GROUP BY nik", "Semua pemegang kartu ikut tampil. Saring yang kartunya lebih dari satu dengan HAVING."], ["SELECT nik, COUNT(*) AS kartu FROM kartu_bibit GROUP BY nik HAVING COUNT(*) > 2", "Tidak ada yang punya lebih dari dua kartu. Yang dicari: lebih dari satu."]],
        h1: "Kelompokkan kartu per pemegangnya, lalu saring kelompok yang isinya lebih dari satu.",
        h2: "Sheet `kartu_bibit`: `GROUP BY nik` dan `HAVING COUNT(*) > 1`.",
        explain: ["`GROUP BY nik` membuat satu kelompok untuk tiap orang.", "`HAVING` menyaring kelompok setelah dihitung; `WHERE` tidak bisa melakukannya."],
        done: "Lima orang memegang dua kartu. Belum tentu semuanya curang: kartu hilang dan salah cetak juga mungkin.",
        note: "Pemegang lebih dari satu kartu",
      },
      {
        id: "nama-pemegang", title: "Siapa nama mereka?", concepts: ["join", "group-by", "having", "aggregate"], tables: ["kartu_bibit", "penduduk"], rows: 5, key: "nama",
        story: `"NIK saja tidak enak dibaca," kata Bu Ratih. "Sambungkan dengan sheet penduduk supaya kita tahu orangnya."`,
        objective: "Tampilkan nama dan jumlah kartu untuk orang yang memegang lebih dari satu kartu bibit.",
        solution: `
          SELECT w.nama, COUNT(*) AS kartu
          FROM kartu_bibit AS k
          JOIN penduduk AS w ON w.nik = «k.nik»
          GROUP BY w.nik, w.nama
          HAVING COUNT(*) > 1;`,
        mistakes: [["SELECT w.nama, COUNT(*) AS kartu FROM kartu_bibit AS k JOIN penduduk AS w ON w.nik = k.nik GROUP BY w.nik, w.nama", "Semua pemegang kartu tampil. Saring yang kartunya lebih dari satu."]],
        h1: "Pakai query tadi, lalu sambungkan ke penduduk lewat NIK.",
        h2: "`JOIN penduduk AS w ON w.nik = k.nik`, `GROUP BY w.nik, w.nama`, `HAVING COUNT(*) > 1`.",
        explain: ["Setelah `JOIN`, nama ikut bisa ditampilkan.", "`GROUP BY` memuat NIK dan nama supaya dua orang bernama sama tidak tergabung."],
        done: "Parman, Warsini, Slamet, Nurul, dan Bima. Kita perlu tahu siapa di antara mereka yang benar-benar memakai kedua kartunya.",
        note: "Nama pemegang kartu ganda",
      },
      {
        id: "lebih-dari-batas", title: "Melewati batas sembilan puluh", concepts: ["join", "group-by", "having", "aggregate"], tables: ["kartu_bibit", "pengambilan", "penduduk"], rows: 1, key: "nama",
        story: `"Batasnya sembilan puluh batang per orang," kata Bu Ratih. "Sembilan puluh *tepat* masih boleh. Yang kita cari yang melewatinya, dengan menjumlahkan kedua kartunya."`,
        objective: "Siapa yang memegang lebih dari satu kartu dan total batang yang ia ambil LEBIH DARI 90? Tampilkan nama dan totalnya.",
        solution: `
          SELECT w.nama, SUM(p.jumlah) AS total
          FROM kartu_bibit AS k
          JOIN penduduk AS w ON w.nik = k.nik
          JOIN pengambilan AS p ON p.id_kartu = «k.id_kartu»
          GROUP BY w.nik, w.nama
          HAVING COUNT(DISTINCT k.id_kartu) > 1
             AND SUM(p.jumlah) «> 90»;`,
        mistakes: [["SELECT w.nama, SUM(p.jumlah) AS total FROM kartu_bibit AS k JOIN penduduk AS w ON w.nik = k.nik JOIN pengambilan AS p ON p.id_kartu = k.id_kartu GROUP BY w.nik, w.nama HAVING COUNT(DISTINCT k.id_kartu) > 1 AND SUM(p.jumlah) >= 60", "Batasnya 90, bukan 60. Orang yang mengambil lebih sedikit ikut tampil."]],
        h1: "Sambungkan ketiga sheet, jumlahkan batangnya per orang, lalu saring dua syarat sekaligus.",
        h2: "`pengambilan` nyambung ke `kartu_bibit` lewat `id_kartu`. Di `HAVING`: `COUNT(DISTINCT k.id_kartu) > 1` dan `SUM(p.jumlah) > 90`.",
        explain: ["`COUNT(DISTINCT k.id_kartu)` menghitung kartu berbeda yang benar-benar dipakai mengambil.", "Dua syarat di `HAVING` digabung dengan `AND`."],
        done: "Satu orang mengambil seratus delapan puluh batang, tepat dua kali jatahnya.",
        note: "Pengambil di atas batas",
      },
    ],
    culprit: pelaku.nama,
    culpritLabel: "Nama pemegang dua kartu",
    wrong: [
      [warsini.nama, "Kartu pertama Bu Warsini hilang dan diterbitkan ulang. Ia hanya mengambil dengan kartu kedua, enam puluh batang."],
      [slamet.nama, "Pak Slamet punya dua kartu karena salah cetak, tapi total ambilnya hanya enam puluh batang."],
      [nurul.nama, "Bu Nurul hanya memakai satu kartu dan mengambil tepat sembilan puluh batang, masih sesuai aturan."],
      [bima.nama, "Bima memakai dua kartu, tapi totalnya tujuh puluh batang, di bawah batas."],
    ],
    defaultWrong: "Orang ini tidak memegang dua kartu bibit dengan total ambil di atas sembilan puluh batang.",
    subtitle: "Dua kartu, dua kali jatah, satu tumpukan bibit di halaman belakang.",
    epilogue: `
      Parman Sutrisno tidak membantah. Di halaman belakang rumahnya, seratus delapan puluh batang bibit teratai berjajar di dalam bak-bak plastik, masih segar.

      "Saya mau menjualnya ke kios-kios baru," katanya. "Tiga kali lipat dari harga Dinas, karena mereka tidak sempat kebagian." Ia merogoh saku kemejanya. "Ada yang bilang bibit habis itu bagus untuk saya. Dia yang memberi tahu cara membuat kartu kedua."

      Selembar kupon es balok jatuh dari sakunya. Di sudutnya tercetak gambar ikan koi kecil berwarna jingga.

      Tegar memotretnya, lalu menyimpannya di dalam kantong plastik bukti. "Kupon es?" gumamnya. "Siapa yang membayar orang pakai es balok?"

      Bu Ratih tidak menjawab. Ia menancapkan satu paku lagi di papan kasus, dan menuliskan di sampingnya, dengan spidol merah: *koi*.
    `,
  };
}

// ─────────────────────────── Bab 18 ───────────────────────────
function bab18(): ChapterDef {
  const w = world(71818, true);
  const pelaku = w.orang("Rudi Hermawan", "L", "1983-08-19", "Penyewa jukung", "Tirtamaya");
  const winarti = w.orang("Winarti Kusumastuti", "P", "1962-04-04", "Ketua RT 03", "Rawa Teratai");
  const lain = w.warga(26);
  const jenis = ["Teratai", "Camar", "Kenanga", "Bangau"];
  const perahu: Sql[][] = Array.from({ length: 24 }, (_, i) => [`P-${pad(i + 1)}`, `Jukung ${jenis[i % 4]} ${Math.floor(i / 4) + 1}`, i % 3 === 0 ? 8 : 6]);

  const used = new Set<string>();
  const nomor = () => {
    for (;;) {
      const n = `08${w.int(11, 78)}-${w.int(1000, 9999)}-${w.int(1000, 9999)}`;
      if (!used.has(n)) {
        used.add(n);
        return n;
      }
    }
  };
  const hp = new Map<string, string>();
  [pelaku, winarti, ...lain].forEach((o) => hp.set(o.nik, nomor()));
  const sim: Sql[][] = [...hp.entries()].map(([nik, no]) => [no, nik]).sort((a, b) => String(a[0]).localeCompare(String(b[0])));

  const antrean = new Map<string, string[]>();
  const slot = (tgl: string) => {
    if (!antrean.has(tgl)) antrean.set(tgl, w.shuffle(perahu.map((p) => p[0] as string)));
    return antrean.get(tgl)!.shift() as string;
  };
  const pesanan: Sql[][] = [];
  const sah = (o: { nik: string; nama: string }, tgl: string, waktu: string) => pesanan.push([slot(tgl), tgl, o.nik, o.nama, hp.get(o.nik) as string, waktu]);
  let palsuKe = 0;
  const palsu = (nama: string, tgl: string, noHp: string, waktu: string) => pesanan.push([slot(tgl), tgl, `9971990000${pad(++palsuKe, 6)}`, nama, noHp, waktu]);

  const buka = "2027-04-03";
  lain.slice(0, 8).forEach((o, i) => sah(o, buka, dt("2027-03-01", i * 310 + w.int(0, 200))));
  lain.slice(8, 12).forEach((o, i) => sah(o, "2027-04-10", dt("2027-03-02", i * 400 + w.int(0, 200))));
  lain.slice(12, 15).forEach((o, i) => sah(o, "2027-04-17", dt("2027-03-03", i * 500 + w.int(0, 200))));
  const hpPelaku = hp.get(pelaku.nik) as string;
  ["Sugiarto", "Maryono", "Lestari Dewi", "Hasan Jaya", "Wahyu Adi", "Tri Handoko", "Eni Susanti"].forEach((n, i) => palsu(n, buka, hpPelaku, dt("2027-03-06", 1 + i)));
  ["Mulyadi", "Sukarni"].forEach((n, i) => palsu(n, "2027-04-10", hpPelaku, dt("2027-03-06", 9 + i)));
  const hpWinarti = hp.get(winarti.nik) as string;
  palsu("Marsiyem", buka, hpWinarti, dt("2027-03-02", 840));
  palsu("Kasiman", buka, hpWinarti, dt("2027-03-02", 842));
  const jumlahPalsu = pesanan.filter((r) => String(r[2]).startsWith("9971990000")).length;
  const bukaTotal = pesanan.filter((r) => r[1] === buka).length;

  return {
    order: 18,
    slug: "perahu-pasar-yang-dipesan-hantu",
    title: "Perahu Pasar yang Dipesan Hantu",
    tagline: "Dua puluh empat perahu. Separuhnya dipesan oleh orang yang tidak ada.",
    synopsis: "Perahu untuk hari pembukaan Pasar Apung dipesan lewat formulir online. Pedagang yang mendaftar belakangan menemukan semua perahu sudah penuh, padahal separuh pemesannya tidak dikenal siapa pun.",
    minutes: 13,
    date: "2027-03-08",
    district: "Rawa Teratai",
    briefing: `
      **Rawa Teratai, Senin 8 Maret 2027 — 09.00 WIB**

      Antrean di depan pos DID tidak seperti biasa. Belasan pedagang berdiri sambil memegang ponsel.

      "Katanya perahu untuk hari pembukaan sudah penuh," kata Bu Ratih. "Padahal pendaftarannya baru dibuka seminggu. Ada pedagang yang sudah pasang tanda *kosong* di kiosnya sejak Jumat."

      Tegar membuka tiga sheet. "Formulir online mencatat NIK, nama, dan nomor HP pemesan. Kalau ada yang memesan dengan data karangan, NIK-nya tidak akan ada di sheet penduduk."
    `,
    tables: [
      w.penduduk(),
      table("perahu", "Perahu Pasar", "peta", "Dua puluh empat jukung yang disewakan untuk Pasar Apung.", [
        ["id_perahu", "TEXT", "Nomor perahu, mis. P-07", "PK"],
        ["nama", "TEXT", "Nama jukung"],
        ["kapasitas", "INTEGER", "Jumlah orang"],
      ], perahu),
      table("pesanan", "Pesanan Perahu", "buku", "Pesanan perahu lewat formulir online.", [
        ["id", "INTEGER", "Nomor pesanan", "PK"],
        ["id_perahu", "TEXT", "Perahu yang dipesan", "FK perahu.id_perahu"],
        ["tanggal_sewa", "TEXT", "YYYY-MM-DD"],
        ["nik", "TEXT", "NIK yang diketik pemesan (tidak diperiksa saat mengisi)"],
        ["nama", "TEXT", "Nama yang diketik pemesan"],
        ["no_hp", "TEXT", "Nomor HP pemesan"],
        ["waktu_pesan", "TEXT", "YYYY-MM-DD HH:MM"],
      ], numbered(pesanan, 5)),
      table("kartu_sim", "Registrasi Kartu SIM", "telepon", "Pemilik terdaftar tiap nomor HP.", [
        ["no_hp", "TEXT", "Nomor HP", "PK"],
        ["nik_pemilik", "TEXT", "NIK pemilik terdaftar", NIK],
      ], sim),
    ],
    steps: [
      {
        id: "pesanan-pembukaan", title: "Perahu hari pembukaan", concepts: ["where", "order-by"], tables: ["pesanan"], rows: bukaTotal, ordered: true,
        story: `"Mulai dari hari yang diributkan," kata Bu Ratih. "Sabtu, 3 April."`,
        objective: "Tampilkan id_perahu, nama, dan no_hp untuk pesanan tanggal sewa 2027-04-03, urut berdasarkan id_perahu.",
        solution: `
          SELECT id_perahu, nama, no_hp
          FROM pesanan
          WHERE tanggal_sewa = '«2027-04-03»'
          ORDER BY «id_perahu»;`,
        mistakes: [["SELECT id_perahu, nama, no_hp FROM pesanan WHERE tanggal_sewa = '2027-04-03'", "Hasilnya sudah benar, tapi belum urut menurut perahu. Tambahkan ORDER BY."], ["SELECT id_perahu, nama, no_hp FROM pesanan WHERE tanggal_sewa = '2027-04-03' ORDER BY id_perahu DESC", "Urutannya terbalik. Perahu bernomor kecil harus di atas."]],
        h1: "Saring tanggalnya, lalu urutkan menurut nomor perahu.",
        h2: "Sheet `pesanan`: `WHERE tanggal_sewa = ...` dan `ORDER BY id_perahu`.",
        explain: ["`WHERE` menyaring baris menurut tanggal.", "`ORDER BY id_perahu` mengurutkan dari nomor terkecil."],
        done: `${bukaTotal} perahu terpesan untuk hari pembukaan. Banyak nama di daftar itu tidak dikenal siapa pun di pos.`,
        note: "Pesanan hari pembukaan",
      },
      {
        id: "nik-tidak-terdaftar", title: "NIK yang tidak ada", concepts: ["left-join", "null"], tables: ["pesanan", "penduduk"], rows: jumlahPalsu, key: "id",
        story: `"Ingat **LEFT JOIN** dari kasus petisi?" kata Tegar. "Semua pesanan tetap tampil. Yang NIK-nya tidak ketemu di penduduk mendapat kolom kosong di sisi penduduk."`,
        objective: "Tampilkan id dan nama pemesan untuk pesanan yang NIK-nya TIDAK terdaftar di sheet penduduk (semua tanggal).",
        solution: `
          SELECT p.id, p.nama
          FROM pesanan AS p
          LEFT JOIN penduduk AS d ON d.nik = «p.nik»
          WHERE d.nik «IS NULL»;`,
        mistakes: [["SELECT p.id, p.nama FROM pesanan AS p JOIN penduduk AS d ON d.nik = p.nik", "JOIN biasa hanya menyisakan yang NIK-nya terdaftar. Itu kebalikan dari yang dicari. Pakai LEFT JOIN."], ["SELECT p.id, p.nama FROM pesanan AS p LEFT JOIN penduduk AS d ON d.nik = p.nik", "Semua pesanan masih tampil. Ambil yang pasangannya kosong dengan IS NULL."]],
        h1: "Pertahankan semua pesanan, lalu ambil yang tidak punya pasangan di penduduk.",
        h2: "`pesanan LEFT JOIN penduduk` lewat `nik`, lalu `WHERE d.nik IS NULL`.",
        explain: ["`LEFT JOIN` mempertahankan semua baris sheet kiri.", "Baris tanpa pasangan memiliki `NULL` di kolom sheet kanan, dan diperiksa dengan `IS NULL`."],
        done: `${jumlahPalsu} pesanan dengan NIK karangan. Nomor HP-nya mungkin berulang.`,
        note: "Pesanan dengan NIK tidak terdaftar",
      },
      {
        id: "nomor-berulang", title: "Nomor yang itu-itu saja", concepts: ["left-join", "null", "group-by", "having", "aggregate"], tables: ["pesanan", "penduduk"], rows: 1, key: "no_hp",
        story: `"Orang yang memalsukan NIK sembilan kali jarang repot memakai sembilan nomor HP," kata Tegar. "Hitung nomor mana yang berulang."`,
        objective: "Di antara pesanan ber-NIK tidak terdaftar, nomor HP mana yang dipakai 3 kali atau lebih? Tampilkan no_hp dan jumlah pesanannya.",
        solution: `
          SELECT p.no_hp, COUNT(*) AS pesanan
          FROM pesanan AS p
          LEFT JOIN penduduk AS d ON d.nik = p.nik
          WHERE d.nik IS NULL
          GROUP BY «p.no_hp»
          HAVING COUNT(*) «>= 3»;`,
        mistakes: [["SELECT p.no_hp, COUNT(*) AS pesanan FROM pesanan AS p LEFT JOIN penduduk AS d ON d.nik = p.nik WHERE d.nik IS NULL GROUP BY p.no_hp HAVING COUNT(*) >= 2", "Ada nomor yang dipakai dua kali karena salah ketik NIK, bukan memalsukan. Batasnya tiga kali."]],
        h1: "Pakai query tadi, kelompokkan menurut nomor HP, lalu saring yang berulang.",
        h2: "`GROUP BY p.no_hp` dan `HAVING COUNT(*) >= 3`.",
        explain: ["`WHERE` menyaring pesanan sebelum dihitung.", "`HAVING` menyaring kelompok nomor HP setelah dihitung."],
        done: "Satu nomor mendominasi. Kartu SIM Indonesia wajib didaftarkan dengan NIK, jadi nomor ini punya pemilik.",
        note: "Nomor HP pemesan palsu",
      },
      {
        id: "pemilik-nomor", title: "Pemilik nomor itu", concepts: ["left-join", "join", "null", "group-by", "having", "aggregate"], tables: ["pesanan", "penduduk", "kartu_sim"], rows: 1, key: "nama",
        story: `Bu Ratih mengetuk meja. "Sekarang sambungkan nomornya ke registrasi SIM, lalu ke penduduk. Satu sheet penduduk dipakai dua kali: sekali untuk memeriksa NIK pemesan, sekali untuk mencari nama pemilik nomor. Beri alias berbeda."`,
        objective: "Siapa pemilik terdaftar dari nomor HP yang dipakai 3 kali atau lebih pada pesanan ber-NIK tidak terdaftar? Tampilkan nama dan jumlah pesanannya.",
        solution: `
          SELECT w.nama, COUNT(*) AS pesanan
          FROM pesanan AS p
          LEFT JOIN penduduk AS d ON d.nik = p.nik
          JOIN kartu_sim AS s ON s.no_hp = «p.no_hp»
          JOIN penduduk AS w ON w.nik = «s.nik_pemilik»
          WHERE d.nik IS NULL
          GROUP BY w.nik, w.nama
          HAVING COUNT(*) >= 3;`,
        mistakes: [["SELECT w.nama, COUNT(*) AS pesanan FROM pesanan AS p LEFT JOIN penduduk AS d ON d.nik = p.nik JOIN kartu_sim AS s ON s.no_hp = p.no_hp JOIN penduduk AS w ON w.nik = s.nik_pemilik WHERE d.nik IS NULL GROUP BY w.nik, w.nama HAVING COUNT(*) >= 2", "Ketua RT yang salah ketik NIK dua kerabatnya ikut tampil. Batasnya tiga kali."]],
        h1: "Tambahkan dua sambungan ke query tadi: nomor ke registrasi SIM, lalu pemiliknya ke penduduk.",
        h2: "`JOIN kartu_sim AS s ON s.no_hp = p.no_hp`, lalu `JOIN penduduk AS w ON w.nik = s.nik_pemilik`.",
        explain: ["Alias berbeda (`d` dan `w`) membuat satu sheet bisa dipakai dua kali tanpa tertukar.", "`GROUP BY w.nik, w.nama` melipat semua pesanan menjadi satu baris per pemilik nomor."],
        done: "Rudi Hermawan, penyewa jukung di Tirtamaya. Sembilan perahu atas nama orang yang tidak ada.",
        note: "Pemilik nomor pemesan palsu",
      },
    ],
    culprit: pelaku.nama,
    culpritLabel: "Nama pemilik nomor HP",
    wrong: [
      [winarti.nama, "Bu Winarti hanya memesan dua perahu untuk kerabat lansianya dan salah mengetik NIK mereka. Nomornya muncul dua kali, bukan sembilan."],
      [lain[0]!.nama, "Pesanannya valid: NIK-nya terdaftar dan ia hanya memesan satu perahu."],
      [lain[8]!.nama, "Pesanannya valid dan tidak ada hubungannya dengan nomor yang berulang."],
    ],
    defaultWrong: "Orang ini bukan pemilik nomor HP yang dipakai berulang untuk memesan perahu dengan NIK karangan.",
    subtitle: "Sembilan perahu terpesan, dan tidak satu pun pemesannya ada.",
    epilogue: `
      Rudi Hermawan tidak membuat masalah. Ia menyerahkan ponselnya sebelum diminta.

      "Saya cuma disuruh memesan sebanyak mungkin," katanya. Di layar ponselnya tersisa formulir yang sudah terisi separuh, lengkap dengan NIK karangan berikutnya. "Perahunya tidak akan saya sewakan. Biar saja kosong sampai pembukaan lewat."

      "Disuruh siapa?" tanya Bu Ratih.

      Rudi menggeleng, lalu mengeluarkan dompetnya. Di antara struk dan selembar foto anak, terselip kupon es balok berwarna biru dengan gambar ikan koi di sudutnya.

      "Kupon ini, katanya, bisa ditukar satu truk es." Ia tersenyum getir. "Saya memang butuh es, Bu. Tapi tidak sebanyak itu."

      Tegar menempelkan kupon itu di papan, di sebelah kupon milik Parman. Dua kupon, satu gambar yang sama.
    `,
  };
}

// ─────────────────────────── Bab 19 ───────────────────────────
function bab19(): ChapterDef {
  const w = world(71919, true);
  const pelaku = w.orang("Edi Sumarsono", "L", "1980-10-02", "Operator percetakan", "Niagaraya");
  const mira = w.orang("Mira Anggraini", "P", "1995-03-18", "Operator percetakan", "Niagaraya");
  const dewi = w.orang("Dewi Puspitasari", "P", "1989-12-12", "Operator percetakan", "Niagaraya");
  const lain = w.warga(22);
  const USAHA = ["Bakso", "Es Cendol", "Pecel", "Soto", "Gorengan", "Kopi Rawa", "Nasi Liwet", "Sate", "Dodol", "Lumpia", "Jus Buah", "Mie Ayam"];
  const kios: Sql[][] = [];
  const resmi: Sql[][] = [];
  const cetak: Sql[][] = [];
  let urut = 0;
  const nomorBaru = () => `SH-2027-${pad(++urut, 4)}`;
  // 4 kios memakai sertifikat lama yang masih berlaku, 14 memakai sertifikat baru yang sah, 6 memakai sertifikat palsu.
  for (let i = 0; i < 24; i++) {
    const pemilik = lain[i % lain.length]!;
    const usaha = `${USAHA[i % USAHA.length]} ${i < 12 ? "Bu" : "Pak"} ${pemilik.nama.split(" ")[0]}`;
    let no: string;
    if (i < 4) {
      no = `SH-2025-${pad(100 + i * 7, 4)}`; // terbit 2025, arsipnya ada di sistem lama
    } else if (i < 18) {
      no = nomorBaru();
      resmi.push([no, hari("2027-01-10", i * 2), pemilik.nik]);
      cetak.push([no, dt(hari("2027-01-10", i * 2), 540 + (i % 5) * 65), (i % 2 === 0 ? dewi : mira).nik]);
    } else {
      no = `SH-2027-${pad(900 + i, 4)}`; // tidak pernah terdaftar
      cetak.push([no, dt("2027-03-05", (i - 18) * 47 + 20), (i === 21 ? mira : pelaku).nik]);
    }
    kios.push([`K-${pad(i + 1)}`, usaha, pemilik.nik, no]);
  }
  const palsuTotal = 6;

  return {
    order: 19,
    slug: "sertifikat-higienis-yang-terlalu-rapi",
    title: "Sertifikat Higienis yang Terlalu Rapi",
    tagline: "Enam sertifikat tidak pernah diterbitkan siapa pun.",
    synopsis: "Pedagang yang mau berjualan di Pasar Apung wajib punya sertifikat higienis. Dinas Kesehatan menemukan enam kios dengan sertifikat yang nomornya tidak ada di arsip mereka.",
    minutes: 14,
    date: "2027-03-12",
    district: "Rawa Teratai",
    briefing: `
      **Rawa Teratai, Jumat 12 Maret 2027 — 10.20 WIB**

      Seorang petugas Dinas Kesehatan duduk di bangku pos dengan map penuh fotokopi. "Syarat berjualan di Pasar Apung: sertifikat higienis yang masih berlaku," katanya. "Kami memeriksa dua puluh empat kios. Enam sertifikatnya, nomornya tidak ada di arsip kami."

      "Palsu?" tanya Bu Ratih.

      "Cetakannya sangat rapi. Terlalu rapi, malah." Ia menyerahkan fotokopi itu. "Kertas, huruf, bahkan cap basahnya. Seseorang punya mesin cetak yang bagus."

      Tegar mengetik. "Nomor sertifikat di kios, arsip resmi Dinas, dan log percetakan tempat sertifikat resmi dicetak. Tiga sheet, satu pencetak."
    `,
    tables: [
      w.penduduk(),
      table("kios", "Kios Pasar Apung", "dokumen", "Dua puluh empat kios dan nomor sertifikat higienis yang mereka tunjukkan.", [
        ["id_kios", "TEXT", "Nomor kios, mis. K-07", "PK"],
        ["nama_usaha", "TEXT", "Nama usaha"],
        ["nik_pemilik", "TEXT", "NIK pemilik kios", NIK],
        ["no_sertifikat", "TEXT", "Nomor sertifikat higienis, mis. SH-2027-0012"],
      ], kios),
      table("sertifikat_resmi", "Arsip Dinas Kesehatan", "buku", "Sertifikat higienis yang diterbitkan Dinas sejak Januari 2027 (penerbitan 2025 ada di sistem lama).", [
        ["no_sertifikat", "TEXT", "Nomor sertifikat", "PK"],
        ["tanggal_terbit", "TEXT", "YYYY-MM-DD"],
        ["nik_pemohon", "TEXT", "NIK pemohon", NIK],
      ], resmi),
      table("log_cetak", "Log Percetakan", "kamera", "Setiap sertifikat yang dicetak di Percetakan Sinar Baru.", [
        ["id", "INTEGER", "Nomor log", "PK"],
        ["no_sertifikat", "TEXT", "Nomor yang tercetak"],
        ["waktu", "TEXT", "YYYY-MM-DD HH:MM"],
        ["nik_operator", "TEXT", "NIK operator mesin", NIK],
      ], numbered(cetak, 1)),
    ],
    steps: [
      {
        id: "sertifikat-baru", title: "Sertifikat bertahun 2027", concepts: ["like", "where"], tables: ["kios"], rows: 20,
        story: `"Sertifikat lama bertahun 2025 masih berlaku dua tahun lagi," kata petugas Dinas. "Yang mencurigakan hanya yang bernomor baru. Semuanya diawali *SH-2027-*."`,
        objective: "Tampilkan id_kios dan no_sertifikat untuk kios yang nomor sertifikatnya diawali 'SH-2027-'.",
        solution: `
          SELECT id_kios, no_sertifikat
          FROM kios
          WHERE no_sertifikat LIKE '«SH-2027-%»';`,
        mistakes: [["SELECT id_kios, no_sertifikat FROM kios WHERE no_sertifikat LIKE 'SH-%'", "Itu menangkap semua sertifikat, termasuk yang bertahun 2025."], ["SELECT id_kios, no_sertifikat FROM kios WHERE no_sertifikat LIKE 'SH-2027-'", "Tanpa tanda % di belakang, LIKE mencari teks yang persis sama, bukan yang diawali."]],
        h1: "Cari nomor yang dimulai dengan teks tertentu, apa pun sesudahnya.",
        h2: "`LIKE 'SH-2027-%'` pada kolom `no_sertifikat` di sheet `kios`.",
        explain: ["`%` mewakili sembarang teks, termasuk kosong.", "Menaruhnya di belakang berarti: awalnya harus `SH-2027-`, sisanya bebas."],
        done: "Dua puluh kios memakai sertifikat baru. Belum ketahuan mana yang tidak pernah diterbitkan.",
        note: "Kios bersertifikat baru",
      },
      {
        id: "tidak-ada-di-arsip", title: "Tidak ada di arsip", concepts: ["left-join", "null", "like"], tables: ["kios", "sertifikat_resmi"], rows: palsuTotal, key: "id_kios",
        story: `"Nomor yang asli pasti tercatat di arsip Dinas," kata Tegar. "Gabungkan kios dengan arsip. Yang tidak punya pasangan, itu palsu."`,
        objective: "Dari kios bersertifikat 'SH-2027-', tampilkan id_kios dan nomor sertifikat yang TIDAK ada di arsip Dinas Kesehatan.",
        solution: `
          SELECT k.id_kios, k.no_sertifikat
          FROM kios AS k
          LEFT JOIN sertifikat_resmi AS r ON r.no_sertifikat = «k.no_sertifikat»
          WHERE k.no_sertifikat LIKE 'SH-2027-%'
            AND r.no_sertifikat «IS NULL»;`,
        mistakes: [["SELECT k.id_kios, k.no_sertifikat FROM kios AS k JOIN sertifikat_resmi AS r ON r.no_sertifikat = k.no_sertifikat WHERE k.no_sertifikat LIKE 'SH-2027-%'", "JOIN biasa hanya menyisakan yang tercatat di arsip, kebalikan dari yang dicari. Pakai LEFT JOIN dan IS NULL."], ["SELECT k.id_kios, k.no_sertifikat FROM kios AS k LEFT JOIN sertifikat_resmi AS r ON r.no_sertifikat = k.no_sertifikat WHERE r.no_sertifikat IS NULL", "Kios bersertifikat lama (2025) ikut tampil, padahal arsipnya ada di sistem lama dan bukan palsu. Batasi ke nomor yang diawali SH-2027-."]],
        h1: "Pertahankan semua kios, lalu cari yang pasangannya di arsip kosong.",
        h2: "`kios LEFT JOIN sertifikat_resmi` lewat nomor sertifikat, `WHERE r.no_sertifikat IS NULL`, ditambah syarat `LIKE`.",
        explain: ["Pola `LEFT JOIN ... WHERE kolom_kanan IS NULL` mencari baris yang tidak punya pasangan.", "Syarat `LIKE` dan `IS NULL` digabung dengan `AND`."],
        done: "Enam kios memakai sertifikat yang tidak pernah diterbitkan. Sekarang cari siapa yang mencetaknya.",
        note: "Sertifikat yang tidak ada di arsip",
      },
      {
        id: "yang-mencetak", title: "Siapa yang mencetak", concepts: ["left-join", "null", "group-by", "aggregate"], tables: ["log_cetak", "sertifikat_resmi"], rows: 2, key: "nik_operator",
        story: `Tegar menarik sheet log percetakan. "Mesin itu mencatat tiap nomor yang tercetak dan siapa operatornya. Nomor palsu pasti tercetak juga, kalau tidak, mana mungkin ada kertasnya."`,
        objective: "Dari log_cetak, tampilkan nik_operator dan jumlah cetakan untuk nomor sertifikat yang TIDAK ada di arsip Dinas.",
        solution: `
          SELECT l.nik_operator, COUNT(*) AS cetakan
          FROM log_cetak AS l
          LEFT JOIN sertifikat_resmi AS r ON r.no_sertifikat = «l.no_sertifikat»
          WHERE r.no_sertifikat IS NULL
          GROUP BY «l.nik_operator»;`,
        mistakes: [["SELECT l.nik_operator, COUNT(*) AS cetakan FROM log_cetak AS l GROUP BY l.nik_operator", "Itu menghitung semua cetakan, termasuk sertifikat asli. Saring yang tidak ada di arsip."], ["SELECT l.nik_operator, COUNT(*) AS cetakan FROM log_cetak AS l LEFT JOIN sertifikat_resmi AS r ON r.no_sertifikat = l.no_sertifikat GROUP BY l.nik_operator", "Semua cetakan masih terhitung. Tambahkan WHERE r.no_sertifikat IS NULL."]],
        h1: "Pola yang sama dengan langkah tadi, tapi dari sisi log cetak, lalu kelompokkan menurut operator.",
        h2: "`log_cetak LEFT JOIN sertifikat_resmi`, `WHERE r.no_sertifikat IS NULL`, `GROUP BY l.nik_operator`.",
        explain: ["Sumber datanya sekarang log cetak, jadi sheet kiri adalah `log_cetak`.", "`COUNT(*)` menghitung nomor palsu yang tercetak per operator."],
        done: "Dua operator mencetak nomor palsu. Yang satu hanya sekali.",
        note: "Operator yang mencetak nomor palsu",
      },
      {
        id: "operator-palsu", title: "Nama operatornya", concepts: ["left-join", "join", "null", "group-by", "having", "aggregate"], tables: ["log_cetak", "sertifikat_resmi", "penduduk"], rows: 1, key: "nama",
        story: `"Satu kali itu bisa saja kekeliruan," kata Bu Ratih. "Lima kali tidak. Tampilkan namanya."`,
        objective: "Siapa operator yang mencetak 3 nomor palsu atau lebih? Tampilkan nama dan jumlah cetakannya.",
        solution: `
          SELECT w.nama, COUNT(*) AS cetakan
          FROM log_cetak AS l
          LEFT JOIN sertifikat_resmi AS r ON r.no_sertifikat = l.no_sertifikat
          JOIN penduduk AS w ON w.nik = «l.nik_operator»
          WHERE r.no_sertifikat IS NULL
          GROUP BY w.nik, w.nama
          HAVING COUNT(*) «>= 3»;`,
        mistakes: [["SELECT w.nama, COUNT(*) AS cetakan FROM log_cetak AS l LEFT JOIN sertifikat_resmi AS r ON r.no_sertifikat = l.no_sertifikat JOIN penduduk AS w ON w.nik = l.nik_operator WHERE r.no_sertifikat IS NULL GROUP BY w.nik, w.nama", "Operator yang hanya mencetak satu nomor palsu ikut tampil. Saring dengan HAVING."]],
        h1: "Sambungkan operator ke penduduk, lalu saring kelompok yang mencetak berkali-kali.",
        h2: "`JOIN penduduk AS w ON w.nik = l.nik_operator` dan `HAVING COUNT(*) >= 3`.",
        explain: ["`HAVING` memisahkan kebiasaan dari kekeliruan sekali waktu."],
        done: "Edi Sumarsono. Lima sertifikat palsu dari mesin yang sama.",
        note: "Pencetak sertifikat palsu",
      },
    ],
    culprit: pelaku.nama,
    culpritLabel: "Nama operator pencetak",
    wrong: [
      [mira.nama, "Mira mencetak satu nomor yang tidak terdaftar atas permintaan Edi saat ia sendiri sedang istirahat. Ia tidak tahu nomor itu tidak ada di arsip."],
      [dewi.nama, "Semua cetakan Dewi bernomor sah dan tercatat di arsip Dinas."],
      [lain[0]!.nama, "Pemilik kios ini memakai sertifikat lama yang masih berlaku dan tercatat di arsip."],
    ],
    defaultWrong: "Orang ini bukan operator yang mencetak beberapa nomor sertifikat yang tidak pernah diterbitkan.",
    subtitle: "Cetakannya sempurna. Nomornya tidak pernah ada.",
    epilogue: `
      Edi Sumarsono masih memakai celemek percetakan ketika dibawa ke pos. Tangannya hitam oleh tinta.

      "Saya hanya mengikuti file yang dikirim," katanya. "Setiap nomor dikasih lewat pesan, lengkap dengan nama usahanya. Mereka bayar tunai, saya terima." Ia berhenti sebentar. "Atau mereka kirim kupon."

      Bu Ratih menaikkan alis. "Kupon apa?"

      Dari laci mesin cetak, Edi mengeluarkan selembar kupon es balok. Di sudutnya, gambar ikan koi jingga.

      "Orangnya tidak pernah memperkenalkan diri," kata Edi. "Tapi kupon ini selalu dititipkan lewat kasir depot es di dekat dermaga."

      Tegar menulis *Depot es, dermaga* di papan, lalu memberinya garis bawah dua kali.
    `,
  };
}

// ─────────────────────────── Bab 20 ───────────────────────────
function bab20(): ChapterDef {
  const w = world(72020, true);
  const pelaku = w.orang("Tarno Wiryawan", "L", "1974-07-23", "Teknisi listrik lepas", "Sendang Mulyo");
  const sulis = w.orang("Sulistiyowati", "P", "1969-01-15", "Petugas pasar", "Rawa Teratai");
  const joni = w.orang("Joni Pramono", "L", "1988-05-05", "Satpam pasar", "Rawa Teratai");
  const hendro = w.orang("Hendro Basuki", "L", "1977-09-29", "Teknisi PLN", "Candrawati");
  w.warga(8);
  const lampu = [600, 600, 600, 600, 600, 600, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 600, 600, 600, 600, 600, 600];
  const hariBerlebih = ["2027-03-10", "2027-03-12", "2027-03-13"];
  // Kabel dipasang malam sebelum tiap lonjakan dini hari.
  const malamPasang = hariBerlebih.map((tgl) => hari(tgl, -1));
  const bacaan: Sql[][] = [];
  for (let d = 0; d < 8; d++) {
    const tgl = hari("2027-03-06", d);
    for (let jam = 0; jam < 24; jam++) {
      let wh = (lampu[jam] as number) + (jam % 3 === 0 && lampu[jam] ? 20 : 0);
      if (hariBerlebih.includes(tgl) && jam >= 0 && jam <= 4) wh += 3000;
      bacaan.push([tgl, jam, wh]);
    }
  }
  const panel: Sql[][] = [];
  for (let d = 0; d < 8; d++) {
    const tgl = hari("2027-03-06", d);
    panel.push([tgl, "17:30", sulis.nik, "Menyalakan lampu dermaga"]);
    if (malamPasang.includes(tgl)) panel.push([tgl, "23:" + pad(40 + malamPasang.indexOf(tgl) * 4), pelaku.nik, "Pemeriksaan kabel"]);
  }
  panel.push(["2027-03-09", "23:15", joni.nik, "Patroli malam"]);
  panel.push(["2027-03-11", "23:20", joni.nik, "Patroli malam"]);
  panel.push(["2027-03-07", "23:30", joni.nik, "Patroli malam"]);
  panel.push(["2027-03-08", "23:50", hendro.nik, "Pembacaan meter bulanan"]);
  panel.push(["2027-03-13", "10:05", hendro.nik, "Pembacaan meter bulanan"]);

  return {
    order: 20,
    slug: "listrik-dermaga-yang-menyala-tengah-malam",
    title: "Listrik Dermaga yang Menyala Tengah Malam",
    tagline: "Tiap malam pemakaiannya sama persis. Kecuali tiga dini hari itu.",
    synopsis: "Meteran lampu Dermaga Utara mencatat lonjakan pemakaian di beberapa dini hari. Seseorang menyambung kabel liar ke panel dermaga.",
    minutes: 15,
    date: "2027-03-16",
    district: "Rawa Teratai",
    briefing: `
      **Rawa Teratai, Selasa 16 Maret 2027 — 07.45 WIB**

      Seorang teknisi PLN membawa selembar grafik ke pos. "Lampu Dermaga Utara menyala dari pukul enam sore sampai enam pagi. Seharusnya pemakaiannya rata," katanya. "Tapi di beberapa dini hari angkanya naik enam kali lipat."

      Bu Ratih mengangkat alis. "Ada yang menyambung kabel."

      "Panel dermaga dikunci, kuncinya hanya dipegang beberapa orang, dan setiap kali dibuka tercatat." Tegar menarik dua sheet ke layar. "Sheet pertama pemakaian per jam. Sheet kedua siapa yang membuka panel."
    `,
    tables: [
      w.penduduk(),
      table("bacaan", "Bacaan Meteran Dermaga", "kamera", "Pemakaian listrik meteran Lampu Dermaga Utara tiap jam.", [
        ["id", "INTEGER", "Nomor bacaan", "PK"],
        ["tanggal", "TEXT", "YYYY-MM-DD"],
        ["jam", "INTEGER", "Jam, 0 sampai 23"],
        ["wh", "INTEGER", "Pemakaian satu jam, dalam watt-jam"],
      ], numbered(bacaan, 0)),
      table("log_panel", "Log Panel Dermaga", "dokumen", "Setiap kali panel listrik dermaga dibuka dengan kunci.", [
        ["id", "INTEGER", "Nomor log", "PK"],
        ["tanggal", "TEXT", "YYYY-MM-DD"],
        ["jam_buka", "TEXT", "HH:MM"],
        ["nik", "TEXT", "NIK pemegang kunci", NIK],
        ["keperluan", "TEXT", "Keperluan yang dicatat"],
      ], numbered(panel, 0)),
    ],
    steps: [
      {
        id: "pemakaian-harian", title: "Pemakaian tiap hari", concepts: ["group-by", "aggregate", "order-by"], tables: ["bacaan"], rows: 8, ordered: true,
        story: `"Mulai dari yang paling kasar," kata teknisi PLN. "Jumlahkan pemakaian tiap hari, urut tanggal."`,
        objective: "Tampilkan tanggal dan TOTAL watt-jam yang dipakai tiap hari, urut dari tanggal paling awal.",
        solution: `
          SELECT tanggal, SUM(wh) AS total
          FROM bacaan
          GROUP BY «tanggal»
          ORDER BY «tanggal»;`,
        mistakes: [["SELECT tanggal, SUM(wh) AS total FROM bacaan GROUP BY tanggal ORDER BY total DESC", "Urutannya dari pemakaian terbesar. Yang diminta urut tanggal."], ["SELECT tanggal, AVG(wh) AS total FROM bacaan GROUP BY tanggal ORDER BY tanggal", "AVG itu rata-rata per jam. Yang diminta jumlah sehari penuh."]],
        h1: "Kelompokkan bacaan per tanggal, lalu jumlahkan kolom pemakaiannya.",
        h2: "`GROUP BY tanggal`, `SUM(wh)`, lalu `ORDER BY tanggal`.",
        explain: ["`SUM(wh)` dihitung per kelompok tanggal."],
        done: "Delapan hari. Tiga di antaranya jelas lebih tinggi dari yang lain.",
        note: "Pemakaian harian dermaga",
      },
      {
        id: "hari-berlebih", title: "Hari yang berlebih", concepts: ["group-by", "having", "aggregate"], tables: ["bacaan"], rows: 3, key: "tanggal",
        story: `"Hari normal sekitar tujuh ribu watt-jam," kata teknisi PLN. "Lebih dari sepuluh ribu sudah tidak wajar. Saring yang melewatinya."`,
        objective: "Tampilkan tanggal dan total watt-jam untuk hari yang pemakaiannya LEBIH DARI 10000.",
        solution: `
          SELECT tanggal, SUM(wh) AS total
          FROM bacaan
          GROUP BY tanggal
          HAVING SUM(wh) «> 10000»;`,
        mistakes: [["SELECT tanggal, SUM(wh) AS total FROM bacaan GROUP BY tanggal HAVING SUM(wh) > 7000", "Batas ini terlalu rendah, hari normal pun ikut tampil. Pakai 10000."]],
        h1: "Pakai query tadi, lalu saring kelompok yang totalnya melewati batas.",
        h2: "`HAVING SUM(wh) > 10000` sesudah `GROUP BY`.",
        explain: ["Total per hari baru ada setelah `GROUP BY`, jadi disaring dengan `HAVING`, bukan `WHERE`."],
        done: "Tanggal 10, 12, dan 13 Maret, semuanya di dini hari. Jadi kabelnya disambung malam sebelumnya: tanggal 9, 11, dan 12.",
        note: "Tiga hari pemakaian berlebih",
      },
      {
        id: "panel-malam", title: "Panel dibuka malam hari", concepts: ["join", "in", "where"], tables: ["log_panel", "penduduk"], rows: 2, key: "nama",
        story: `"Kabel liar dipasang lewat panel," kata Bu Ratih. "Dan panelnya dikunci. Sebut siapa yang membukanya malam sebelum tiap lonjakan."`,
        objective: "Siapa yang membuka panel pada pukul 23:00 atau sesudahnya, di salah satu dari tanggal 2027-03-09, 2027-03-11, atau 2027-03-12? Tampilkan nama saja, tanpa duplikat.",
        solution: `
          SELECT DISTINCT w.nama
          FROM log_panel AS l
          JOIN penduduk AS w ON w.nik = «l.nik»
          WHERE l.tanggal «IN» ('2027-03-09', '2027-03-11', '2027-03-12')
            AND l.jam_buka >= '«23:00»';`,
        mistakes: [["SELECT DISTINCT w.nama FROM log_panel AS l JOIN penduduk AS w ON w.nik = l.nik WHERE l.tanggal IN ('2027-03-09', '2027-03-11', '2027-03-12')", "Petugas yang menyalakan lampu sore hari ikut tampil. Batasi ke pukul 23:00 ke atas."]],
        h1: "Saring tiga tanggal dan jam malam, lalu sambungkan ke nama.",
        h2: "`WHERE l.tanggal IN (...) AND l.jam_buka >= '23:00'`, `JOIN penduduk`, dan `DISTINCT`.",
        explain: ["`IN (...)` cocok dengan salah satu tanggal di daftar.", "Jam bertipe teks `HH:MM` bisa dibandingkan langsung."],
        done: "Dua nama: seorang satpam yang berpatroli, dan seorang teknisi lepas yang mengaku memeriksa kabel.",
        note: "Pembuka panel di malam lonjakan",
      },
      {
        id: "tiga-malam", title: "Ketiganya sekaligus", concepts: ["join", "in", "group-by", "having", "aggregate"], tables: ["log_panel", "penduduk"], rows: 1, key: "nama",
        story: `Bu Ratih mengetuk layar. "Satpam berpatroli setiap malam, tentu saja. Yang kita cari yang membuka panel pada *ketiga* malam itu."`,
        objective: "Siapa yang membuka panel pukul 23:00 atau sesudahnya pada KETIGA tanggal itu? Tampilkan nama dan jumlah tanggalnya.",
        solution: `
          SELECT w.nama, COUNT(DISTINCT l.tanggal) AS malam
          FROM log_panel AS l
          JOIN penduduk AS w ON w.nik = l.nik
          WHERE l.tanggal IN ('2027-03-09', '2027-03-11', '2027-03-12')
            AND l.jam_buka >= '23:00'
          GROUP BY w.nik, w.nama
          HAVING COUNT(DISTINCT l.tanggal) = «3»;`,
        mistakes: [["SELECT w.nama, COUNT(DISTINCT l.tanggal) AS malam FROM log_panel AS l JOIN penduduk AS w ON w.nik = l.nik WHERE l.tanggal IN ('2027-03-09', '2027-03-11', '2027-03-12') AND l.jam_buka >= '23:00' GROUP BY w.nik, w.nama HAVING COUNT(DISTINCT l.tanggal) >= 2", "Satpam yang berpatroli di dua malam ikut tampil. Harus ketiganya."]],
        h1: "Kelompokkan per orang, hitung tanggal berbedanya, dan minta semuanya hadir.",
        h2: "`GROUP BY w.nik, w.nama` lalu `HAVING COUNT(DISTINCT l.tanggal) = 3`.",
        explain: ["`COUNT(DISTINCT ...)` menghitung tanggal berbeda, bukan jumlah baris."],
        done: "Tarno Wiryawan. Ia membuka panel di ketiga malam itu, tidak pernah di malam lainnya.",
        note: "Pembuka panel di ketiga malam",
      },
    ],
    culprit: pelaku.nama,
    culpritLabel: "Nama pembuka panel",
    wrong: [
      [joni.nama, "Joni berpatroli setiap malam sebagai satpam, tapi ia hanya membuka panel di dua dari tiga malam itu."],
      [sulis.nama, "Bu Sulis membuka panel setiap sore pukul 17.30 hanya untuk menyalakan lampu."],
      [hendro.nama, "Hendro membaca meter bulanan, dan tidak pernah di malam-malam lonjakan."],
    ],
    defaultWrong: "Orang ini tidak membuka panel pada ketiga malam lonjakan listrik.",
    subtitle: "Kabel liar itu mengalirkan listrik dermaga ke sebuah freezer.",
    epilogue: `
      Di balik tumpukan karung es di gudang pinggir dermaga, Tegar menemukan freezer chest besar yang menyala. Kabel oranye menjulur ke panel.

      "Saya hanya memasangnya," kata Tarno Wiryawan. "Freezer itu bukan punya saya. Isinya ikan segar untuk dijual hari pembukaan, katanya. Supaya Pasar Apung tidak bisa pakai listrik dermaga, mereka butuh membuat tagihannya meledak."

      "Mereka?" tanya Bu Ratih.

      Tarno menunjuk laci di meja gudang. Di dalamnya, kupon es balok bergambar koi bertumpuk tiga puluh lembar. "Dibayar pakai itu. Sepuluh lembar tiap malam saya memeriksa kabel."

      Tegar menghitung kuponnya, lalu menghitung lagi. "Tiga malam, tiga puluh lembar." Ia menggeleng. "Siapa pun yang memberikan ini, punya es lebih banyak dari yang bisa dijual."
    `,
  };
}

// ─────────────────────────── Bab 21 ───────────────────────────
function bab21(): ChapterDef {
  const w = world(72121, true);
  const pelaku = w.orang("Dani Firmansyah", "L", "1990-02-08", "Fotografer lepas", "Banyu Asri");
  const titin = w.orang("Titin Suryani", "P", "1979-06-30", "Pedagang cendol", "Rawa Teratai");
  const pemilik = [titin, ...w.warga(9)];
  w.warga(10);
  let nomorRek = 5_100_200_000;
  const rek = new Map<string, string>();
  const rekening: Sql[][] = [];
  const buatRek = (o: { nik: string }, bank: string, kunci: string) => {
    const no = String(nomorRek++);
    rek.set(kunci, no);
    rekening.push([no, o.nik, bank]);
    return no;
  };
  pemilik.forEach((o, i) => buatRek(o, ["BRI", "BCA", "Mandiri", "BNI"][i % 4]!, o.nik));
  buatRek(titin, "BCA", "titin-baru");
  buatRek(pelaku, "BNI", "pelaku");

  const NAMA = ["Cendol Bu Titin", "Bakso Pak Ndut", "Pecel Mbok Rah", "Soto Pak Karto", "Kopi Dermaga", "Gorengan Teratai", "Sate Bu Mar", "Es Kelapa Muda", "Lumpia Bu Sri", "Mie Ayam Pak Joko"];
  const kios: Sql[][] = pemilik.map((o, i) => [`K-${pad(i + 1)}`, NAMA[i] as string, o.nik, rek.get(o.nik) as string]);
  // Pemilik K-01 adalah Titin; rekening barunya belum diperbarui di sheet kios.
  const tx: Sql[][] = [];
  const kat = (id: string, tujuan: string, waktu: string, jumlah: number) => tx.push([waktu, id, tujuan, jumlah]);
  pemilik.forEach((o, i) => {
    const id = `K-${pad(i + 1)}`;
    const resmi = rek.get(o.nik) as string;
    // Tiga kios korban hanya menerima uangnya sendiri sebelum QR-nya ditukar.
    const hariJualan = [2, 3, 6].includes(i) ? 2 : 5;
    for (let n = 0; n < 12; n++) kat(id, resmi, dt("2027-03-15", w.int(480, 1200) + (n % hariJualan) * 1440), w.int(2, 12) * 5000);
  });
  // Titin pindah rekening: empat transaksi terakhirnya masuk ke rekening barunya yang sah.
  for (let n = 0; n < 4; n++) kat("K-01", rek.get("titin-baru") as string, dt("2027-03-19", 600 + n * 90), 40000 + n * 5000);
  // QR kios K-03, K-04, K-07 ditempeli QR palsu sejak Rabu malam; uangnya masuk ke rekening pelaku.
  ["K-03", "K-04", "K-07"].forEach((id, i) =>
    [1140, 2040, 2340, 3450, 3660, 3900].forEach((menit) => kat(id, rek.get("pelaku") as string, dt("2027-03-17", menit + i * 37), 60000 + w.int(0, 9) * 10000))
  );
  tx.sort((a, b) => String(a[0]).localeCompare(String(b[0])));
  const palsu = tx.filter((r) => r[2] === rek.get("pelaku")).length;

  return {
    order: 21,
    slug: "qr-yang-tertukar",
    title: "QR yang Tertukar",
    tagline: "Pembeli membayar. Pedagang tidak menerima sepeser pun.",
    synopsis: "Tiga pedagang mengeluh pembayaran QR mereka tidak pernah masuk, padahal pembeli membayar dengan lancar. Seseorang menempelkan kode QR palsu di atas kode yang asli.",
    minutes: 15,
    date: "2027-03-20",
    district: "Rawa Teratai",
    briefing: `
      **Rawa Teratai, Sabtu 20 Maret 2027 — 08.30 WIB**

      Tiga pedagang menunggu di bangku pos dengan wajah yang sama: marah dan bingung. "Kemarin ramai sekali," kata seorang pedagang bakso. "Hampir semua pakai QR. Saya cek saldo semalam, kosong."

      "Pembeli bilang pembayarannya *berhasil*," tambah penjual sate. Ia menyerahkan selembar kertas QR yang ia lepas dari etalase. Di baliknya, masih tertempel sisa lakban bening.

      Tegar mengetuk layar. "Setiap kios punya rekening resmi. Setiap transaksi mencatat rekening tujuan. Kalau dua kolom itu tidak sama, uangnya pergi ke tempat lain."
    `,
    tables: [
      w.penduduk(),
      table("kios", "Kios Pasar", "dokumen", "Sepuluh kios dan rekening resmi yang terdaftar untuk menerima pembayaran QR.", [
        ["id_kios", "TEXT", "Nomor kios, mis. K-03", "PK"],
        ["nama_kios", "TEXT", "Nama kios"],
        ["nik_pemilik", "TEXT", "NIK pemilik", NIK],
        ["rekening_resmi", "TEXT", "Nomor rekening yang terdaftar untuk kios ini"],
      ], kios),
      table("rekening", "Data Rekening", "bank", "Pemilik tiap nomor rekening.", [
        ["no_rekening", "TEXT", "Nomor rekening", "PK"],
        ["nik_pemilik", "TEXT", "NIK pemilik rekening", NIK],
        ["bank", "TEXT", "Nama bank"],
      ], rekening),
      table("transaksi_qr", "Transaksi QR", "bank", "Setiap pembayaran QR di kios pasar sejak 15 Maret.", [
        ["id", "INTEGER", "Nomor transaksi", "PK"],
        ["waktu", "TEXT", "YYYY-MM-DD HH:MM"],
        ["id_kios", "TEXT", "Kios tempat QR dipindai", "FK kios.id_kios"],
        ["rekening_tujuan", "TEXT", "Rekening yang benar-benar menerima uang"],
        ["jumlah", "INTEGER", "Rupiah"],
      ], numbered(tx, 0)),
    ],
    steps: [
      {
        id: "total-per-kios", title: "Berapa yang masuk tiap kios?", concepts: ["join", "group-by", "aggregate", "order-by"], tables: ["transaksi_qr", "kios"], rows: 10, ordered: true,
        story: `"Mulai dari total pembayaran QR di tiap kios," kata Tegar. "Supaya kita tahu seberapa besar uang yang kita bicarakan."`,
        objective: "Tampilkan nama kios dan TOTAL pembayaran QR yang tercatat di kios itu, urut dari total terbesar.",
        solution: `
          SELECT k.nama_kios, SUM(t.jumlah) AS total
          FROM transaksi_qr AS t
          JOIN kios AS k ON k.id_kios = «t.id_kios»
          GROUP BY k.id_kios, k.nama_kios
          ORDER BY «total DESC»;`,
        mistakes: [["SELECT k.nama_kios, SUM(t.jumlah) AS total FROM transaksi_qr AS t JOIN kios AS k ON k.id_kios = t.id_kios GROUP BY k.id_kios, k.nama_kios ORDER BY total", "Urutannya dari yang terkecil. Tambahkan DESC."], ["SELECT k.nama_kios, COUNT(*) AS total FROM transaksi_qr AS t JOIN kios AS k ON k.id_kios = t.id_kios GROUP BY k.id_kios, k.nama_kios ORDER BY total DESC", "COUNT menghitung jumlah transaksi, bukan uangnya. Jumlahkan dengan SUM."]],
        h1: "Sambungkan transaksi ke kios, kelompokkan per kios, lalu jumlahkan rupiahnya.",
        h2: "`JOIN kios AS k ON k.id_kios = t.id_kios`, `GROUP BY`, `SUM(t.jumlah)`, `ORDER BY total DESC`.",
        explain: ["`GROUP BY` memuat id dan nama kios supaya satu kios satu baris.", "`DESC` mengurutkan dari terbesar."],
        done: "Sepuluh kios, angkanya wajar. Selisih baru kelihatan kalau kita periksa ke mana uangnya pergi.",
        note: "Total pembayaran tiap kios",
      },
      {
        id: "rekening-salah", title: "Uang yang salah alamat", concepts: ["join", "where"], tables: ["transaksi_qr", "kios"], rows: palsu + 4, key: "id",
        story: `"Setiap kios mendaftarkan satu rekening resmi," kata Bu Ratih. "Kalau rekening tujuan sebuah transaksi berbeda dari rekening resmi kios itu, kita perlu tahu. Operator *tidak sama dengan* di SQL ditulis \`<>\`."`,
        objective: "Tampilkan id transaksi, id_kios, dan rekening_tujuan untuk transaksi yang rekening tujuannya BERBEDA dari rekening resmi kios.",
        solution: `
          SELECT t.id, t.id_kios, t.rekening_tujuan
          FROM transaksi_qr AS t
          JOIN kios AS k ON k.id_kios = t.id_kios
          WHERE t.rekening_tujuan «<>» k.«rekening_resmi»;`,
        mistakes: [["SELECT t.id, t.id_kios, t.rekening_tujuan FROM transaksi_qr AS t JOIN kios AS k ON k.id_kios = t.id_kios WHERE t.rekening_tujuan = k.rekening_resmi", "Itu transaksi yang BENAR. Yang dicari yang rekeningnya berbeda: pakai <>."]],
        h1: "Sambungkan transaksi ke kiosnya, lalu bandingkan dua kolom rekening.",
        h2: "`WHERE t.rekening_tujuan <> k.rekening_resmi` setelah `JOIN kios`.",
        explain: ["`<>` berarti tidak sama dengan.", "Membandingkan dua kolom dari sheet berbeda hanya mungkin setelah di-`JOIN`."],
        done: `${palsu + 4} transaksi masuk ke rekening yang bukan milik kiosnya. Tapi satu pedagang mungkin hanya berpindah rekening.`,
        note: "Transaksi ke rekening berbeda",
      },
      {
        id: "rekening-tujuan", title: "Ke mana uangnya pergi", concepts: ["join", "group-by", "aggregate", "order-by"], tables: ["transaksi_qr", "kios"], rows: 2, ordered: true,
        story: `"Dua puluh dua transaksi, tapi mungkin cuma beberapa rekening," kata Tegar. "Kelompokkan menurut tujuan."`,
        objective: "Untuk transaksi yang rekeningnya berbeda dari rekening resmi kios, tampilkan rekening_tujuan, jumlah transaksi, dan total uangnya, urut dari total terbesar.",
        solution: `
          SELECT t.rekening_tujuan, COUNT(*) AS transaksi, SUM(t.jumlah) AS total
          FROM transaksi_qr AS t
          JOIN kios AS k ON k.id_kios = t.id_kios
          WHERE t.rekening_tujuan <> k.rekening_resmi
          GROUP BY «t.rekening_tujuan»
          ORDER BY total «DESC»;`,
        mistakes: [["SELECT t.rekening_tujuan, COUNT(*) AS transaksi, SUM(t.jumlah) AS total FROM transaksi_qr AS t JOIN kios AS k ON k.id_kios = t.id_kios WHERE t.rekening_tujuan <> k.rekening_resmi GROUP BY t.rekening_tujuan ORDER BY total", "Urutannya dari yang terkecil. Tambahkan DESC."]],
        h1: "Pakai query tadi, lalu kelompokkan menurut rekening tujuannya.",
        h2: "`GROUP BY t.rekening_tujuan`, `COUNT(*)`, `SUM(t.jumlah)`, `ORDER BY total DESC`.",
        explain: ["Satu baris per rekening tujuan, lengkap dengan jumlah dan totalnya."],
        done: "Dua rekening. Yang satu hanya menerima empat transaksi kecil. Yang lain menerima jauh lebih banyak.",
        note: "Rekening penerima uang salah alamat",
      },
      {
        id: "pemilik-rekening", title: "Pemilik rekening itu", concepts: ["join", "group-by", "having", "aggregate"], tables: ["transaksi_qr", "kios", "rekening", "penduduk"], rows: 1, key: "nama",
        story: `"Tiap rekening di Indonesia punya pemilik," kata Bu Ratih. "Sambungkan ke sheet rekening, lalu ke penduduk."`,
        objective: "Siapa pemilik rekening yang menerima LEBIH DARI 1000000 rupiah dari transaksi berbeda-rekening-resmi? Tampilkan nama dan total uangnya.",
        solution: `
          SELECT w.nama, SUM(t.jumlah) AS total
          FROM transaksi_qr AS t
          JOIN kios AS k ON k.id_kios = t.id_kios
          JOIN rekening AS r ON r.no_rekening = «t.rekening_tujuan»
          JOIN penduduk AS w ON w.nik = «r.nik_pemilik»
          WHERE t.rekening_tujuan <> k.rekening_resmi
          GROUP BY w.nik, w.nama
          HAVING SUM(t.jumlah) «> 1000000»;`,
        mistakes: [["SELECT w.nama, SUM(t.jumlah) AS total FROM transaksi_qr AS t JOIN kios AS k ON k.id_kios = t.id_kios JOIN rekening AS r ON r.no_rekening = t.rekening_tujuan JOIN penduduk AS w ON w.nik = r.nik_pemilik WHERE t.rekening_tujuan <> k.rekening_resmi GROUP BY w.nik, w.nama HAVING SUM(t.jumlah) > 100000", "Batasnya terlalu rendah, pedagang yang hanya berpindah rekening ikut tampil. Pakai 1000000."]],
        h1: "Tambahkan dua sambungan: rekening tujuan ke pemiliknya, lalu pemilik ke nama.",
        h2: "`JOIN rekening AS r ON r.no_rekening = t.rekening_tujuan`, `JOIN penduduk`, dan `HAVING SUM(t.jumlah) > 1000000`.",
        explain: ["Tiap `JOIN` menambahkan satu langkah dari rekening menuju orangnya.", "`HAVING` memisahkan lonjakan besar dari kekeliruan kecil."],
        done: "Dani Firmansyah. Seorang fotografer lepas yang tidak punya satu pun kios.",
        note: "Pemilik rekening penerima uang QR",
      },
    ],
    culprit: pelaku.nama,
    culpritLabel: "Nama pemilik rekening",
    wrong: [
      [titin.nama, "Bu Titin pindah ke rekening barunya sendiri dan lupa memperbaruinya di data kios. Hanya empat transaksi, dan semuanya sah."],
      [pemilik[1]!.nama, "Kiosnya tidak punya satu pun transaksi yang rekening tujuannya berbeda dari rekening resmi."],
      [pemilik[2]!.nama, "Kiosnya justru korban: QR-nya yang ditukar, dan uangnya masuk ke rekening orang lain."],
      [pemilik[4]!.nama, "Pembayarannya semua masuk ke rekening resmi miliknya sendiri."],
    ],
    defaultWrong: "Orang ini bukan pemilik rekening yang menerima banyak uang dari QR yang ditukar.",
    subtitle: "Tiga QR palsu. Sepuluh pasang tangan korban. Satu rekening.",
    epilogue: `
      Dani Firmansyah mencetak QR palsunya sendiri di toko foto. "Saya tidak mencuri dari siapa pun," katanya. "Uangnya saya simpan di rekening saya. Saya akan mengembalikan semuanya, asal mereka tidak melaporkan."

      "Tiga hari," kata Tegar, "dan sudah hampir dua juta." Ia menggeleng. "Itu bukan kekeliruan."

      Dani menunduk. Dari dompet fotonya, ia mengeluarkan kupon es balok berwarna biru. "Orang yang menyuruh saya memberi saya ini dulu. Katanya, kalau saya berhasil sampai hari pembukaan, saya boleh ambil satu truk es."

      Bu Ratih memeriksa kupon itu sebentar, lalu mengangkatnya ke arah jendela. Gambar ikan koi di sudutnya tampak jelas di bawah cahaya. "Lima kupon, lima orang," katanya pelan. "Dan semuanya mengira es itu hadiah."
    `,
  };
}

// ─────────────────────────── Bab 22 ───────────────────────────
function bab22(): ChapterDef {
  const w = world(72222, true);
  const pelaku = w.orang("Yoyok Santosa", "L", "1981-11-11", "Penyiar Radio Rawa", "Rawa Teratai");
  const anik = w.orang("Anik Rahayu", "P", "1990-04-22", "Teknisi radio", "Rawa Teratai");
  const dimas = w.orang("Dimas Aryo", "L", "1998-08-08", "Penyiar Radio Rawa", "Tirtamaya");
  const kartika = w.orang("Kartika Sari", "P", "1993-09-09", "Penyiar Radio Rawa", "Rawa Teratai");
  w.warga(8);
  const hilang = [12, 13, 15, 16, 18];
  const jadwal: Sql[][] = [];
  const siaran: Sql[][] = [];
  let id = 0;
  for (let d = 10; d <= 19; d++) {
    const tgl = `2027-03-${pad(d)}`;
    [["06:00", "Lagu Pagi"], ["08:00", `Pengumuman Pasar Apung ${d} Maret`], ["12:00", "Kabar Kampung"]].forEach(([jam, judul]) => {
      id++;
      jadwal.push([id, tgl, jam as string, judul as string]);
      if (!(String(judul).startsWith("Pengumuman") && hilang.includes(d))) siaran.push([siaran.length + 1, id, `${tgl} ${jam}`]);
    });
  }
  // Shift pagi: satu penyiar dan satu teknisi tiap hari.
  const shift: Sql[][] = [];
  const penyiarLain = [dimas, kartika];
  for (let d = 10; d <= 19; d++) {
    const tgl = `2027-03-${pad(d)}`;
    const penyiar = hilang.includes(d) || d === 10 || d === 11 ? pelaku : penyiarLain[d % 2]!;
    const teknisi = hilang.slice(0, 4).includes(d) ? anik : d % 2 === 0 ? dimas : kartika;
    shift.push([tgl, "penyiar", penyiar.nik]);
    shift.push([tgl, "teknisi", teknisi.nik]);
  }

  return {
    order: 22,
    slug: "pengumuman-yang-tidak-pernah-mengudara",
    title: "Pengumuman yang Tidak Pernah Mengudara",
    tagline: "Radio kampung mengumumkan semuanya, kecuali yang paling penting.",
    synopsis: "Pedagang yang mendaftar ke Pasar Apung mengaku tidak pernah mendengar tenggat pendaftaran. Radio Rawa bersumpah sudah menyiarkannya, tapi sebagian jadwalnya ternyata kosong.",
    minutes: 15,
    date: "2027-03-24",
    district: "Rawa Teratai",
    briefing: `
      **Rawa Teratai, Rabu 24 Maret 2027 — 09.10 WIB**

      "Saya sudah dengar radio tiap pagi," kata seorang pedagang lumpia di pos. "Tidak pernah ada pengumuman tenggat pendaftaran kios. Sekarang katanya sudah ditutup."

      Bu Ratih menelepon stasiun Radio Rawa. Penyiar yang mengangkat bersumpah semua pengumuman sudah dijadwalkan dan disiarkan. "Kalau begitu data bisa memutuskan siapa yang benar," katanya.

      Tegar membuka tiga sheet. "Jadwal siaran, catatan apa yang benar-benar mengudara, dan siapa yang bertugas tiap pagi. Pengumuman Pasar Apung selalu pukul 08.00, di jam kerja shift pagi."
    `,
    tables: [
      w.penduduk(),
      table("jadwal", "Jadwal Siaran", "buku", "Acara yang dijadwalkan Radio Rawa, 10-19 Maret 2027.", [
        ["id", "INTEGER", "Nomor jadwal", "PK"],
        ["tanggal", "TEXT", "YYYY-MM-DD"],
        ["jam", "TEXT", "HH:MM"],
        ["judul", "TEXT", "Judul acara"],
      ], jadwal),
      table("siaran", "Catatan Siaran", "kamera", "Acara yang benar-benar tercatat mengudara.", [
        ["id", "INTEGER", "Nomor catatan", "PK"],
        ["id_jadwal", "INTEGER", "Jadwal yang disiarkan", "FK jadwal.id"],
        ["waktu_siar", "TEXT", "YYYY-MM-DD HH:MM"],
      ], siaran),
      table("shift_pagi", "Shift Pagi", "orang", "Petugas shift pagi Radio Rawa tiap hari.", [
        ["id", "INTEGER", "Nomor shift", "PK"],
        ["tanggal", "TEXT", "YYYY-MM-DD"],
        ["peran", "TEXT", "'penyiar' atau 'teknisi'"],
        ["nik_petugas", "TEXT", "NIK petugas", NIK],
      ], numbered(shift, 0)),
    ],
    steps: [
      {
        id: "jadwal-pengumuman", title: "Jadwal pengumuman pasar", concepts: ["like", "where", "order-by"], tables: ["jadwal"], rows: 10, ordered: true,
        story: `"Judul pengumumannya selalu diawali *Pengumuman Pasar Apung*, lalu tanggalnya," kata Tegar. "Cukup cari awalannya."`,
        objective: "Tampilkan tanggal, jam, dan judul untuk acara yang judulnya diawali 'Pengumuman Pasar Apung', urut dari tanggal TERBARU.",
        solution: `
          SELECT tanggal, jam, judul
          FROM jadwal
          WHERE judul LIKE '«Pengumuman Pasar Apung%»'
          ORDER BY tanggal «DESC»;`,
        mistakes: [["SELECT tanggal, jam, judul FROM jadwal WHERE judul LIKE 'Pengumuman Pasar Apung%'", "Hasilnya sudah benar tapi belum urut dari yang terbaru. Tambahkan ORDER BY tanggal DESC."], ["SELECT tanggal, jam, judul FROM jadwal WHERE judul LIKE 'Pengumuman Pasar Apung%' ORDER BY tanggal", "Urutannya dari tanggal paling awal. Yang diminta dari yang terbaru: tambahkan DESC."]],
        h1: "Cari judul yang diawali kalimat tertentu, lalu urutkan dari tanggal yang paling baru.",
        h2: "`WHERE judul LIKE 'Pengumuman Pasar Apung%'` dan `ORDER BY tanggal DESC`.",
        explain: ["`%` di akhir berarti: boleh ada teks apa saja sesudah awalan itu.", "`DESC` membalik urutan menjadi dari yang terbesar (tanggal terbaru) ke yang terkecil."],
        done: "Sepuluh pengumuman dijadwalkan, satu per hari. Berapa yang benar-benar mengudara?",
        note: "Jadwal pengumuman Pasar Apung",
      },
      {
        id: "tidak-mengudara", title: "Dijadwalkan tapi tidak mengudara", concepts: ["left-join", "null", "like"], tables: ["jadwal", "siaran"], rows: hilang.length, key: "tanggal",
        story: `"Setiap siaran yang benar-benar terjadi tercatat di sheet siaran," kata Bu Ratih. "Yang dijadwalkan tapi tidak punya pasangan di sana, tidak pernah mengudara."`,
        objective: "Tampilkan tanggal dan judul untuk pengumuman Pasar Apung yang DIJADWALKAN tapi tidak punya catatan siaran.",
        solution: `
          SELECT j.tanggal, j.judul
          FROM jadwal AS j
          LEFT JOIN siaran AS s ON s.id_jadwal = «j.id»
          WHERE j.judul LIKE 'Pengumuman Pasar Apung%'
            AND s.id «IS NULL»;`,
        mistakes: [["SELECT j.tanggal, j.judul FROM jadwal AS j LEFT JOIN siaran AS s ON s.id_jadwal = j.id WHERE j.judul LIKE 'Pengumuman Pasar Apung%'", "Semua pengumuman masih tampil. Tambahkan s.id IS NULL untuk yang tidak punya catatan siaran."], ["SELECT j.tanggal, j.judul FROM jadwal AS j JOIN siaran AS s ON s.id_jadwal = j.id WHERE j.judul LIKE 'Pengumuman Pasar Apung%'", "JOIN biasa hanya menyisakan yang MENGUDARA. Pakai LEFT JOIN dan IS NULL."]],
        h1: "Pertahankan semua jadwal pengumuman, lalu ambil yang pasangan siarannya kosong.",
        h2: "`jadwal LEFT JOIN siaran` lewat `id_jadwal`, `WHERE s.id IS NULL`, ditambah syarat `LIKE`.",
        explain: ["Pola `LEFT JOIN ... IS NULL` mencari yang tidak punya pasangan.", "Syarat `LIKE` membatasi ke pengumuman pasar saja."],
        done: "Lima pengumuman tidak pernah mengudara: tanggal 12, 13, 15, 16, dan 18 Maret.",
        note: "Pengumuman yang tidak mengudara",
      },
      {
        id: "petugas-hari-itu", title: "Siapa yang bertugas", concepts: ["left-join", "join", "null", "like", "order-by"], tables: ["jadwal", "siaran", "shift_pagi", "penduduk"], rows: hilang.length * 2, ordered: true,
        story: `"Pengumuman pukul delapan jatuh di shift pagi," kata Tegar. "Petugas shift pagi di hari-hari itu semuanya patut ditanya."`,
        objective: "Untuk setiap pengumuman yang tidak mengudara, tampilkan tanggal, nama petugas shift pagi hari itu, dan perannya. Urutkan menurut tanggal, lalu peran.",
        solution: `
          SELECT j.tanggal, w.nama, o.peran
          FROM jadwal AS j
          LEFT JOIN siaran AS s ON s.id_jadwal = j.id
          JOIN shift_pagi AS o ON o.tanggal = «j.tanggal»
          JOIN penduduk AS w ON w.nik = «o.nik_petugas»
          WHERE j.judul LIKE 'Pengumuman Pasar Apung%'
            AND s.id IS NULL
          ORDER BY j.tanggal, «o.peran»;`,
        mistakes: [["SELECT j.tanggal, w.nama, o.peran FROM jadwal AS j LEFT JOIN siaran AS s ON s.id_jadwal = j.id JOIN shift_pagi AS o ON o.tanggal = j.tanggal JOIN penduduk AS w ON w.nik = o.nik_petugas WHERE j.judul LIKE 'Pengumuman Pasar Apung%' ORDER BY j.tanggal, o.peran", "Pengumuman yang mengudara ikut menyumbang petugas. Pertahankan syarat s.id IS NULL."]],
        h1: "Pakai query tadi, lalu sambungkan ke shift pagi lewat tanggal dan ke penduduk lewat NIK petugas.",
        h2: "`JOIN shift_pagi AS o ON o.tanggal = j.tanggal`, `JOIN penduduk AS w ON w.nik = o.nik_petugas`, `ORDER BY j.tanggal, o.peran`.",
        explain: ["Dua sheet bisa disambungkan lewat tanggal, bukan hanya lewat nomor.", "`ORDER BY` dengan dua kolom mengurutkan menurut yang pertama, lalu yang kedua."],
        done: "Sepuluh baris, lima hari. Satu nama muncul di setiap hari. Satu nama lain di empat dari lima.",
        note: "Petugas shift pagi di hari yang kosong",
      },
      {
        id: "selalu-ada", title: "Selalu ada di hari yang kosong", concepts: ["left-join", "join", "null", "like", "group-by", "having", "aggregate"], tables: ["jadwal", "siaran", "shift_pagi", "penduduk"], rows: 1, key: "nama",
        story: `Bu Ratih tersenyum tipis. "Empat dari lima bisa kebetulan. Lima dari lima tidak."`,
        objective: "Siapa petugas shift pagi yang bertugas di SEMUA hari pengumuman tidak mengudara? Tampilkan nama dan jumlah harinya.",
        solution: `
          SELECT w.nama, COUNT(DISTINCT j.tanggal) AS hari
          FROM jadwal AS j
          LEFT JOIN siaran AS s ON s.id_jadwal = j.id
          JOIN shift_pagi AS o ON o.tanggal = j.tanggal
          JOIN penduduk AS w ON w.nik = o.nik_petugas
          WHERE j.judul LIKE 'Pengumuman Pasar Apung%'
            AND s.id IS NULL
          GROUP BY w.nik, w.nama
          HAVING COUNT(DISTINCT j.tanggal) = «5»;`,
        mistakes: [["SELECT w.nama, COUNT(DISTINCT j.tanggal) AS hari FROM jadwal AS j LEFT JOIN siaran AS s ON s.id_jadwal = j.id JOIN shift_pagi AS o ON o.tanggal = j.tanggal JOIN penduduk AS w ON w.nik = o.nik_petugas WHERE j.judul LIKE 'Pengumuman Pasar Apung%' AND s.id IS NULL GROUP BY w.nik, w.nama HAVING COUNT(DISTINCT j.tanggal) >= 4", "Teknisi yang hadir empat dari lima hari ikut tampil. Harus kelimanya."]],
        h1: "Kelompokkan per petugas dan hitung hari berbedanya. Minta semuanya hadir.",
        h2: "`GROUP BY w.nik, w.nama` dan `HAVING COUNT(DISTINCT j.tanggal) = 5`.",
        explain: ["Lima hari adalah semua hari yang pengumumannya hilang."],
        done: "Yoyok Santosa, penyiar pagi. Pada lima hari itu, ia selalu ada di studio.",
        note: "Penyiar di semua hari yang kosong",
      },
    ],
    culprit: pelaku.nama,
    culpritLabel: "Nama petugas",
    wrong: [
      [anik.nama, "Anik teknisi di empat dari lima hari itu. Tapi pengumuman dibacakan penyiar, bukan teknisi."],
      [dimas.nama, "Dimas bertugas di beberapa hari lain, bukan di hari-hari pengumuman yang hilang."],
      [kartika.nama, "Kartika tidak pernah bertugas sebagai penyiar pagi di lima hari itu."],
    ],
    defaultWrong: "Orang ini tidak bertugas di shift pagi pada kelima hari pengumuman tidak mengudara.",
    subtitle: "Ia melewatkan lima pengumuman. Pedagang yang terlambat tidak pernah tahu.",
    epilogue: `
      Yoyok Santosa menatap meja siar yang selama lima hari ia biarkan kosong pada pukul delapan.

      "Saya tidak mengaku mencuri atau merusak," katanya. "Saya cuma tidak membacakannya." Ia menelan ludah. "Dan saya diberi kupon es."

      Bu Ratih tidak berkomentar. Tegar menuliskan kata *kupon* di papan, lalu menghitung garis tebalnya. Enam kasus, enam kupon.

      "Mereka tidak merusak apa pun," kata Tegar. "Mereka hanya membuat Pasar Apung sedikit lebih sulit, sedikit lebih mahal, sedikit lebih lambat." Ia menoleh. "Seseorang menginginkan pasar ini gagal tanpa pernah terlihat memukulnya."

      Di luar, speaker masjid menyiarkan sesuatu yang bukan pengumuman. Tapi hari ini, setidaknya, pengumuman tenggat pendaftaran sudah diulang tiga kali oleh Bu Ratih sendiri.
    `,
  };
}

// ─────────────────────────── Bab 23 ───────────────────────────
function bab23(): ChapterDef {
  const w = world(72323, true);
  const pelaku = w.orang("Gunadi Prasetyo", "L", "1985-03-03", "Staf percetakan lepas", "Niagaraya");
  const hesti = w.orang("Hesti Anggraeni", "P", "1984-07-17", "Ketua panitia Pasar Apung", "Rawa Teratai");
  const marjuki = w.orang("Marjuki Santoso", "L", "1976-01-25", "Sekretaris panitia", "Rawa Teratai");
  const ucok = w.orang("Ucok Nasution", "L", "1992-10-10", "Staf percetakan", "Niagaraya");
  w.warga(6);
  const pesanan: Sql[][] = [
    ["PC-001", "Spanduk Pasar Apung: Pintu Masuk", hesti.nik, "2027-03-15 10:00"],
    ["PC-002", "Baliho Pasar Apung: Jalan Raya", hesti.nik, "2027-03-16 09:30"],
    ["PC-003", "Brosur Pasar Apung: Tiga Ribu Lembar", marjuki.nik, "2027-03-18 14:00"],
    ["PC-004", "Spanduk Pasar Apung: Dermaga", hesti.nik, "2027-03-19 11:15"],
    ["PC-005", "Poster Pasar Apung: Papan Pengumuman", marjuki.nik, "2027-03-20 16:45"],
    ["PC-006", "Spanduk Pengajian Akbar", marjuki.nik, "2027-03-17 08:00"],
    ["PC-007", "Kartu Undangan Syukuran Panen", hesti.nik, "2027-03-21 13:20"],
  ];
  const riwayat: Sql[][] = [];
  const ubah = (no: string, waktu: string, o: { nik: string }, bagian: string, isi: string) => riwayat.push([no, waktu, o.nik, bagian, isi]);
  // Sebelum disetujui: perubahan wajar oleh panitia dan staf percetakan.
  ubah("PC-001", "2027-03-15 15:00", hesti, "judul", "Spanduk Pasar Apung: Pintu Masuk");
  ubah("PC-002", "2027-03-16 11:00", marjuki, "tanggal", "Sabtu, 3 April 2027");
  ubah("PC-003", "2027-03-18 16:30", ucok, "warna", "Hijau teratai");
  ubah("PC-006", "2027-03-17 09:00", marjuki, "tanggal", "Jumat, 19 Maret 2027");
  // Setelah disetujui: perubahan sah.
  ubah("PC-004", "2027-03-20 08:00", hesti, "logo", "Logo sponsor ditambahkan");
  ubah("PC-005", "2027-03-21 07:40", ucok, "ejaan", "Perbaikan salah ketik 'Apug' menjadi 'Apung'");
  // Setelah disetujui: tanggal diganti jadi 10 April oleh Gunadi.
  ubah("PC-001", "2027-03-22 23:10", pelaku, "tanggal", "Sabtu, 10 April 2027");
  ubah("PC-002", "2027-03-22 23:14", pelaku, "tanggal", "Sabtu, 10 April 2027");
  ubah("PC-003", "2027-03-22 23:20", pelaku, "tanggal", "10 April 2027");
  ubah("PC-004", "2027-03-23 23:05", pelaku, "tanggal", "Sabtu, 10 April 2027");
  ubah("PC-005", "2027-03-23 23:12", pelaku, "tanggal", "10 April 2027");
  // Jam persetujuan tiap pesanan: sore hari setelah dipesan.
  const setuju = ["2027-03-15 17:00", "2027-03-16 15:00", "2027-03-18 18:00", "2027-03-19 16:00", "2027-03-20 19:00", "2027-03-17 12:00", "2027-03-21 17:00"];
  const pesananSheet = pesanan.map((r, i) => [r[0], r[1], r[2], r[3], setuju[i] as string] as Sql[]);

  return {
    order: 23,
    slug: "spanduk-yang-berubah-tanggal",
    title: "Spanduk yang Berubah Tanggal",
    tagline: "Panitia menyetujui 3 April. Spanduk yang dicetak bertuliskan 10 April.",
    synopsis: "Spanduk dan brosur Pasar Apung tercetak dengan tanggal pembukaan yang salah. Panitia bersumpah sudah menyetujui desain yang benar.",
    minutes: 15,
    date: "2027-03-29",
    district: "Rawa Teratai",
    briefing: `
      **Rawa Teratai, Senin 29 Maret 2027 — 08.40 WIB**

      Ketua panitia, Bu Hesti Anggraeni, datang ke pos dengan gulungan spanduk. "Lihat tanggalnya," katanya. Tertulis jelas: *Dibuka Sabtu, 10 April 2027.*

      "Padahal pembukaan 3 April," sambung Bu Ratih.

      "Dan saya menyetujui desain yang benar. Percetakan tidak mungkin salah sebanyak itu." Bu Hesti menumpuk lima lembar poster di meja. "Semua yang berbau Pasar Apung tanggalnya salah."

      Tegar menarik tiga sheet ke layar. "Pesanan cetak, riwayat perubahan setiap desain, dan daftar panitia. Kalau ada yang mengubah desain setelah disetujui, tercatat."
    `,
    tables: [
      w.penduduk(),
      table("pesanan_cetak", "Pesanan Cetak", "dokumen", "Pesanan cetak di Percetakan Sinar Baru dan waktu persetujuan desainnya.", [
        ["no_pesanan", "TEXT", "Nomor pesanan, mis. PC-003", "PK"],
        ["judul", "TEXT", "Judul pesanan"],
        ["nik_pemesan", "TEXT", "NIK pemesan", NIK],
        ["waktu_pesan", "TEXT", "YYYY-MM-DD HH:MM"],
        ["waktu_setuju", "TEXT", "YYYY-MM-DD HH:MM: desain disetujui"],
      ], pesananSheet),
      table("riwayat_ubah", "Riwayat Perubahan Desain", "buku", "Setiap perubahan pada berkas desain pesanan.", [
        ["id", "INTEGER", "Nomor perubahan", "PK"],
        ["no_pesanan", "TEXT", "Pesanan yang diubah", "FK pesanan_cetak.no_pesanan"],
        ["waktu", "TEXT", "YYYY-MM-DD HH:MM"],
        ["nik_pengubah", "TEXT", "NIK akun yang mengubah", NIK],
        ["bagian", "TEXT", "Bagian desain yang diubah"],
        ["isi_baru", "TEXT", "Isi setelah diubah"],
      ], numbered(riwayat, 1)),
      table("panitia", "Panitia Pasar Apung", "orang", "Anggota panitia resmi Pasar Apung.", [
        ["nik", "TEXT", "NIK anggota panitia", "PK"],
        ["jabatan", "TEXT", "Jabatan"],
      ], [[hesti.nik, "Ketua"], [marjuki.nik, "Sekretaris"]].sort((a, b) => String(a[0]).localeCompare(String(b[0])))),
    ],
    steps: [
      {
        id: "pesanan-pasar", title: "Pesanan untuk Pasar Apung", concepts: ["like", "where"], tables: ["pesanan_cetak"], rows: 5, key: "no_pesanan",
        story: `"Mulai dari pesanannya," kata Bu Ratih. "Semua yang menyebut *Pasar Apung* di judulnya."`,
        objective: "Tampilkan no_pesanan dan judul untuk pesanan yang judulnya memuat kata 'Pasar Apung'.",
        solution: `
          SELECT no_pesanan, judul
          FROM pesanan_cetak
          WHERE judul LIKE '%«Pasar Apung»%';`,
        mistakes: [["SELECT no_pesanan, judul FROM pesanan_cetak WHERE judul LIKE 'Pasar Apung%'", "Tanpa % di depan, LIKE hanya menangkap judul yang DIAWALI kata itu. Judulnya diawali 'Spanduk', 'Baliho', dan seterusnya."], ["SELECT no_pesanan, judul FROM pesanan_cetak", "Semua pesanan ikut tampil, termasuk pengajian dan undangan. Saring dengan LIKE."]],
        h1: "Kata yang dicari bisa berada di tengah judul, jadi boleh ada teks sebelum dan sesudahnya.",
        h2: "`LIKE '%Pasar Apung%'` pada kolom `judul`.",
        explain: ["`%` di kedua sisi berarti teks itu boleh berada di mana saja."],
        done: "Lima pesanan: tiga spanduk dan baliho, satu brosur, satu poster.",
        note: "Pesanan cetak Pasar Apung",
      },
      {
        id: "diubah-setelah-setuju", title: "Diubah setelah disetujui", concepts: ["join", "where"], tables: ["riwayat_ubah", "pesanan_cetak"], rows: 7, key: "id",
        story: `"Perubahan sebelum persetujuan itu wajar," kata Tegar. "Desain memang dirapikan terus. Yang bermasalah yang terjadi SESUDAH tombol *Setuju* ditekan."`,
        objective: "Tampilkan id perubahan, no_pesanan, dan nik_pengubah untuk perubahan yang terjadi SETELAH waktu persetujuan pesanannya.",
        solution: `
          SELECT r.id, r.no_pesanan, r.nik_pengubah
          FROM riwayat_ubah AS r
          JOIN pesanan_cetak AS p ON p.no_pesanan = «r.no_pesanan»
          WHERE r.waktu «>» p.waktu_setuju;`,
        mistakes: [["SELECT r.id, r.no_pesanan, r.nik_pengubah FROM riwayat_ubah AS r JOIN pesanan_cetak AS p ON p.no_pesanan = r.no_pesanan WHERE r.waktu < p.waktu_setuju", "Itu perubahan SEBELUM disetujui, kebalikan dari yang dicari."], ["SELECT r.id, r.no_pesanan, r.nik_pengubah FROM riwayat_ubah AS r", "Semua perubahan tampil, termasuk yang wajar sebelum persetujuan. Bandingkan dengan waktu_setuju."]],
        h1: "Sambungkan riwayat perubahan ke pesanannya, lalu bandingkan dua waktu.",
        h2: "`JOIN pesanan_cetak AS p ON p.no_pesanan = r.no_pesanan`, `WHERE r.waktu > p.waktu_setuju`.",
        explain: ["Teks `YYYY-MM-DD HH:MM` bisa dibandingkan dengan `>` dan `<`."],
        done: "Tujuh perubahan terjadi setelah desain disetujui. Tidak semuanya mencurigakan.",
        note: "Perubahan sesudah persetujuan",
      },
      {
        id: "bukan-panitia", title: "Yang bukan panitia", concepts: ["left-join", "join", "null", "where"], tables: ["riwayat_ubah", "pesanan_cetak", "panitia"], rows: 6, key: "id",
        story: `"Panitia berhak mengubah desain mereka sendiri, meski sudah disetujui, kalau menambahkan sesuatu seperti logo sponsor," kata Bu Ratih. "Orang di luar panitia tidak berhak."`,
        objective: "Dari perubahan sesudah persetujuan itu, tampilkan id, no_pesanan, dan nik_pengubah untuk yang dilakukan oleh orang yang BUKAN anggota panitia.",
        solution: `
          SELECT r.id, r.no_pesanan, r.nik_pengubah
          FROM riwayat_ubah AS r
          JOIN pesanan_cetak AS p ON p.no_pesanan = r.no_pesanan
          LEFT JOIN panitia AS pn ON pn.nik = «r.nik_pengubah»
          WHERE r.waktu > p.waktu_setuju
            AND pn.nik «IS NULL»;`,
        mistakes: [["SELECT r.id, r.no_pesanan, r.nik_pengubah FROM riwayat_ubah AS r JOIN pesanan_cetak AS p ON p.no_pesanan = r.no_pesanan LEFT JOIN panitia AS pn ON pn.nik = r.nik_pengubah WHERE r.waktu > p.waktu_setuju", "Perubahan oleh panitia ikut tampil. Tambahkan pn.nik IS NULL untuk menyisakan yang bukan panitia."]],
        h1: "Tambahkan satu sambungan ke daftar panitia, lalu ambil yang tidak punya pasangan di sana.",
        h2: "`LEFT JOIN panitia AS pn ON pn.nik = r.nik_pengubah` dan `AND pn.nik IS NULL`.",
        explain: ["`LEFT JOIN` ... `IS NULL` bisa dipakai bersama `JOIN` biasa dalam satu query."],
        done: "Enam perubahan oleh orang di luar panitia. Satu di antaranya hanya memperbaiki salah ketik.",
        note: "Perubahan oleh bukan panitia",
      },
      {
        id: "pengubah-tanggal", title: "Nama pengubahnya", concepts: ["left-join", "join", "null", "group-by", "having", "aggregate"], tables: ["riwayat_ubah", "pesanan_cetak", "panitia", "penduduk"], rows: 1, key: "nama",
        story: `"Satu perbaikan ejaan bisa dimaklumi," kata Bu Ratih. "Lima perubahan tanggal tidak."`,
        objective: "Siapa orang di luar panitia yang mengubah desain setelah persetujuan sebanyak 3 kali atau lebih? Tampilkan nama dan jumlah perubahannya.",
        solution: `
          SELECT w.nama, COUNT(*) AS perubahan
          FROM riwayat_ubah AS r
          JOIN pesanan_cetak AS p ON p.no_pesanan = r.no_pesanan
          LEFT JOIN panitia AS pn ON pn.nik = r.nik_pengubah
          JOIN penduduk AS w ON w.nik = «r.nik_pengubah»
          WHERE r.waktu > p.waktu_setuju
            AND pn.nik IS NULL
          GROUP BY w.nik, w.nama
          HAVING COUNT(*) «>= 3»;`,
        mistakes: [["SELECT w.nama, COUNT(*) AS perubahan FROM riwayat_ubah AS r JOIN pesanan_cetak AS p ON p.no_pesanan = r.no_pesanan LEFT JOIN panitia AS pn ON pn.nik = r.nik_pengubah JOIN penduduk AS w ON w.nik = r.nik_pengubah WHERE r.waktu > p.waktu_setuju AND pn.nik IS NULL GROUP BY w.nik, w.nama", "Staf percetakan yang hanya memperbaiki satu salah ketik ikut tampil. Saring dengan HAVING."]],
        h1: "Tambahkan sambungan ke penduduk, kelompokkan per orang, lalu saring yang berkali-kali.",
        h2: "`JOIN penduduk AS w ON w.nik = r.nik_pengubah`, `GROUP BY w.nik, w.nama`, `HAVING COUNT(*) >= 3`.",
        explain: ["Empat sheet dalam satu query: riwayat, pesanan, panitia, dan penduduk."],
        done: "Gunadi Prasetyo, staf percetakan lepas. Lima kali mengganti tanggal, selalu di atas pukul sebelas malam.",
        note: "Pengubah tanggal spanduk",
      },
    ],
    culprit: pelaku.nama,
    culpritLabel: "Nama pengubah desain",
    wrong: [
      [ucok.nama, "Ucok hanya memperbaiki satu salah ketik, 'Apug' menjadi 'Apung', setelah persetujuan. Bukan tanggalnya."],
      [hesti.nama, "Bu Hesti mengubah logo sponsor dengan sepengetahuan panitia. Itu bukan perubahan tanggal."],
      [marjuki.nama, "Pak Marjuki hanya mengubah desain sebelum persetujuan, saat revisi tanggal masih wajar."],
    ],
    defaultWrong: "Orang ini bukan pihak di luar panitia yang berkali-kali mengubah tanggal setelah desain disetujui.",
    subtitle: "Tombol Setuju sudah ditekan. Ia mengubah tanggalnya sendiri.",
    epilogue: `
      Gunadi Prasetyo mengaku begitu Bu Hesti menunjukkan riwayat perubahan. "Saya punya akses ke berkas desain karena kadang membantu di percetakan," katanya. "Setelah jam kerja, tidak ada yang memeriksa."

      "Kenapa tanggal?" tanya Bu Hesti.

      "Kalau pembukaan mundur seminggu, pedagang batal berdatangan." Ia menyentuh dahi. "Saya dibayar untuk itu. Dibayar pakai kupon es."

      Bu Ratih sudah memotret sepuluh lembar bukti, tapi ia berhenti pada salah satunya. Kupon yang diletakkan Gunadi di meja punya tulisan kecil di pinggirnya, di bawah gambar ikan koi: *Depot Es Tirto.*

      Tegar membaca nama itu dua kali. Di papan, ia melingkari tujuh kata *koi*.

      "Depot itu punya banyak kasir dan banyak tangan," kata Bu Ratih. "Kita ketuk pintunya setelah tahu siapa yang menandatangani." Ia menatap poster yang masih berisi tanggal yang benar. "Dan malam ini, kita cetak ulang semuanya."
    `,
  };
}

// ─────────────────────────── Bab 24 ───────────────────────────
function bab24(): ChapterDef {
  const w = world(72424, true);
  const pelaku = w.orang("Tirto Hadinegoro", "L", "1964-05-18", "Pemilik Depot Es Tirto", "Pelabuhan Lama");
  const hasan = w.orang("Hasan Syukri", "L", "1957-02-12", "Ketua RT 01", "Rawa Teratai");
  const kasir = [w.orang("Lilis Marwati", "P", "1989-10-21", "Kasir depot es", "Pelabuhan Lama"), w.orang("Anwar Fauzi", "L", "1994-12-02", "Kasir depot es", "Pelabuhan Lama"), w.orang("Dodi Kurniawan", "L", "1999-01-27", "Kasir depot es", "Pelabuhan Lama")];
  const tujuh = [
    w.orang("Parman Sutrisno", "L", "1971-05-14", "Petani teratai", "Banyu Asri"),
    w.orang("Rudi Hermawan", "L", "1983-08-19", "Penyewa jukung", "Tirtamaya"),
    w.orang("Edi Sumarsono", "L", "1980-10-02", "Operator percetakan", "Niagaraya"),
    w.orang("Tarno Wiryawan", "L", "1974-07-23", "Teknisi listrik lepas", "Sendang Mulyo"),
    w.orang("Dani Firmansyah", "L", "1990-02-08", "Fotografer lepas", "Banyu Asri"),
    w.orang("Yoyok Santosa", "L", "1981-11-11", "Penyiar Radio Rawa", "Rawa Teratai"),
    w.orang("Gunadi Prasetyo", "L", "1985-03-03", "Staf percetakan lepas", "Niagaraya"),
  ];
  const ulah = ["Memiliki dua kartu bibit", "Memesan perahu dengan NIK palsu", "Mencetak sertifikat higienis palsu", "Menyambung kabel liar ke panel dermaga", "Menukar QR pembayaran", "Tidak membacakan pengumuman pasar", "Mengubah tanggal desain spanduk"];
  const lain = w.warga(18);

  const kupon: Sql[][] = [];
  const tebus: Sql[][] = [];
  let kode = 0;
  const kasirKe = () => kasir[w.int(0, 2)]!;
  const terbit = (otorisasi: { nik: string }, tgl: string, kasirPilih?: { nik: string }) => {
    const id = `KP-${pad(++kode, 3)}`;
    kupon.push([id, tgl, 20 + w.int(0, 3) * 10, (kasirPilih ?? kasirKe()).nik, otorisasi.nik]);
    return id;
  };
  const tebusKupon = (id: string, o: { nik: string }, tgl: string) => tebus.push([id, o.nik, tgl]);
  // Tirto menyetujui dua kupon untuk tiap pelaku.
  tujuh.forEach((o, i) => {
    tebusKupon(terbit(pelaku, hari("2027-02-26", i * 3), kasir[0]), o, hari("2027-03-01", i * 4));
    tebusKupon(terbit(pelaku, hari("2027-03-02", i * 3), kasir[i % 3]), o, hari("2027-03-02", i * 4));
  });
  // Pelanggan biasa Tirto.
  lain.slice(0, 12).forEach((o, i) => tebusKupon(terbit(pelaku, hari("2027-02-15", i * 4), kasir[i % 3]), o, hari("2027-02-19", Math.min(i * 4, 41))));
  // Hasan menyetujui kupon kerja bakti; empat di antara penebusnya kebetulan para pelaku.
  [0, 3, 4, 5].forEach((idx, i) => tebusKupon(terbit(hasan, hari("2027-02-27", i), kasir[1]), tujuh[idx]!, hari("2027-03-01", i)));
  lain.slice(12, 18).forEach((o, i) => tebusKupon(terbit(hasan, hari("2027-03-06", i), kasir[1]), o, hari("2027-03-09", i)));
  const urutKupon = [...kupon].sort((a, b) => String(a[0]).localeCompare(String(b[0])));

  return {
    order: 24,
    slug: "kupon-es-bergambar-koi",
    title: "Kupon Es Bergambar Koi",
    tagline: "Tujuh kupon es, tujuh pelaku, satu tanda tangan.",
    synopsis: "Tujuh gangguan menjelang Pasar Apung dibayar dengan kupon es balok bergambar ikan koi. Besok pasar dibuka, dan seseorang menyetujui setiap kupon itu.",
    minutes: 16,
    date: "2027-04-02",
    district: "Rawa Teratai",
    briefing: `
      **Rawa Teratai, Jumat 2 April 2027 — 07.00 WIB**

      Tujuh tali rafia merah menjulur dari papan kasus ke tujuh foto. Di ujung setiap tali, selembar kupon es balok dengan gambar ikan koi.

      "Besok Pasar Apung dibuka," kata Bu Ratih. "Saya mau namanya sebelum besok."

      Tegar menyalakan layar. Di bawah tulisan *Depot Es Tirto*, setiap kupon punya dua nama: kasir yang menerbitkannya, dan orang yang mengotorisasinya. "Kasir hanya mencetak. Yang menyetujui yang menentukan siapa yang berhak."

      Ia menambahkan, "Dan sheet *pelaku_pasar* memuat tujuh orang yang sudah kita tangkap sejak awal Maret."
    `,
    tables: [
      w.penduduk(),
      table("pelaku_pasar", "Pelaku Gangguan Pasar", "orang", "Tujuh orang yang ditangkap dalam tujuh kasus sebelumnya.", [
        ["bab", "INTEGER", "Nomor kasus", "PK"],
        ["nik", "TEXT", "NIK pelaku", NIK],
        ["ulah", "TEXT", "Apa yang ia lakukan"],
      ], tujuh.map((o, i) => [17 + i, o.nik, ulah[i] as string])),
      table("kupon_es", "Kupon Es Balok", "dokumen", "Setiap kupon es balok yang diterbitkan Depot Es Tirto.", [
        ["kode", "TEXT", "Kode kupon, mis. KP-014", "PK"],
        ["tanggal", "TEXT", "YYYY-MM-DD"],
        ["nilai", "INTEGER", "Jumlah balok es yang bisa ditukar"],
        ["nik_kasir", "TEXT", "Kasir yang mencetak kupon", NIK],
        ["nik_otorisasi", "TEXT", "Orang yang menyetujui kupon itu", NIK],
      ], urutKupon),
      table("penebusan", "Penebusan Kupon", "buku", "Kupon yang sudah ditukar dengan es.", [
        ["id", "INTEGER", "Nomor penebusan", "PK"],
        ["kode_kupon", "TEXT", "Kupon yang ditebus", "FK kupon_es.kode"],
        ["nik_penebus", "TEXT", "NIK orang yang menebus", NIK],
        ["tanggal", "TEXT", "YYYY-MM-DD"],
      ], numbered(tebus, 2)),
    ],
    steps: [
      {
        id: "kupon-per-kasir", title: "Kupon per kasir", concepts: ["join", "group-by", "aggregate", "order-by"], tables: ["kupon_es", "penduduk"], rows: 3, ordered: true,
        story: `"Kita mulai dari yang paling kelihatan," kata Tegar. "Siapa yang paling banyak mencetak kupon?"`,
        objective: "Tampilkan nama kasir dan jumlah kupon yang ia cetak, urut dari yang terbanyak.",
        solution: `
          SELECT w.nama, COUNT(*) AS kupon
          FROM kupon_es AS k
          JOIN penduduk AS w ON w.nik = «k.nik_kasir»
          GROUP BY w.nik, w.nama
          ORDER BY kupon «DESC»;`,
        mistakes: [["SELECT w.nama, COUNT(*) AS kupon FROM kupon_es AS k JOIN penduduk AS w ON w.nik = k.nik_kasir GROUP BY w.nik, w.nama ORDER BY kupon", "Urutannya dari yang tersedikit. Tambahkan DESC."]],
        h1: "Sambungkan kupon ke kasirnya, hitung per kasir, lalu urutkan.",
        h2: "`JOIN penduduk AS w ON w.nik = k.nik_kasir`, `GROUP BY`, `COUNT(*)`, `ORDER BY kupon DESC`.",
        explain: ["`COUNT(*)` per kelompok menghitung kupon tiap kasir."],
        done: "Tiga kasir. Anwar paling banyak mencetak, tapi ia hanya mengerjakan perintah. Pertanyaannya: siapa yang menyuruh mencetak?",
        note: "Kupon per kasir",
      },
      {
        id: "kupon-para-pelaku", title: "Kupon di tangan para pelaku", concepts: ["join", "group-by", "aggregate", "order-by"], tables: ["penebusan", "pelaku_pasar", "penduduk"], rows: 7, ordered: true,
        story: `"Tujuh pelaku, dua kupon masing-masing," kata Bu Ratih. "Mari kita lihat angkanya, bukan hanya perkiraan."`,
        objective: "Untuk tiap pelaku di sheet pelaku_pasar, tampilkan nama dan jumlah kupon yang ia tebus. Urut dari terbanyak, lalu nama (A-Z) bila sama.",
        solution: `
          SELECT w.nama, COUNT(*) AS kupon
          FROM penebusan AS e
          JOIN pelaku_pasar AS p ON p.nik = «e.nik_penebus»
          JOIN penduduk AS w ON w.nik = e.nik_penebus
          GROUP BY w.nik, w.nama
          ORDER BY kupon DESC, «w.nama»;`,
        mistakes: [["SELECT w.nama, COUNT(*) AS kupon FROM penebusan AS e JOIN pelaku_pasar AS p ON p.nik = e.nik_penebus JOIN penduduk AS w ON w.nik = e.nik_penebus GROUP BY w.nik, w.nama ORDER BY kupon DESC", "Pelaku dengan jumlah sama belum urut abjad. Tambahkan w.nama sebagai kunci kedua."], ["SELECT w.nama, COUNT(*) AS kupon FROM penebusan AS e JOIN penduduk AS w ON w.nik = e.nik_penebus GROUP BY w.nik, w.nama ORDER BY kupon DESC, w.nama", "Semua penebus kupon tampil, bukan hanya para pelaku. Sambungkan juga ke pelaku_pasar."]],
        h1: "Batasi penebus ke tujuh pelaku lewat satu sambungan, lalu hitung per orang.",
        h2: "`JOIN pelaku_pasar AS p ON p.nik = e.nik_penebus`, `ORDER BY kupon DESC, w.nama`.",
        explain: ["`JOIN pelaku_pasar` berfungsi seperti filter: hanya penebus yang ada di sheet itu yang tersisa.", "`ORDER BY` boleh memakai beberapa kolom, dipisahkan koma."],
        done: "Empat orang menebus tiga kupon, tiga orang menebus dua. Kupon mereka tidak berasal dari satu kasir saja.",
        note: "Kupon yang ditebus para pelaku",
      },
      {
        id: "penyetuju", title: "Siapa yang menyetujui", concepts: ["join", "group-by", "aggregate", "order-by"], tables: ["penebusan", "pelaku_pasar", "kupon_es", "penduduk"], rows: 2, ordered: true,
        story: `"Kasir bisa berganti-ganti," kata Tegar. "Tapi setiap kupon punya satu penyetuju. Lihat siapa yang namanya muncul di kupon-kupon yang ditebus para pelaku."`,
        objective: "Untuk kupon yang ditebus para pelaku, tampilkan nama penyetujunya, jumlah kupon, dan jumlah pelaku BERBEDA yang menebusnya. Urut dari pelaku terbanyak.",
        solution: `
          SELECT w.nama, COUNT(*) AS kupon, COUNT(DISTINCT e.nik_penebus) AS pelaku
          FROM penebusan AS e
          JOIN pelaku_pasar AS p ON p.nik = e.nik_penebus
          JOIN kupon_es AS k ON k.kode = «e.kode_kupon»
          JOIN penduduk AS w ON w.nik = «k.nik_otorisasi»
          GROUP BY w.nik, w.nama
          ORDER BY «pelaku DESC»;`,
        mistakes: [["SELECT w.nama, COUNT(*) AS kupon, COUNT(DISTINCT e.nik_penebus) AS pelaku FROM penebusan AS e JOIN pelaku_pasar AS p ON p.nik = e.nik_penebus JOIN kupon_es AS k ON k.kode = e.kode_kupon JOIN penduduk AS w ON w.nik = k.nik_otorisasi GROUP BY w.nik, w.nama ORDER BY kupon", "Urutannya menurut jumlah kupon, dari yang terkecil. Urutkan dari jumlah pelaku terbanyak."]],
        h1: "Tambahkan sambungan dari penebusan ke kupon, lalu dari kupon ke penyetujunya.",
        h2: "`JOIN kupon_es AS k ON k.kode = e.kode_kupon`, `JOIN penduduk AS w ON w.nik = k.nik_otorisasi`, `COUNT(DISTINCT e.nik_penebus)`.",
        explain: ["`COUNT(DISTINCT e.nik_penebus)` menghitung pelaku berbeda, bukan jumlah kupon.", "Satu query bisa memuat dua hitungan sekaligus."],
        done: "Dua nama. Yang satu menyetujui kupon untuk empat pelaku. Yang lain, untuk ketujuhnya.",
        note: "Penyetuju kupon para pelaku",
      },
      {
        id: "satu-tanda-tangan", title: "Satu tanda tangan", concepts: ["join", "group-by", "having", "aggregate"], tables: ["penebusan", "pelaku_pasar", "kupon_es", "penduduk"], rows: 1, key: "nama",
        story: `Bu Ratih mengambil spidol merah. "Empat dari tujuh bisa kebetulan. Tujuh dari tujuh tidak."`,
        objective: "Siapa yang menyetujui kupon yang ditebus KETUJUH pelaku? Tampilkan nama dan jumlah kuponnya.",
        solution: `
          SELECT w.nama, COUNT(*) AS kupon
          FROM penebusan AS e
          JOIN pelaku_pasar AS p ON p.nik = e.nik_penebus
          JOIN kupon_es AS k ON k.kode = e.kode_kupon
          JOIN penduduk AS w ON w.nik = k.nik_otorisasi
          GROUP BY w.nik, w.nama
          HAVING COUNT(DISTINCT e.nik_penebus) = «7»;`,
        mistakes: [["SELECT w.nama, COUNT(*) AS kupon FROM penebusan AS e JOIN pelaku_pasar AS p ON p.nik = e.nik_penebus JOIN kupon_es AS k ON k.kode = e.kode_kupon JOIN penduduk AS w ON w.nik = k.nik_otorisasi GROUP BY w.nik, w.nama HAVING COUNT(DISTINCT e.nik_penebus) >= 4", "Ketua RT yang menyetujui kupon kerja bakti ikut tampil, padahal hanya untuk empat pelaku. Harus ketujuhnya."]],
        h1: "Pakai query langkah sebelumnya, lalu minta penyetujunya terhubung ke semua pelaku.",
        h2: "`HAVING COUNT(DISTINCT e.nik_penebus) = 7`.",
        explain: ["Kata kuncinya `HAVING`: syarat atas hitungan per kelompok, bukan per baris."],
        done: "Tirto Hadinegoro. Pemilik Depot Es Tirto, yang tiap bulan menjual puluhan ton es ke pelabuhan.",
        note: "Penyetuju semua kupon pelaku",
      },
    ],
    culprit: pelaku.nama,
    culpritLabel: "Nama penyetuju kupon",
    wrong: [
      [hasan.nama, "Pak Hasan memang menyetujui kupon, tapi hanya untuk kerja bakti, dan hanya empat dari tujuh pelaku yang kebetulan ikut menebus."],
      [kasir[0]!.nama, "Bu Lilis mencetak banyak kupon, tapi ia kasir. Ia hanya mencetak yang diperintahkan."],
      [kasir[1]!.nama, "Anwar memang paling banyak mencetak kupon, tapi ia hanya mengikuti perintah penyetuju. Ia tidak menentukan siapa penerimanya."],
    ],
    defaultWrong: "Orang ini tidak menyetujui kupon yang ditebus ketujuh pelaku sekaligus.",
    subtitle: "Ia tidak pernah menyentuh siapa pun. Ia hanya membayar dengan es.",
    epilogue: `
      Tirto Hadinegoro sedang menghitung balok es ketika dua petugas masuk ke depotnya. Ia tidak bergerak sedikit pun.

      "Pasar Apung akan menjual ikan langsung dari nelayan, dengan pendingin sendiri," katanya pelan. "Depot saya hidup dari pedagang yang tidak punya pilihan. Kalau pasar itu berhasil, tidak ada yang membeli es dari saya lagi."

      "Jadi Anda membayar orang supaya pasar itu gagal," kata Bu Ratih.

      "Saya tidak memukul siapa pun." Tirto menatap lantai depotnya yang basah. "Saya hanya memberi mereka es."

      Sabtu pagi, 3 April 2027, pukul tujuh, lonceng dermaga berbunyi. Dua puluh empat jukung melaju ke tengah rawa, lengkap dengan pedagang, bunga teratai, dan pembeli. Tidak ada satu pun perahu kosong.

      Bu Ratih berdiri di dermaga dengan secangkir teh. Tegar menyusulnya dengan tablet di tangan.

      "Bu, papan kasusnya kosong," katanya. "Saya sudah lepas semua tali rafia merahnya."

      "Biarkan saja kosong sehari." Bu Ratih menyesap tehnya dan memandang jukung-jukung yang berpapasan di tengah rawa. "Besok pasti ada paku baru."

      Siangnya, telepon pos berdering. Bu Ratih mendengarkan, lalu meletakkan sebuah lencana kecil dan selembar surat tugas di depanmu. "Kamu datang ke sini hampir tiga bulan lalu tanpa bisa menulis satu query pun," katanya. "Unit Rel kekurangan orang. Mereka mau kamu membaca berkasnya dari awal, sejak koper yang hilang di peron tiga bulan Februari lalu. Kasus mereka lebih sulit daripada kasus kita."

      Tegar sudah menyalakan motor. Bu Ratih mengantarmu sampai ke pintu.

      "Namamu sudah tertulis di sini," katanya. "Pulanglah kapan saja."
    `,
  };
}

export const mudahAkhir = (): ChapterDef[] => [bab17(), bab18(), bab19(), bab20(), bab21(), bab22(), bab23(), bab24()];
