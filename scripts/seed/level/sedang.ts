/**
 * Level Sedang: "Jalur Malam Argo Wiralaga" (docs/05-level.md).
 * Benda koleksi Museum Bahari diselundupkan lewat kereta malam. Tiap bab
 * menangkap satu mata rantai; Bab 8 menemukan orang dalam di museum.
 * Bab 9-12 (sedang-lanjutan.ts) mengejar pembelinya; Bab 13-16
 * (sedang-13-16.ts) menjaga pameran kelilingnya; Bab 17-24 (sedang-akhir.ts)
 * adalah kasus kereta wisata Camar Biru.
 */
import { dt, hari, numbered, pad, table, world, type ChapterDef, type LevelDef, type Orang, type Sql } from "./lib";
import { sedang13sampai16 } from "./sedang-13-16";
import { sedangLanjutan } from "./sedang-lanjutan";
import { sedangAkhir } from "./sedang-akhir";

const NIK = "FK penduduk.nik" as const;

// ─────────────────────────── Bab 1 ───────────────────────────
function bab1(): ChapterDef {
  const w = world(80101);
  const pelaku = w.orang("Wirawan Kusnadi", "L", "1983-02-19", "Porter stasiun", "Gerbang Timur");
  const kakek = w.orang("Soetrisno Adiputra", "L", "1951-07-04", "Pensiunan", "Candrawati");
  const cucu = w.orang("Keisha Adiputra", "P", "2004-10-15", "Mahasiswa", "Candrawati");
  const salah = w.orang("Hendra Lesmana", "L", "1990-05-28", "Karyawan swasta", "Niagaraya");
  const lain = w.warga(60);
  const kereta: Sql[][] = [["KA-07", "Argo Wiralaga", "21:40", "Pelabuhan Karang"], ["KA-12", "Senja Pesisir", "17:15", "Tanjung Bidara"], ["KA-03", "Fajar Timur", "05:20", "Gerbang Timur"]];
  const tiket: Sql[][] = [];
  const bagasi: Sql[][] = [];
  const ambil: Sql[][] = [];
  let b = 0;
  const naik = (tgl: string, ka: string, o: Orang, warna: string, berat: number, pengambil: Orang) => {
    b++;
    const kode = `TK-${pad(b, 4)}`;
    tiket.push([kode, o.nik, ka, tgl]);
    bagasi.push([b, kode, warna, berat]);
    ambil.push([b, pengambil.nik, dt(tgl, (ka === "KA-07" ? 1500 : ka === "KA-12" ? 1190 : 480) + w.int(0, 25))]);
  };
  const T = "2027-02-03";
  for (let d = -14; d <= 0; d++) {
    const tgl = hari(T, d);
    for (const ka of ["KA-07", "KA-12", "KA-03"]) {
      for (let k = 0; k < 5; k++) {
        const o = lain[(b * 7 + k) % lain.length]!;
        if (d === 0 && ka === "KA-07") continue;
        naik(tgl, ka, o, w.pick(["hitam", "biru", "merah", "abu-abu"]), w.int(4, 14), o);
      }
    }
    if (d === -12 || d === -8 || d === -4) naik(tgl, "KA-07", lain[20 - d]!, "hitam", 18 - d / 4, pelaku);
  }
  naik(T, "KA-07", lain[1]!, "hitam", 19, pelaku);
  naik(T, "KA-07", kakek, "hitam", 12, cucu);
  naik(T, "KA-07", lain[2]!, "hitam", 9, salah);
  naik(T, "KA-07", salah, "hitam", 10, salah);
  naik(T, "KA-07", lain[5]!, "hitam", 7, lain[5]!);
  naik(T, "KA-07", lain[6]!, "merah", 11, lain[6]!);
  naik(T, "KA-07", lain[8]!, "biru", 6, lain[8]!);
  return {
    slug: "koper-tertukar-di-peron-tiga",
    title: "Koper Tertukar di Peron Tiga",
    tagline: "Empat koper hitam diambil orang yang sama. Tidak satu pun miliknya.",
    synopsis: "Seorang penumpang kereta malam kehilangan koper hitam berisi peti kayu titipan. Data tiket, bagasi, dan pengambilan harus disambungkan untuk membedakan salah ambil dari pencurian.",
    minutes: 20,
    date: "2027-02-04",
    district: "Gerbang Timur",
    briefing: `
      **Stasiun Gerbang Timur, Kamis 4 Februari 2027 — 01.50 WIB**

      Kereta malam *Argo Wiralaga* sudah sejam berhenti, tapi satu penumpangnya belum pulang. Koper hitamnya hilang dari peron tiga.

      "Selamat datang di Unit Rel," kata Bu Meutia Rahman tanpa menoleh dari jendela kantor. "Di sini tidak ada yang tetap di tempatnya lebih dari sepuluh menit. Termasuk barang bukti."

      Bayu, analis unit, menyodorkan kopi. "Isi kopernya peti kayu. Pemiliknya cuma dititipi dan tidak tahu isinya. Itu yang bikin saya penasaran." Ia membuka laptop. "Tiket ada di satu sheet, bagasi di sheet lain, orang yang mengambilnya di sheet ketiga. Kamu sudah kenal **JOIN**, kan?"
    `,
    tables: [
      w.penduduk(),
      table("kereta", "Kereta", "kendaraan", "Kereta yang berhenti di Gerbang Timur.", [["id", "TEXT", "Nomor kereta", "PK"], ["nama", "TEXT", "Nama kereta"], ["berangkat", "TEXT", "Jam berangkat"], ["tujuan", "TEXT", "Stasiun akhir"]], kereta),
      table("tiket", "Tiket", "dokumen", "Tiket penumpang yang membawa bagasi.", [["kode", "TEXT", "Kode tiket", "PK"], ["nik", "TEXT", "NIK penumpang", NIK], ["kereta_id", "TEXT", "Kereta", "FK kereta.id"], ["tanggal", "TEXT", "Tanggal berangkat (YYYY-MM-DD)"]], tiket),
      table("bagasi", "Bagasi", "dokumen", "Koper yang dititipkan di gerbong bagasi.", [["id", "INTEGER", "Nomor bagasi", "PK"], ["kode_tiket", "TEXT", "Tiket pemilik", "FK tiket.kode"], ["warna", "TEXT", "Warna koper"], ["berat_kg", "INTEGER", "Berat"]], bagasi),
      table("pengambilan", "Pengambilan Bagasi", "buku", "Orang yang mengambil koper di peron.", [["bagasi_id", "INTEGER", "Nomor bagasi", "PK"], ["nik_pengambil", "TEXT", "NIK pengambil", NIK], ["waktu", "TEXT", "YYYY-MM-DD HH:MM"]], ambil),
    ],
    steps: [
      {
        id: "koper-hitam", title: "Koper hitam malam itu", concepts: ["join", "where"], tables: ["bagasi", "tiket", "penduduk"], rows: 5, key: "id",
        story: `"Koper hitam ada di mana-mana," kata Bu Meutia. "Daftar dulu semuanya, dari kereta itu, malam itu."`,
        objective: "Tampilkan id bagasi, nama PEMILIK, dan berat_kg untuk koper 'hitam' di kereta 'KA-07' tanggal 2027-02-03.",
        solution: `
          SELECT b.id, w.nama, b.berat_kg
          FROM bagasi AS b
          JOIN tiket AS t ON t.kode = «b.kode_tiket»
          JOIN penduduk AS w ON w.nik = «t.nik»
          WHERE b.warna = 'hitam'
            AND t.kereta_id = 'KA-07'
            AND t.tanggal = '«2027-02-03»';`,
        mistakes: [["SELECT b.id, w.nama, b.berat_kg FROM bagasi AS b JOIN tiket AS t ON t.kode = b.kode_tiket JOIN penduduk AS w ON w.nik = t.nik WHERE b.warna = 'hitam' AND t.tanggal = '2027-02-03'", "Kereta lain di hari yang sama ikut tampil. Saring kereta_id."]],
        h1: "Pemilik koper tidak tercatat di sheet bagasi. Jalurnya lewat tiket.",
        h2: "`bagasi` → `tiket` (kode) → `penduduk` (nik), lalu tiga syarat di `WHERE`.",
        explain: ["Dua `JOIN` berantai: koper ke tiket, tiket ke orang.", "Kolom dari sheet mana pun boleh disaring setelah digabung."],
        done: "Lima koper hitam di kereta yang sama.", note: "Koper hitam KA-07",
      },
      {
        id: "bukan-pemilik", title: "Diambil bukan pemiliknya", concepts: ["join", "where"], tables: ["bagasi", "tiket", "pengambilan"], rows: 3, key: "id",
        story: `Bayu menggulir log peron. "Setiap pengambil memindai KTP. Harusnya sama dengan pemilik tiket. Harusnya."`,
        objective: "Dari koper hitam KA-07 tanggal 2027-02-03, tampilkan id bagasi, berat_kg, dan nik_pengambil yang NIK pengambilnya BERBEDA dari NIK di tiket.",
        solution: `
          SELECT b.id, b.berat_kg, a.nik_pengambil
          FROM bagasi AS b
          JOIN tiket AS t ON t.kode = b.kode_tiket
          JOIN pengambilan AS a ON a.bagasi_id = «b.id»
          WHERE b.warna = 'hitam'
            AND t.kereta_id = 'KA-07'
            AND t.tanggal = '2027-02-03'
            AND a.nik_pengambil «<> t.nik»;`,
        mistakes: [["SELECT b.id, b.berat_kg, a.nik_pengambil FROM bagasi AS b JOIN tiket AS t ON t.kode = b.kode_tiket JOIN pengambilan AS a ON a.bagasi_id = b.id WHERE b.warna = 'hitam' AND t.kereta_id = 'KA-07' AND t.tanggal = '2027-02-03'", "Yang mengambil kopernya sendiri ikut tampil. Bandingkan NIK pengambil dengan NIK tiket."]],
        h1: "Dua kolom dari dua sheet berbeda bisa dibandingkan langsung.",
        h2: "Tambahkan sheet `pengambilan`, lalu syarat `a.nik_pengambil <> t.nik`.",
        explain: ["`<>` berarti tidak sama dengan.", "Yang dibandingkan boleh kolom dengan kolom, bukan hanya kolom dengan nilai."],
        done: "Tiga koper dibawa orang lain. Tapi belum tentu tiga pencuri.", note: "Koper yang diambil orang lain",
      },
      {
        id: "bukan-keluarga", title: "Pemilik dan pengambil", concepts: ["join", "self-join"], tables: ["bagasi", "tiket", "pengambilan", "penduduk"], rows: 3,
        story: `"Bisa saja cucunya yang mengambilkan," kata Bu Meutia. "Tampilkan nama pemilik dan nama pengambil *berdampingan*. Nama keluarga sering cukup bicara."`,
        objective: "Untuk ketiga koper itu, tampilkan dua kolom: nama pemilik dan nama pengambil. (Sheet penduduk dipakai DUA kali dengan alias berbeda.)",
        solution: `
          SELECT pemilik.nama AS pemilik, pengambil.nama AS pengambil
          FROM bagasi AS b
          JOIN tiket AS t ON t.kode = b.kode_tiket
          JOIN pengambilan AS a ON a.bagasi_id = b.id
          JOIN penduduk AS pemilik ON pemilik.nik = «t.nik»
          JOIN penduduk AS pengambil ON pengambil.nik = «a.nik_pengambil»
          WHERE b.warna = 'hitam'
            AND t.kereta_id = 'KA-07'
            AND t.tanggal = '2027-02-03'
            AND a.nik_pengambil <> t.nik;`,
        mistakes: [["SELECT w.nama AS pemilik, w.nama AS pengambil FROM bagasi AS b JOIN tiket AS t ON t.kode = b.kode_tiket JOIN pengambilan AS a ON a.bagasi_id = b.id JOIN penduduk AS w ON w.nik = t.nik WHERE b.warna = 'hitam' AND t.kereta_id = 'KA-07' AND t.tanggal = '2027-02-03' AND a.nik_pengambil <> t.nik", "Kedua kolom berisi nama yang sama. Sambungkan penduduk sekali lagi dengan alias lain."]],
        h1: "Satu sheet boleh disambung dua kali, asal namanya dibedakan.",
        h2: "`JOIN penduduk AS pemilik` lewat NIK tiket, `JOIN penduduk AS pengambil` lewat NIK pengambil.",
        explain: ["Alias membuat satu sheet berperan sebagai dua: daftar pemilik dan daftar pengambil."],
        done: "Keisha mengambilkan koper kakeknya. Hendra punya koper hitam sendiri dan tertukar. Tinggal satu nama lagi.", note: "Pemilik dan pengambil koper",
      },
      {
        id: "berulang", title: "Bukan yang pertama", concepts: ["join", "group-by", "having", "aggregate"], tables: ["pengambilan", "bagasi", "tiket", "penduduk"], rows: 1, key: "nama",
        story: `"Orang salah ambil koper sekali seumur hidup," kata Bu Meutia. "Cari yang salah ambil berkali-kali."`,
        objective: "Dari SELURUH data (semua tanggal, kereta, dan warna), siapa yang mengambil koper milik orang lain LEBIH DARI SEKALI? Tampilkan nama dan jumlahnya.",
        solution: `
          SELECT w.nama, COUNT(*) AS jumlah
          FROM pengambilan AS a
          JOIN bagasi AS b ON b.id = a.bagasi_id
          JOIN tiket AS t ON t.kode = b.kode_tiket
          JOIN penduduk AS w ON w.nik = a.nik_pengambil
          WHERE a.nik_pengambil <> t.nik
          GROUP BY «w.nik, w.nama»
          HAVING «COUNT(*) > 1»;`,
        mistakes: [["SELECT w.nama, COUNT(*) AS jumlah FROM pengambilan AS a JOIN bagasi AS b ON b.id = a.bagasi_id JOIN tiket AS t ON t.kode = b.kode_tiket JOIN penduduk AS w ON w.nik = a.nik_pengambil WHERE a.nik_pengambil <> t.nik GROUP BY w.nik, w.nama", "Yang salah ambil sekali ikut tampil. Saring kelompoknya dengan HAVING."], ["SELECT w.nama, COUNT(*) AS jumlah FROM pengambilan AS a JOIN penduduk AS w ON w.nik = a.nik_pengambil GROUP BY w.nik, w.nama HAVING COUNT(*) > 1", "Penumpang yang rajin bepergian ikut terhitung. Hitung hanya koper milik orang lain."]],
        h1: "Kelompokkan per pengambil, lalu saring kelompoknya, bukan barisnya.",
        h2: "`WHERE` untuk koper milik orang lain, `GROUP BY` pengambil, `HAVING COUNT(*) > 1`.",
        explain: ["`WHERE` menyaring baris sebelum dikelompokkan.", "`HAVING` menyaring kelompok setelah dihitung."],
        done: "Empat koper dalam dua minggu, semuanya hitam, semuanya berat, semuanya dari kereta malam.", note: "Pengambil koper berulang",
      },
    ],
    culprit: pelaku.nama,
    wrong: [[cucu.nama, "Keisha mengambilkan koper kakeknya sendiri. Nama keluarganya sama."], [salah.nama, "Hendra punya koper hitam sendiri di kereta yang sama. Ia tertukar sekali, dan sudah mengembalikannya."], [kakek.nama, "Pak Soetrisno pemilik kopernya."]],
    defaultWrong: "Orang ini tidak berulang kali mengambil koper milik orang lain.",
    subtitle: "Seragam porter membuatnya tak terlihat. NIK-nya tidak.",
    epilogue: `
      Wirawan Kusnadi sudah dua belas tahun menjadi porter. Tidak ada yang curiga ketika seorang porter membawa koper.

      Di lokernya ada peti kayu dari koper itu. Bayu membukanya dengan obeng: di dalam jerami tergeletak sebuah kompas kuningan tua. Di baliknya terukir nomor kecil, *MBW-1931-007*.

      "Museum Bahari Wiralaga," gumam Bu Meutia. "Aneh. Museum tidak pernah melaporkan kehilangan."

      Wirawan hanya tahu satu hal: setiap beberapa hari ia menerima pesan berisi nomor koper. "Penumpangnya tidak tahu apa-apa. Saya juga tidak. Saya cuma memindahkan."
    `,
  };
}

