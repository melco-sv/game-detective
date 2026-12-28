/**
 * Level Sedang, Bab 9-12: "Sang Kolektor" (docs/05-level.md). Kurator sudah
 * tertangkap; empat bab ini mencari pembeli yang memesan benda-bendanya.
 */
import { dt, hari, numbered, pad, table, world, type ChapterDef, type Sql } from "./lib";

const NIK = "FK penduduk.nik" as const;

// ─────────────────────────── Bab 9 ───────────────────────────
function bab9(): ChapterDef {
  const w = world(80909);
  const pelaku = w.orang("Bertha Nainggolan", "P", "1981-07-17", "Juru lelang", "Niagaraya");
  const staf2 = w.orang("Rangga Aditya", "L", "1994-11-03", "Staf balai lelang", "Tirtamaya");
  const staf3 = w.orang("Christine Halim", "P", "1989-02-22", "Staf balai lelang", "Niagaraya");
  const hobi = w.orang("Suwarno Hadisiswoyo", "L", "1954-10-10", "Pensiunan", "Banyu Asri");
  const org = w.warga(17);
  // Nomor 201-214 peserta biasa (org 0-13), 215 = penggemar yang selalu kalah, 221-223 = peserta pajangan.
  const peserta: Sql[][] = org.slice(0, 14).map((o, i) => [201 + i, o.nik, [pelaku, staf2, staf3][i % 3]!.nik]);
  peserta.push([215, hobi.nik, staf2.nik]);
  org.slice(14).forEach((o, i) => peserta.push([221 + i, o.nik, pelaku.nik]));
  const barang = ["Jam dinding kayu", "Kompas kapal", "Lukisan pantai", "Lonceng geladak", "Mesin ketik tua", "Kursi rotan", "Teropong nakhoda", "Radio tabung", "Peta pelayaran kulit", "Lampu kristal"];
  const pompa = new Set([2, 4, 7, 9]);
  const lot: Sql[][] = barang.map((b, i) => [i + 1, b, (pompa.has(i + 1) ? 40 + i * 5 : 6 + i * 2) * 1_000_000]);
  const tawar: Sql[][] = [];
  const T = "2027-03-20";
  lot.forEach((l, i) => {
    const id = l[0] as number;
    const awal = l[2] as number;
    const urut = pompa.has(id)
      ? [201 + (i % 5), 221, 206 + (i % 4), 222, 201 + (i % 5), 223, 206 + (i % 4), 221, 201 + (i % 5), 222, 206 + (i % 4), 223, 201 + (i % 5)]
      : [215, 210 + (i % 5), 215, 201 + i, 206 + (i % 4)];
    urut.forEach((p, k) => tawar.push([id, p, Math.round((awal * (1 + (pompa.has(id) ? 0.22 : 0.14) * k)) / 100000) * 100000, dt(T, 600 + i * 30 + k * 2)]));
  });
  return {
    slug: "lelang-tanpa-lawan",
    title: "Lelang Tanpa Lawan",
    tagline: "Tiga penawar yang selalu menaikkan harga, dan tidak pernah menang.",
    synopsis: "Benda museum yang belum ditemukan ternyata pernah dilelang terbuka. Harganya melonjak karena tiga peserta yang rajin menawar tanpa niat membeli.",
    minutes: 25,
    date: "2027-03-25",
    district: "Niagaraya",
    briefing: `
      **Balai Lelang Niagaraya, Kamis 25 Maret 2027 — 10.15 WIB**

      "Sebelas benda kembali," kata Bu Meutia. "Museum mencatat lima belas yang keluar. Empat benda sudah telanjur *dijual*."

      Katalog lelang tanggal 20 Maret terbuka di mejanya: kompas kapal, lonceng geladak, teropong, peta kulit. Dijual sebagai *barang warisan keluarga*.

      "Harganya gila," kata Bayu. "Tiga kali lipat harga awal lebih. Padahal kata orang yang hadir, ruangannya sepi."

      Bu Meutia mengetuk daftar penawaran. "Harga naik karena ada yang menawar. Cari tahu apakah orang-orang itu benar-benar ingin membeli."
    `,
    tables: [
      w.penduduk(),
      table("lot", "Lot Lelang", "dokumen", "Barang yang dilelang pada 20 Maret 2027.", [["id", "INTEGER", "Nomor lot", "PK"], ["barang", "TEXT", "Nama barang"], ["harga_awal", "INTEGER", "Harga pembuka (rupiah)"]], lot),
      table("peserta", "Peserta Lelang", "orang", "Peserta dan staf yang mendaftarkannya.", [["nomor", "INTEGER", "Nomor peserta", "PK"], ["nik", "TEXT", "NIK peserta", NIK], ["nik_staf", "TEXT", "NIK staf yang mendaftarkan", NIK]], peserta),
      table("penawaran", "Penawaran", "bank", "Setiap angka yang disebut di ruang lelang.", [["id", "INTEGER", "Nomor penawaran", "PK"], ["lot_id", "INTEGER", "Lot", "FK lot.id"], ["nomor_peserta", "INTEGER", "Peserta yang menawar", "FK peserta.nomor"], ["jumlah", "INTEGER", "Rupiah"], ["waktu", "TEXT", "YYYY-MM-DD HH:MM"]], numbered(tawar, 3)),
    ],
    steps: [
      {
        id: "pemenang-lot", title: "Siapa pemenangnya", concepts: ["subquery", "correlated-subquery", "aggregate"], tables: ["penawaran"], rows: 10,
        story: `"Tidak ada kolom pemenang," keluh Bayu. "Pemenang itu yang angkanya paling tinggi *di lotnya sendiri*. Jadi angka pembandingnya berbeda untuk tiap baris."`,
        objective: "Untuk tiap lot, tampilkan lot_id, nomor_peserta, dan jumlah dari penawaran TERTINGGI-nya.",
        solution: `
          SELECT p.lot_id, p.nomor_peserta, p.jumlah
          FROM penawaran AS p
          WHERE p.jumlah = (
            SELECT «MAX(x.jumlah)»
            FROM penawaran AS x
            WHERE x.lot_id = «p.lot_id»
          );`,
        mistakes: [["SELECT p.lot_id, p.nomor_peserta, p.jumlah FROM penawaran AS p WHERE p.jumlah = (SELECT MAX(x.jumlah) FROM penawaran AS x)", "Itu satu penawaran tertinggi dari seluruh lelang. Batasi subquery-nya ke lot yang sama."]],
        h1: "Untuk setiap penawaran, tanyakan: adakah yang lebih tinggi di lot ini?",
        h2: "Subquery `MAX(jumlah)` yang `WHERE`-nya menunjuk ke lot baris luar: `x.lot_id = p.lot_id`.",
        explain: ["Subquery ini dihitung ulang untuk tiap baris luar, karena memakai `p.lot_id`.", "Cara ini disebut subquery berkorelasi."],
        done: "Sepuluh lot, sepuluh pemenang. Nomor 221 sampai 223 tidak ada di antaranya.",
        note: "Pemenang tiap lot",
      },
      {
        id: "harga-melonjak", title: "Harga yang melonjak", concepts: ["join", "group-by", "having", "aggregate"], tables: ["lot", "penawaran"], rows: 4, key: "id",
        story: `"Lelang yang sehat naik setengah, paling-paling dua kali lipat," kata Bu Meutia.`,
        objective: "Tampilkan id lot, barang, dan penawaran tertinggi untuk lot yang penawaran tertingginya LEBIH DARI 3 kali harga_awal.",
        solution: `
          SELECT l.id, l.barang, MAX(p.jumlah) AS akhir
          FROM lot AS l
          JOIN penawaran AS p ON p.lot_id = «l.id»
          GROUP BY l.id, l.barang, l.harga_awal
          HAVING «MAX(p.jumlah)» > 3 * «l.harga_awal»;`,
        mistakes: [["SELECT l.id, l.barang, MAX(p.jumlah) AS akhir FROM lot AS l JOIN penawaran AS p ON p.lot_id = l.id GROUP BY l.id, l.barang, l.harga_awal", "Semua lot masih tampil. Bandingkan harga akhir dengan harga awalnya di HAVING."]],
        h1: "Satu kelompok per lot, lalu bandingkan angka tertingginya dengan harga pembuka.",
        h2: "`GROUP BY` lot dan `HAVING MAX(p.jumlah) > 3 * l.harga_awal`.",
        explain: ["`HAVING` boleh membandingkan hasil hitungan dengan kolom yang ikut dikelompokkan."],
        done: "Empat lot. Persis empat benda museum yang hilang.",
        note: "Lot yang harganya melonjak",
      },
      {
        id: "tak-pernah-menang", title: "Rajin menawar, tak pernah menang", concepts: ["subquery", "correlated-subquery", "group-by", "having", "in", "aggregate"], tables: ["penawaran"], rows: 4, key: "nomor_peserta",
        story: `"Orang yang ingin membeli sesekali menang," kata Bu Meutia. "Orang yang hanya ingin menaikkan harga berhenti tepat sebelum menang."`,
        objective: "Tampilkan nomor_peserta yang menawar 6 KALI ATAU LEBIH tetapi TIDAK PERNAH menjadi penawar tertinggi di lot mana pun, beserta jumlah penawarannya.",
        solution: `
          SELECT nomor_peserta, COUNT(*) AS penawaran
          FROM penawaran
          WHERE nomor_peserta «NOT IN» (
            SELECT p.nomor_peserta
            FROM penawaran AS p
            WHERE p.jumlah = (
              SELECT MAX(x.jumlah) FROM penawaran AS x WHERE x.lot_id = p.lot_id
            )
          )
          GROUP BY «nomor_peserta»
          HAVING COUNT(*) >= «6»;`,
        mistakes: [["SELECT nomor_peserta, COUNT(*) AS penawaran FROM penawaran GROUP BY nomor_peserta HAVING COUNT(*) >= 6", "Pemenang sungguhan ikut tampil. Buang mereka dengan NOT IN."]],
        h1: "Hasil langkah 1 adalah daftar pemenang. Kamu butuh kebalikannya.",
        h2: "`WHERE nomor_peserta NOT IN ( langkah 1, satu kolom )`, lalu `GROUP BY` dan `HAVING`.",
        explain: ["`NOT IN` membuang semua yang ada di daftar.", "Daftarnya dibuat oleh query langkah 1, cukup satu kolom."],
        done: "Empat peserta. Salah satunya Pak Suwarno, pensiunan yang selalu kehabisan uang.",
        note: "Peserta yang tak pernah menang",
      },
      {
        id: "yang-mendaftarkan", title: "Yang mendaftarkan mereka", concepts: ["cte", "join", "group-by", "having", "aggregate", "subquery", "correlated-subquery"], tables: ["penawaran", "peserta", "penduduk"], rows: 1, key: "nama",
        story: `"Ketiga orang itu mengaku dibayar untuk mengangkat papan," kata Bayu setelah menutup telepon. "Mereka tidak tahu nama orangnya. Hanya bahwa ia *yang mendaftarkan kami*."`,
        objective: "Siapa staf yang mendaftarkan LEBIH DARI SATU peserta dari langkah 3? Tampilkan nama staf dan jumlah pesertanya. (Beri nama hasil langkah 3 dengan WITH supaya mudah dibaca.)",
        solution: `
          WITH pajangan AS (
            SELECT nomor_peserta
            FROM penawaran
            WHERE nomor_peserta NOT IN (
              SELECT p.nomor_peserta
              FROM penawaran AS p
              WHERE p.jumlah = (
                SELECT MAX(x.jumlah) FROM penawaran AS x WHERE x.lot_id = p.lot_id
              )
            )
            GROUP BY nomor_peserta
            HAVING COUNT(*) >= 6
          )
          SELECT w.nama, COUNT(*) AS peserta
          FROM pajangan AS j
          JOIN peserta AS s ON s.nomor = «j.nomor_peserta»
          JOIN penduduk AS w ON w.nik = «s.nik_staf»
          GROUP BY w.nik, w.nama
          HAVING «COUNT(*) > 1»;`,
        mistakes: [["SELECT w.nama, COUNT(*) AS peserta FROM peserta AS s JOIN penduduk AS w ON w.nik = s.nik_staf GROUP BY w.nik, w.nama HAVING COUNT(*) > 1", "Semua staf mendaftarkan banyak peserta. Batasi ke peserta dari langkah 3."]],
        h1: "Sambungkan keempat peserta tadi ke staf yang mendaftarkannya, lalu hitung.",
        h2: "`WITH pajangan AS (langkah 3)`, lalu `JOIN peserta` dan `JOIN penduduk` lewat `nik_staf`.",
        explain: ["`WITH nama AS (...)` memberi nama pada sebuah query, lalu dipakai seperti sheet."],
        done: "Pak Suwarno didaftarkan staf lain. Ketiga penawar pajangan didaftarkan orang yang memegang palunya.",
        note: "Staf yang mendaftarkan penawar pajangan",
      },
    ],
    culprit: pelaku.nama,
    wrong: [
      [hobi.nama, "Pak Suwarno sungguh ingin membeli, tapi uang pensiunnya selalu kalah. Ia didaftarkan staf yang berbeda."],
      [staf2.nama, "Rangga mendaftarkan Pak Suwarno, peserta sungguhan yang kurang beruntung."],
      [staf3.nama, "Peserta yang didaftarkan Christine wajar semua; ada yang menang, ada yang berhenti menawar."],
    ],
    defaultWrong: "Orang ini tidak mendaftarkan para penawar yang tak pernah menang itu.",
    subtitle: "Ia memegang palu, dan juga tangan yang menawar.",
    epilogue: `
      Bertha Nainggolan meletakkan palu lelangnya di meja seperti pistol yang diserahkan.

      "Pembelinya sudah ditentukan sejak awal," katanya. "Lelang itu hanya supaya bendanya punya *surat*. Barang yang dibeli di lelang resmi, siapa yang akan bertanya asalnya?" Harga yang melonjak pun disengaja: makin mahal di kuitansi, makin sah kelihatannya.

      Keempat pemenang ternyata hanya nama pinjaman. Barangnya dikirim ke satu alamat, sebuah gudang sewa.

      "Tahu siapa pembelinya?" tanya Bu Meutia.

      Bertha menggeleng. "Kami memanggilnya *Kolektor*. Ia hanya pernah meminta satu hal yang aneh." Ia mengernyit. "Suhu gudangnya harus delapan belas derajat. Tidak boleh lebih, tidak boleh kurang."
    `,
  };
}