// ─────────────────────────── Bab 2 ───────────────────────────
function bab2(): ChapterDef {
  const w = world(80202);
  const pelaku = w.orang("Desmira Lubis", "P", "1988-11-06", "Petugas loket", "Gerbang Timur");
  const roni = w.orang("Roni Setiadi", "L", "1979-03-22", "Petugas loket", "Tirtamaya");
  const lia = w.orang("Amalia Fauziah", "P", "1996-08-14", "Petugas loket", "Banyu Asri");
  const yos = w.orang("Yosafat Tirta", "L", "1991-12-01", "Petugas loket", "Niagaraya");
  const lain = w.warga(80);
  const petugas = [pelaku, roni, lia, yos];
  const tiket: Sql[][] = [];
  const scan: Sql[][] = [];
  let n = 0;
  const jual = (tgl: string, nik: string, loket: number, dipakai: boolean) => {
    n++;
    const kode = `AW-${pad(n, 4)}`;
    tiket.push([kode, tgl, nik, loket, 185000]);
    if (dipakai) scan.push([kode, dt(tgl, 1260 + w.int(0, 35))]);
  };
  const hantu = (k: number) => `99710000000${pad(k, 5)}`;
  const S = "2027-01-28";
  let h = 0;
  for (let d = 0; d < 14; d++) {
    const tgl = hari(S, d);
    for (let k = 0; k < 12; k++) jual(tgl, lain[(d * 12 + k * 5) % lain.length]!.nik, 1 + (k % 4), !(d === 13 && (k === 3 || k === 6)) && w.rand() > 0.04);
    if (d % 2 === 1) jual(tgl, hantu(++h), 1, false); // 7 tanggal
    if (d === 5) for (let k = 0; k < 8; k++) jual(tgl, hantu(++h), 2, true); // sistem KTP mati sehari, penumpangnya ada
    if (d === 3 || d === 9) jual(tgl, hantu(++h), 3, true);
  }
  const belumScan13 = tiket.filter((t) => t[1] === "2027-02-10" && !scan.some((s) => s[0] === t[0])).length;
  return {
    slug: "penumpang-hantu",
    title: "Penumpang Hantu",
    tagline: "Kursinya terjual, tapi tidak ada yang duduk di sana.",
    synopsis: "Kursi di gerbong belakang kereta malam selalu kosong padahal tiketnya terjual. NIK penumpangnya tidak pernah lahir. LEFT JOIN menemukan yang tidak ada.",
    minutes: 20,
    date: "2027-02-11",
    district: "Gerbang Timur",
    briefing: `
      **Stasiun Gerbang Timur, Kamis 11 Februari 2027 — 08.10 WIB**

      "Kondektur *Argo Wiralaga* mengeluh," kata Bu Meutia. "Setiap beberapa malam ada kursi di gerbong enam yang terjual tapi kosong. Padahal kereta penuh dan orang berdiri."

      Bayu mengangkat bahu. "Orang ketinggalan kereta?"

      "Sekali, mungkin. Tidak setiap dua malam." Bu Meutia menyerahkan catatan penjualan loket dan pemindaian gerbang. "Kali ini kita tidak mencari sesuatu yang tercatat. Kita mencari yang *tidak* tercatat."

      "**LEFT JOIN**," kata Bayu. "Baris yang tidak punya pasangan tetap muncul, dengan kolom kosong. Justru yang kosong itu yang kita mau."
    `,
    tables: [
      w.penduduk(),
      table("petugas_loket", "Petugas Loket", "orang", "Petugas penjual tiket.", [["loket", "INTEGER", "Nomor loket", "PK"], ["nik", "TEXT", "NIK", NIK], ["nama", "TEXT", "Nama petugas"]], petugas.map((o, i) => [i + 1, o.nik, o.nama])),
      table("tiket", "Tiket Argo Wiralaga", "dokumen", "Tiket kereta malam yang terjual di loket.", [["kode", "TEXT", "Kode tiket", "PK"], ["tanggal", "TEXT", "Tanggal berangkat"], ["nik_penumpang", "TEXT", "NIK yang diketik petugas"], ["loket", "INTEGER", "Loket penjual", "FK petugas_loket.loket"], ["harga", "INTEGER", "Rupiah"]], tiket),
      table("scan_gerbang", "Pemindaian Gerbang", "kamera", "Tiket yang dipindai saat penumpang masuk peron.", [["kode_tiket", "TEXT", "Kode tiket", "PK"], ["waktu", "TEXT", "YYYY-MM-DD HH:MM"]], scan),
    ],
    steps: [
      {
        id: "tidak-dipindai", title: "Tidak pernah masuk peron", concepts: ["left-join", "null"], tables: ["tiket", "scan_gerbang"], rows: belumScan13, key: "kode",
        story: `"Mulai dari semalam," kata Bu Meutia. "Tiket mana yang tidak pernah dipindai di gerbang?"`,
        objective: "Tampilkan kode dan nik_penumpang dari tiket tanggal 2027-02-10 yang TIDAK punya catatan di scan_gerbang.",
        solution: `
          SELECT t.kode, t.nik_penumpang
          FROM tiket AS t
          LEFT JOIN scan_gerbang AS s ON s.kode_tiket = t.kode
          WHERE t.tanggal = '«2027-02-10»'
            AND s.kode_tiket «IS NULL»;`,
        pass: ["SELECT kode, nik_penumpang FROM tiket WHERE tanggal = '2027-02-10' AND kode NOT IN (SELECT kode_tiket FROM scan_gerbang)"],
        mistakes: [["SELECT t.kode, t.nik_penumpang FROM tiket AS t JOIN scan_gerbang AS s ON s.kode_tiket = t.kode WHERE t.tanggal = '2027-02-10'", "JOIN biasa hanya menampilkan yang SUDAH dipindai. Kamu butuh kebalikannya."], ["SELECT t.kode, t.nik_penumpang FROM tiket AS t LEFT JOIN scan_gerbang AS s ON s.kode_tiket = t.kode WHERE t.tanggal = '2027-02-10'", "Semua tiket masih tampil. Ambil hanya yang pasangannya kosong."]],
        h1: "Cari baris di sheet kiri yang tidak punya pasangan di sheet kanan.",
        h2: "`tiket LEFT JOIN scan_gerbang`, lalu `WHERE ... IS NULL`.",
        explain: ["`LEFT JOIN` mempertahankan semua tiket, walau tidak ada pemindaiannya.", "Tiket tanpa pasangan punya `s.kode_tiket` bernilai NULL."],
        done: "Beberapa tiket tidak dipakai. Dua di antaranya penumpang biasa yang mungkin terlambat. Satu NIK terlihat ganjil.", note: "Tiket yang tidak dipindai",
      },
      {
        id: "nik-tak-dikenal", title: "NIK yang tidak pernah lahir", concepts: ["left-join", "null"], tables: ["tiket", "penduduk"], rows: h, key: "kode",
        story: `Bayu menunjuk deretan angka nol. "NIK macam apa itu? Cocokkan semua tiket dua minggu ini dengan data penduduk."`,
        objective: "Dari SEMUA tiket, tampilkan kode, tanggal, dan loket yang nik_penumpang-nya TIDAK ada di penduduk.",
        solution: `
          SELECT t.kode, t.tanggal, t.loket
          FROM tiket AS t
          LEFT JOIN penduduk AS w ON w.nik = «t.nik_penumpang»
          WHERE «w.nik» IS NULL;`,
        mistakes: [["SELECT t.kode, t.tanggal, t.loket FROM tiket AS t LEFT JOIN scan_gerbang AS s ON s.kode_tiket = t.kode WHERE s.kode_tiket IS NULL", "Itu tiket yang tidak dipindai. Kali ini cocokkan dengan sheet penduduk."]],
        h1: "Pola yang sama dengan langkah 1, sheet pasangannya berbeda.",
        h2: "`tiket LEFT JOIN penduduk` lewat NIK.",
        explain: ["`w.nik IS NULL` berarti tidak ada penduduk dengan NIK itu."],
        done: `${h} tiket atas nama orang yang tidak ada, dari tiga loket berbeda.`, note: "Tiket dengan NIK palsu",
      },
      {
        id: "per-loket", title: "Loket mana?", concepts: ["left-join", "group-by", "aggregate", "order-by"], tables: ["tiket", "penduduk"], rows: 3, ordered: true,
        story: `"Hitung per loket," kata Bu Meutia. "Tapi jangan langsung menuduh yang paling banyak."`,
        objective: "Untuk tiket ber-NIK palsu, hitung per loket: jumlah tiketnya, dan berapa TANGGAL BERBEDA. Kolom: loket, jumlah tiket, jumlah tanggal. Urut dari jumlah TANGGAL terbanyak.",
        solution: `
          SELECT t.loket, COUNT(*) AS tiket, COUNT(«DISTINCT t.tanggal») AS hari
          FROM tiket AS t
          LEFT JOIN penduduk AS w ON w.nik = t.nik_penumpang
          WHERE w.nik IS NULL
          GROUP BY «t.loket»
          ORDER BY «hari DESC»;`,
        mistakes: [["SELECT t.loket, COUNT(*) AS tiket, COUNT(t.tanggal) AS hari FROM tiket AS t LEFT JOIN penduduk AS w ON w.nik = t.nik_penumpang WHERE w.nik IS NULL GROUP BY t.loket ORDER BY hari DESC", "Tanggal yang sama terhitung berkali-kali. Pakai COUNT(DISTINCT ...)."], ["SELECT t.loket, COUNT(*) AS tiket, COUNT(DISTINCT t.tanggal) AS hari FROM tiket AS t LEFT JOIN penduduk AS w ON w.nik = t.nik_penumpang WHERE w.nik IS NULL GROUP BY t.loket ORDER BY tiket DESC", "Angkanya benar, tapi urutkan menurut jumlah tanggal, bukan jumlah tiket."]],
        h1: "Dua hitungan dalam satu kelompok: semua baris, dan tanggal yang berbeda.",
        h2: "`GROUP BY loket`, `COUNT(*)`, dan `COUNT(DISTINCT tanggal)`.",
        explain: ["Kejadian sekali yang ramai berbeda dari kebiasaan yang berulang."],
        done: "Loket 2 punya tiket terbanyak, tapi semuanya di satu hari. Loket 1 melakukannya di tujuh hari berbeda.", note: "Tiket palsu per loket",
      },
      {
        id: "kursi-kosong", title: "Hantu yang benar-benar kosong", concepts: ["left-join", "null", "join", "distinct"], tables: ["tiket", "penduduk", "scan_gerbang", "petugas_loket"], rows: 1, key: "nama",
        story: `"Tanggal 2 Februari sistem KTP mati seharian," Bayu mengingat. "Roni di loket 2 mengetik NIK asal-asalan, tapi penumpangnya *nyata* dan naik kereta. Hantu yang kita cari tidak pernah masuk peron."`,
        objective: "Siapa petugas yang menjual tiket ber-NIK palsu DAN tiketnya tidak pernah dipindai di gerbang? Tampilkan nama petugas, tanpa pengulangan.",
        solution: `
          SELECT DISTINCT p.nama
          FROM tiket AS t
          LEFT JOIN penduduk AS w ON w.nik = t.nik_penumpang
          LEFT JOIN scan_gerbang AS s ON s.kode_tiket = «t.kode»
          JOIN petugas_loket AS p ON p.loket = «t.loket»
          WHERE w.nik «IS NULL»
            AND s.kode_tiket «IS NULL»;`,
        mistakes: [["SELECT DISTINCT p.nama FROM tiket AS t LEFT JOIN penduduk AS w ON w.nik = t.nik_penumpang JOIN petugas_loket AS p ON p.loket = t.loket WHERE w.nik IS NULL", "Penumpang nyata yang NIK-nya salah ketik ikut terhitung. Tambahkan syarat tidak dipindai."], ["SELECT DISTINCT p.nama FROM tiket AS t LEFT JOIN scan_gerbang AS s ON s.kode_tiket = t.kode JOIN petugas_loket AS p ON p.loket = t.loket WHERE s.kode_tiket IS NULL", "Penumpang sungguhan yang ketinggalan kereta ikut terhitung. Tambahkan syarat NIK palsu."]],
        h1: "Dua ketiadaan sekaligus: tidak ada orangnya, tidak ada pemindaiannya.",
        h2: "Dua `LEFT JOIN` dengan dua `IS NULL`, lalu `JOIN petugas_loket` untuk namanya.",
        explain: ["Setiap `LEFT JOIN` membawa kolom kosongnya sendiri."],
        done: "Satu petugas, tujuh malam, tujuh kursi kosong.", note: "Petugas penjual tiket hantu",
      },
    ],
    culprit: pelaku.nama,
    wrong: [[roni.nama, "Roni mengetik NIK asal karena sistem KTP mati seharian. Kedelapan penumpangnya naik kereta dan tiketnya dipindai."], [lia.nama, "Amalia dua kali salah ketik NIK, tapi kedua penumpangnya benar-benar naik."], [yos.nama, "Yosafat tidak pernah menjual tiket dengan NIK palsu."]],
    defaultWrong: "Orang ini tidak menjual tiket yang NIK-nya palsu dan tidak pernah dipindai.",
    subtitle: "Ia menjual tujuh kursi kepada orang yang tidak pernah ada.",
    epilogue: `
      "Kursinya memang harus kosong," kata Desmira Lubis di ruang loket yang sudah ditutup. "Gerbong enam, kursi paling belakang. Supaya tidak ada yang duduk di atas lantai yang bisa dibuka."

      Bayu dan dua teknisi naik ke gerbong enam sore itu. Di bawah kursi 18A ada papan lantai dengan engsel baru. Ruang di bawahnya cukup untuk satu peti.

      Peti itu kosong. Hanya tersisa jerami dan secarik label: *MBW*.

      "Koper dibawa porter, peti disimpan di lantai gerbong," kata Bu Meutia. "Ini bukan pencuri. Ini perusahaan ekspedisi."
    `,
  };
}

// ─────────────────────────── Bab 3 ───────────────────────────
function bab3(): ChapterDef {
  const w = world(80303);
  const pelaku = w.orang("Rosyid Baskara", "L", "1981-09-09", "Kepala regu muat", "Pelabuhan Lama");
  const regu = [pelaku, w.orang("Yakub Mandacan", "L", "1987-01-17", "Petugas muat", "Pelabuhan Lama"), w.orang("Sutopo Hadi", "L", "1974-06-23", "Petugas muat", "Gerbang Timur"), w.orang("Marlina Tobing", "P", "1993-04-02", "Petugas muat", "Tirtamaya")];
  const pengirim: Sql[][] = [[1, "Koperasi Kopi Candra"], [2, "UD Mina Segar"], [3, "Percetakan Aksara"], [4, "CV Karya Rotan"], [5, "Toko Kain Sekar"]];
  w.warga(12);
  const S = "2027-02-05";
  const manifes: Sql[][] = [];
  const timbang: Sql[][] = [];
  const tugas: Sql[][] = [];
  // Gerbong yang kelebihan > 200 kg: 5 pasangan tanggal-gerbong, semuanya dimuat Rosyid.
  const berat = new Map([["2027-02-06 G2", 260], ["2027-02-09 G3", 310], ["2027-02-11 G2", 245], ["2027-02-14 G1", 288], ["2027-02-17 G3", 335]]);
  for (let d = 0; d < 13; d++) {
    const tgl = hari(S, d);
    for (const [gi, g] of ["G1", "G2", "G3"].entries()) {
      let total = 0;
      for (let k = 0; k < w.int(3, 5); k++) {
        const kg = w.int(12, 60) * 10;
        total += kg;
        manifes.push([tgl, g, w.int(1, 5), kg]);
      }
      const lebih = berat.get(`${tgl} ${g}`);
      timbang.push([tgl, g, total + (lebih ?? w.int(-30, 45))]);
      tugas.push([tgl, g, lebih ? pelaku.nik : regu[(d + gi * 2) % 4]!.nik]);
    }
  }
  return {
    slug: "gerbong-kelebihan-berat",
    title: "Gerbong Kelebihan Berat",
    tagline: "Timbangan mencatat apa yang tidak ditulis di manifes.",
    synopsis: "Lima gerbong barang lebih berat ratusan kilo daripada daftar isinya. Jumlahkan manifes, bandingkan dengan timbangan, lalu cari siapa yang memuatnya.",
    minutes: 22,
    date: "2027-02-18",
    district: "Pelabuhan Lama",
    briefing: `
      **Depo Barang Pelabuhan Lama, Kamis 18 Februari 2027 — 09.00 WIB**

      Depo barang berbau kopi, ikan, dan oli. Di ujung rel ada timbangan gerbong tua yang masih setia mencetak angka setiap malam.

      "Tidak ada yang pernah membaca kertas ini," kata Bayu sambil mengangkat gulungan cetakannya. "Saya ketik semuanya semalam. Tolong hargai."

      Bu Meutia menatap deretan gerbong. "Setiap kiriman tercatat di manifes. Kalau isinya jujur, jumlah manifes kira-kira sama dengan timbangan. Beda tiga puluh, empat puluh kilo itu tali dan palet." Ia mengetuk gulungan kertas itu. "Beda tiga ratus kilo itu cerita lain."
    `,
    tables: [
      w.penduduk(),
      table("pengirim", "Pengirim", "orang", "Usaha yang rutin mengirim barang.", [["id", "INTEGER", "Nomor pengirim", "PK"], ["nama", "TEXT", "Nama usaha"]], pengirim),
      table("manifes", "Manifes", "dokumen", "Barang yang tercatat dimuat ke tiap gerbong.", [["id", "INTEGER", "Nomor baris", "PK"], ["tanggal", "TEXT", "YYYY-MM-DD"], ["gerbong", "TEXT", "'G1', 'G2', atau 'G3'"], ["pengirim_id", "INTEGER", "Pengirim", "FK pengirim.id"], ["berat_kg", "INTEGER", "Berat menurut pengirim"]], numbered(manifes)),
      table("timbangan", "Timbangan Gerbong", "dokumen", "Berat muatan tiap gerbong menurut timbangan depo.", [["id", "INTEGER", "Nomor cetakan", "PK"], ["tanggal", "TEXT", "YYYY-MM-DD"], ["gerbong", "TEXT", "Gerbong"], ["berat_kg", "INTEGER", "Berat muatan sebenarnya"]], numbered(timbang)),
      table("tugas_muat", "Tugas Muat", "orang", "Petugas yang memuat tiap gerbong.", [["id", "INTEGER", "Nomor tugas", "PK"], ["tanggal", "TEXT", "YYYY-MM-DD"], ["gerbong", "TEXT", "Gerbong"], ["nik", "TEXT", "NIK petugas", NIK]], numbered(tugas)),
    ],
    steps: [
      {
        id: "total-manifes", title: "Jumlahkan manifes", concepts: ["group-by", "aggregate", "where"], tables: ["manifes"], rows: 3,
        story: `"Latihan dulu dengan semalam," kata Bayu. "Tiga gerbong, beberapa kiriman per gerbong."`,
        objective: "Untuk tanggal 2027-02-17, tampilkan tiap gerbong dan TOTAL berat_kg menurut manifes.",
        solution: `
          SELECT gerbong, «SUM(berat_kg)» AS total
          FROM manifes
          WHERE tanggal = '2027-02-17'
          GROUP BY «gerbong»;`,
        mistakes: [["SELECT gerbong, COUNT(*) AS total FROM manifes WHERE tanggal = '2027-02-17' GROUP BY gerbong", "Itu jumlah kirimannya. Yang diminta jumlah BERATNYA, pakai SUM."], ["SELECT gerbong, SUM(berat_kg) AS total FROM manifes GROUP BY gerbong", "Semua tanggal ikut dijumlahkan. Saring satu tanggal."]],
        h1: "Satu baris per gerbong, berisi jumlah berat kirimannya.",
        h2: "`GROUP BY gerbong` dengan `SUM(berat_kg)`.",
        explain: ["`SUM` menjumlahkan nilai, `COUNT` menghitung baris."],
        done: "Tiga angka. Sekarang bandingkan dengan timbangan.", note: "Total manifes 17 Februari",
      },
      {
        id: "selisih", title: "Selisih yang janggal", concepts: ["join", "group-by", "having", "aggregate"], tables: ["manifes", "timbangan"], rows: 5,
        story: `"Sekarang semua malam," kata Bu Meutia. "Abaikan selisih kecil."`,
        objective: "Tampilkan tanggal, gerbong, dan selisih (timbangan dikurangi total manifes) untuk gerbong yang selisihnya LEBIH DARI 200 kg.",
        solution: `
          SELECT t.tanggal, t.gerbong, t.berat_kg - «SUM(m.berat_kg)» AS selisih
          FROM timbangan AS t
          JOIN manifes AS m
            ON m.tanggal = t.tanggal
           AND m.gerbong = «t.gerbong»
          GROUP BY t.tanggal, t.gerbong, t.berat_kg
          HAVING «t.berat_kg - SUM(m.berat_kg) > 200»;`,
        mistakes: [["SELECT t.tanggal, t.gerbong, t.berat_kg - SUM(m.berat_kg) AS selisih FROM timbangan AS t JOIN manifes AS m ON m.tanggal = t.tanggal AND m.gerbong = t.gerbong GROUP BY t.tanggal, t.gerbong, t.berat_kg", "Selisih kecil karena tali dan palet ikut tampil. Saring dengan HAVING."], ["SELECT t.tanggal, t.gerbong, t.berat_kg - SUM(m.berat_kg) AS selisih FROM timbangan AS t JOIN manifes AS m ON m.tanggal = t.tanggal GROUP BY t.tanggal, t.gerbong, t.berat_kg", "Manifes ketiga gerbong tercampur. Sambungkan lewat tanggal DAN gerbong."]],
        h1: "Satu gerbong dikenali dari dua kolom: tanggal dan gerbongnya.",
        h2: "`JOIN ... ON` dengan dua syarat, `GROUP BY` tanggal dan gerbong, lalu `HAVING`.",
        explain: ["Syarat `ON` boleh lebih dari satu, digabung `AND`.", "`HAVING` dipakai karena syaratnya memuat `SUM`."],
        done: "Lima gerbong, masing-masing kelebihan 245 sampai 335 kilo.", note: "Gerbong dengan selisih besar",
      },
      {
        id: "selalu-ada", title: "Siapa yang memuat", concepts: ["subquery", "join", "group-by", "aggregate"], tables: ["manifes", "timbangan", "tugas_muat", "penduduk"], rows: 1, key: "nama",
        story: `"Lima gerbong itu tidak memuat dirinya sendiri," kata Bu Meutia. "Jadikan hasil tadi sebagai daftar, lalu sambungkan dengan tugas muat."`,
        objective: "Siapa yang memuat gerbong-gerbong dengan selisih lebih dari 200 kg itu? Tampilkan nama dan berapa gerbong yang ia muat. (Taruh query langkah 2 di dalam kurung setelah FROM.)",
        solution: `
          SELECT w.nama, COUNT(*) AS gerbong_janggal
          FROM (
            SELECT t.tanggal, t.gerbong
            FROM timbangan AS t
            JOIN manifes AS m ON m.tanggal = t.tanggal AND m.gerbong = t.gerbong
            GROUP BY t.tanggal, t.gerbong, t.berat_kg
            HAVING t.berat_kg - SUM(m.berat_kg) > 200
          ) AS janggal
          JOIN tugas_muat AS g
            ON g.tanggal = «janggal.tanggal»
           AND g.gerbong = «janggal.gerbong»
          JOIN penduduk AS w ON w.nik = «g.nik»
          GROUP BY w.nik, w.nama;`,
        mistakes: [["SELECT w.nama, COUNT(*) AS gerbong_janggal FROM tugas_muat AS g JOIN penduduk AS w ON w.nik = g.nik GROUP BY w.nik, w.nama", "Itu seluruh tugas muat. Batasi ke lima gerbong yang janggal."]],
        h1: "Hasil sebuah query bisa diperlakukan seperti sheet biasa.",
        h2: "`FROM ( query langkah 2 ) AS janggal`, lalu sambungkan dengan `tugas_muat` dan `penduduk`.",
        explain: ["Subquery di `FROM` wajib diberi alias.", "Sambungkan lagi lewat dua kolom: tanggal dan gerbong."],
        done: "Lima dari lima. Orang yang sama.", note: "Pemuat gerbong janggal",
      },
    ],
    culprit: pelaku.nama,
    wrong: [[regu[1]!.nama, "Yakub sering bertugas, tapi tidak satu pun gerbongnya kelebihan berat."], [regu[2]!.nama, "Gerbong yang dimuat Sutopo selisihnya wajar, hanya tali dan palet."], [regu[3]!.nama, "Gerbong yang dimuat Marlina sesuai dengan manifesnya."]],
    defaultWrong: "Orang ini tidak memuat satu pun gerbong yang kelebihan berat.",
    subtitle: "Manifes bisa dikarang. Gravitasi tidak.",
    epilogue: `
      Rosyid Baskara tidak lari. Ia duduk di atas tumpukan karung kopi dan menunggu.

      "Tiga ratus kilo itu meriam," katanya. "Meriam kapal, kecil, dari perunggu. Dibungkus tikar rotan. Saya kira itu rongsokan sampai saya melihat ukirannya." Bayarannya selalu tunai, di dalam kantong kopi.

      Bayu membuka katalog daring Museum Bahari. Meriam perunggu itu ada di sana, lengkap dengan foto dan nomor ruangnya. *Dipamerkan setiap hari.*

      "Kalau meriamnya ada di gerbong," katanya pelan, "yang di museum itu apa?"

      Bu Meutia sudah mengambil jaketnya. "Pertanyaan bagus. Tapi sebelum ke museum, ada satu masinis yang akan dipecat besok pagi, dan saya tidak yakin ia bersalah."
    `,
  };
}