// ─────────────────────────── Bab 10 ───────────────────────────
function bab10(): ChapterDef {
  const w = world(81010);
  const pelaku = w.orang("Valentinus Kurniadi", "L", "1986-06-06", "Penjaga galeri", "Candrawati");
  const farmasi = w.orang("Diah Permatasari", "P", "1980-04-19", "Apoteker", "Tirtamaya");
  const anggur = w.orang("Robert Tanoto", "L", "1972-12-30", "Importir minuman", "Niagaraya");
  const ikan = w.orang("Mahmud Effendi", "L", "1958-11-11", "Juragan ikan", "Pelabuhan Lama");
  const lain = w.warga(8);
  const sewa: [{ nik: string }, string][] = [
    [lain[0]!, "Perabot kantor"], [farmasi, "Obat-obatan"], [lain[1]!, "Suku cadang motor"], [ikan, "Ikan beku"], [lain[2]!, "Arsip kertas"], [pelaku, "Perabot bekas"],
    [lain[3]!, "Pakaian"], [anggur, "Minuman botol"], [lain[4]!, "Mainan anak"], [lain[5]!, "Alat pesta"], [lain[6]!, "Bibit tanaman"], [lain[7]!, "Buku pelajaran"],
  ];
  const u = (i: number) => `U-${pad(i + 1)}`;
  const S = "2027-03-22";
  const sensor: Sql[][] = [];
  const akses: Sql[][] = [];
  sewa.forEach(([o], i) => {
    for (let d = 0; d < 5; d++)
      for (const j of [2, 6, 10, 14, 18, 22]) {
        const siang = Math.sin(((j - 8) / 24) * 2 * Math.PI);
        const suhu = [1, 5, 7].includes(i) ? 18 + w.int(-4, 4) / 10 : i === 3 ? -12 + w.int(-15, 15) / 10 : i === 10 ? 18 + siang * 5 + w.int(-5, 5) / 10 : 28 + siang * 3 + w.int(-6, 6) / 10;
        sensor.push([u(i), dt(hari(S, d), j * 60), Math.round(suhu * 10) / 10]);
      }
    // Kunjungan siang yang wajar.
    for (let k = 0; k < w.int(3, 6); k++) akses.push([u(i), dt(hari(S, w.int(0, 4)), w.int(480, 1020)), o.nik]);
    // Dini hari: gudang ikan (bongkar muat) dan unit pelaku.
    if (i === 3) for (let d = 0; d < 5; d++) akses.push([u(i), dt(hari(S, d), 180 + w.int(0, 50)), o.nik]);
    if (i === 5) for (const d of [0, 1, 3, 4]) akses.push([u(i), dt(hari(S, d), 65 + w.int(0, 100)), o.nik]);
    if (i === 7) akses.push([u(i), dt(hari(S, 2), 15), o.nik]);
  });
  return {
    slug: "gudang-delapan-belas-derajat",
    title: "Gudang Delapan Belas Derajat",
    tagline: "Perabot bekas tidak butuh pendingin.",
    synopsis: "Dua belas unit gudang sewa, satu di antaranya menyimpan koleksi curian. Sensor suhu dan jam pintunya lebih jujur daripada kontrak sewanya.",
    minutes: 24,
    date: "2027-03-29",
    district: "Pelabuhan Lama",
    briefing: `
      **Gudang Sewa Pelabuhan Lama, Senin 29 Maret 2027 — 06.20 WIB**

      Dua belas pintu besi berjajar, semuanya abu-abu, semuanya terkunci.

      "Saya tidak punya izin membuka semuanya," kata Bu Meutia. "Hakim hanya memberi *satu* pintu. Kalau kita salah pilih, Kolektor akan tahu dan barangnya pindah malam ini juga."

      "Setiap unit punya sensor suhu," kata Bayu, "dicatat enam kali sehari. Pintunya juga mencatat siapa yang membuka, dan jam berapa."

      Bu Meutia mengusap embun dari salah satu pintu. "Delapan belas derajat, tidak lebih, tidak kurang. Orang yang merawat barang curian dengan sebaik itu pasti sering menengoknya."
    `,
    tables: [
      w.penduduk(),
      table("unit", "Unit Gudang", "peta", "Unit gudang dan penyewanya.", [["kode", "TEXT", "Kode unit", "PK"], ["nik_penyewa", "TEXT", "NIK penyewa", NIK], ["isi", "TEXT", "Isi menurut kontrak sewa"]], sewa.map(([o, isi], i) => [u(i), o.nik, isi])),
      table("sensor", "Sensor Suhu", "dokumen", "Suhu tiap unit, enam kali sehari.", [["id", "INTEGER", "Nomor catatan", "PK"], ["unit", "TEXT", "Kode unit", "FK unit.kode"], ["waktu", "TEXT", "YYYY-MM-DD HH:MM"], ["suhu", "REAL", "Derajat Celsius"]], numbered(sensor, 1)),
      table("akses", "Log Pintu Unit", "kamera", "Pembukaan pintu unit.", [["id", "INTEGER", "Nomor log", "PK"], ["unit", "TEXT", "Kode unit", "FK unit.kode"], ["waktu", "TEXT", "YYYY-MM-DD HH:MM"], ["nik", "TEXT", "NIK yang membuka", NIK]], numbered(akses, 1)),
    ],
    steps: [
      {
        id: "rata-rata-suhu", title: "Rata-rata delapan belas", concepts: ["group-by", "having", "aggregate", "between"], tables: ["sensor"], rows: 4, key: "unit",
        story: `"Mulai dari rata-ratanya," kata Bu Meutia. "Buang yang jelas-jelas panas dan yang jelas-jelas beku."`,
        objective: "Tampilkan unit dan rata-rata suhunya, hanya untuk unit yang rata-ratanya ANTARA 17 dan 19 derajat.",
        solution: `
          SELECT unit, AVG(suhu) AS rata
          FROM sensor
          GROUP BY «unit»
          HAVING «AVG(suhu)» BETWEEN 17 AND 19;`,
        mistakes: [["SELECT unit, AVG(suhu) AS rata FROM sensor GROUP BY unit", "Semua unit masih tampil. Saring rata-ratanya dengan HAVING."]],
        h1: "Hitung rata-rata per unit, lalu saring rata-ratanya.",
        h2: "`GROUP BY unit` dan `HAVING AVG(suhu) BETWEEN 17 AND 19`.",
        explain: ["`AVG` menghitung rata-rata.", "`BETWEEN` bisa dipakai untuk hasil hitungan di `HAVING`."],
        done: "Empat unit. Tapi rata-rata bisa menipu: panas di siang hari, dingin di malam hari, rata-ratanya tetap delapan belas.",
        note: "Unit bersuhu rata-rata 18",
      },
      {
        id: "suhu-stabil", title: "Tidak lebih, tidak kurang", concepts: ["group-by", "having", "aggregate"], tables: ["sensor"], rows: 3, key: "unit",
        story: `"Kolektor bilang tidak boleh lebih dan tidak boleh kurang," Bayu mengingatkan. "Berarti selisih tertinggi dan terendahnya harus kecil."`,
        objective: "Dari unit yang rata-ratanya antara 17 dan 19, tampilkan yang selisih suhu tertinggi dan terendahnya TIDAK LEBIH DARI 1 derajat. Kolom: unit dan selisihnya.",
        solution: `
          SELECT unit, «MAX(suhu) - MIN(suhu)» AS selisih
          FROM sensor
          GROUP BY unit
          HAVING AVG(suhu) BETWEEN 17 AND 19
             AND «MAX(suhu) - MIN(suhu)» <= 1;`,
        mistakes: [["SELECT unit, MAX(suhu) - MIN(suhu) AS selisih FROM sensor GROUP BY unit HAVING AVG(suhu) BETWEEN 17 AND 19", "Unit bibit tanaman masih ikut: siang panas, malam dingin. Batasi selisihnya."]],
        h1: "Dua syarat untuk kelompok yang sama.",
        h2: "Tambahkan `AND MAX(suhu) - MIN(suhu) <= 1` di `HAVING`.",
        explain: ["`HAVING` boleh berisi beberapa syarat yang digabung `AND`."],
        done: "Tiga unit dijaga seteliti itu.",
        note: "Unit bersuhu stabil",
      },
      {
        id: "dini-hari", title: "Pengunjung dini hari", concepts: ["date-time", "case", "group-by", "having", "aggregate"], tables: ["akses"], rows: 2, key: "unit",
        story: `"Sekarang pintunya," kata Bu Meutia. "Siapa yang datang ketika penjaga gudang tidur?"`,
        objective: "Untuk tiap unit, hitung berapa kali pintunya dibuka antara pukul 00 dan 04 (jam 0 sampai 4). Tampilkan unit dan jumlahnya, hanya yang 3 KALI ATAU LEBIH.",
        solution: `
          SELECT unit,
                 SUM(CASE WHEN CAST(strftime('«%H»', waktu) AS INTEGER) «<= 4» THEN 1 ELSE 0 END) AS dini_hari
          FROM akses
          GROUP BY unit
          HAVING dini_hari >= «3»;`,
        pass: ["SELECT unit, COUNT(*) FROM akses WHERE time(waktu) < '05:00' GROUP BY unit HAVING COUNT(*) >= 3"],
        mistakes: [["SELECT unit, COUNT(*) AS dini_hari FROM akses GROUP BY unit HAVING COUNT(*) >= 3", "Kunjungan siang hari ikut terhitung. Ambil jamnya dengan strftime('%H', waktu)."]],
        h1: "Ambil jamnya dari kolom waktu, lalu hitung hanya yang dini hari.",
        h2: "`strftime('%H', waktu)` menghasilkan jam. Hitung dengan `SUM(CASE WHEN ... THEN 1 ELSE 0 END)`.",
        explain: ["`strftime('%H', waktu)` mengambil jam sebagai teks dua angka; `CAST` mengubahnya menjadi angka.", "Cara lain: saring dulu dengan `WHERE time(waktu) < '05:00'`."],
        done: "Dua unit. Salah satunya gudang ikan, yang memang bongkar muat sebelum subuh.",
        note: "Unit yang dibuka dini hari",
      },
      {
        id: "satu-pintu", title: "Satu pintu", concepts: ["subquery", "in", "join", "date-time"], tables: ["unit", "sensor", "akses", "penduduk"], rows: 1, key: "nama",
        story: `Bu Meutia mengeluarkan surat izin. Kolom nomor unitnya masih kosong. "Satu pintu," katanya. "Yang mana?"`,
        objective: "Tampilkan kode unit, nama penyewa, dan isi menurut kontrak untuk unit yang suhunya stabil (langkah 2) DAN dibuka dini hari 3 kali atau lebih (langkah 3).",
        solution: `
          SELECT u.kode, w.nama, u.isi
          FROM unit AS u
          JOIN penduduk AS w ON w.nik = «u.nik_penyewa»
          WHERE u.kode IN (
              SELECT unit FROM sensor
              GROUP BY unit
              HAVING AVG(suhu) BETWEEN 17 AND 19
                 AND MAX(suhu) - MIN(suhu) <= «1»
            )
            AND u.kode IN (
              SELECT unit FROM akses
              WHERE time(waktu) < '«05:00»'
              GROUP BY unit
              HAVING COUNT(*) >= 3
            );`,
        mistakes: [["SELECT u.kode, w.nama, u.isi FROM unit AS u JOIN penduduk AS w ON w.nik = u.nik_penyewa WHERE u.kode IN (SELECT unit FROM sensor GROUP BY unit HAVING AVG(suhu) BETWEEN 17 AND 19 AND MAX(suhu) - MIN(suhu) <= 1)", "Tiga unit, termasuk gudang obat dan minuman yang memang butuh pendingin. Tambahkan syarat dini hari."]],
        h1: "Dua daftar unit dari dua langkah sebelumnya, dan kamu butuh yang ada di keduanya.",
        h2: "Dua syarat `u.kode IN (SELECT unit ...)`, digabung `AND`.",
        explain: ["Setiap subquery menghasilkan satu daftar kode unit."],
        done: "Isi menurut kontrak: perabot bekas. Bayu menuliskan nomornya di surat izin.",
        note: "Unit penyimpanan koleksi",
      },
    ],
    culprit: pelaku.nama,
    wrong: [
      [farmasi.nama, "Bu Diah menyimpan obat yang memang harus dingin, dan hanya datang di jam kerja."],
      [anggur.nama, "Pak Robert menyimpan minuman botol. Ia hanya sekali datang lewat tengah malam."],
      [ikan.nama, "Pak Mahmud datang sebelum subuh untuk bongkar muat ikan. Suhu gudangnya jauh di bawah nol."],
    ],
    defaultWrong: "Unit orang ini tidak memenuhi keduanya: suhu stabil 18 derajat dan sering dibuka dini hari.",
    subtitle: "Ia menjaga barang curian lebih baik daripada museumnya.",
    epilogue: `
      Pintu U-06 terbuka dengan desis pelan. Di dalamnya bukan gudang, melainkan ruang pamer: rak kayu, lampu redup, dan satu kursi kulit menghadap ke tengah.

      Kompas, lonceng, dan peta kulit ada di sana. Teropongnya tidak.

      Valentinus Kurniadi duduk di lantai dengan sarung tangan putih. "Saya hanya merawatnya," katanya. "Beliau datang malam-malam, duduk satu jam di kursi itu, lalu pulang. Saya tidak boleh menatap wajahnya."

      Di dinding menempel selembar jadwal pengapalan. Semua benda ini akan dikirim ke luar negeri tanggal 9 April.

      "Barang antik tidak bisa keluar tanpa surat bea cukai," kata Bayu.

      "Kalau begitu," kata Bu Meutia, "seseorang sudah menyiapkan suratnya."
    `,
  };
}