// ─────────────────────────── Bab 4 ───────────────────────────
function bab4(): ChapterDef {
  const w = world(80404);
  const pelaku = w.orang("Taufan Herlambang", "L", "1985-05-13", "Operator sinyal", "Sendang Mulyo");
  const masinis = w.orang("Gunawan Sasongko", "L", "1969-10-31", "Masinis", "Gerbang Timur");
  const op = [pelaku, w.orang("Retno Palupi", "P", "1990-02-08", "Operator sinyal", "Tirtamaya"), w.orang("Obet Kambuaya", "L", "1994-07-19", "Operator sinyal", "Banyu Asri")];
  const masinis2 = w.orang("Lucia Hartanti", "P", "1986-12-12", "Masinis", "Candrawati");
  w.warga(14);
  const stasiun: [string, number][] = [["Gerbang Timur", 1300], ["Sendang Mulyo", 1322], ["Halte Karang Sari", 1345], ["Kali Jernih", 1368], ["Pelabuhan Karang", 1400]];
  const S = "2027-02-08";
  const perjalanan: Sql[][] = [];
  const singgah: Sql[][] = [];
  const sinyal: Sql[][] = [];
  const tahan = new Set([1, 4, 6, 9, 11]);
  for (let d = 0; d < 13; d++) {
    const tgl = hari(S, d);
    perjalanan.push([101 + d, tgl, d % 3 === 2 ? masinis2.nik : masinis.nik]);
    let telat = 0;
    stasiun.forEach(([nama, m], i) => {
      const tiba = m + telat;
      const henti = nama === "Halte Karang Sari" ? (tahan.has(d) ? w.int(14, 19) : 2) : d === 7 && nama === "Kali Jernih" ? 12 : w.int(2, 4);
      const berangkat = tiba + henti;
      if (henti > 4) {
        const o = nama === "Halte Karang Sari" ? pelaku : op[1]!;
        sinyal.push([dt(tgl, tiba + 1), nama, "merah", o.nik], [dt(tgl, berangkat - 1), nama, "hijau", o.nik]);
        telat += henti - 3;
      }
      singgah.push([101 + d, nama, dt(tgl, m), dt(tgl, tiba), i === stasiun.length - 1 ? null : dt(tgl, berangkat)]);
    });
    for (let k = 0; k < 5; k++) {
      const [nama] = w.pick(stasiun);
      const m = w.int(300, 1200);
      const o = w.pick(op);
      sinyal.push([dt(tgl, m), nama, "merah", o.nik], [dt(tgl, m + 3), nama, "hijau", o.nik]);
    }
  }
  return {
    slug: "masinis-yang-dituduh",
    title: "Masinis yang Dituduh",
    tagline: "Kereta terlambat lima kali, selalu di halte yang sama.",
    synopsis: "Seorang masinis akan dipecat karena keretanya sering terlambat. Selisih waktu di setiap stasiun menunjukkan bahwa keretanya ditahan, bukan lambat.",
    minutes: 22,
    date: "2027-02-21",
    district: "Sendang Mulyo",
    briefing: `
      **Kantor Unit Rel, Minggu 21 Februari 2027 — 19.30 WIB**

      Pak Gunawan Sasongko duduk tegak dengan topi masinis di pangkuannya. Tiga puluh tahun mengemudikan kereta, dan besok pagi ia akan dipecat karena *Argo Wiralaga* terlambat berkali-kali.

      "Saya tidak pernah lambat," katanya. "Saya *disuruh berhenti*."

      Bu Meutia menyodorkan data singgah kepadamu. "Waktu di sini berupa teks. Untuk menghitung selisihnya, ubah dulu menjadi angka."

      "Pakai \`unixepoch(...)\`," kata Bayu. "Hasilnya detik. Kurangkan, bagi 60, jadi menit."
    `,
    tables: [
      w.penduduk(),
      table("perjalanan", "Perjalanan", "kendaraan", "Perjalanan Argo Wiralaga dan masinisnya.", [["id", "INTEGER", "Nomor perjalanan", "PK"], ["tanggal", "TEXT", "YYYY-MM-DD"], ["nik_masinis", "TEXT", "NIK masinis", NIK]], perjalanan),
      table("singgah", "Singgah", "peta", "Kedatangan dan keberangkatan di tiap stasiun.", [["id", "INTEGER", "Nomor catatan", "PK"], ["perjalanan_id", "INTEGER", "Perjalanan", "FK perjalanan.id"], ["stasiun", "TEXT", "Nama stasiun"], ["jadwal_tiba", "TEXT", "Jadwal tiba (YYYY-MM-DD HH:MM)"], ["tiba", "TEXT", "Tiba sebenarnya"], ["berangkat", "TEXT", "Berangkat. NULL di stasiun akhir."]], singgah.map((r, i) => [i + 1, ...r])),
      table("sinyal", "Log Sinyal", "dokumen", "Perubahan lampu sinyal oleh operator.", [["id", "INTEGER", "Nomor log", "PK"], ["waktu", "TEXT", "YYYY-MM-DD HH:MM"], ["stasiun", "TEXT", "Lokasi sinyal"], ["lampu", "TEXT", "'merah' atau 'hijau'"], ["nik_operator", "TEXT", "NIK operator", NIK]], numbered(sinyal)),
    ],
    steps: [
      {
        id: "menit-terlambat", title: "Berapa menit terlambat", concepts: ["date-time", "where"], tables: ["singgah"], rows: 5,
        story: `"Ambil satu malam saja dulu," kata Bu Meutia. "Perjalanan 105, salah satu yang dipakai untuk menuduhnya."`,
        objective: "Untuk perjalanan_id 105, tampilkan stasiun dan keterlambatan tibanya dalam MENIT (tiba dikurangi jadwal_tiba).",
        solution: `
          SELECT stasiun,
                 (unixepoch(«tiba») - unixepoch(«jadwal_tiba»)) / «60» AS menit_terlambat
          FROM singgah
          WHERE perjalanan_id = 105;`,
        pass: ["SELECT stasiun, ROUND((julianday(tiba) - julianday(jadwal_tiba)) * 1440) AS menit FROM singgah WHERE perjalanan_id = 105"],
        mistakes: [["SELECT stasiun, unixepoch(tiba) - unixepoch(jadwal_tiba) AS menit_terlambat FROM singgah WHERE perjalanan_id = 105", "Itu masih dalam detik. Bagi dengan 60."]],
        h1: "Ubah kedua waktu menjadi angka, lalu kurangkan.",
        h2: "`unixepoch(tiba) - unixepoch(jadwal_tiba)` menghasilkan detik. Bagi 60.",
        explain: ["`unixepoch(teks)` mengubah waktu menjadi jumlah detik.", "Selisih detik dibagi 60 menjadi menit."],
        done: "Tepat waktu sampai Halte Karang Sari, lalu terlambat setelahnya. Sesuatu terjadi DI halte itu.", note: "Keterlambatan perjalanan 105",
      },
      {
        id: "berhenti-lama", title: "Berhenti terlalu lama", concepts: ["date-time", "where"], tables: ["singgah"], rows: 6, key: "perjalanan_id",
        story: `"Kereta malam berhenti dua sampai empat menit," kata Pak Gunawan. "Lebih dari itu berarti lampunya merah."`,
        objective: "Dari semua perjalanan, tampilkan perjalanan_id, stasiun, dan lama berhenti (menit, berangkat dikurangi tiba) yang LEBIH DARI 10 menit.",
        solution: `
          SELECT perjalanan_id, stasiun,
                 (unixepoch(berangkat) - unixepoch(tiba)) / 60 AS menit
          FROM singgah
          WHERE «(unixepoch(berangkat) - unixepoch(tiba)) / 60» > «10»;`,
        mistakes: [["SELECT perjalanan_id, stasiun, (unixepoch(tiba) - unixepoch(jadwal_tiba)) / 60 AS menit FROM singgah WHERE (unixepoch(tiba) - unixepoch(jadwal_tiba)) / 60 > 10", "Itu keterlambatan TIBA. Hitung lama BERHENTI: berangkat dikurangi tiba."]],
        h1: "Rumus yang sama, dua kolom yang berbeda. Rumusnya juga dipakai di WHERE.",
        h2: "Kolom `berangkat` dan `tiba`; tulis ulang perhitungannya di `WHERE`.",
        explain: ["Perhitungan boleh ditulis di `SELECT` maupun `WHERE`."],
        done: "Enam kali. Lima di Halte Karang Sari, satu di Kali Jernih.", note: "Kereta berhenti lebih dari 10 menit",
      },
      {
        id: "rata-rata", title: "Bukan masinisnya", concepts: ["join", "group-by", "aggregate", "date-time"], tables: ["singgah", "perjalanan", "penduduk"], rows: 2,
        story: `"Kalau masinisnya yang lambat, masinis lain akan lebih cepat," kata Bu Meutia. "Hitung untuk keduanya."`,
        objective: "Untuk Halte Karang Sari saja, tampilkan nama tiap masinis dan BERAPA KALI keretanya berhenti lebih dari 10 menit di sana.",
        solution: `
          SELECT w.nama, COUNT(*) AS ditahan
          FROM singgah AS s
          JOIN perjalanan AS p ON p.id = «s.perjalanan_id»
          JOIN penduduk AS w ON w.nik = «p.nik_masinis»
          WHERE s.stasiun = 'Halte Karang Sari'
            AND (unixepoch(s.berangkat) - unixepoch(s.tiba)) / 60 > 10
          GROUP BY «w.nik, w.nama»;`,
        mistakes: [["SELECT w.nama, COUNT(*) AS ditahan FROM singgah AS s JOIN perjalanan AS p ON p.id = s.perjalanan_id JOIN penduduk AS w ON w.nik = p.nik_masinis WHERE s.stasiun = 'Halte Karang Sari' GROUP BY w.nik, w.nama", "Semua persinggahan terhitung. Pertahankan syarat lebih dari 10 menit."]],
        h1: "Sambungkan singgah ke perjalanan untuk tahu siapa masinisnya.",
        h2: "`singgah` → `perjalanan` → `penduduk`, lalu `GROUP BY` masinis.",
        explain: ["Kalau dua masinis berbeda sama-sama tertahan di tempat yang sama, masalahnya bukan pada masinis."],
        done: "Masinis lain juga tertahan di sana. Pak Gunawan mengembuskan napas panjang.", note: "Masinis yang tertahan",
      },
      {
        id: "lampu-merah", title: "Siapa menyalakan lampu merah", concepts: ["join", "between", "date-time", "distinct"], tables: ["singgah", "sinyal", "penduduk"], rows: 1, key: "nama",
        story: `"Lampu merah tidak menyala sendiri," kata Bayu. "Cari sinyal merah yang dinyalakan *selama* kereta berdiri di Karang Sari."`,
        objective: "Siapa operator yang menyalakan lampu 'merah' di Halte Karang Sari di antara waktu tiba dan berangkat kereta yang berhenti lebih dari 10 menit di sana? Tampilkan nama, tanpa pengulangan.",
        solution: `
          SELECT DISTINCT w.nama
          FROM singgah AS s
          JOIN sinyal AS l
            ON l.stasiun = s.stasiun
           AND l.waktu BETWEEN «s.tiba AND s.berangkat»
          JOIN penduduk AS w ON w.nik = l.nik_operator
          WHERE s.stasiun = 'Halte Karang Sari'
            AND l.lampu = '«merah»'
            AND (unixepoch(s.berangkat) - unixepoch(s.tiba)) / 60 > 10;`,
        mistakes: [["SELECT DISTINCT w.nama FROM sinyal AS l JOIN penduduk AS w ON w.nik = l.nik_operator WHERE l.stasiun = 'Halte Karang Sari' AND l.lampu = 'merah'", "Lampu merah siang hari ikut terhitung. Batasi ke waktu kereta sedang berhenti."]],
        h1: "Dua sheet ini tidak disambung lewat nomor, tapi lewat tempat dan waktu.",
        h2: "`JOIN sinyal ON stasiun sama AND waktu BETWEEN tiba AND berangkat`.",
        explain: ["Syarat `ON` boleh berupa rentang, bukan hanya kesamaan."],
        done: "Lima kali kereta ditahan, satu orang di balik tombolnya.", note: "Operator lampu merah Karang Sari",
      },
    ],
    culprit: pelaku.nama,
    wrong: [[masinis.nama, "Pak Gunawan hanya mematuhi lampu merah. Masinis lain pun tertahan di halte yang sama."], [masinis2.nama, "Bu Lucia juga tertahan di Karang Sari. Ia korban, bukan pelaku."], [op[1]!.nama, "Retno menahan kereta sekali di Kali Jernih, karena ada kerbau di rel. Tercatat resmi."], [op[2]!.nama, "Obet tidak menyalakan lampu merah saat kereta malam berhenti di Karang Sari."]],
    defaultWrong: "Orang ini tidak menyalakan lampu merah saat kereta tertahan di Halte Karang Sari.",
    subtitle: "Lima belas menit dalam gelap, dan masinisnya yang disalahkan.",
    epilogue: `
      Surat pemecatan Pak Gunawan dirobek Bu Meutia sendiri, di depan kepala stasiun.

      Taufan Herlambang mengaku diminta menahan kereta "sekitar seperempat jam" pada malam tertentu. Dari kabin sinyalnya ia bisa melihat apa yang terjadi: sebuah mobil bak berhenti di samping gerbong enam, lampunya mati, dan dua orang memindahkan peti.

      "Halte Karang Sari sudah ditutup sejak saya kecil," kata Bayu. "Tidak ada penumpang, tidak ada petugas. Tempat yang sempurna."

      "Setiap kali kereta tertahan, satu benda museum berganti tangan," kata Bu Meutia. Ia menutup pintu kantor. "Besok kita beli tiket masuk museum."
    `,
  };
}

// ─────────────────────────── Bab 5 ───────────────────────────
function bab5(): ChapterDef {
  const w = world(80505);
  const pelaku = w.orang("Arimbi Kusumastuti", "P", "1984-08-20", "Ahli restorasi", "Candrawati");
  const kurator = w.orang("Kurnia Adiwinata", "L", "1967-03-11", "Kepala kurator museum", "Candrawati");
  const teknisi = [pelaku, w.orang("Benyamin Sahulata", "L", "1978-11-05", "Ahli restorasi", "Niagaraya"), w.orang("Nurul Hikmah", "P", "1992-01-29", "Ahli restorasi", "Tirtamaya")];
  w.warga(12);
  const jenis = ["Kompas kuningan", "Meriam perunggu", "Teropong kapal", "Lonceng geladak", "Peta kulit", "Jangkar kecil", "Patung haluan", "Keris nakhoda", "Piring keramik", "Koin dagang", "Lampu minyak", "Sekstan"];
  const koleksi: Sql[][] = [];
  const periksa: Sql[][] = [];
  const restorasi: Sql[][] = [];
  const palsu = new Set([3, 11, 17, 24, 30]);
  for (let i = 1; i <= 36; i++) {
    const tahun = 1925 + ((i * 7) % 60);
    const no = `MBW-${tahun}-${pad(i, 3)}`;
    const nilai = palsu.has(i) ? 260_000_000 + i * 4_000_000 : i % 9 === 0 ? 300_000_000 : 15_000_000 + ((i * 37) % 90) * 1_000_000;
    // Label MBW-tahun-nomor; tahun_masuk sama dengan label, kecuali 1 salah ketik lama (koleksi 9).
    koleksi.push([no, `${jenis[i % jenis.length]} ${["I", "II", "III"][i % 3]}`, i === 9 ? tahun + 1 : tahun, nilai, `Ruang ${1 + (i % 5)}`]);
    const berat = 400 + ((i * 613) % 9000);
    ["2026-07-01", "2026-10-01", "2027-01-05"].forEach((t, k) => periksa.push([no, t, berat + (palsu.has(i) && k === 2 ? w.int(35, 90) * (i % 2 ? 1 : -1) : w.int(-1, 1))]));
    if (palsu.has(i)) restorasi.push([no, hari("2026-10-10", i * 2), hari("2026-10-10", i * 2 + 9), pelaku.nik]);
    else if (i % 4 === 0) restorasi.push([no, hari("2026-10-05", i), hari("2026-10-05", i + 5), teknisi[1 + (i % 8 === 0 ? 1 : 0)]!.nik]);
    else if (i % 10 === 5) restorasi.push([no, hari("2026-11-01", i), hari("2026-11-01", i + 4), pelaku.nik]);
  }
  const rata = koleksi.reduce((s, k) => s + (k[3] as number), 0) / koleksi.length;
  const mahal = koleksi.filter((k) => (k[3] as number) > rata).length;
  return {
    slug: "katalog-yang-disalin",
    title: "Katalog yang Disalin",
    tagline: "Lima benda di etalase berubah berat. Benda mati tidak bisa kurus.",
    synopsis: "Museum Bahari yakin semua koleksinya lengkap. Catatan berat berkala mengatakan lima benda sudah ditukar dengan tiruan. Siapa yang membawanya keluar?",
    minutes: 24,
    date: "2027-02-24",
    district: "Candrawati",
    briefing: `
      **Museum Bahari Wiralaga, Rabu 24 Februari 2027 — 10.00 WIB**

      Kepala kurator, Pak Kurnia Adiwinata, menyambut kalian dengan senyum yang rapi. "Tidak ada yang hilang di museum ini. Silakan hitung sendiri."

      Kalian menghitung. Tiga puluh enam benda, semuanya di tempatnya. Meriam perunggu itu juga.

      "Kalau tidak hilang, mungkin ditukar," bisik Bayu di depan etalase. "Museum menimbang koleksinya tiga bulan sekali untuk memantau karat. Benda asli beratnya tetap, paling meleset satu-dua gram."

      Bu Meutia mengangguk ke arahmu. "Pakai **subquery**. Satu pertanyaan di dalam pertanyaan lain."
    `,
    tables: [
      w.penduduk(),
      table("koleksi", "Koleksi Museum", "dokumen", "Benda koleksi Museum Bahari.", [["no_inventaris", "TEXT", "Nomor inventaris", "PK"], ["nama", "TEXT", "Nama benda"], ["tahun_masuk", "INTEGER", "Tahun masuk museum"], ["nilai", "INTEGER", "Taksiran nilai (rupiah)"], ["ruang", "TEXT", "Ruang pamer"]], koleksi),
      table("penimbangan", "Penimbangan Berkala", "buku", "Berat tiap benda, dicatat tiga bulan sekali.", [["id", "INTEGER", "Nomor catatan", "PK"], ["no_inventaris", "TEXT", "Benda", "FK koleksi.no_inventaris"], ["tanggal", "TEXT", "YYYY-MM-DD"], ["berat_gram", "INTEGER", "Berat (gram)"]], numbered(periksa, 1)),
      table("restorasi", "Keluar untuk Restorasi", "dokumen", "Benda yang dibawa keluar ruang pamer untuk diperbaiki.", [["id", "INTEGER", "Nomor berkas", "PK"], ["no_inventaris", "TEXT", "Benda", "FK koleksi.no_inventaris"], ["tanggal_keluar", "TEXT", "YYYY-MM-DD"], ["tanggal_kembali", "TEXT", "YYYY-MM-DD"], ["nik_petugas", "TEXT", "NIK petugas restorasi", NIK]], numbered(restorasi, 1)),
    ],
    steps: [
      {
        id: "di-atas-rata", title: "Yang paling berharga", concepts: ["subquery", "aggregate", "where"], tables: ["koleksi"], rows: mahal, key: "no_inventaris",
        story: `"Pencuri yang repot membuat tiruan tidak akan memilih barang murah," kata Bu Meutia. "Mana yang nilainya di atas rata-rata?"`,
        objective: "Tampilkan no_inventaris, nama, dan nilai koleksi yang nilainya LEBIH TINGGI dari rata-rata nilai seluruh koleksi.",
        solution: `
          SELECT no_inventaris, nama, nilai
          FROM koleksi
          WHERE nilai > («SELECT AVG(nilai) FROM koleksi»);`,
        mistakes: [["SELECT no_inventaris, nama, nilai FROM koleksi WHERE nilai < (SELECT AVG(nilai) FROM koleksi)", "Itu yang di BAWAH rata-rata. Balik tandanya."]],
        h1: "Kamu perlu tahu rata-ratanya dulu, dan itu pun sebuah query.",
        h2: "`WHERE nilai > (SELECT AVG(nilai) FROM koleksi)`.",
        explain: ["Query di dalam kurung dijalankan lebih dulu dan menghasilkan satu angka.", "Angka itu lalu dipakai sebagai pembanding."],
        done: "Sembilan benda bernilai tinggi. Sekarang periksa apakah beratnya masih sama.", note: "Koleksi di atas rata-rata",
      },
      {
        id: "berat-berubah", title: "Berat yang berubah", concepts: ["group-by", "having", "aggregate"], tables: ["penimbangan"], rows: 5, key: "no_inventaris",
        story: `Bayu menunjuk catatan timbangan. "Untuk tiap benda, bandingkan yang terberat dengan yang teringan."`,
        objective: "Tampilkan no_inventaris dan selisih berat terbesar dengan terkecilnya, untuk benda yang selisihnya LEBIH DARI 5 gram.",
        solution: `
          SELECT no_inventaris, «MAX(berat_gram) - MIN(berat_gram)» AS selisih
          FROM penimbangan
          GROUP BY «no_inventaris»
          HAVING «MAX(berat_gram) - MIN(berat_gram)» > 5;`,
        mistakes: [["SELECT no_inventaris, MAX(berat_gram) - MIN(berat_gram) AS selisih FROM penimbangan GROUP BY no_inventaris", "Selisih satu-dua gram itu wajar. Saring dengan HAVING."]],
        h1: "Satu kelompok per benda, lalu cari jarak antara nilai tertinggi dan terendahnya.",
        h2: "`GROUP BY no_inventaris`, `MAX(...) - MIN(...)`, `HAVING`.",
        explain: ["`MAX` dan `MIN` bekerja di dalam tiap kelompok."],
        done: "Lima benda berubah berat puluhan gram. Semuanya berubah di antara Oktober dan Januari.", note: "Lima benda yang berubah berat",
      },
      {
        id: "keluar-ruangan", title: "Pernah keluar ruangan", concepts: ["subquery", "in", "join"], tables: ["restorasi", "penimbangan", "penduduk"], rows: 5, key: "no_inventaris",
        story: `"Tidak mungkin menukar meriam di depan pengunjung," kata Bu Meutia. "Kelimanya pasti pernah dibawa keluar dengan alasan resmi."`,
        objective: "Tampilkan no_inventaris, tanggal_keluar, dan nama petugas restorasi untuk KELIMA benda yang berubah berat itu. (Pakai query langkah 2 di dalam IN.)",
        solution: `
          SELECT r.no_inventaris, r.tanggal_keluar, w.nama
          FROM restorasi AS r
          JOIN penduduk AS w ON w.nik = «r.nik_petugas»
          WHERE r.no_inventaris IN (
            SELECT «no_inventaris»
            FROM penimbangan
            GROUP BY no_inventaris
            HAVING MAX(berat_gram) - MIN(berat_gram) > «5»
          );`,
        mistakes: [["SELECT r.no_inventaris, r.tanggal_keluar, w.nama FROM restorasi AS r JOIN penduduk AS w ON w.nik = r.nik_petugas", "Itu semua restorasi. Batasi ke lima benda yang beratnya berubah."]],
        h1: "Daftar kelima benda itu bisa dihasilkan langsung di dalam kurung.",
        h2: "`WHERE no_inventaris IN ( query langkah 2, satu kolom saja )`.",
        explain: ["Subquery di dalam `IN` harus menghasilkan tepat satu kolom."],
        done: "Lima benda, lima surat jalan, satu nama petugas.", note: "Restorasi lima benda",
      },
      {
        id: "tangan-yang-sama", title: "Satu tangan", concepts: ["subquery", "group-by", "aggregate", "case", "order-by"], tables: ["restorasi", "penimbangan", "penduduk"], rows: 3, ordered: true,
        story: `"Pengacaranya akan bilang ia memang paling banyak bekerja," kata Bu Meutia. "Tunjukkan untuk *semua* petugas: berapa yang mereka tangani, dan berapa yang kembali dengan berat berbeda."`,
        objective: "Untuk tiap petugas restorasi, tampilkan nama, jumlah benda yang ditangani, dan jumlah benda di antaranya yang beratnya berubah. Urut dari jumlah yang berubah terbanyak, lalu nama.",
        solution: `
          SELECT w.nama,
                 COUNT(*) AS ditangani,
                 SUM(CASE WHEN r.no_inventaris IN (
                   SELECT no_inventaris
                   FROM penimbangan
                   GROUP BY no_inventaris
                   HAVING MAX(berat_gram) - MIN(berat_gram) > 5
                 ) THEN «1» ELSE «0» END) AS berubah
          FROM restorasi AS r
          JOIN penduduk AS w ON w.nik = r.nik_petugas
          GROUP BY «w.nik, w.nama»
          ORDER BY «berubah DESC, w.nama»;`,
        mistakes: [["SELECT w.nama, COUNT(*) AS ditangani, COUNT(CASE WHEN r.no_inventaris IN (SELECT no_inventaris FROM penimbangan GROUP BY no_inventaris HAVING MAX(berat_gram) - MIN(berat_gram) > 5) THEN 1 ELSE 0 END) AS berubah FROM restorasi AS r JOIN penduduk AS w ON w.nik = r.nik_petugas GROUP BY w.nik, w.nama ORDER BY berubah DESC, w.nama", "COUNT menghitung angka 0 juga. Pakai SUM supaya hanya angka 1 yang terjumlah."]],
        h1: "Beri nilai 1 untuk benda yang berubah dan 0 untuk yang tidak, lalu jumlahkan.",
        h2: "`SUM(CASE WHEN ... IN (langkah 2) THEN 1 ELSE 0 END)` per petugas.",
        explain: ["`CASE` memilih nilai menurut syarat.", "Menjumlahkan 1 dan 0 sama dengan menghitung yang memenuhi syarat."],
        done: "Dua petugas lain menangani benda juga, dan semuanya kembali dengan berat yang sama.", note: "Rekap petugas restorasi",
      },
    ],
    culprit: pelaku.nama,
    wrong: [[teknisi[1]!.nama, "Semua benda yang ditangani Benyamin kembali dengan berat yang sama."], [teknisi[2]!.nama, "Semua benda yang ditangani Nurul kembali dengan berat yang sama."], [kurator.nama, "Pak Kurnia menandatangani surat jalannya, tapi tidak menyentuh bendanya. Kasus ini mencari siapa yang menukarnya."]],
    defaultWrong: "Orang ini tidak membawa keluar kelima benda yang beratnya berubah.",
    subtitle: "Tiruannya sempurna, kecuali di atas timbangan.",
    epilogue: `
      Bengkel Arimbi Kusumastuti penuh cetakan lilin, kuningan cair, dan bau cuka. Di rak paling atas, tiruan keenam sudah setengah jadi.

      "Saya seniman," katanya. "Tidak ada satu pun pengunjung yang tahu bedanya." Ia hampir terdengar bangga. "Beratnya tidak bisa saya samakan. Logam lama punya timbal. Saya tidak menyangka ada yang membaca catatan timbangan."

      Pak Kurnia Adiwinata tampak terguncang ketika mendengarnya. Ia berjanji membantu penyelidikan dengan segala cara.

      Di kereta pulang, Bu Meutia diam sampai dua stasiun terlewat. "Arimbi tidak pernah naik kereta malam. Porter itu tidak kenal petugas loket. Operator sinyal tidak kenal siapa pun." Ia menatap jendela gelap. "Semua orang ini diatur oleh jadwal. Siapa yang membuat jadwalnya?"
    `,
  };
}