// ─────────────────────────── Bab 11 ───────────────────────────
function bab11(): ChapterDef {
  const w = world(81111);
  const pelaku = w.orang("Edwin Manuputty", "L", "1978-09-27", "Petugas bea cukai", "Pelabuhan Lama");
  const ptg = [pelaku, w.orang("Wahidah Nasution", "P", "1985-03-18", "Petugas bea cukai", "Pelabuhan Lama"), w.orang("Ignas Tukan", "L", "1992-08-01", "Petugas bea cukai", "Gerbang Timur"), w.orang("Sri Mulyanti", "P", "1974-12-24", "Petugas bea cukai", "Niagaraya")];
  w.warga(10);
  const S = "2027-03-01";
  const barang = ["Kopi biji", "Kerajinan rotan", "Kain tenun", "Kertas daur ulang", "Teh kering", "Mebel jati"];
  const surat: [string, string, string, number, string][] = [];
  const kotor = (s: string) => w.pick([s.toLowerCase(), ` ${s}`, `${s} `, s.toLowerCase() + " ", s]);
  for (let i = 0; i < 70; i++) surat.push([hari(S, Math.floor(i / 3)), w.rand() < 0.3 ? kotor(`SJ-${1040 + i}`) : `SJ-${1040 + i}`, w.pick(barang), w.int(20, 180) * 10, ptg[i % 4]!.nik]);
  // Kembaran: 4 dari Edwin (berat berbeda jauh), 1 salah ketik Wahidah, 1 salinan sama persis oleh Ignas.
  const asli = (i: number) => surat[i]!;
  const kembar: [number, number, { nik: string }, string][] = [[9, 240, pelaku, "sj"], [22, 310, pelaku, " s"], [38, 185, pelaku, "sj"], [55, 270, pelaku, "s "], [30, 70, ptg[1]!, "sj"], [47, 0, ptg[2]!, " s"]];
  for (const [i, beda, o, gaya] of kembar) {
    const no = `SJ-${1040 + i}`;
    surat.push([hari(asli(i)[0], 2), gaya === "sj" ? no.toLowerCase() : gaya === " s" ? ` ${no}` : `${no} `, asli(i)[2], asli(i)[3] + beda, o.nik]);
  }
  // Pastikan surat asli kembaran tidak berasal dari Edwin sendiri, supaya "petugas pertama" beragam.
  kembar.forEach(([i], k) => (asli(i)[4] = ptg[1 + (k % 3)]!.nik));
  return {
    slug: "surat-jalan-kembar",
    title: "Surat Jalan Kembar",
    tagline: "Satu nomor surat, dua muatan yang berbeda.",
    synopsis: "Surat ekspor yang sah dipakai dua kali: sekali untuk kopi, sekali untuk sesuatu yang lebih berat. Nomornya sengaja ditulis sedikit berbeda supaya komputer tidak curiga.",
    minutes: 25,
    date: "2027-04-02",
    district: "Pelabuhan Lama",
    briefing: `
      **Kantor Bea Cukai Pelabuhan Karang, Jumat 2 April 2027 — 13.30 WIB**

      "Tidak ada nomor ganda," kata kepala kantor dengan yakin. "Sistem kami menolaknya."

      Bayu memutar layar. "Sistem Anda menganggap \`SJ-1049\` dan \`sj-1049\` itu berbeda. Dan \`SJ-1049\` dengan spasi di depannya, berbeda lagi."

      Kepala kantor itu duduk perlahan.

      "Surat yang sah dipinjam nomornya," kata Bu Meutia. "Kopi lewat duluan, lalu dua hari kemudian *kopi* yang sama lewat lagi, tapi lebih berat. Rapikan dulu tulisannya: \`TRIM\` membuang spasi, \`UPPER\` menyamakan huruf. Baru bandingkan."
    `,
    tables: [
      w.penduduk(),
      table("surat_jalan", "Surat Jalan Ekspor", "dokumen", "Surat jalan yang disahkan petugas, Maret 2027.", [["id", "INTEGER", "Nomor catatan", "PK"], ["tanggal", "TEXT", "YYYY-MM-DD"], ["no_surat", "TEXT", "Nomor surat, sesuai ketikan petugas"], ["barang", "TEXT", "Isi menurut surat"], ["berat_kg", "INTEGER", "Berat di timbangan pelabuhan"], ["nik_petugas", "TEXT", "NIK petugas yang mengesahkan", NIK]], numbered(surat)),
    ],
    steps: [
      {
        id: "nomor-rapi", title: "Rapikan nomornya", concepts: ["string-fn", "group-by", "having", "aggregate"], tables: ["surat_jalan"], rows: 6,
        story: `"Samakan dulu bentuknya," kata Bayu. "Setelah itu kembarannya akan muncul sendiri."`,
        objective: "Rapikan no_surat dengan TRIM dan UPPER, lalu tampilkan nomor yang muncul LEBIH DARI SEKALI beserta jumlahnya.",
        solution: `
          SELECT «UPPER(TRIM(no_surat))» AS nomor, COUNT(*) AS jumlah
          FROM surat_jalan
          GROUP BY «nomor»
          HAVING COUNT(*) > «1»;`,
        mistakes: [["SELECT UPPER(no_surat) AS nomor, COUNT(*) AS jumlah FROM surat_jalan GROUP BY nomor HAVING COUNT(*) > 1", "Huruf besarnya sudah sama, tapi spasinya belum dibuang. Tambahkan TRIM."], ["SELECT TRIM(no_surat) AS nomor, COUNT(*) AS jumlah FROM surat_jalan GROUP BY nomor HAVING COUNT(*) > 1", "Spasinya sudah hilang, tapi huruf besar-kecilnya belum sama. Tambahkan UPPER."]],
        h1: "Kelompokkan menurut nomor yang sudah dirapikan, bukan yang asli.",
        h2: "`UPPER(TRIM(no_surat))`, `GROUP BY` hasilnya, `HAVING COUNT(*) > 1`.",
        explain: ["`TRIM` membuang spasi di awal dan akhir.", "`UPPER` mengubah semua huruf menjadi besar.", "Fungsi boleh ditumpuk: yang di dalam dikerjakan lebih dulu."],
        done: "Enam nomor kembar. Kepala kantor itu meminta segelas air.",
        note: "Nomor surat kembar",
      },
      {
        id: "berat-berbeda", title: "Berat yang berbeda", concepts: ["self-join", "string-fn", "join"], tables: ["surat_jalan"], rows: 5,
        story: `"Bisa jadi hanya dicetak ulang," kata Bu Meutia. "Kalau beratnya sama persis, itu salinan. Kalau berbeda, itu muatan lain."`,
        objective: "Sambungkan surat_jalan dengan dirinya sendiri: nomor (yang sudah dirapikan) sama, id pertama lebih kecil dari id kedua, dan berat_kg BERBEDA. Tampilkan id pertama, id kedua, dan selisih beratnya (kedua dikurangi pertama).",
        solution: `
          SELECT a.id, b.id, b.berat_kg - a.berat_kg AS selisih
          FROM surat_jalan AS a
          JOIN surat_jalan AS b
            ON UPPER(TRIM(b.no_surat)) = «UPPER(TRIM(a.no_surat))»
           AND a.id «<» b.id
          WHERE b.berat_kg «<>» a.berat_kg;`,
        mistakes: [["SELECT a.id, b.id, b.berat_kg - a.berat_kg AS selisih FROM surat_jalan AS a JOIN surat_jalan AS b ON UPPER(TRIM(b.no_surat)) = UPPER(TRIM(a.no_surat)) AND a.id < b.id", "Salinan yang sama persis ikut tampil. Ambil hanya yang beratnya berbeda."], ["SELECT a.id, b.id, b.berat_kg - a.berat_kg AS selisih FROM surat_jalan AS a JOIN surat_jalan AS b ON b.no_surat = a.no_surat AND a.id < b.id WHERE b.berat_kg <> a.berat_kg", "Nomor aslinya ditulis berbeda, jadi tidak ada yang cocok. Rapikan kedua sisinya."]],
        h1: "Satu sheet dipakai dua kali: surat pertama dan surat kedua.",
        h2: "Self-join dengan `UPPER(TRIM(...))` di kedua sisi, `a.id < b.id`, lalu bandingkan beratnya.",
        explain: ["Fungsi boleh dipakai di dalam `ON`.", "`a.id < b.id` membuat tiap pasangan muncul sekali."],
        done: "Lima pasang. Muatan keduanya selalu lebih berat.",
        note: "Surat kembar beda berat",
      },
      {
        id: "dua-petugas", title: "Petugas pertama, petugas kedua", concepts: ["self-join", "string-fn", "join"], tables: ["surat_jalan", "penduduk"], rows: 5,
        story: `"Siapa yang mengesahkan surat pertama, dan siapa yang kedua?" tanya Bu Meutia. "Sandingkan namanya."`,
        objective: "Untuk kelima pasangan itu, tampilkan nomor surat yang sudah dirapikan, nama petugas surat PERTAMA, dan nama petugas surat KEDUA.",
        solution: `
          SELECT UPPER(TRIM(a.no_surat)) AS nomor, pertama.nama AS petugas_pertama, kedua.nama AS petugas_kedua
          FROM surat_jalan AS a
          JOIN surat_jalan AS b
            ON UPPER(TRIM(b.no_surat)) = UPPER(TRIM(a.no_surat))
           AND a.id < b.id
          JOIN penduduk AS pertama ON pertama.nik = «a.nik_petugas»
          JOIN penduduk AS kedua ON kedua.nik = «b.nik_petugas»
          WHERE b.berat_kg <> a.berat_kg;`,
        mistakes: [["SELECT UPPER(TRIM(a.no_surat)) AS nomor, w.nama AS petugas_pertama, w.nama AS petugas_kedua FROM surat_jalan AS a JOIN surat_jalan AS b ON UPPER(TRIM(b.no_surat)) = UPPER(TRIM(a.no_surat)) AND a.id < b.id JOIN penduduk AS w ON w.nik = a.nik_petugas WHERE b.berat_kg <> a.berat_kg", "Kedua kolom berisi petugas yang sama. Sambungkan penduduk dua kali dengan alias berbeda."]],
        h1: "Dua surat, dua NIK petugas, jadi penduduk disambung dua kali.",
        h2: "`JOIN penduduk AS pertama` lewat `a.nik_petugas`, dan `AS kedua` lewat `b.nik_petugas`.",
        explain: ["Satu query boleh memakai dua sheet, masing-masing dua kali."],
        done: "Petugas pertamanya bermacam-macam. Petugas keduanya hampir selalu sama.",
        note: "Petugas surat kembar",
      },
      {
        id: "yang-mengulang", title: "Bukan salah ketik", concepts: ["self-join", "string-fn", "join", "group-by", "having", "aggregate"], tables: ["surat_jalan", "penduduk"], rows: 1, key: "nama",
        story: `Bu Wahidah mengangkat tangan. "Satu itu saya. Saya salah mengetik nomornya, dan sudah saya laporkan." Bu Meutia mengangguk. "Satu kali itu salah ketik."`,
        objective: "Siapa petugas yang mengesahkan surat KEDUA yang beratnya berbeda LEBIH DARI SEKALI? Tampilkan nama, jumlah surat, dan total selisih beratnya.",
        solution: `
          SELECT w.nama, COUNT(*) AS surat, SUM(b.berat_kg - a.berat_kg) AS total_selisih
          FROM surat_jalan AS a
          JOIN surat_jalan AS b
            ON UPPER(TRIM(b.no_surat)) = UPPER(TRIM(a.no_surat))
           AND a.id < b.id
          JOIN penduduk AS w ON w.nik = «b.nik_petugas»
          WHERE b.berat_kg <> a.berat_kg
          GROUP BY «w.nik, w.nama»
          HAVING «COUNT(*) > 1»;`,
        mistakes: [["SELECT w.nama, COUNT(*) AS surat, SUM(b.berat_kg - a.berat_kg) AS total_selisih FROM surat_jalan AS a JOIN surat_jalan AS b ON UPPER(TRIM(b.no_surat)) = UPPER(TRIM(a.no_surat)) AND a.id < b.id JOIN penduduk AS w ON w.nik = a.nik_petugas WHERE b.berat_kg <> a.berat_kg GROUP BY w.nik, w.nama HAVING COUNT(*) > 1", "Itu petugas surat PERTAMA, yang suratnya dipinjam. Pakai petugas dari surat kedua."], ["SELECT w.nama, COUNT(*) AS surat, SUM(b.berat_kg - a.berat_kg) AS total_selisih FROM surat_jalan AS a JOIN surat_jalan AS b ON UPPER(TRIM(b.no_surat)) = UPPER(TRIM(a.no_surat)) AND a.id < b.id JOIN penduduk AS w ON w.nik = b.nik_petugas WHERE b.berat_kg <> a.berat_kg GROUP BY w.nik, w.nama", "Bu Wahidah yang salah ketik sekali ikut tampil. Saring dengan HAVING."]],
        h1: "Kelompokkan pasangan tadi menurut petugas surat keduanya.",
        h2: "`GROUP BY` petugas kedua, `COUNT(*)`, `SUM(selisih)`, lalu `HAVING`.",
        explain: ["Self-join menghasilkan satu baris per pasangan, jadi `COUNT(*)` menghitung pasangan."],
        done: "Empat surat pinjaman, satu ton lebih muatan yang tidak pernah diperiksa.",
        note: "Petugas surat pinjaman",
      },
    ],
    culprit: pelaku.nama,
    wrong: [
      [ptg[1]!.nama, "Bu Wahidah hanya sekali salah mengetik nomor, dan sudah melaporkannya sendiri."],
      [ptg[2]!.nama, "Ignas mencetak ulang satu surat yang sama persis. Beratnya tidak berubah."],
      [ptg[3]!.nama, "Surat Bu Sri justru yang dipinjam nomornya."],
    ],
    defaultWrong: "Orang ini tidak berulang kali mengesahkan surat kembar dengan berat berbeda.",
    subtitle: "Satu spasi di depan nomor, dan satu ton lewat begitu saja.",
    epilogue: `
      "Saya kira itu patung taman," kata Edwin Manuputty. Tidak ada yang mempercayainya, termasuk dirinya sendiri.

      Kiriman 9 April dibatalkan. Di dalam laci Edwin ada empat amplop pembayaran, dan pada setiap amplop tertera logo yang sama: sebuah yayasan amal.

      Bayu mencarinya di internet, lalu terdiam. "Yayasan ini menyumbang perbaikan atap Museum Bahari. Tahun lalu. Nama pendirinya ada di plakat dekat pintu masuk."

      Bu Meutia memejamkan mata. "Sebelas orang," katanya.

      "Apa?"

      "Kurator itu bilang hanya sebelas orang yang benar-benar melihat meriam itu tahun lalu. Aku ingin tahu siapa kesebelas orang itu. Ambil buku tamu museum."
    `,
  };
}