// ─────────────────────────── Bab 6 ───────────────────────────
function bab6(): ChapterDef {
  const w = world(80606);
  const pelaku = w.orang("Gunarto Wibisana", "L", "1976-04-24", "Pengawas presensi", "Sendang Mulyo");
  const pengawas = [pelaku, w.orang("Theresia Bahagia", "P", "1982-09-15", "Pengawas presensi", "Gerbang Timur"), w.orang("Syarif Maulidin", "L", "1990-06-07", "Pengawas presensi", "Kali Jernih")];
  const penjaga = w.warga(12, "Penjaga malam");
  const stasiun = ["Gerbang Timur", "Sendang Mulyo", "Kali Jernih"];
  const S = "2027-03-01";
  const presensi: Sql[][] = [];
  const catat = (tgl: string, o: Orang, st: string, a: number, b: number, p: Orang) => presensi.push([tgl, o.nik, st, dt(tgl, a), dt(tgl, b), p.nik]);
  const shift: [number, number][] = [[360, 840], [840, 1320], [1320, 1800]];
  for (let d = 0; d < 7; d++) {
    const tgl = hari(S, d);
    stasiun.forEach((st, si) =>
      shift.forEach(([a, b], k) => {
        const o = penjaga[(si * 3 + k + d) % 9]!;
        catat(tgl, o, st, a + w.int(-9, 0), b + w.int(0, 9), pengawas[(si + d) % 3]!);
      })
    );
  }
  // Presensi palsu: penjaga yang sama "hadir" di dua stasiun pada saat bersamaan; catatan keduanya selalu dibuat Gunarto.
  for (const d of [1, 2, 4, 6]) {
    const tgl = hari(S, d);
    const asli = presensi.find((r) => r[0] === tgl && r[2] === "Gerbang Timur" && String(r[3]).slice(11) > "21:00")!;
    presensi.push([tgl, asli[1]!, "Halte Karang Sari", dt(tgl, 1325), dt(tgl, 1795), pelaku.nik]);
  }
  // Pengecoh: satu penjaga pindah pos, tumpang tindih 6 menit di hari 3 (dicatat pengawas lain).
  const o9 = penjaga[10]!;
  catat(hari(S, 3), o9, "Sendang Mulyo", 480, 726, pengawas[1]!);
  catat(hari(S, 3), o9, "Kali Jernih", 720, 960, pengawas[2]!);
  return {
    slug: "satu-orang-dua-stasiun",
    title: "Satu Orang, Dua Stasiun",
    tagline: "Penjaga malam hadir di dua tempat pada jam yang sama.",
    synopsis: "Halte tua yang sudah ditutup ternyata punya penjaga malam. Setidaknya di atas kertas. Sebuah sheet disambungkan dengan dirinya sendiri untuk menemukan kehadiran yang mustahil.",
    minutes: 24,
    date: "2027-03-08",
    district: "Sendang Mulyo",
    briefing: `
      **Kantor Unit Rel, Senin 8 Maret 2027 — 07.45 WIB**

      "Seharusnya ada penjaga di Halte Karang Sari," kata Bu Meutia sambil membanting map presensi ke meja. "Sejak Taufan tertangkap, saya minta halte itu dijaga setiap malam. Tapi peti tetap berpindah tangan di sana."

      Bayu membaca daftar hadirnya. "Penjaganya hadir. Tanda tangannya lengkap. Tapi..." Ia mengernyit. "Orang ini juga hadir di Gerbang Timur. Di jam yang sama."

      "Berarti ia bisa membelah diri, atau seseorang berbohong," kata Bu Meutia. "Bandingkan sheet presensi *dengan dirinya sendiri*."
    `,
    tables: [
      w.penduduk(),
      table("presensi", "Presensi Penjaga", "buku", "Kehadiran penjaga stasiun, 1–7 Maret 2027.", [["id", "INTEGER", "Nomor catatan", "PK"], ["tanggal", "TEXT", "Tanggal mulai jaga"], ["nik", "TEXT", "NIK penjaga", NIK], ["stasiun", "TEXT", "Tempat jaga"], ["mulai", "TEXT", "YYYY-MM-DD HH:MM"], ["selesai", "TEXT", "YYYY-MM-DD HH:MM (bisa keesokan harinya)"], ["dicatat_oleh", "TEXT", "NIK pengawas yang mencatat", NIK]], numbered(presensi, 3)),
    ],
    steps: [
      {
        id: "per-shift", title: "Bagi per shift", concepts: ["case", "group-by", "aggregate", "string-fn"], tables: ["presensi"], rows: 3,
        story: `"Kenali dulu datanya," kata Bayu. "Tidak ada kolom shift, tapi jam mulainya bisa bercerita."`,
        objective: "Beri label shift dari jam mulai: sebelum '12:00' = 'pagi', sebelum '20:00' = 'siang', selebihnya 'malam'. Tampilkan shift dan jumlah catatannya.",
        solution: `
          SELECT CASE
                   WHEN time(mulai) < '«12:00»' THEN 'pagi'
                   WHEN time(mulai) < '«20:00»' THEN 'siang'
                   ELSE '«malam»'
                 END AS shift,
                 COUNT(*) AS jumlah
          FROM presensi
          GROUP BY «shift»;`,
        pass: ["SELECT CASE WHEN substr(mulai, 12, 5) < '12:00' THEN 'pagi' WHEN substr(mulai, 12, 5) < '20:00' THEN 'siang' ELSE 'malam' END AS shift, COUNT(*) FROM presensi GROUP BY 1"],
        mistakes: [["SELECT CASE WHEN mulai < '12:00' THEN 'pagi' WHEN mulai < '20:00' THEN 'siang' ELSE 'malam' END AS shift, COUNT(*) AS jumlah FROM presensi GROUP BY shift", "Kolom mulai berisi tanggal juga. Ambil jamnya saja dengan time(mulai)."]],
        h1: "CASE memberi label menurut syarat, dan label itu bisa dikelompokkan.",
        h2: "`CASE WHEN time(mulai) < ... THEN ... END`, lalu `GROUP BY` label itu.",
        explain: ["`CASE` memeriksa syarat dari atas dan berhenti di yang pertama cocok.", "`time(...)` mengambil bagian jamnya."],
        done: "Ada lebih banyak catatan malam daripada seharusnya: tiga stasiun kali tujuh malam hanya dua puluh satu.", note: "Presensi per shift",
      },
      {
        id: "bentrok", title: "Hadir di dua tempat", concepts: ["self-join", "join"], tables: ["presensi"], rows: 5,
        story: `"Dua kehadiran bentrok kalau yang satu mulai sebelum yang lain selesai, dan sebaliknya," kata Bu Meutia sambil menggambar dua garis yang bertumpuk.`,
        objective: "Cari pasangan catatan milik orang yang SAMA, di stasiun BERBEDA, yang waktunya bertumpuk. Tampilkan id keduanya, satu baris per pasangan (id pertama lebih kecil dari id kedua).",
        solution: `
          SELECT a.id, b.id
          FROM presensi AS a
          JOIN presensi AS b
            ON b.nik = «a.nik»
           AND b.stasiun «<> a.stasiun»
           AND a.id < b.id
          WHERE a.mulai < «b.selesai»
            AND b.mulai < «a.selesai»;`,
        mistakes: [["SELECT a.id, b.id FROM presensi AS a JOIN presensi AS b ON b.nik = a.nik AND b.stasiun <> a.stasiun WHERE a.mulai < b.selesai AND b.mulai < a.selesai", "Setiap pasangan muncul dua kali. Tambahkan a.id < b.id."], ["SELECT a.id, b.id FROM presensi AS a JOIN presensi AS b ON b.nik = a.nik AND b.stasiun <> a.stasiun AND a.id < b.id", "Jaga di hari berbeda ikut terpasang. Tambahkan syarat waktunya bertumpuk."]],
        h1: "Pakai sheet yang sama dua kali, seolah-olah dua sheet berbeda.",
        h2: "`presensi AS a JOIN presensi AS b` dengan NIK sama dan stasiun beda, lalu syarat bertumpuk.",
        explain: ["Dua rentang bertumpuk bila A mulai sebelum B selesai DAN B mulai sebelum A selesai.", "`a.id < b.id` mencegah pasangan muncul bolak-balik."],
        done: "Lima pasang kehadiran yang mustahil.", note: "Presensi yang bertumpuk",
      },
      {
        id: "berapa-lama", title: "Bertumpuk berapa lama", concepts: ["self-join", "date-time", "join"], tables: ["presensi"], rows: 4, key: "stasiun_kedua",
        story: `"Pindah pos kadang bertumpuk beberapa menit," kata Bayu. "Itu cuma salah ketik jam. Yang berjam-jam tidak bisa dimaafkan."`,
        objective: "Dari pasangan yang bertumpuk itu, tampilkan yang tumpang tindihnya LEBIH DARI 60 menit. Kolom: id catatan pertama (id_pertama), id catatan kedua (id_kedua), dan stasiun catatan kedua (stasiun_kedua). Akhir tumpukan = MIN dari kedua selesai, awalnya = MAX dari kedua mulai.",
        solution: `
          SELECT a.id AS id_pertama, b.id AS id_kedua, b.stasiun AS stasiun_kedua
          FROM presensi AS a
          JOIN presensi AS b
            ON b.nik = a.nik
           AND b.stasiun <> a.stasiun
           AND a.id < b.id
          WHERE unixepoch(«MIN(a.selesai, b.selesai)»)
              - unixepoch(«MAX(a.mulai, b.mulai)») > «60 * 60»;`,
        mistakes: [["SELECT a.id AS id_pertama, b.id AS id_kedua, b.stasiun AS stasiun_kedua FROM presensi AS a JOIN presensi AS b ON b.nik = a.nik AND b.stasiun <> a.stasiun AND a.id < b.id WHERE a.mulai < b.selesai AND b.mulai < a.selesai", "Yang bertumpuk beberapa menit karena pindah pos ikut tampil. Hitung lamanya."]],
        h1: "Tumpukan dimulai saat orang kedua datang dan berakhir saat orang pertama pulang.",
        h2: "`MIN(x, y)` dan `MAX(x, y)` dengan dua nilai memilih yang lebih kecil atau lebih besar dalam satu baris.",
        explain: ["Dengan dua isi, `MIN`/`MAX` membandingkan nilai di baris yang sama, bukan mengelompokkan.", "Selisih `unixepoch` dalam detik, jadi 60 menit = 3600."],
        done: "Empat malam. Keempatnya di Halte Karang Sari.", note: "Tumpang tindih lebih dari sejam",
      },
      {
        id: "pencatatnya", title: "Siapa yang mencatat", concepts: ["join", "where", "distinct"], tables: ["presensi", "penduduk"], rows: 1, key: "nama",
        story: `"Penjaga-penjaga itu sungguh ada di Gerbang Timur," kata Bu Meutia. "CCTV-nya jelas. Jadi yang bohong bukan mereka. Siapa yang menulis bahwa mereka ada di Karang Sari?"`,
        objective: "Tampilkan nama pengawas (tanpa pengulangan) yang mencatat presensi di 'Halte Karang Sari'.",
        solution: `
          SELECT DISTINCT w.nama
          FROM presensi AS p
          JOIN penduduk AS w ON w.nik = «p.dicatat_oleh»
          WHERE p.stasiun = '«Halte Karang Sari»';`,
        mistakes: [["SELECT DISTINCT w.nama FROM presensi AS p JOIN penduduk AS w ON w.nik = p.nik WHERE p.stasiun = 'Halte Karang Sari'", "Itu para penjaganya, dan mereka tidak tahu namanya dipakai. Sambungkan lewat dicatat_oleh."]],
        h1: "Sheet presensi menyimpan dua NIK. Pilih yang tepat.",
        h2: "`JOIN penduduk` lewat `dicatat_oleh`.",
        explain: ["Satu sheet bisa merujuk penduduk lewat dua kolom dengan arti berbeda."],
        done: "Empat kehadiran palsu, satu tanda tangan pengawas.", note: "Pencatat presensi palsu",
      },
    ],
    culprit: pelaku.nama,
    wrong: [[pengawas[1]!.nama, "Theresia mencatat penjaga yang berpindah pos. Tumpang tindihnya hanya enam menit."], [pengawas[2]!.nama, "Syarif tidak pernah mencatat presensi di Halte Karang Sari."], [o9.nama, "Ia hanya pindah pos di tengah hari, dan tumpang tindihnya cuma enam menit."]],
    defaultWrong: "Orang ini tidak mencatat kehadiran palsu di Halte Karang Sari.",
    subtitle: "Ia mengisi halte kosong dengan nama orang lain.",
    epilogue: `
      Gunarto Wibisana menulis presensi dengan tulisan yang indah. Itu yang membuatnya mudah dikenali.

      "Saya hanya diminta memastikan halte itu *terlihat* dijaga," katanya. Ia menyerahkan ponselnya. Semua perintah datang dari nomor yang berganti setiap minggu, tapi isinya selalu sama: tanggal, nomor kereta, nomor peti.

      Bayu menempelkan enam foto di papan: porter, petugas loket, kepala regu muat, operator sinyal, ahli restorasi, pengawas presensi. Tidak satu pun saling mengenal.

      "Ada satu bagian yang belum kita sentuh," kata Bu Meutia sambil menunjuk ujung peta rel. "Kereta ini berakhir di pelabuhan. Setelah peti turun dari kereta, ia harus naik ke *sesuatu*."
    `,
  };
}

// ─────────────────────────── Bab 7 ───────────────────────────
function bab7(): ChapterDef {
  const w = world(80707);
  const pelaku = w.orang("Samuel Rantung", "L", "1980-01-30", "Pengusaha truk", "Pelabuhan Lama");
  const sopirIkan = w.orang("Dorkas Wanma", "P", "1989-07-22", "Sopir truk", "Pelabuhan Lama");
  const agen = w.orang("Liem Suwandi", "L", "1962-05-09", "Agen kapal", "Niagaraya");
  const lain = w.warga(26);
  const manifes: Sql[][] = [];
  const bongkar: Sql[][] = [];
  const muat: Sql[][] = [];
  const S = "2027-03-08";
  const kode = (i: number) => `KTR-${2100 + i * 7}`;
  const gelap = [5, 14, 22, 31, 38];
  const dari: string[] = [];
  for (let i = 0; i < 44; i++) {
    const tgl = hari(S, Math.floor(i / 6));
    dari.push(tgl);
    if (!gelap.includes(i)) manifes.push([kode(i), tgl, w.pick(["Kopi", "Ikan beku", "Rotan", "Kain", "Kertas"])]);
    if (i !== 9 && i !== 27) bongkar.push([kode(i), dt(tgl, 1440 + w.int(20, 90))]);
    // Dua dari lima kontainer gelap tidak ikut dimuat ke kapal (masih di gudang).
    if (i % 3 === 0 || [5, 14, 38].includes(i)) muat.push([kode(i), i % 2 ? "KM Laut Tenang" : "KM Bidara"]);
  }
  const kend: [string, Orang][] = [["WL 8120 SR", pelaku], ["WL 8455 DW", sopirIkan], ["WL 8733 LS", agen], ...lain.slice(0, 14).map((o): [string, Orang] => [`WL ${w.int(8800, 8999)} ${w.pick(["AB", "CD", "EF", "GH", "JK"])}`, o])];
  const uniq = new Map(kend);
  const plat = [...uniq.keys()];
  const utara: Sql[][] = [];
  const selatan: Sql[][] = [];
  dari.forEach((tgl, i) => {
    const m = 1440 + 100 + w.int(0, 60);
    let p = plat[2 + (i % (plat.length - 2))]!;
    if (gelap.includes(i)) p = "WL 8120 SR";
    if ([2, 8, 15].includes(i)) p = "WL 8455 DW";
    (i % 2 ? utara : selatan).push([dt(tgl, m), p, kode(i)]);
  });
  // Dorkas juga mengangkut ulang satu kontainer gelap (dipesan Samuel) dari gerbang lain.
  utara.push([dt(dari[22]!, 1440 + 400), "WL 8455 DW", kode(22)]);
  return {
    slug: "kontainer-tanpa-manifes",
    title: "Kontainer Tanpa Manifes",
    tagline: "Lima kontainer turun di pelabuhan. Tidak ada yang mengirimnya.",
    synopsis: "Di stasiun akhir, kontainer yang dibongkar lebih banyak daripada yang dikirim. Bandingkan daftar sebagai himpunan, lalu ikuti truknya lewat dua gerbang.",
    minutes: 24,
    date: "2027-03-16",
    district: "Pelabuhan Lama",
    briefing: `
      **Stasiun Pelabuhan Karang, Selasa 16 Maret 2027 — 05.40 WIB**

      Rel berakhir di sini, dan laut dimulai. Kontainer warna-warni bertumpuk di bawah lampu derek.

      "Setiap kontainer yang naik kereta dicatat di stasiun asal," kata Bayu. "Setiap kontainer yang turun dicatat di sini. Dua daftar itu mestinya sama."

      "Mestinya," kata Bu Meutia.

      "Ini bukan soal menyambung baris," lanjut Bayu. "Ini soal membandingkan dua *kumpulan*. Yang ada di sini tapi tidak ada di sana: **EXCEPT**. Yang ada di keduanya: **INTERSECT**. Digabung jadi satu: **UNION**."
    `,
    tables: [
      w.penduduk(),
      table("manifes_asal", "Manifes Asal", "dokumen", "Kontainer yang resmi dimuat di stasiun asal.", [["no_kontainer", "TEXT", "Nomor kontainer", "PK"], ["tanggal", "TEXT", "Tanggal berangkat"], ["isi", "TEXT", "Isi menurut pengirim"]], manifes),
      table("bongkar", "Bongkar di Pelabuhan", "dokumen", "Kontainer yang diturunkan di Pelabuhan Karang.", [["no_kontainer", "TEXT", "Nomor kontainer", "PK"], ["waktu", "TEXT", "YYYY-MM-DD HH:MM"]], bongkar),
      table("muat_kapal", "Muat ke Kapal", "dokumen", "Kontainer yang sudah dinaikkan ke kapal.", [["no_kontainer", "TEXT", "Nomor kontainer", "PK"], ["kapal", "TEXT", "Nama kapal"]], muat),
      table("kendaraan", "Data Truk", "kendaraan", "Truk yang terdaftar di pelabuhan.", [["plat", "TEXT", "Nomor plat", "PK"], ["nik_pemilik", "TEXT", "NIK pemilik", NIK]], [...uniq].map(([p, o]) => [p, o.nik])),
      ...(["utara", "selatan"] as const).map((g) =>
        table(`gerbang_${g}`, `Gerbang ${g === "utara" ? "Utara" : "Selatan"}`, "kamera", `Truk yang membawa kontainer lewat gerbang ${g}.`, [["id", "INTEGER", "Nomor catatan", "PK"], ["waktu", "TEXT", "YYYY-MM-DD HH:MM"], ["plat", "TEXT", "Plat truk", "FK kendaraan.plat"], ["no_kontainer", "TEXT", "Kontainer yang dibawa"]], numbered(g === "utara" ? utara : selatan))
      ),
    ],
    steps: [
      {
        id: "tanpa-manifes", title: "Ada di sini, tidak ada di sana", concepts: ["set-ops"], tables: ["bongkar", "manifes_asal"], rows: 5,
        story: `"Mulai dari yang muncul entah dari mana," kata Bu Meutia.`,
        objective: "Tampilkan no_kontainer yang dibongkar di pelabuhan tetapi TIDAK ada di manifes_asal. Satu kolom saja.",
        solution: `
          SELECT no_kontainer FROM «bongkar»
          «EXCEPT»
          SELECT no_kontainer FROM «manifes_asal»;`,
        pass: ["SELECT b.no_kontainer FROM bongkar AS b LEFT JOIN manifes_asal AS m ON m.no_kontainer = b.no_kontainer WHERE m.no_kontainer IS NULL"],
        mistakes: [["SELECT no_kontainer FROM manifes_asal EXCEPT SELECT no_kontainer FROM bongkar", "Terbalik: itu yang berangkat tapi belum sampai. Tukar urutannya."]],
        h1: "Kurangi satu daftar dengan daftar lain. Urutannya menentukan.",
        h2: "`SELECT ... FROM bongkar EXCEPT SELECT ... FROM manifes_asal`.",
        explain: ["`EXCEPT` mengambil baris dari query pertama yang tidak ada di query kedua.", "Kedua query harus punya jumlah kolom yang sama."],
        done: "Lima kontainer tanpa pengirim.", note: "Kontainer tanpa manifes",
      },
      {
        id: "sudah-di-kapal", title: "Yang sudah naik kapal", concepts: ["set-ops"], tables: ["bongkar", "manifes_asal", "muat_kapal"], rows: 3,
        story: `Peluit kapal terdengar dari dermaga. "Berapa yang sudah lolos ke laut?" tanya Bu Meutia tajam.`,
        objective: "Dari kelima kontainer itu, mana yang SUDAH ada di muat_kapal? Tampilkan no_kontainer.",
        solution: `
          SELECT no_kontainer FROM bongkar
          EXCEPT
          SELECT no_kontainer FROM manifes_asal
          «INTERSECT»
          SELECT no_kontainer FROM «muat_kapal»;`,
        mistakes: [["SELECT no_kontainer FROM bongkar INTERSECT SELECT no_kontainer FROM muat_kapal", "Kontainer resmi ikut tampil. Buang dulu yang ada di manifes_asal."]],
        h1: "Ambil hasil langkah 1, lalu cari irisannya dengan daftar kapal.",
        h2: "Sambungkan satu `INTERSECT SELECT no_kontainer FROM muat_kapal` di akhir.",
        explain: ["Operasi himpunan dibaca dari atas ke bawah.", "`INTERSECT` hanya menyisakan yang ada di kedua sisi."],
        done: "Tiga sudah di kapal. Bayu berlari ke kantor syahbandar untuk menahan keberangkatan.", note: "Kontainer gelap di kapal",
      },
      {
        id: "dua-gerbang", title: "Dua gerbang", concepts: ["set-ops", "subquery", "in"], tables: ["gerbang_utara", "gerbang_selatan", "bongkar", "manifes_asal"], rows: 6,
        story: `"Pelabuhan punya dua gerbang dan dua buku," keluh petugas. "Satukan dulu," kata Bu Meutia.`,
        objective: "Gabungkan gerbang_utara dan gerbang_selatan, lalu tampilkan plat dan no_kontainer untuk truk yang membawa kelima kontainer tanpa manifes.",
        solution: `
          SELECT plat, no_kontainer
          FROM (
            SELECT plat, no_kontainer FROM gerbang_utara
            «UNION ALL»
            SELECT plat, no_kontainer FROM gerbang_selatan
          ) AS gerbang
          WHERE no_kontainer IN (
            SELECT no_kontainer FROM bongkar
            «EXCEPT»
            SELECT no_kontainer FROM manifes_asal
          );`,
        mistakes: [["SELECT plat, no_kontainer FROM gerbang_utara WHERE no_kontainer IN (SELECT no_kontainer FROM bongkar EXCEPT SELECT no_kontainer FROM manifes_asal)", "Itu baru satu gerbang. Gabungkan dengan gerbang_selatan."]],
        h1: "Tumpuk dua daftar gerbang menjadi satu, baru disaring.",
        h2: "`UNION ALL` di dalam `FROM (...)`, dan query langkah 1 di dalam `IN (...)`.",
        explain: ["`UNION ALL` menumpuk semua baris tanpa membuang yang sama.", "Hasil gabungan diperlakukan sebagai satu sheet."],
        done: "Enam perjalanan truk, dua plat berbeda.", note: "Truk pembawa kontainer gelap",
      },
      {
        id: "membawa-semua", title: "Yang membawa kelimanya", concepts: ["set-ops", "join", "group-by", "having", "aggregate", "subquery"], tables: ["gerbang_utara", "gerbang_selatan", "bongkar", "manifes_asal", "kendaraan", "penduduk"], rows: 1, key: "nama",
        story: `"Dorkas cuma sekali, dan ia bilang dipesan orang," kata petugas gerbang. Bu Meutia mengangguk. "Kalau begitu cari yang membawa *kelimanya*."`,
        objective: "Siapa PEMILIK truk yang membawa kelima kontainer tanpa manifes itu? Tampilkan nama pemilik dan jumlah kontainer berbeda yang dibawanya, hanya bila jumlahnya 5.",
        solution: `
          SELECT w.nama, COUNT(DISTINCT g.no_kontainer) AS jumlah
          FROM (
            SELECT plat, no_kontainer FROM gerbang_utara
            UNION ALL
            SELECT plat, no_kontainer FROM gerbang_selatan
          ) AS g
          JOIN kendaraan AS k ON k.plat = «g.plat»
          JOIN penduduk AS w ON w.nik = «k.nik_pemilik»
          WHERE g.no_kontainer IN (
            SELECT no_kontainer FROM bongkar
            EXCEPT
            SELECT no_kontainer FROM manifes_asal
          )
          GROUP BY w.nik, w.nama
          HAVING «COUNT(DISTINCT g.no_kontainer) = 5»;`,
        mistakes: [["SELECT w.nama, COUNT(DISTINCT g.no_kontainer) AS jumlah FROM (SELECT plat, no_kontainer FROM gerbang_utara UNION ALL SELECT plat, no_kontainer FROM gerbang_selatan) AS g JOIN kendaraan AS k ON k.plat = g.plat JOIN penduduk AS w ON w.nik = k.nik_pemilik WHERE g.no_kontainer IN (SELECT no_kontainer FROM bongkar EXCEPT SELECT no_kontainer FROM manifes_asal) GROUP BY w.nik, w.nama", "Dorkas ikut tampil padahal hanya membawa satu. Saring dengan HAVING."]],
        h1: "Lanjutkan query langkah 3 sampai ke nama pemilik, lalu hitung.",
        h2: "`JOIN kendaraan`, `JOIN penduduk`, `GROUP BY` pemilik, `HAVING COUNT(DISTINCT ...) = 5`.",
        explain: ["Semua teknik bertemu: gabungan himpunan, sambungan, kelompok, dan saringan kelompok."],
        done: "Satu pemilik truk untuk kelima kontainer.", note: "Pemilik truk kontainer gelap",
      },
    ],
    culprit: pelaku.nama,
    wrong: [[sopirIkan.nama, "Dorkas hanya memindahkan satu kontainer atas pesanan orang lain, dan ia mencatatnya dengan jujur."], [agen.nama, "Truk Pak Liem hanya membawa kontainer yang ada di manifes."]],
    defaultWrong: "Truk orang ini tidak membawa kelima kontainer tanpa manifes.",
    subtitle: "Lima kontainer tanpa asal-usul, satu plat nomor.",
    epilogue: `
      Kapal *KM Bidara* dan *KM Laut Tenang* ditahan dua puluh menit sebelum berlayar. Di dalam tiga kontainer gelap itu, di balik tumpukan rotan, tim menemukan sembilan peti berlabel MBW.

      Samuel Rantung menatap dermaga. "Saya tidak pernah bertemu pemesannya. Tapi ia tahu jadwal kereta, jadwal kapal, *dan* jadwal museum. Sehari sebelum setiap pengiriman, ia selalu menelepon untuk memastikan barangnya sudah siap."

      Bayu berhenti mengetik. "Sehari sebelumnya. Berarti ia melihat barangnya sendiri."

      Bu Meutia menatap foto-foto di papan, tujuh sekarang. "Orang yang bisa masuk ruang koleksi, dan yang menelepon semua orang ini. Ambil log telepon mereka. Semuanya."
    `,
  };
}