// ─────────────────────────── Bab 12 ───────────────────────────
function bab12(): ChapterDef {
  const w = world(81212);
  const pelaku = w.orang("Adrian Sastrowijoyo", "L", "1961-01-19", "Ketua yayasan amal", "Candrawati");
  const tiga = [w.orang("Bertha Nainggolan", "P", "1981-07-17", "Juru lelang", "Niagaraya"), w.orang("Valentinus Kurniadi", "L", "1986-06-06", "Penjaga galeri", "Candrawati"), w.orang("Edwin Manuputty", "L", "1978-09-27", "Petugas bea cukai", "Pelabuhan Lama")];
  const katering = w.orang("Hartono Salim", "L", "1969-05-25", "Pengusaha katering", "Niagaraya");
  const guru = w.orang("Yustina Kelen", "P", "1987-10-07", "Guru sejarah", "Tirtamaya");
  const teknisi = w.orang("Bagas Wicaksono", "L", "1995-02-11", "Teknisi pendingin", "Pelabuhan Lama");
  const pelukis = w.orang("Laras Kinasih", "P", "1993-08-30", "Pelukis", "Candrawati");
  const lain = w.warga(40);
  const bayar: Sql[][] = [];
  const kirim = (a: { nik: string }, b: { nik: string }, t: string, j: number) => bayar.push([t, a.nik, b.nik, j]);
  tiga.forEach((o, i) => [0, 1, 2].forEach((k) => kirim(pelaku, o, hari("2027-01-12", k * 24 + i * 5), (40 + i * 15 + k * 5) * 1_000_000)));
  tiga.forEach((o, i) => kirim(katering, o, hari("2027-02-10", i * 9), 350_000 + i * 50_000));
  kirim(guru, tiga[0]!, "2027-02-22", 500_000);
  kirim(teknisi, tiga[1]!, "2027-03-03", 250_000);
  for (let i = 0; i < 60; i++) {
    const a = w.pick(lain);
    const b = w.pick([...lain, tiga[0]!, tiga[1]!]);
    if (a !== b) kirim(a, b, hari("2027-01-05", w.int(0, 80)), w.int(2, 90) * 50_000);
  }
  // Empat malam lelang (Sabtu); esoknya Kolektor memeriksa unit gudang.
  const lelang = ["2027-01-16", "2027-02-06", "2027-02-27", "2027-03-20"];
  const kunjung: Sql[][] = [];
  const buka = (o: { nik: string }, t: string, m: number) => kunjung.push([dt(t, m), o.nik]);
  lelang.forEach((t, i) => {
    buka(pelaku, hari(t, 1), 1290 + i * 7);
    buka(tiga[1]!, hari(t, 1), 480 + i * 11);
    if (i !== 2) buka(teknisi, hari(t, 1), 600 + i * 20);
    buka(teknisi, hari(t, 9), 600 + i * 9);
    buka(tiga[1]!, hari(t, 6), 490);
  });
  // Buku tamu museum: Kolektor tiap Kamis; guru tiap Kamis pagi mengantar murid; pelukis sering, hari acak.
  const tamu: Sql[][] = [];
  const kamis = Array.from({ length: 10 }, (_, i) => hari("2027-01-07", i * 7));
  kamis.forEach((t, i) => {
    tamu.push([t, pelaku.nik, "Ruang Meriam"]);
    if (i !== 4) tamu.push([t, guru.nik, "Ruang Peta"]);
  });
  for (let i = 0; i < 12; i++) tamu.push([hari("2027-01-06", i * 5 + (i % 2)), pelukis.nik, "Ruang Meriam"]);
  for (let i = 0; i < 90; i++) tamu.push([hari("2027-01-05", w.int(0, 70)), w.pick(lain).nik, w.pick(["Ruang Peta", "Ruang Meriam", "Ruang Kapal"])]);
  return {
    slug: "kursi-kulit-di-gudang",
    title: "Kursi Kulit di Gudang",
    tagline: "Ia datang ke museum setiap Kamis, dan memilih.",
    synopsis: "Kolektor membayar juru lelang, menengok gudangnya sehari setelah tiap lelang, dan duduk di depan meriam setiap Kamis. Tiga kebiasaan, satu orang.",
    minutes: 30,
    date: "2027-04-06",
    district: "Candrawati",
    briefing: `
      **Kantor Unit Rel, Selasa 6 April 2027 — 19.00 WIB**

      "Yayasan itu punya dua ratus donatur dan tiga belas pengurus," kata Bayu. "Uangnya bisa milik siapa saja. Pengacara mereka sudah menelepon dua kali."

      Bu Meutia menutup tirai. "Kalau begitu kita tidak menuduh yayasannya. Kita mencari *orangnya*."

      Ia menuliskan tiga hal di papan. *Ia membayar ketiganya. Ia menengok gudang sehari setelah lelang. Ia datang ke museum untuk memilih.*

      "Orang bisa menyembunyikan nama," katanya. "Kebiasaan jauh lebih sulit disembunyikan."

      Di bawah jendela, *Argo Wiralaga* menunggu sinyal hijau.
    `,
    tables: [
      w.penduduk(),
      table("tersangka", "Tiga Tersangka Terakhir", "orang", "Pelaku tiga kasus sebelumnya.", [["bab", "INTEGER", "Nomor kasus", "PK"], ["nik", "TEXT", "NIK", NIK], ["peran", "TEXT", "Peran"]], tiga.map((o, i) => [9 + i, o.nik, ["Juru lelang", "Penjaga koleksi", "Pengesah surat"][i]!])),
      table("pembayaran", "Pembayaran", "bank", "Transfer Januari–Maret 2027.", [["id", "INTEGER", "Nomor transfer", "PK"], ["tanggal", "TEXT", "YYYY-MM-DD"], ["nik_pengirim", "TEXT", "NIK pengirim", NIK], ["nik_penerima", "TEXT", "NIK penerima", NIK], ["jumlah", "INTEGER", "Rupiah"]], numbered(bayar)),
      table("lelang", "Malam Lelang", "peta", "Malam lelang yang dipimpin Bertha.", [["id", "INTEGER", "Nomor", "PK"], ["tanggal", "TEXT", "YYYY-MM-DD"]], lelang.map((t, i) => [i + 1, t])),
      table("pintu_gudang", "Pintu Unit U-06", "kamera", "Orang yang membuka unit U-06.", [["id", "INTEGER", "Nomor log", "PK"], ["waktu", "TEXT", "YYYY-MM-DD HH:MM"], ["nik", "TEXT", "NIK", NIK]], numbered(kunjung)),
      table("tamu_museum", "Buku Tamu Museum", "buku", "Pengunjung Museum Bahari dan ruang yang dituju.", [["id", "INTEGER", "Nomor", "PK"], ["tanggal", "TEXT", "YYYY-MM-DD"], ["nik", "TEXT", "NIK pengunjung", NIK], ["ruang", "TEXT", "Ruang yang dituju"]], numbered(tamu)),
    ],
    steps: [
      {
        id: "membayar-ketiganya", title: "Yang membayar ketiganya", concepts: ["join", "group-by", "having", "aggregate"], tables: ["pembayaran", "tersangka", "penduduk"], rows: 2, key: "nama",
        story: `"Mulai dari uangnya," kata Bu Meutia. "Selalu dari uangnya."`,
        objective: "Siapa yang pernah mengirim uang ke KETIGA orang di sheet tersangka? Tampilkan nama dan total uang yang dikirim ke mereka.",
        solution: `
          SELECT w.nama, SUM(p.jumlah) AS total
          FROM pembayaran AS p
          JOIN tersangka AS s ON s.nik = «p.nik_penerima»
          JOIN penduduk AS w ON w.nik = «p.nik_pengirim»
          GROUP BY w.nik, w.nama
          HAVING «COUNT(DISTINCT p.nik_penerima)» = 3;`,
        mistakes: [["SELECT w.nama, SUM(p.jumlah) AS total FROM pembayaran AS p JOIN tersangka AS s ON s.nik = p.nik_penerima JOIN penduduk AS w ON w.nik = p.nik_pengirim GROUP BY w.nik, w.nama HAVING COUNT(*) >= 1", "Yang membayar satu orang saja ikut tampil. Hitung penerima berbedanya: harus 3."]],
        h1: "Batasi penerima ke tersangka, kelompokkan per pengirim, hitung penerima berbedanya.",
        h2: "`JOIN tersangka` lewat penerima, `JOIN penduduk` lewat pengirim, `HAVING COUNT(DISTINCT ...) = 3`.",
        explain: ["`SUM` dan `COUNT(DISTINCT ...)` boleh menghitung hal berbeda di kelompok yang sama."],
        done: "Dua nama: seorang pengusaha katering dengan jumlah receh, dan seseorang yang mengirim ratusan juta.",
        note: "Pembayar ketiga tersangka",
      },
      {
        id: "sehari-setelah", title: "Sehari setelah lelang", concepts: ["cte", "date-time", "join", "group-by", "having", "aggregate", "subquery"], tables: ["lelang", "pintu_gudang", "penduduk"], rows: 2, key: "nama",
        story: `"Orang yang baru membeli sesuatu ingin segera melihatnya," kata Bu Meutia. "Bahkan orang kaya. *Terutama* orang kaya."`,
        objective: "Buat CTE hari_periksa berisi tanggal SEHARI SETELAH tiap lelang. Siapa yang membuka U-06 pada SEMUA tanggal itu? Tampilkan nama dan jumlah tanggalnya.",
        solution: `
          WITH hari_periksa AS (
            SELECT date(tanggal, '«+1 day»') AS tgl
            FROM lelang
          )
          SELECT w.nama, COUNT(DISTINCT h.tgl) AS hari
          FROM hari_periksa AS h
          JOIN pintu_gudang AS g ON date(g.waktu) = «h.tgl»
          JOIN penduduk AS w ON w.nik = g.nik
          GROUP BY w.nik, w.nama
          HAVING COUNT(DISTINCT h.tgl) = («SELECT COUNT(*) FROM lelang»);`,
        mistakes: [["WITH hari_periksa AS (SELECT date(tanggal, '+1 day') AS tgl FROM lelang) SELECT w.nama, COUNT(DISTINCT h.tgl) AS hari FROM hari_periksa AS h JOIN pintu_gudang AS g ON date(g.waktu) = h.tgl JOIN penduduk AS w ON w.nik = g.nik GROUP BY w.nik, w.nama", "Teknisi pendingin hanya datang di sebagian hari itu. Ambil yang hadir di SEMUANYA."]],
        h1: "Buat dulu daftar tanggalnya, lalu cari yang hadir di semuanya.",
        h2: "`date(tanggal, '+1 day')` di CTE, sambungkan ke `pintu_gudang`, bandingkan jumlahnya dengan jumlah lelang.",
        explain: ["Hadir di semua tanggal berarti hitungan tanggalnya sama dengan jumlah lelang."],
        done: "Valentinus si penjaga, tentu saja. Dan satu orang lagi, selalu lewat pukul sembilan malam.",
        note: "Pengunjung gudang setelah lelang",
      },
      {
        id: "setiap-kamis", title: "Setiap Kamis", concepts: ["date-time", "group-by", "having", "aggregate", "join"], tables: ["tamu_museum", "penduduk"], rows: 2, key: "nama",
        story: `Satpam museum ingat seorang tamu. "Orangnya baik, selalu menyapa. Datangnya tiap Kamis." Bayu mengetik cepat. "\`strftime('%w', tanggal)\` memberi nomor hari. Minggu 0, Kamis 4."`,
        objective: "Siapa yang mengunjungi museum pada hari Kamis di 8 TANGGAL BERBEDA atau lebih? Tampilkan nama dan jumlah Kamisnya.",
        solution: `
          SELECT w.nama, COUNT(DISTINCT t.tanggal) AS kamis
          FROM tamu_museum AS t
          JOIN penduduk AS w ON w.nik = t.nik
          WHERE strftime('«%w»', t.tanggal) = '«4»'
          GROUP BY w.nik, w.nama
          HAVING COUNT(DISTINCT t.tanggal) >= «8»;`,
        mistakes: [["SELECT w.nama, COUNT(DISTINCT t.tanggal) AS kamis FROM tamu_museum AS t JOIN penduduk AS w ON w.nik = t.nik GROUP BY w.nik, w.nama HAVING COUNT(DISTINCT t.tanggal) >= 8", "Seorang pelukis juga sering datang, tapi di hari lain. Saring hari Kamis."]],
        h1: "Ubah tanggal menjadi nomor hari, saring Kamis, lalu hitung tanggalnya.",
        h2: "`WHERE strftime('%w', tanggal) = '4'`, `GROUP BY`, `HAVING`.",
        explain: ["`strftime('%w', ...)` menghasilkan teks '0' (Minggu) sampai '6' (Sabtu), jadi bandingkan dengan `'4'`."],
        done: "Seorang guru yang mengantar murid ke Ruang Peta, dan seorang dermawan yang selalu ke Ruang Meriam.",
        note: "Pengunjung museum tiap Kamis",
      },
      {
        id: "sang-kolektor", title: "Sang Kolektor", concepts: ["cte", "set-ops", "date-time", "join", "group-by", "having", "aggregate", "subquery"], tables: ["pembayaran", "tersangka", "lelang", "pintu_gudang", "tamu_museum", "penduduk"], rows: 1, key: "nama",
        story: `Bu Meutia menatap papan. "Tiga kebiasaan, tiga daftar. Beri nama masing-masing, lalu ambil irisannya."`,
        objective: "Dengan tiga CTE (pembayar, pemeriksa, tamu_kamis) dan INTERSECT, tampilkan nama dan pekerjaan orang yang memenuhi ketiga langkah sebelumnya.",
        solution: `
          WITH pembayar AS (
            SELECT p.nik_pengirim AS nik
            FROM pembayaran AS p
            JOIN tersangka AS s ON s.nik = p.nik_penerima
            GROUP BY p.nik_pengirim
            HAVING COUNT(DISTINCT p.nik_penerima) = «3»
          ),
          pemeriksa AS (
            SELECT g.nik
            FROM pintu_gudang AS g
            JOIN lelang AS l ON date(g.waktu) = date(l.tanggal, '«+1 day»')
            GROUP BY g.nik
            HAVING COUNT(DISTINCT l.id) = (SELECT COUNT(*) FROM lelang)
          ),
          tamu_kamis AS (
            SELECT nik
            FROM tamu_museum
            WHERE strftime('%w', tanggal) = '«4»'
            GROUP BY nik
            HAVING COUNT(DISTINCT tanggal) >= 8
          )
          SELECT nama, pekerjaan
          FROM penduduk
          WHERE nik IN (
            SELECT nik FROM pembayar
            «INTERSECT»
            SELECT nik FROM pemeriksa
            «INTERSECT»
            SELECT nik FROM tamu_kamis
          );`,
        mistakes: [["SELECT nama, pekerjaan FROM penduduk WHERE nik IN (SELECT nik FROM tamu_museum INTERSECT SELECT nik_pengirim FROM pembayaran)", "Itu semua orang yang pernah ke museum dan pernah mengirim uang. Pakai syarat lengkap dari tiga langkah sebelumnya."]],
        h1: "Kamu sudah punya ketiga query-nya. Jadikan masing-masing sebuah CTE yang hanya berisi NIK.",
        h2: "Tiga CTE dipisah koma, lalu `WHERE nik IN (... INTERSECT ... INTERSECT ...)`.",
        explain: ["Tiap CTE menghasilkan satu daftar NIK.", "`INTERSECT` menyisakan yang ada di semua daftar."],
        done: "Satu nama. Nama yang sama terukir di plakat dekat pintu masuk museum.",
        note: "Identitas Kolektor",
      },
    ],
    culprit: pelaku.nama,
    culpritLabel: "Nama Kolektor",
    wrong: [
      [katering.nama, "Pak Hartono membayar ketiganya dengan jumlah kecil: pengembalian uang muka katering."],
      [guru.nama, "Bu Yustina mengantar murid-muridnya setiap Kamis. Ia tidak pernah ke gudang."],
      [teknisi.nama, "Bagas teknisi pendingin. Ia datang ke gudang sesuai jadwal servis, bukan jadwal lelang."],
      [pelukis.nama, "Laras sering melukis di Ruang Meriam, tapi hampir tidak pernah di hari Kamis."],
      [tiga[1]!.nama, "Valentinus hanya merawat koleksinya. Cari orang yang duduk di kursi kulit itu."],
    ],
    defaultWrong: "Orang ini tidak memenuhi ketiganya: membayar ketiga tersangka, ke gudang setelah tiap lelang, dan ke museum setiap Kamis.",
    subtitle: "Ia menyumbang atap museum, lalu mengambil isinya.",
    epilogue: `
      Hari Kamis berikutnya, pukul dua siang, Adrian Sastrowijoyo menyapa satpam seperti biasa dan berjalan ke Ruang Meriam. Kali ini sudah ada yang duduk di bangku pengunjung.

      "Anda salah satu dari sebelas orang itu," kata Bu Meutia tanpa berdiri.

      Adrian duduk di sebelahnya. Lama ia hanya memandang meriam. "Saya memperbaiki atap ini supaya hujan tidak menyentuhnya," katanya. "Lalu saya sadar, saya tidak tahan melihatnya di ruangan yang kosong." Dari saku jasnya ia mengeluarkan teropong nakhoda, benda terakhir yang belum ditemukan, dan meletakkannya di pangkuan Bu Meutia.

      "Ruangannya tidak kosong lagi," kata Bu Meutia. Di belakang mereka, dua puluh murid Bu Yustina berdesakan di pintu, menunggu giliran.

      Lima belas dari lima belas benda kembali. Kursi kulit dari gudang itu kini ditaruh di Ruang Meriam, dengan tulisan kecil: *Silakan duduk. Lihatlah selama yang Anda mau.*

      Malamnya, di peron tiga, Bayu membentangkan denah tiga gerbong berdinding kaca. "Museum punya ide," katanya. "Kalau orang jarang datang ke museum, museumnya yang naik kereta." Lima belas benda, dua minggu keliling, gratis untuk siapa saja.

      Bu Meutia membaca denah itu lama sekali. "Benda-benda ini pernah naik kereta kita dalam gelap," katanya. "Mari kita pastikan kali ini mereka sampai."
    `,
  };
}

export const sedangLanjutan = (): ChapterDef[] => [bab9(), bab10(), bab11(), bab12()];