// ─────────────────────────── Bab 8 ───────────────────────────
function bab8(): ChapterDef {
  const w = world(80808);
  const pelaku = w.orang("Kurnia Adiwinata", "L", "1967-03-11", "Kepala kurator museum", "Candrawati");
  const def: [string, "L" | "P", string, string][] = [["Wirawan Kusnadi", "L", "1983-02-19", "Porter stasiun"], ["Desmira Lubis", "P", "1988-11-06", "Petugas loket"], ["Rosyid Baskara", "L", "1981-09-09", "Kepala regu muat"], ["Taufan Herlambang", "L", "1985-05-13", "Operator sinyal"], ["Arimbi Kusumastuti", "P", "1984-08-20", "Ahli restorasi"], ["Gunarto Wibisana", "L", "1976-04-24", "Pengawas presensi"], ["Samuel Rantung", "L", "1980-01-30", "Pengusaha truk"]];
  const tujuh = def.map(([n, j, l, p]) => w.orang(n, j, l, p));
  const kepalaStasiun = w.orang("Agustina Rumbiak", "P", "1972-08-08", "Kepala stasiun", "Gerbang Timur");
  const warung = w.orang("Paijo Sumarto", "L", "1965-12-19", "Pemilik warung stasiun", "Gerbang Timur");
  const satpam = w.orang("Lukas Fernandez", "L", "1991-03-03", "Satpam museum", "Candrawati");
  const konservator = w.orang("Ratih Paramita", "P", "1986-10-10", "Konservator museum", "Candrawati");
  const lain = w.warga(40);
  const kirim = ["2027-01-22", "2027-01-26", "2027-02-03", "2027-02-09", "2027-02-17", "2027-03-02", "2027-03-10"];
  const tel: Sql[][] = [];
  const panggil = (o: Orang, t: Orang, waktu: string, dur = w.int(20, 200)) => tel.push([waktu, o.nik, t.nik, dur]);
  kirim.forEach((t, i) => {
    panggil(pelaku, tujuh[i]!, dt(hari(t, -1), 1130 + w.int(0, 50)));
    panggil(pelaku, tujuh[(i + 3) % 7]!, dt(hari(t, -1), 1200 + w.int(0, 50)));
  });
  for (const i of [0, 1, 2, 3, 5]) panggil(kepalaStasiun, tujuh[i]!, dt(hari("2027-01-20", i * 8), 540 + i));
  for (const i of [0, 1, 2, 3, 5, 6]) panggil(warung, tujuh[i]!, dt(hari("2027-01-24", i * 7), 690 + i));
  panggil(konservator, tujuh[4]!, "2027-02-02 10:00");
  for (let i = 0; i < 90; i++) {
    const a = w.pick(lain);
    const b = w.rand() < 0.2 ? w.pick(tujuh) : w.pick(lain);
    if (a !== b) panggil(a, b, dt(hari("2027-01-18", w.int(0, 55)), w.int(420, 1070)));
  }
  const ruang: Sql[][] = [];
  for (const t of kirim) ruang.push([pelaku.nik, dt(hari(t, -1), 1020 + w.int(0, 60))]);
  for (let d = 0; d < 54; d++) {
    const tgl = hari("2027-01-18", d);
    if (d % 3 !== 1) ruang.push([satpam.nik, dt(tgl, 1080 + w.int(0, 20))]);
    if (d % 4 === 2) ruang.push([konservator.nik, dt(tgl, 600 + w.int(0, 200))]);
    if (d % 9 === 0) ruang.push([pelaku.nik, dt(tgl, 560 + w.int(0, 200))]);
  }
  return {
    slug: "stasiun-terakhir",
    title: "Stasiun Terakhir",
    tagline: "Semua orang di rantai ini menerima telepon dari satu orang.",
    synopsis: "Tujuh mata rantai sudah tertangkap dan tidak saling mengenal. Yang menghubungkan mereka adalah telepon sehari sebelum setiap pengiriman, dari orang yang bisa membuka ruang koleksi.",
    minutes: 28,
    date: "2027-03-18",
    district: "Candrawati",
    briefing: `
      **Kantor Unit Rel, Kamis 18 Maret 2027 — 21.00 WIB**

      Tujuh foto, tujuh pengakuan, dan tidak satu pun nama yang sama.

      "Mereka semua ditelepon," kata Bu Meutia. "Porter, loket, regu muat, sinyal, restorasi, presensi, truk. Nomornya selalu berganti, tapi operator seluler sudah menelusuri setiap nomor sampai ke pemilik KTP-nya."

      Bayu meletakkan tiga daftar di mejamu: log telepon, tanggal pengiriman, dan log pintu ruang koleksi museum. "Query-nya akan panjang. Supaya tidak pusing, pecah jadi bagian bernama." Ia menulis di papan: **WITH nama AS (...)**. "Seperti memberi judul pada setiap langkah berpikirmu."

      Di luar, *Argo Wiralaga* membunyikan peluit keberangkatan.
    `,
    tables: [
      w.penduduk(),
      table("tersangka", "Tujuh Mata Rantai", "orang", "Pelaku tujuh kasus sebelumnya.", [["bab", "INTEGER", "Nomor kasus", "PK"], ["nik", "TEXT", "NIK", NIK], ["peran", "TEXT", "Peran dalam jaringan"]], tujuh.map((o, i) => [i + 1, o.nik, def[i]![3]])),
      table("telepon", "Log Telepon", "telepon", "Panggilan telepon Januari–Maret 2027, sudah ditelusuri ke pemilik nomor.", [["id", "INTEGER", "Nomor panggilan", "PK"], ["waktu", "TEXT", "YYYY-MM-DD HH:MM"], ["nik_penelepon", "TEXT", "NIK penelepon", NIK], ["nik_penerima", "TEXT", "NIK penerima", NIK], ["durasi_detik", "INTEGER", "Lama panggilan"]], numbered(tel)),
      table("pengiriman", "Malam Pengiriman", "peta", "Malam-malam ketika peti MBW diangkut kereta.", [["id", "INTEGER", "Nomor", "PK"], ["tanggal", "TEXT", "YYYY-MM-DD"]], kirim.map((t, i) => [i + 1, t])),
      table("pintu_koleksi", "Pintu Ruang Koleksi", "kamera", "Kartu yang membuka ruang koleksi Museum Bahari.", [["id", "INTEGER", "Nomor log", "PK"], ["nik", "TEXT", "NIK pemegang kartu", NIK], ["waktu", "TEXT", "YYYY-MM-DD HH:MM"]], numbered(ruang, 1)),
    ],
    steps: [
      {
        id: "penelepon-bersama", title: "Yang menelepon banyak mata rantai", concepts: ["join", "group-by", "having", "aggregate"], tables: ["telepon", "tersangka", "penduduk"], rows: 3, key: "nama",
        story: `"Satu telepon ke satu orang bukan apa-apa," kata Bu Meutia. "Saya mau yang menelepon *hampir semuanya*."`,
        objective: "Siapa yang pernah menelepon LIMA atau lebih dari ketujuh orang di sheet tersangka? Tampilkan nama dan jumlah orang berbeda yang ditelepon.",
        solution: `
          SELECT w.nama, COUNT(DISTINCT «t.nik_penerima») AS ditelepon
          FROM telepon AS t
          JOIN tersangka AS s ON s.nik = «t.nik_penerima»
          JOIN penduduk AS w ON w.nik = «t.nik_penelepon»
          GROUP BY w.nik, w.nama
          HAVING COUNT(DISTINCT t.nik_penerima) >= «5»;`,
        mistakes: [["SELECT w.nama, COUNT(DISTINCT t.nik_penerima) AS ditelepon FROM telepon AS t JOIN penduduk AS w ON w.nik = t.nik_penelepon GROUP BY w.nik, w.nama HAVING COUNT(DISTINCT t.nik_penerima) >= 5", "Itu semua orang yang banyak menelepon siapa pun. Batasi penerimanya ke sheet tersangka."]],
        h1: "Kelompokkan per penelepon, hitung penerima berbeda yang ada di daftar tersangka.",
        h2: "`telepon` → `tersangka` (penerima) dan `penduduk` (penelepon), lalu `HAVING`.",
        explain: ["`JOIN tersangka` membuang panggilan ke orang lain."],
        done: "Tiga orang: kepala stasiun, pemilik warung, dan... kepala kurator?", note: "Penelepon mata rantai",
      },
      {
        id: "sehari-sebelum", title: "Sehari sebelumnya", concepts: ["cte", "date-time", "join", "distinct"], tables: ["telepon", "tersangka", "pengiriman", "penduduk"], rows: 7,
        story: `"Kepala stasiun wajar menelepon pegawainya. Warung wajar menagih kopi," kata Bayu. "Tapi Samuel bilang teleponnya selalu *sehari sebelum* pengiriman."`,
        objective: "Buat CTE bernama malam_sebelum berisi tanggal SEHARI SEBELUM tiap pengiriman. Lalu tampilkan (tanpa pengulangan) tanggal dan nama orang yang menelepon tersangka pada tanggal-tanggal itu setelah pukul 18:00.",
        solution: `
          WITH malam_sebelum AS (
            SELECT date(tanggal, '«-1 day»') AS tgl
            FROM pengiriman
          )
          SELECT DISTINCT m.tgl, w.nama
          FROM malam_sebelum AS m
          JOIN telepon AS t ON date(t.waktu) = «m.tgl»
          JOIN tersangka AS s ON s.nik = t.nik_penerima
          JOIN penduduk AS w ON w.nik = t.nik_penelepon
          WHERE time(t.waktu) > '«18:00»';`,
        mistakes: [["WITH malam_sebelum AS (SELECT tanggal AS tgl FROM pengiriman) SELECT DISTINCT m.tgl, w.nama FROM malam_sebelum AS m JOIN telepon AS t ON date(t.waktu) = m.tgl JOIN tersangka AS s ON s.nik = t.nik_penerima JOIN penduduk AS w ON w.nik = t.nik_penelepon WHERE time(t.waktu) > '18:00'", "Itu hari pengirimannya sendiri. Mundurkan sehari dengan date(tanggal, '-1 day')."]],
        h1: "Buat dulu daftar tanggalnya, beri nama, lalu pakai seperti sheet.",
        h2: "`WITH malam_sebelum AS (SELECT date(tanggal, '-1 day') ...)`, lalu sambungkan dengan `telepon`.",
        explain: ["`WITH` memberi nama pada hasil query supaya query utama mudah dibaca.", "`date(x, '-1 day')` mundur satu hari."],
        done: "Tujuh malam, tujuh kali nama yang sama.", note: "Telepon sehari sebelum pengiriman",
      },
      {
        id: "membuka-ruang", title: "Yang membuka ruang koleksi", concepts: ["cte", "date-time", "join", "group-by", "having", "aggregate", "subquery"], tables: ["pintu_koleksi", "pengiriman", "penduduk"], rows: 1, key: "nama",
        story: `Bu Meutia belum puas. "Telepon saja bisa dibantah. Peti itu keluar dari ruang koleksi. Siapa yang membuka pintunya pada *setiap* hari sebelum pengiriman?"`,
        objective: "Dari pintu_koleksi, siapa yang membuka ruang koleksi pada SEMUA tanggal sehari sebelum pengiriman (ketujuh-tujuhnya)? Tampilkan nama dan jumlah tanggalnya.",
        solution: `
          WITH malam_sebelum AS (
            SELECT date(tanggal, '-1 day') AS tgl
            FROM pengiriman
          )
          SELECT w.nama, COUNT(DISTINCT «m.tgl») AS hari
          FROM malam_sebelum AS m
          JOIN pintu_koleksi AS p ON date(p.waktu) = «m.tgl»
          JOIN penduduk AS w ON w.nik = p.nik
          GROUP BY w.nik, w.nama
          HAVING COUNT(DISTINCT m.tgl) = («SELECT COUNT(*) FROM pengiriman»);`,
        pass: ["SELECT w.nama, COUNT(DISTINCT date(p.waktu)) AS hari FROM pintu_koleksi AS p JOIN penduduk AS w ON w.nik = p.nik WHERE date(p.waktu) IN (SELECT date(tanggal, '-1 day') FROM pengiriman) GROUP BY w.nik HAVING hari = 7"],
        mistakes: [["WITH malam_sebelum AS (SELECT date(tanggal, '-1 day') AS tgl FROM pengiriman) SELECT w.nama, COUNT(DISTINCT m.tgl) AS hari FROM malam_sebelum AS m JOIN pintu_koleksi AS p ON date(p.waktu) = m.tgl JOIN penduduk AS w ON w.nik = p.nik GROUP BY w.nik, w.nama", "Satpam dan konservator juga pernah masuk di sebagian hari itu. Ambil yang hadir di SEMUANYA."]],
        h1: "Hadir di semua tanggal berarti jumlah tanggalnya sama dengan jumlah pengiriman.",
        h2: "CTE yang sama, disambung ke `pintu_koleksi`, lalu `HAVING COUNT(DISTINCT ...) = (SELECT COUNT(*) ...)`.",
        explain: ["Membandingkan dengan `(SELECT COUNT(*) FROM pengiriman)` lebih aman daripada menulis angka 7."],
        done: "Hanya satu kartu yang membuka pintu itu tujuh dari tujuh kali.", note: "Pembuka ruang koleksi",
      },
      {
        id: "satu-nama", title: "Satu nama", concepts: ["cte", "join", "date-time", "set-ops"], tables: ["telepon", "tersangka", "pintu_koleksi", "pengiriman", "penduduk"], rows: 1, key: "nama",
        story: `"Satukan semuanya dalam satu query," kata Bu Meutia. "Supaya jaksa tidak perlu mempercayai kita. Ia cukup menjalankannya."`,
        objective: "Dengan CTE, cari orang yang pada hari sebelum pengiriman menelepon tersangka DAN membuka ruang koleksi SEBELUM menelepon di hari yang sama, pada ketujuh pengiriman. Tampilkan nama dan pekerjaan.",
        solution: `
          WITH malam_sebelum AS (
            SELECT date(tanggal, '-1 day') AS tgl FROM pengiriman
          ),
          menelepon AS (
            SELECT date(t.waktu) AS tgl, t.waktu, t.nik_penelepon AS nik
            FROM telepon AS t
            JOIN tersangka AS s ON s.nik = «t.nik_penerima»
          )
          SELECT w.nama, w.pekerjaan
          FROM malam_sebelum AS m
          JOIN menelepon AS a ON a.tgl = «m.tgl»
          JOIN pintu_koleksi AS p
            ON p.nik = «a.nik»
           AND date(p.waktu) = m.tgl
           AND p.waktu < «a.waktu»
          JOIN penduduk AS w ON w.nik = a.nik
          GROUP BY w.nik, w.nama, w.pekerjaan
          HAVING COUNT(DISTINCT m.tgl) = (SELECT COUNT(*) FROM pengiriman);`,
        mistakes: [["SELECT DISTINCT w.nama, w.pekerjaan FROM telepon AS t JOIN tersangka AS s ON s.nik = t.nik_penerima JOIN penduduk AS w ON w.nik = t.nik_penelepon", "Itu semua orang yang pernah menelepon tersangka. Sambungkan juga dengan log pintu dan tanggal pengiriman."]],
        h1: "Dua CTE: tanggalnya, dan panggilannya. Lalu sambungkan dengan log pintu.",
        h2: "Beberapa CTE dipisah koma setelah `WITH`. Pintu dan telepon disambung lewat NIK dan tanggal yang sama.",
        explain: ["CTE kedua merapikan log telepon menjadi: siapa, kapan, tanggal berapa.", "`p.waktu < a.waktu` memastikan ia melihat barangnya dulu, baru menelepon."],
        done: "Satu nama, satu jabatan. Orang yang menyambut kalian dengan senyum rapi.", note: "Kepala jaringan museum",
      },
    ],
    culprit: pelaku.nama,
    culpritLabel: "Nama kepala jaringan",
    wrong: [[kepalaStasiun.nama, "Bu Agustina menelepon pegawainya di jam kerja, dan tidak punya kartu ruang koleksi."], [warung.nama, "Pak Paijo menagih utang kopi menjelang makan siang. Hampir semua orang di stasiun ia telepon."], [satpam.nama, "Lukas memeriksa ruang koleksi sebagai bagian dari ronda, tapi tidak setiap hari itu, dan tidak menelepon siapa pun."], [konservator.nama, "Ratih hanya sekali menelepon Arimbi soal pekerjaan, dan hanya sesekali masuk ruang koleksi."], [tujuh[4]!.nama, "Arimbi sudah tertangkap sebagai pembuat tiruan. Cari orang yang memberinya perintah."], [tujuh[6]!.nama, "Samuel sudah tertangkap sebagai pengangkut. Cari orang yang meneleponnya."]],
    defaultWrong: "Orang ini tidak memenuhi keduanya: menelepon para tersangka dan membuka ruang koleksi sehari sebelum setiap pengiriman.",
    subtitle: "Ia menjaga koleksi itu dua puluh tahun, dan menjualnya dalam tujuh malam.",
    epilogue: `
      Kurnia Adiwinata sedang berdiri di depan etalase meriam ketika kalian datang. Museum sudah tutup. Ia tidak menoleh.

      "Tahukah kalian berapa pengunjung yang benar-benar *melihat* meriam ini tahun lalu?" tanyanya. "Saya menghitungnya. Sebelas orang." Ia menyentuh kaca. "Di luar sana ada kolektor yang akan memandanginya setiap malam. Saya hanya memindahkannya ke orang yang peduli."

      "Dengan harga dua miliar," kata Bu Meutia.

      Sebelas benda kembali ke museum minggu itu: isi peti dari kapal, kompas dari loker porter, dan meriam dari gudang Samuel. Pak Gunawan mengemudikan keretanya sendiri. *Argo Wiralaga* tiba di Gerbang Timur tepat waktu, sampai ke menitnya.

      Hari pembukaan kembali, antrean mengular sampai ke jalan. Semua orang ingin melihat meriam yang pernah naik kereta malam. Bayu menghitung pengunjungnya: dua ribu tiga ratus dalam satu hari.

      Bu Meutia tidak ikut tersenyum. Ia sedang membaca daftar inventaris untuk ketiga kalinya. "Lima belas benda keluar dari museum, kebanyakan dari gudang yang tidak pernah dilihat pengunjung," katanya. "Sebelas yang kembali. Kurnia hanya menjual." Ia melipat daftar itu dan menyimpannya di saku. "Kita belum bertemu dengan yang *membeli*."
    `,
  };
}

export const sedang = (): LevelDef => ({
  season: 8,
  difficulty: "menengah",
  chief: "Bu Meutia Rahman",
  chiefRole: "Kepala Unit, Unit Rel DID",
  helper: "Bayu",
  helperRole: "Analis Unit Rel; menulis petunjuk di panel Bantuan",
  chapters: [bab1(), bab2(), bab3(), bab4(), bab5(), bab6(), bab7(), bab8(), ...sedangLanjutan(), ...sedang13sampai16(), ...sedangAkhir()],
});
