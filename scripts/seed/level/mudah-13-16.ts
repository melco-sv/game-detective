/**
 * Level Mudah, Bab 13-16: "Satu malam syukuran" (docs/05-level.md).
 * Keempatnya terjadi pada Rabu 3 Februari 2027, dari sore sampai tengah malam:
 * Lampion Pertama (1952) berpindah tangan tiga kali, lalu ditemukan tanpa
 * daftar nama yang seharusnya ada di dalamnya. Bab 16 berakhir beberapa menit
 * sebelum Sedang Bab 1 dimulai.
 *
 * Isi data tiap bab berhenti di jam briefing-nya; jangan menambah catatan yang
 * waktunya lewat dari itu.
 */
import { dt, hm, KELURAHAN, numbered, table, world, type ChapterDef, type Orang, type Sql } from "./lib";

const NIK = "FK penduduk.nik" as const;
const HARI = "2027-02-03";

// ─────────────────────────── Bab 13 ───────────────────────────
function bab13(): ChapterDef {
  const w = world(71313, true);
  const pelaku = w.orang("Dodi Firmansyah", "L", "2001-10-12", "Penjual balon", "Niagaraya");
  const penari = w.orang("Sekar Ayuningtyas", "P", "1999-04-25", "Penari", "Candrawati");
  const wartawan = w.orang("Rio Pangemanan", "L", "1990-07-30", "Wartawan", "Tirtamaya");
  const kain = w.orang("Salma Kurniasih", "P", "1985-02-11", "Pedagang kain", "Banyu Asri");
  const LUAR = KELURAHAN.filter((k) => k !== "Rawa Teratai");
  const tamu: Sql[][] = [];
  const catat = (o: Orang, baju: string, alas: string, datang: string, pulang: string | null, bawaan: string | null) => tamu.push([o.nama, o.nik, o.kel, baju, alas, datang, pulang, bawaan]);
  catat(pelaku, "merah", "sepatu", "13:05", "14:52", "bungkusan kain");
  catat(penari, "oranye", "sepatu", "12:10", "14:41", "tas kostum");
  catat(wartawan, "merah", "sepatu", "12:45", "14:56", "tas kamera");
  catat(kain, "hijau", "sepatu", "13:20", "14:48", "bungkusan kain");
  // Delapan orang luar yang masing-masing meleset di satu ciri saja.
  const nyaris: [string, string, string, string | null, string | null][] = [
    ["merah", "sandal", "12:20", "14:45", "bungkusan dodol"],
    ["oranye", "bakiak", "12:35", "14:38", "bungkusan kain"],
    ["merah", "sepatu", "13:15", "15:12", "bungkusan kain"],
    ["oranye", "sepatu", "13:50", null, null],
    ["merah", "sepatu", "12:05", "13:50", "bungkusan dodol"],
    ["oranye", "sandal", "14:10", "15:08", "balon"],
    ["merah", "sepatu", "14:35", "15:05", null],
    ["oranye", "sandal", "14:55", null, null],
  ];
  nyaris.forEach((n) => catat(w.warga(1, undefined, w.pick(LUAR))[0]!, ...n));
  // Warga kampung berbaju merah/oranye; dua di antaranya cocok di semua ciri lain.
  w.warga(14, undefined, "Rawa Teratai").forEach((o, i) => {
    const jam = 722 + i * 9;
    catat(o, i % 2 ? "oranye" : "merah", ["sepatu", "sandal", "bakiak"][i % 3]!, hm(jam), i < 4 ? hm(873 + i * 6) : i % 3 ? null : hm(jam + 25), i < 4 ? "bungkusan kain" : i % 3 ? null : "bungkusan dodol");
  });
  for (let i = 0; i < 54; i++) {
    const o = w.warga(1, undefined, i < 26 ? "Rawa Teratai" : w.pick(LUAR))[0]!;
    const datang = w.int(720, 905);
    const pulang = datang + w.int(20, 130);
    const sudah = pulang <= 918 && w.rand() < 0.7;
    const x = w.rand();
    catat(o, w.pick(["kuning", "hijau", "biru", "putih", "hitam", "ungu", "cokelat"]), x < 0.5 ? "sandal" : x < 0.82 ? "sepatu" : "bakiak", hm(datang), sudah ? hm(pulang) : null, sudah ? w.pick(["bungkusan dodol", "bungkusan kain", "balon", "tas belanja", null]) : null);
  }
  return {
    slug: "tiga-saksi-satu-kemeja",
    title: "Tiga Saksi, Satu Kemeja",
    tagline: "Merah, kata yang satu. Oranye, kata yang lain.",
    synopsis: "Lampion tertua kampung hilang di tengah syukuran, di depan semua orang. Saksinya tiga, dan mereka tidak sepakat. Gabungkan kesaksian mereka dengan OR, NOT, dan tanda kurung.",
    minutes: 13,
    date: HARI,
    district: "Rawa Teratai",
    briefing: `
      **Balai Kampung Rawa Teratai, Rabu 3 Februari 2027 — 15.20 WIB**

      Dapur umum mengepul, anak-anak berlarian, dan seluruh kampung makan bersama di bawah terpal jingga. Sidang pagi tadi dimenangkan. Tidak ada yang mau pulang.

      Lampion Pertama dipajang di tengah balai sejak pukul setengah tiga: kuningan tua, sebesar periuk nasi. Tengah malam nanti Mak Sri akan membukanya dan membacakan nama-nama di dalamnya.

      Sekarang mejanya kosong. Taplaknya pun ikut hilang.

      "Setengah jam," kata Bu Ratih. "Kita lengah setengah jam."

      Tegar membuka laptopnya di antara piring kotor. "Relawan gerbang mencatat baju setiap tamu, supaya anak yang tersesat gampang dicari. Siapa sangka yang hilang malah lampionnya." Ia menoleh kepadamu. "Ada tiga saksi. Masalahnya, mereka tidak sepakat."
    `,
    tables: [
      w.penduduk(),
      table("tamu_syukuran", "Catatan Gerbang", "orang", "Tamu syukuran yang dicatat relawan di gerbang, sampai pukul 15.18.", [
        ["nomor", "INTEGER", "Nomor tamu", "PK"],
        ["nama", "TEXT", "Nama tamu"],
        ["nik", "TEXT", "NIK tamu", NIK],
        ["asal", "TEXT", "Kelurahan tempat tinggal"],
        ["baju", "TEXT", "Warna baju"],
        ["alas_kaki", "TEXT", "'sepatu', 'sandal', atau 'bakiak'"],
        ["datang", "TEXT", "Jam datang (HH:MM)"],
        ["pulang", "TEXT", "Jam pulang (HH:MM). NULL bila masih di dalam."],
        ["bawaan_pulang", "TEXT", "Barang yang dibawa saat pulang. NULL bila tidak ada."],
      ], numbered(tamu, 5)),
    ],
    steps: [
      {
        id: "merah-atau-oranye", title: "Merah atau oranye", concepts: ["where"], tables: ["tamu_syukuran"], rows: 25, key: "nik",
        story: `
          "Bajunya merah. Saya lihat sendiri," kata Bu Mirna.

          "Oranye," bantah Pak Paulus. "Saya *juga* lihat sendiri."

          Tegar menunjuk terpal jingga di atas kepala mereka. "Di bawah sini semua orang kelihatan jingga. Jangan pilih salah satu. Terima dua-duanya, pakai **OR**."`,
        objective: "Tampilkan nama, nik, dan baju tamu yang bajunya 'merah' ATAU 'oranye'.",
        solution: `
          SELECT nama, nik, baju
          FROM tamu_syukuran
          WHERE baju = 'merah'
             «OR» baju = 'oranye';`,
        pass: ["SELECT nama, nik, baju FROM tamu_syukuran WHERE baju IN ('merah', 'oranye')"],
        mistakes: [["SELECT nama, nik, baju FROM tamu_syukuran WHERE baju = 'merah' AND baju = 'oranye'", "Hasilnya kosong. Tidak ada baju yang merah sekaligus oranye, jadi pakai OR, bukan AND. Kalau sudah OR, periksa ejaan warnanya."], ["SELECT nama, nik, baju FROM tamu_syukuran WHERE baju = 'merah'", "Itu baru kesaksian Bu Mirna. Tambahkan baju oranye dengan OR."]],
        h1: "Dua syarat, dan cukup salah satunya yang benar.",
        h2: "Sheet `tamu_syukuran`, kolom `baju`. Tulis dua syarat lengkap yang disambung `OR`.",
        explain: ["`AND` berarti kedua syarat harus benar; `OR` berarti cukup salah satu.", "Kolomnya ditulis dua kali: `baju = 'merah' OR baju = 'oranye'`."],
        done: "Dua puluh lima orang. Masih terlalu banyak, tapi orangnya pasti ada di antara mereka.",
        note: "Tamu berbaju merah atau oranye",
      },
      {
        id: "bukan-orang-sini", title: "Bukan orang sini", concepts: ["where"], tables: ["tamu_syukuran"], rows: 11, key: "nik",
        story: `
          "Yang jelas bukan orang sini," kata Pak Darto, penjaga gudang. "Saya hafal semua warga."

          "Hati-hati menggabungkannya," kata Bu Ratih. "SQL mengerjakan AND lebih dulu daripada OR. Tanpa tanda kurung, syarat yang baru hanya menempel ke baju yang terakhir."`,
        objective: "Dari tamu berbaju merah atau oranye, tampilkan nama, nik, dan asal yang asalnya BUKAN 'Rawa Teratai'.",
        solution: `
          SELECT nama, nik, asal
          FROM tamu_syukuran
          WHERE «(baju = 'merah' OR baju = 'oranye')»
            AND asal «<>» 'Rawa Teratai';`,
        pass: ["SELECT nama, nik, asal FROM tamu_syukuran WHERE baju IN ('merah', 'oranye') AND NOT asal = 'Rawa Teratai'"],
        mistakes: [["SELECT nama, nik, asal FROM tamu_syukuran WHERE baju = 'merah' OR baju = 'oranye' AND asal <> 'Rawa Teratai'", "Warga kampung berbaju merah masih ikut. Beri tanda kurung di sekeliling bagian OR."]],
        h1: "Kelompokkan dulu kedua warna itu, baru tambahkan syarat asalnya.",
        h2: "Tanda kurung untuk bagian `OR`, lalu `AND asal <> 'Rawa Teratai'`.",
        explain: ["`<>` berarti tidak sama dengan.", "Tanda kurung membuat bagian `OR` dikerjakan lebih dulu, seperti di matematika."],
        done: "Tinggal sebelas. Tegar sudah menyilang empat belas tetangganya sendiri.",
        note: "Tamu dari luar kampung",
      },
      {
        id: "bukan-sandal", title: "Sepatu yang berbunyi", concepts: ["where", "in", "between"], tables: ["tamu_syukuran"], rows: 3, key: "nik",
        story: `
          Saksi ketiga berumur enam tahun. Ia bersembunyi di bawah meja saat main petak umpet.

          "Aku lihat kakinya," katanya. "Bukan sandal. Bukan bakiak juga."

          Bu Ratih mencatatnya dengan hormat. "Pukul setengah tiga lampionnya masih ada, pukul tiga sudah tidak. Berarti ia pulang di antaranya."`,
        objective: "Tambahkan dua syarat: alas_kaki BUKAN 'sandal' dan BUKAN 'bakiak', dan pulang antara '14:30' dan '15:00'. Tampilkan nama, nik, alas_kaki, dan pulang.",
        solution: `
          SELECT nama, nik, alas_kaki, pulang
          FROM tamu_syukuran
          WHERE (baju = 'merah' OR baju = 'oranye')
            AND asal <> 'Rawa Teratai'
            AND alas_kaki «NOT IN» ('sandal', 'bakiak')
            AND pulang «BETWEEN» '14:30' AND '15:00';`,
        pass: ["SELECT nama, nik, alas_kaki, pulang FROM tamu_syukuran WHERE baju IN ('merah', 'oranye') AND asal <> 'Rawa Teratai' AND alas_kaki <> 'sandal' AND alas_kaki <> 'bakiak' AND pulang >= '14:30' AND pulang <= '15:00'"],
        mistakes: [["SELECT nama, nik, alas_kaki, pulang FROM tamu_syukuran WHERE (baju = 'merah' OR baju = 'oranye') AND asal <> 'Rawa Teratai' AND (alas_kaki <> 'sandal' OR alas_kaki <> 'bakiak') AND pulang BETWEEN '14:30' AND '15:00'", "Sandal pun lolos, karena sandal memang bukan bakiak. Dua kata BUKAN digabung dengan AND, atau pakai NOT IN."], ["SELECT nama, nik, alas_kaki, pulang FROM tamu_syukuran WHERE (baju = 'merah' OR baju = 'oranye') AND asal <> 'Rawa Teratai' AND alas_kaki NOT IN ('sandal', 'bakiak')", "Yang pulang terlalu awal, terlalu sore, atau belum pulang masih ikut. Batasi jam pulangnya."]],
        h1: "Kamu sudah kenal IN. Kebalikannya tinggal ditambah satu kata.",
        h2: "`NOT IN ('sandal', 'bakiak')` untuk alas kaki, `BETWEEN` untuk jam pulang.",
        explain: ["`NOT IN (...)` berarti tidak ada di daftar itu.", "Tamu yang belum pulang jamnya NULL, jadi otomatis tidak ikut `BETWEEN`."],
        done: "Tiga orang: seorang penari, seorang wartawan, dan seorang penjual balon.",
        note: "Tiga tamu yang cocok",
      },
      {
        id: "bukan-tas", title: "Seperti orang pindahan", concepts: ["where", "in", "between", "like"], tables: ["tamu_syukuran"], rows: 1, key: "nama",
        story: `
          Anak itu belum selesai. "Dia nggak bawa tas. Barangnya dibungkus, kayak orang pindahan."

          Tegar menatap meja yang kini tanpa taplak. "Oh," katanya.`,
        objective: "Dari ketiga orang itu, siapa yang bawaan_pulang-nya TIDAK diawali kata 'tas'? Tampilkan nama dan bawaan_pulang.",
        solution: `
          SELECT nama, bawaan_pulang
          FROM tamu_syukuran
          WHERE (baju = 'merah' OR baju = 'oranye')
            AND asal <> 'Rawa Teratai'
            AND alas_kaki NOT IN ('sandal', 'bakiak')
            AND pulang BETWEEN '14:30' AND '15:00'
            AND bawaan_pulang «NOT LIKE» '«tas%»';`,
        pass: ["SELECT nama, bawaan_pulang FROM tamu_syukuran WHERE baju IN ('merah', 'oranye') AND asal <> 'Rawa Teratai' AND alas_kaki = 'sepatu' AND pulang BETWEEN '14:30' AND '15:00' AND bawaan_pulang LIKE 'bungkusan%'"],
        mistakes: [["SELECT nama, bawaan_pulang FROM tamu_syukuran WHERE (baju = 'merah' OR baju = 'oranye') AND asal <> 'Rawa Teratai' AND alas_kaki NOT IN ('sandal', 'bakiak') AND pulang BETWEEN '14:30' AND '15:00' AND bawaan_pulang LIKE 'tas%'", "Itu yang MEMBAWA tas. Balikkan syaratnya dengan NOT LIKE."], ["SELECT nama, bawaan_pulang FROM tamu_syukuran WHERE bawaan_pulang NOT LIKE 'tas%' AND pulang BETWEEN '14:30' AND '15:00'", "Banyak orang pulang membawa bungkusan. Pertahankan syarat baju, asal, dan alas kakinya."]],
        h1: "Satu syarat lagi. LIKE pun punya kebalikan.",
        h2: "`bawaan_pulang NOT LIKE 'tas%'`, ditambahkan ke query sebelumnya.",
        explain: ["`NOT LIKE 'tas%'` berarti teksnya tidak diawali kata tas.", "Lima syarat kecil bisa menyaring puluhan orang menjadi satu."],
        done: "Satu orang, dengan taplak meja kita di tangannya.",
        note: "Tamu yang pulang membawa bungkusan",
      },
    ],
    culprit: pelaku.nama,
    wrong: [
      [penari.nama, "Sekar menari di pembukaan. Yang ia bawa pulang tas kostumnya sendiri."],
      [wartawan.nama, "Rio wartawan yang meliput sidang. Tasnya berisi kamera."],
      [kain.nama, "Salma memang membawa bungkusan kain, tapi bajunya hijau. Ia pedagang kain."],
    ],
    defaultWrong: "Orang ini tidak cocok dengan ketiga kesaksian: baju, asal, alas kaki, jam pulang, dan bungkusannya.",
    subtitle: "Tiga saksi yang tidak sepakat, dan ketiganya jujur.",
    epilogue: `
      Dodi Firmansyah sedang mengikat balon di dekat tempat parkir. Taplak meja itu masih terlilit di stang sepedanya.

      "Saya kira hiasan," katanya. "Tidak ada yang jaga, dan kuningannya bagus." Ia sudah menjualnya ke deretan lapak loak di pasar malam, sembilan ratus ribu rupiah tunai. Lapak yang mana, ia lupa. "Semuanya gelap. Lampunya cuma satu."

      Bu Ratih belum sempat menjawab ketika Tegar berlari mendekat. "Sudah kembali!" serunya. "Lampionnya sudah ada di meja! Ada yang menaruhnya diam-diam!"

      Seluruh balai bersorak. Wening, si perajin lampion, maju paling depan dan mengangkatnya dengan satu tangan.

      Senyumnya hilang.

      "Ini bukan Lampion Pertama," katanya. "Ini lampion toko. Saya sendiri yang membuatnya minggu lalu."
    `,
  };
}

// ─────────────────────────── Bab 14 ───────────────────────────
function bab14(): ChapterDef {
  const w = world(71414, true);
  const pelaku = w.orang("Rosalina Tambunan", "P", "1976-09-03", "Pedagang loak", "Pelabuhan Lama");
  const haris = w.orang("Haris Munandar", "L", "1971-05-19", "Pedagang loak", "Tirtamaya");
  const tobias = w.orang("Tobias Rumlus", "L", "1983-12-27", "Pedagang loak", "Gerbang Timur");
  const ningrum = w.orang("Ningrum Sekarwati", "P", "1992-07-08", "Pedagang lampu", "Banyu Asri");
  const ujang = w.orang("Ujang Komarudin", "L", "1966-03-15", "Pedagang loak", "Rawa Teratai");
  const eni = w.orang("Eni Suhaeni", "P", "1980-11-21", "Pedagang loak", "Sendang Mulyo");
  w.warga(12);
  const lapak: [string, Orang][] = [["Lampu Ningrum", ningrum], ["Besi Tua Haris", haris], ["Loak Mang Ujang", ujang], ["Pojok Lawas", pelaku], ["Timur Jaya", tobias], ["Kilo Bu Eni", eni]];
  interface Beli {
    jam: number;
    lapak: number;
    barang: string;
    bahan: string;
    kg: number;
    harga: number;
    jual?: [jam: number, harga: number, pembeli: string];
  }
  const BAHAN: Record<string, { barang: string[]; kilo: [number, number] }> = {
    besi: { barang: ["Rongsok besi", "Rangka sepeda", "Wajan bekas"], kilo: [4500, 5500] },
    aluminium: { barang: ["Panci penyok", "Kusen bekas"], kilo: [14000, 17000] },
    tembaga: { barang: ["Kabel kupas", "Pipa bekas"], kilo: [82000, 92000] },
    kuningan: { barang: ["Keran bekas", "Gagang pintu", "Kuningan campur", "Engsel lama"], kilo: [57000, 66000] },
  };
  const beli: Beli[] = [
    { jam: 620, lapak: 2, barang: "Lonceng kapal", bahan: "kuningan", kg: 3.2, harga: 2_400_000, jual: [790, 3_100_000, "pengunjung"] },
    { jam: 925, lapak: 4, barang: "Kuningan campur", bahan: "kuningan", kg: 2.385, harga: 900_000, jual: [965, 7_500_000, "daring"] },
    { jam: 1000, lapak: 5, barang: "Gong kecil", bahan: "kuningan", kg: 4.1, harga: 1_650_000, jual: [1021, 2_200_000, "pengunjung"] },
    { jam: 545, lapak: 1, barang: "Lampion toko", bahan: "besi", kg: 1.1, harga: 45_000, jual: [980, 85_000, "lapak 4"] },
  ];
  for (let l = 1; l <= 6; l++)
    for (const [bahan, b] of Object.entries(BAHAN)) {
      const kuning = bahan === "kuningan";
      const n = kuning ? 2 + (l % 2) : w.int(1, 3);
      for (let k = 0; k < n; k++) {
        const kg = kuning ? w.int(6, 38) / 10 : w.int(10, 95) / 10;
        const harga = Math.round((kg * w.int(...b.kilo)) / 500) * 500;
        const jam = w.int(540, 985);
        const x: Beli = { jam, lapak: l, barang: w.pick(b.barang), bahan, kg, harga };
        if (w.rand() < 0.65) x.jual = [jam + w.int(15, 38), Math.round((harga * (kuning ? 1.2 + w.rand() * 2.2 : 1.1 + w.rand() * 0.4)) / 500) * 500, w.pick(["pengunjung", "pengunjung", "daring"])];
        beli.push(x);
      }
    }
  beli.sort((a, b) => a.jam - b.jam);
  const jual = beli.flatMap((b, i): Sql[][] => (b.jual ? [[i + 1, dt(HARI, b.jual[0]), b.jual[1], b.jual[2]]] : []));
  return {
    slug: "harga-sekilo-kuningan",
    title: "Harga Sekilo Kuningan",
    tagline: "Rongsokan dibayar menurut beratnya. Kecuali yang satu ini.",
    synopsis: "Enam lapak loak, enam pemilik yang menggeleng. Salah satunya membeli Lampion Pertama dan mencatatnya sebagai rongsokan. Nama barang bisa dikarang, tapi harga per kilonya tidak.",
    minutes: 14,
    date: HARI,
    district: "Rawa Teratai",
    briefing: `
      **Pasar Malam Rawa Teratai, Rabu 3 Februari 2027 — 17.10 WIB**

      Enam lapak loak berjajar di bawah satu bohlam. Enam pemiliknya menggeleng bersamaan.

      "Lampion kuningan? Tidak lihat."

      "Salah satu dari mereka membelinya dari Dodi," bisik Bu Ratih. "Orang yang sama menaruh lampion toko di balai, supaya kita berhenti mencari."

      Koperasi pasar mewajibkan setiap lapak mencatat barang yang mereka beli: bahannya, beratnya, harganya. Tegar sudah menyalin keenam bukunya. "Nama barangnya bisa mereka karang," katanya. "*Rongsok*, *kuningan campur*, apa saja. Tapi barang loak dibayar menurut beratnya."

      "Kalau begitu jangan baca namanya," kata Bu Ratih. "Hitung harga sekilonya."
    `,
    tables: [
      w.penduduk(),
      table("lapak", "Lapak Loak", "peta", "Enam lapak loak di pasar malam.", [
        ["nomor", "INTEGER", "Nomor lapak", "PK"],
        ["nama_lapak", "TEXT", "Nama lapak"],
        ["nik_pemilik", "TEXT", "NIK pemilik", NIK],
      ], lapak.map(([n, o], i) => [i + 1, n, o.nik])),
      table("beli", "Buku Beli", "buku", "Barang yang dibeli tiap lapak hari ini.", [
        ["id", "INTEGER", "Nomor catatan", "PK"],
        ["waktu", "TEXT", "YYYY-MM-DD HH:MM"],
        ["lapak", "INTEGER", "Nomor lapak yang membeli", "FK lapak.nomor"],
        ["barang", "TEXT", "Nama barang menurut pemilik lapak"],
        ["bahan", "TEXT", "'besi', 'aluminium', 'tembaga', atau 'kuningan'"],
        ["berat_kg", "REAL", "Berat dalam kilogram"],
        ["harga", "INTEGER", "Rupiah yang dibayar lapak"],
      ], beli.map((b, i) => [i + 1, dt(HARI, b.jam), b.lapak, b.barang, b.bahan, b.kg, b.harga])),
      table("jual", "Buku Jual", "bank", "Barang yang sudah dijual lagi.", [
        ["id", "INTEGER", "Nomor penjualan", "PK"],
        ["beli_id", "INTEGER", "Barang yang dijual (nomor di Buku Beli)", "FK beli.id"],
        ["waktu", "TEXT", "YYYY-MM-DD HH:MM"],
        ["harga_jual", "INTEGER", "Rupiah yang diterima lapak"],
        ["pembeli", "TEXT", "'pengunjung', 'daring', atau nomor lapak lain"],
      ], numbered(jual, 1)),
    ],
    steps: [
      {
        id: "harga-per-kilo", title: "Harga sekilonya", concepts: ["select", "where"], tables: ["beli"], rows: 18,
        story: `
          "Barang berat wajar lebih mahal," kata Bu Ratih. "Jadi harganya saja belum berarti apa-apa."

          "SQL bisa berhitung," kata Tegar. "Kolom boleh langsung dibagi dengan kolom lain. Supaya komanya tidak panjang, bungkus dengan **ROUND**."`,
        objective: "Untuk semua pembelian berbahan 'kuningan', tampilkan id, lapak, dan harga per kilo: harga dibagi berat_kg, dibulatkan dengan ROUND.",
        solution: `
          SELECT id, lapak, «ROUND(harga / berat_kg)» AS per_kilo
          FROM beli
          WHERE bahan = 'kuningan';`,
        mistakes: [["SELECT id, lapak, harga / berat_kg AS per_kilo FROM beli WHERE bahan = 'kuningan'", "Hitungannya sudah benar. Tinggal dibulatkan: ROUND(harga / berat_kg)."], ["SELECT id, lapak, harga AS per_kilo FROM beli WHERE bahan = 'kuningan'", "Itu harga barangnya, bukan harga per kilo. Bagi dengan berat_kg."], ["SELECT id, lapak, ROUND(harga * berat_kg) AS per_kilo FROM beli WHERE bahan = 'kuningan'", "Itu dikali. Harga per kilo didapat dengan membagi."]],
        h1: "Harga dibagi berat. Tulis pembagian itu di tempat biasanya kamu menulis nama kolom.",
        h2: "Sheet `beli`: `ROUND(harga / berat_kg)`, dengan `WHERE bahan = 'kuningan'`.",
        explain: ["Di `SELECT` kamu boleh menulis hitungan, bukan hanya nama kolom.", "`ROUND(angka)` membulatkan ke bilangan bulat terdekat.", "`AS per_kilo` memberi nama pada hasil hitungannya."],
        done: "Kebanyakan sekitar enam puluh ribu sekilo. Beberapa angka lain membuat Tegar bersiul.",
        note: "Harga kuningan per kilo",
      },
      {
        id: "termurah-termahal", title: "Termurah dan termahal", concepts: ["group-by", "aggregate"], tables: ["beli"], rows: 6,
        story: `"Setiap lapak punya kebiasaan menawar," kata Bu Ratih. "Cari yang kebiasaannya dilanggar. **MIN** untuk yang paling kecil, **MAX** untuk yang paling besar."`,
        objective: "Untuk tiap lapak, tampilkan harga per kilo TERMURAH dan TERMAHAL yang pernah ia bayar untuk 'kuningan', keduanya dibulatkan. Kolom: lapak, termurah, termahal.",
        solution: `
          SELECT lapak,
                 ROUND(«MIN(harga / berat_kg)») AS termurah,
                 ROUND(«MAX(harga / berat_kg)») AS termahal
          FROM beli
          WHERE bahan = 'kuningan'
          GROUP BY «lapak»;`,
        mistakes: [["SELECT lapak, MIN(harga) AS termurah, MAX(harga) AS termahal FROM beli WHERE bahan = 'kuningan' GROUP BY lapak", "Itu harga barangnya. Bagi dulu dengan berat_kg di dalam MIN dan MAX."], ["SELECT lapak, ROUND(MIN(harga / berat_kg)) AS termurah, ROUND(MAX(harga / berat_kg)) AS termahal FROM beli GROUP BY lapak", "Besi dan aluminium ikut terhitung. Saring bahannya dulu."]],
        h1: "Satu baris per lapak, dengan dua angka ekstrem dari hitungan tadi.",
        h2: "`MIN(...)` dan `MAX(...)` boleh diisi hitungan, lalu `GROUP BY lapak`.",
        explain: ["`MIN` dan `MAX` bekerja seperti `SUM`: satu hasil per kelompok.", "Hitungannya dikerjakan untuk tiap baris dulu, baru dicari yang terkecil dan terbesar."],
        done: "Tiga lapak tidak pernah membayar lebih dari tujuh puluh ribu. Tiga lainnya pernah, dan jauh sekali.",
        note: "Rentang harga tiap lapak",
      },
      {
        id: "terlalu-mahal", title: "Rongsokan yang terlalu mahal", concepts: ["where"], tables: ["beli"], rows: 3, key: "id",
        story: `"Tidak ada orang waras membayar rongsokan lebih dari seratus ribu sekilo," kata Tegar. "Kecuali ia tahu itu bukan rongsokan."`,
        objective: "Tampilkan id, waktu, lapak, dan berat_kg pembelian 'kuningan' yang harga PER KILO-nya lebih dari 100000.",
        solution: `
          SELECT id, waktu, lapak, berat_kg
          FROM beli
          WHERE bahan = 'kuningan'
            AND «harga / berat_kg» > 100000;`,
        mistakes: [["SELECT id, waktu, lapak, berat_kg FROM beli WHERE bahan = 'kuningan' AND harga > 100000", "Barang yang berat ikut tampil walaupun harganya wajar. Yang dibandingkan harga per kilonya."]],
        h1: "Hitungan boleh ditulis di WHERE juga, bukan hanya di SELECT.",
        h2: "`WHERE bahan = 'kuningan' AND harga / berat_kg > 100000`.",
        explain: ["Di `WHERE`, hitungan dikerjakan untuk tiap baris, lalu hasilnya dibandingkan."],
        done: "Tiga barang. Yang satu dibeli pagi hari, jauh sebelum lampionnya hilang.",
        note: "Pembelian yang terlalu mahal",
      },
      {
        id: "untung-berlipat", title: "Untung berlipat", concepts: ["join", "where"], tables: ["jual", "beli", "lapak", "penduduk"], rows: 1, key: "nama",
        story: `
          "Saya beli mahal karena barangnya bagus!" kata para pemilik lapak, hampir serempak.

          "Boleh saja," kata Bu Ratih. "Tapi orang yang tahu persis barang apa yang ia pegang tidak akan menjualnya dengan untung biasa."`,
        objective: "Siapa pemilik lapak yang menjual barang dengan harga_jual LEBIH DARI 5 KALI harga belinya? Tampilkan nama pemilik dan untungnya (harga_jual dikurangi harga).",
        solution: `
          SELECT w.nama, «j.harga_jual - b.harga» AS untung
          FROM jual AS j
          JOIN beli AS b ON b.id = «j.beli_id»
          JOIN lapak AS l ON l.nomor = b.lapak
          JOIN penduduk AS w ON w.nik = «l.nik_pemilik»
          WHERE j.harga_jual > «5 * b.harga»;`,
        mistakes: [["SELECT w.nama, j.harga_jual - b.harga AS untung FROM jual AS j JOIN beli AS b ON b.id = j.beli_id JOIN lapak AS l ON l.nomor = b.lapak JOIN penduduk AS w ON w.nik = l.nik_pemilik WHERE j.harga_jual - b.harga > 500000", "Lonceng dan gong memang untung besar dalam rupiah. Yang dicari untung berlipat: bandingkan dengan 5 kali harga belinya."]],
        h1: "Harga beli ada di satu sheet, harga jual di sheet lain. Sambungkan, lalu bandingkan.",
        h2: "`jual` ke `beli` lewat `beli_id`, `beli` ke `lapak`, `lapak` ke `penduduk`. Syaratnya `harga_jual > 5 * harga`.",
        explain: ["Setelah `JOIN`, kolom dari dua sheet bisa dihitung bersama.", "`5 * b.harga` dihitung ulang untuk tiap barang."],
        done: "Dibeli sembilan ratus ribu, dijual tujuh setengah juta, empat puluh menit kemudian.",
        note: "Pemilik lapak dengan untung berlipat",
      },
    ],
    culprit: pelaku.nama,
    wrong: [
      [haris.nama, "Pak Haris membeli lonceng kapal pagi hari, lengkap dengan suratnya. Lampionnya belum hilang waktu itu."],
      [tobias.nama, "Tobias membeli gong dari kelompok gamelan yang bubar, dan menjualnya dengan untung biasa."],
      [ningrum.nama, "Bu Ningrum hanya menjual lampion toko ke lapak sebelah. Ia tidak tahu untuk apa."],
      [ujang.nama, "Mang Ujang tidak pernah membayar kuningan lebih dari tujuh puluh ribu sekilo."],
    ],
    defaultWrong: "Orang ini tidak menjual kuningan dengan harga lebih dari lima kali harga belinya.",
    subtitle: "Ia mencatatnya sebagai rongsokan, lalu menjualnya sebagai pusaka.",
    epilogue: `
      Rosalina Tambunan mengetuk tiang lapaknya dengan sendok. *Ting*. "Kuningan baru bunyinya pendek," katanya. "Yang itu bunyinya panjang sekali. Saya tahu dalam satu ketukan."

      Lampion toko itu ia beli dari lapak sebelah dan ia taruh sendiri di balai. "Supaya semua orang senang," katanya, dan ia tampak sungguh-sungguh. Yang asli ia jual lewat internet. Pembelinya membayar dalam dua menit, tanpa menawar.

      "Berat di buku ini 2,385 kilo," gumam Tegar sambil memotret catatannya. "Surat jalan Balai Kota bilang 2,460."

      Rosalina mengangkat bahu. "Timbangan pasar."

      "Siapa pembelinya?" tanya Bu Ratih.

      "Tidak tahu. Ia cuma berpesan judul iklannya ditulis pakai angka. *Supaya tidak gampang dicari*, katanya." Rosalina menoleh ke jalan. "Bayarnya cepat. Orang yang bayarnya secepat itu biasanya sudah sering."
    `,
  };
}

// ─────────────────────────── Bab 15 ───────────────────────────
function bab15(): ChapterDef {
  const w = world(71515, true);
  const pelaku = w.orang("Hengky Wuisan", "L", "1974-08-16", "Makelar barang antik", "Pelabuhan Lama");
  const ledeng = w.orang("Tarjo Winarno", "L", "1969-12-12", "Tukang ledeng", "Tirtamaya");
  const resto = w.orang("Meylani Kosasih", "P", "1988-04-02", "Pemilik rumah makan", "Niagaraya");
  const penjual = w.orang("Rosalina Tambunan", "P", "1976-09-03", "Pedagang loak", "Pelabuhan Lama");
  const org = w.warga(26);
  interface Iklan {
    waktu: string;
    judul: string;
    harga: number;
    ambil?: [waktu: string, oleh: Orang];
  }
  const iklan: Iklan[] = [
    { waktu: "2027-02-03 16:05", judul: "L4mp10n kun0 kun1ng4n", harga: 7_500_000, ambil: ["2027-02-03 18:40", pelaku] },
    { waktu: "2027-01-24 19:12", judul: "L0nceng tu4 kun1ng4n", harga: 1_250_000, ambil: ["2027-01-25 18:05", pelaku] },
    { waktu: "2027-01-28 20:40", judul: "Temp4t l1l1n kun1ng4n", harga: 400_000, ambil: ["2027-01-29 18:22", pelaku] },
    { waktu: "2027-02-01 21:03", judul: "B0k0r uk1r kun1ng4n", harga: 650_000, ambil: ["2027-02-02 18:31", pelaku] },
    { waktu: "2027-01-30 12:15", judul: "Kr4n kun1ng4n bek4s", harga: 90_000, ambil: ["2027-01-30 15:50", ledeng] },
    { waktu: "2027-01-31 16:45", judul: "L4mp10n h14s k4m4r", harga: 35_000 },
    // Kuningan yang diiklankan apa adanya.
    { waktu: "2027-01-23 09:10", judul: "Keran kuningan baru", harga: 85_000, ambil: ["2027-01-23 14:20", ledeng] },
    { waktu: "2027-01-26 10:32", judul: "Gagang pintu kuningan", harga: 60_000, ambil: ["2027-01-26 16:05", resto] },
    { waktu: "2027-01-27 13:18", judul: "Gantungan kuningan dapur", harga: 110_000, ambil: ["2027-01-28 09:45", resto] },
    { waktu: "2027-02-02 08:55", judul: "Engsel kuningan", harga: 25_000 },
  ];
  const biasa: [string, number][] = [
    ["Sepeda anak 14 inci", 450], ["Ponsel 64 GB mulus", 1150], ["Sepatu sekolah nomor 41", 120], ["Rak buku 4 susun", 175], ["Panci 24 cm", 90], ["Televisi 42 inci", 1400], ["Meja makan 4 kursi", 800],
    ["Tikar 2 x 3 meter", 85], ["Kipas angin 10 inci", 110], ["Galon 19 liter", 40], ["Terpal 5 x 7 meter", 210], ["Tabung gas 3 kilo", 130],
    ["Lampion kertas isi sepuluh", 65], ["Lampion hias ruang tamu", 45], ["Lampion bekas festival", 20], ["Lampion gulung merah", 30],
    ["Kursi plastik biru", 35], ["Lemari pakaian dua pintu", 600], ["Mesin jahit bekas", 700], ["Kompor gas", 190], ["Penanak nasi", 150], ["Jas hujan anak", 30], ["Helm anak", 70], ["Meja lipat", 95], ["Gitar akustik", 350],
    ["Setrika", 60], ["Kandang ayam", 140], ["Pot bunga besar", 55], ["Ember cat", 15], ["Jaring ikan", 125], ["Dayung kayu", 80], ["Karpet merah", 160], ["Lampu belajar", 50], ["Kasur busa", 280],
  ];
  biasa.forEach(([judul, ribu]) => {
    const t = w.int(0, 12 * 1440);
    const waktu = dt("2027-01-21", t);
    iklan.push({ waktu, judul, harga: ribu * 1000, ...(w.rand() < 0.65 ? { ambil: [dt("2027-01-21", t + w.int(120, 1300)), w.pick(org)] as [string, Orang] } : {}) });
  });
  iklan.sort((a, b) => a.waktu.localeCompare(b.waktu));
  const idIklan = (i: number) => 401 + i;
  const loker = iklan.flatMap((x, i): Sql[][] => (x.ambil ? [[`DRM-${idIklan(i)}`, x.ambil[0], x.ambil[1].nik]] : []));
  const TERBACA = "REPLACE(REPLACE(REPLACE(i.judul, '4', 'a'), '1', 'i'), '0', 'o')";
  return {
    slug: "iklan-yang-menyamar",
    title: "Iklan yang Menyamar",
    tagline: "L4mp10n kun0. Ditulis begitu supaya tidak ada yang menemukannya.",
    synopsis: "Lampion Pertama dijual lewat iklan yang judulnya memakai angka. Terjemahkan sandinya dengan REPLACE, lalu cocokkan nomor iklannya dengan loker di dermaga.",
    minutes: 15,
    date: HARI,
    district: "Rawa Teratai",
    briefing: `
      **Pos DID Rawa Teratai, Rabu 3 Februari 2027 — 19.20 WIB**

      Empat jam empat puluh menit lagi tengah malam.

      "Iklannya sudah dihapus dari *LapakKita*, tapi arsipnya masih ada," kata Tegar. "Mereka mengirim semua iklan dua minggu terakhir." Ia mencari kata *lampion*. Yang keluar hanya lampion kertas.

      "Kata Rosalina, judulnya ditulis pakai angka," Bu Ratih mengingatkan.

      Tegar menggulir pelan, lalu berhenti di satu baris. Ia mengejanya keras-keras seperti anak kelas satu. "*L, empat, m, p, satu, nol, n.*"

      "Empat itu *a*," kata Bu Ratih. "Satu itu *i*. Nol itu *o*."

      "Ribuan orang melewatinya, dan tidak satu pun membacanya," gumam Tegar. Ia memutar laptopnya ke arahmu. "SQL bisa menerjemahkannya. Namanya **REPLACE**."
    `,
    tables: [
      w.penduduk(),
      table("iklan", "Arsip LapakKita", "dokumen", "Iklan barang bekas di sekitar Rawa Teratai, 21 Januari – 3 Februari 2027.", [
        ["id", "INTEGER", "Nomor iklan", "PK"],
        ["waktu", "TEXT", "Waktu tayang (YYYY-MM-DD HH:MM)"],
        ["judul", "TEXT", "Judul iklan, apa adanya"],
        ["harga", "INTEGER", "Rupiah"],
      ], iklan.map((x, i) => [idIklan(i), x.waktu, x.judul, x.harga])),
      table("loker", "Loker Dermaga", "kamera", "Barang yang terjual dititipkan di loker dermaga, dibuka pembeli dengan kartu identitas.", [
        ["id", "INTEGER", "Nomor catatan", "PK"],
        ["kode", "TEXT", "Kode loker: 'DRM-' diikuti nomor iklan, mis. DRM-415"],
        ["waktu_buka", "TEXT", "YYYY-MM-DD HH:MM"],
        ["nik_pembuka", "TEXT", "NIK pada kartu yang dipakai", NIK],
      ], numbered(loker, 1)),
    ],
    steps: [
      {
        id: "empat-itu-a", title: "Empat itu a", concepts: ["string-fn", "like"], tables: ["iklan"], rows: 13,
        story: `"Satu angka dulu," kata Tegar. "\`REPLACE(teks, cari, ganti)\` mengganti semua yang dicari di dalam teks. Datanya sendiri tidak berubah, hanya tampilannya."`,
        objective: "Untuk iklan yang judulnya memuat angka 4, tampilkan id dan judul yang semua angka '4'-nya sudah diganti menjadi 'a'.",
        solution: `
          SELECT id, REPLACE(judul, '«4»', '«a»') AS terbaca
          FROM iklan
          WHERE judul LIKE '«%4%»';`,
        mistakes: [["SELECT id, REPLACE(judul, 'a', '4') AS terbaca FROM iklan WHERE judul LIKE '%4%'", "Terbalik: yang dicari ditulis lebih dulu, penggantinya belakangan."], ["SELECT id, judul AS terbaca FROM iklan WHERE judul LIKE '%4%'", "Judulnya belum diterjemahkan. Bungkus dengan REPLACE."], ["SELECT id, REPLACE(judul, '4', 'a') AS terbaca FROM iklan", "Semua iklan tampil. Ambil hanya yang judulnya memuat angka 4."]],
        h1: "Ada dua pekerjaan: memilih judul yang memuat angka 4, dan mengganti angka itu.",
        h2: "`REPLACE(judul, '4', 'a')` di `SELECT`, `judul LIKE '%4%'` di `WHERE`.",
        explain: ["`REPLACE` punya tiga isi: teksnya, yang dicari, penggantinya.", "Angka di dalam teks ditulis dengan petik: `'4'`."],
        done: "*Ponsel 6a GB*, *Televisi a2 inci*. Tidak semua angka itu sandi. Tapi beberapa judul mulai terbaca.",
        note: "Judul iklan yang memuat angka",
      },
      {
        id: "tiga-angka", title: "Tiga angka sekaligus", concepts: ["string-fn", "like"], tables: ["iklan"], rows: 5, key: "id",
        story: `
          "Hasil satu REPLACE boleh langsung masuk ke REPLACE berikutnya," kata Tegar. "Seperti cuci piring: sabun dulu, lalu bilas, lalu lap."

          Bu Ratih menunjuk satu kata yang terus muncul di antara angka-angka itu. "Cari yang *kuningan*. Pembeli ini punya selera."`,
        objective: "Terjemahkan judulnya: 4 menjadi a, 1 menjadi i, 0 menjadi o. Tampilkan id, harga, dan judul terjemahannya, hanya untuk iklan yang terjemahannya memuat 'kuningan' tetapi judul ASLINYA tidak.",
        solution: `
          SELECT id, harga,
                 REPLACE(REPLACE(REPLACE(judul, '4', 'a'), '1', 'i'), '0', 'o') AS terbaca
          FROM iklan
          WHERE REPLACE(REPLACE(REPLACE(judul, '4', 'a'), '«1»', '«i»'), '«0»', '«o»') LIKE '%kuningan%'
            AND judul «NOT LIKE» '%kuningan%';`,
        pass: ["SELECT id, harga, REPLACE(REPLACE(REPLACE(judul, '0', 'o'), '1', 'i'), '4', 'a') AS terbaca FROM iklan WHERE terbaca LIKE '%kuningan%' AND judul NOT LIKE '%kuningan%'"],
        mistakes: [["SELECT id, harga, REPLACE(judul, '4', 'a') AS terbaca FROM iklan WHERE REPLACE(judul, '4', 'a') LIKE '%kuningan%' AND judul NOT LIKE '%kuningan%'", "Masih ada angka yang belum diterjemahkan, jadi kata kuningan belum terbaca. Tumpuk tiga REPLACE: 4 jadi a, 1 jadi i, 0 jadi o."], ["SELECT id, harga, REPLACE(REPLACE(REPLACE(judul, '4', 'a'), '1', 'i'), '0', 'o') AS terbaca FROM iklan WHERE REPLACE(REPLACE(REPLACE(judul, '4', 'a'), '1', 'i'), '0', 'o') LIKE '%kuningan%'", "Iklan kuningan yang ditulis terang-terangan ikut tampil. Buang yang judul aslinya sudah memuat kuningan."]],
        h1: "Tiga penggantian yang ditumpuk, lalu dua syarat: terbaca kuningan, tapi tidak tertulis kuningan.",
        h2: "`REPLACE(REPLACE(REPLACE(judul, ...), ...), ...) LIKE '%kuningan%' AND judul NOT LIKE '%kuningan%'`.",
        explain: ["Yang paling dalam dikerjakan lebih dulu, hasilnya diteruskan ke luar.", "Membandingkan judul terjemahan dengan judul asli menemukan iklan yang sengaja disamarkan."],
        done: "Lima iklan kuningan yang tidak ingin ditemukan. Salah satunya seharga tujuh setengah juta.",
        note: "Iklan kuningan yang disamarkan",
      },
      {
        id: "kode-loker", title: "Kode loker", concepts: ["join", "string-fn", "like"], tables: ["iklan", "loker"], rows: 5,
        story: `
          "Barang LapakKita dititipkan di loker dermaga," kata Tegar. "Kode lokernya *DRM-* ditambah nomor iklan. Tapi di sheet \`iklan\` nomornya cuma angka."

          Ia menggambar dua garis tegak di kertas. "Untuk menempelkan teks, pakai **||**."`,
        objective: "Untuk kelima iklan itu, tampilkan id iklan dan nik_pembuka lokernya. Kode loker = 'DRM-' ditempel dengan id iklan.",
        solution: `
          SELECT i.id, l.nik_pembuka
          FROM iklan AS i
          JOIN loker AS l ON l.kode = «'DRM-' || i.id»
          WHERE ${TERBACA} LIKE '%kuningan%'
            AND i.judul NOT LIKE '%kuningan%';`,
        mistakes: [["SELECT i.id, l.nik_pembuka FROM iklan AS i JOIN loker AS l ON l.kode = i.id WHERE REPLACE(REPLACE(REPLACE(i.judul, '4', 'a'), '1', 'i'), '0', 'o') LIKE '%kuningan%' AND i.judul NOT LIKE '%kuningan%'", "Tidak ada yang cocok: kode loker diawali 'DRM-'. Tempelkan awalan itu ke i.id dengan ||."], ["SELECT i.id, l.nik_pembuka FROM iklan AS i JOIN loker AS l ON l.kode = 'DRM-' || i.id", "Semua barang yang terjual ikut tampil. Pertahankan kedua syarat dari langkah sebelumnya."]],
        h1: "Buat dulu kode lokernya dari nomor iklan, lalu pakai sebagai jembatan.",
        h2: "`JOIN loker AS l ON l.kode = 'DRM-' || i.id`, dengan syarat yang sama seperti langkah 2.",
        explain: ["`'DRM-' || 415` menghasilkan `'DRM-415'`.", "Jembatan `JOIN` boleh berupa hasil hitungan atau teks tempelan."],
        done: "Lima loker, tapi NIK-nya tidak lima.",
        note: "Loker iklan yang disamarkan",
      },
      {
        id: "pelanggan-tetap", title: "Pelanggan tetap", concepts: ["join", "string-fn", "like", "group-by", "having", "aggregate"], tables: ["iklan", "loker", "penduduk"], rows: 1, key: "nama",
        story: `"*Orang yang bayarnya secepat itu biasanya sudah sering*," Bu Ratih mengulang kata-kata Rosalina. Ia sudah memakai jaketnya. "Beri saya satu nama. Kapal terakhir berangkat pukul setengah sepuluh."`,
        objective: "Siapa yang membuka LEBIH DARI SATU loker dari iklan kuningan yang disamarkan itu? Tampilkan nama dan jumlah lokernya.",
        solution: `
          SELECT w.nama, COUNT(*) AS loker
          FROM iklan AS i
          JOIN loker AS l ON l.kode = 'DRM-' || i.id
          JOIN penduduk AS w ON w.nik = «l.nik_pembuka»
          WHERE ${TERBACA} LIKE '%kuningan%'
            AND i.judul NOT LIKE '%kuningan%'
          GROUP BY «w.nik, w.nama»
          HAVING «COUNT(*) > 1»;`,
        mistakes: [["SELECT w.nama, COUNT(*) AS loker FROM iklan AS i JOIN loker AS l ON l.kode = 'DRM-' || i.id JOIN penduduk AS w ON w.nik = l.nik_pembuka WHERE REPLACE(REPLACE(REPLACE(i.judul, '4', 'a'), '1', 'i'), '0', 'o') LIKE '%kuningan%' AND i.judul NOT LIKE '%kuningan%' GROUP BY w.nik, w.nama", "Seorang tukang ledeng yang membeli satu keran bekas ikut tampil. Saring dengan HAVING."], ["SELECT w.nama, COUNT(*) AS loker FROM iklan AS i JOIN loker AS l ON l.kode = 'DRM-' || i.id JOIN penduduk AS w ON w.nik = l.nik_pembuka WHERE REPLACE(REPLACE(REPLACE(i.judul, '4', 'a'), '1', 'i'), '0', 'o') LIKE '%kuningan%' GROUP BY w.nik, w.nama HAVING COUNT(*) > 1", "Pembeli kuningan biasa ikut terhitung. Buang iklan yang judul aslinya sudah memuat kuningan."]],
        h1: "Lanjutkan query tadi: tambahkan namanya, kelompokkan, lalu saring.",
        h2: "`JOIN penduduk` lewat `nik_pembuka`, `GROUP BY` orangnya, `HAVING COUNT(*) > 1`.",
        explain: ["`HAVING` menyaring kelompok, seperti di kasus parkir."],
        done: "Empat loker, satu orang, dan salah satunya dibuka empat puluh menit yang lalu.",
        note: "Pembeli kuningan yang disamarkan",
      },
    ],
    culprit: pelaku.nama,
    wrong: [
      [ledeng.nama, "Pak Tarjo tukang ledeng. Ia hanya membeli satu keran bekas dari iklan yang disamarkan itu."],
      [resto.nama, "Bu Meylani membeli gagang pintu dan gantungan dapur dari iklan yang ditulis terang-terangan."],
      [penjual.nama, "Rosalina penjualnya, dan ia sudah mengaku. Cari orang yang membeli."],
    ],
    defaultWrong: "Orang ini tidak berulang kali membeli dari iklan kuningan yang disamarkan.",
    subtitle: "Ia bersembunyi di balik tiga angka: empat, satu, dan nol.",
    epilogue: `
      Hengky Wuisan duduk di bangku dermaga menunggu kapal terakhir, dengan peti kayu di antara kakinya dan sebungkus dodol syukuran di tangannya.

      "Klien saya di kota suka kuningan tua," katanya. "Kompas, lonceng, teropong. Orangnya sopan, bayarnya cepat, tidak pernah menyebut nama. Kami para makelar memanggilnya *Kolektor*." Ia mendorong peti itu dengan ujung sepatunya. "Yang ini tidak ia pesan. Saya cuma mengira ia akan suka."

      Bu Ratih mencatat kata itu. "Bukan wilayah kita," katanya. "Tapi catat."

      Pukul sepuluh kurang, Lampion Pertama tiba di meja pos. Wening membalikkannya pelan-pelan, lalu melepas dua belas sekrup kecil di dasarnya satu per satu. Di dalamnya ada ruang sempit sebesar gelas.

      Kosong. Hanya ada lingkaran bersih di tengah debu tua, bekas sesuatu yang baru saja diambil.

      "Saya tidak membukanya!" kata Hengky. "Sumpah, saya bahkan tidak tahu ada ruang di situ!"

      Tegar tiba-tiba membuka lagi foto buku timbang dari pasar loak. Wajahnya pucat.

      "Bukan timbangan pasarnya yang salah," katanya.
    `,
  };
}

// ─────────────────────────── Bab 16 ───────────────────────────
function bab16(): ChapterDef {
  const w = world(71616, true);
  const RT = "Rawa Teratai";
  const pelaku = w.orang("Suparman Wiryo", "L", "1960-08-17", "Ketua RT", RT);
  const lasmi = w.orang("Lasmi Handayani", "P", "1979-05-05", "Kepala sekolah", RT);
  const darto = w.orang("Darto Suwignyo", "L", "1968-01-20", "Penjaga gudang", RT);
  const wening = w.orang("Wening Astuti", "P", "1990-08-03", "Perajin lampion", RT);
  const sulastri = w.orang("Sulastri Ningtyas", "P", "1971-06-30", "Bendahara panitia", RT);
  const suryo = w.orang("Suryo Atmojo", "L", "1970-02-14", "Teknisi kelurahan", RT);
  const teguh = w.orang("Teguh Prayoga", "L", "1996-07-15", "Juru foto", RT);
  const manto = w.orang("Manto Sudarsono", "L", "1961-08-25", "Nelayan", RT);
  const dodi = w.orang("Dodi Firmansyah", "L", "2001-10-12", "Penjual balon", "Niagaraya");
  const hengky = w.orang("Hengky Wuisan", "L", "1974-08-16", "Makelar barang antik", "Pelabuhan Lama");
  const lain = w.warga(20, undefined, RT);
  const timbang: Sql[][] = [
    [dt(HARI, 760), "Balai Kota", "Surat jalan", 2460],
    [dt(HARI, 815), "Gerbang balai", "Serah terima", 2460],
    [dt(HARI, 870), "Meja pajang", "Lomba tebak berat", 2385],
    [dt(HARI, 925), "Lapak loak nomor 4", "Pembelian", 2385],
    [dt(HARI, 1315), "Pos DID", "Barang bukti", 2385],
  ];
  const kunci: [jam: number, o: Orang, lama: number, perlu: string][] = [
    [495, teguh, 25, "Memotret ruangan"], [570, suryo, 18, "Memeriksa lampu"], [705, manto, 12, "Mengambil tikar"], [742, pelaku, 5, "Mengambil kursi"],
    // Peti Lampion Pertama terkunci di Ruang Pusaka: 13.35 sampai 14.30.
    [816, darto, 12, "Menaruh peti"], [829, wening, 10, "Mengelap rangka lampion"], [840, pelaku, 13, "Memeriksa kunci jendela"], [854, sulastri, 3, "Mengambil taplak"], [858, lasmi, 11, "Memotret untuk majalah dinding"],
    [910, darto, 6, "Menutup jendela"], [1002, wening, 20, "Memeriksa lampion toko"], [1080, sulastri, 15, "Menyimpan kas"], [1240, suryo, 11, "Mengganti sekring"],
  ];
  const tugas: [Orang, string][] = [
    [darto, "Mengangkut dan menjaga peti"], [wening, "Merawat lampion"], [sulastri, "Taplak dan konsumsi"], [suryo, "Listrik"], [teguh, "Dokumentasi"], [manto, "Tikar dan perahu"],
    ...lain.slice(0, 9).map((o, i): [Orang, string] => [o, ["Dapur umum", "Parkir", "Kebersihan"][i % 3]!]),
  ];
  const arsip: Sql[][] = [
    ["Daftar Warga 1950", pelaku.nik, "2027-01-04", "2027-01-06"],
    ["Sejarah Rawa Teratai", lasmi.nik, "2027-01-11", null],
    ["Daftar Warga 1978", darto.nik, "2026-08-02", "2026-08-05"],
    ["Daftar Warga 1950", lain[10]!.nik, "2026-05-18", "2026-05-20"],
    ["Peta Dermaga 1978", manto.nik, "2026-12-20", null],
    ["Notulen Rapat 1974", lain[11]!.nik, "2026-08-14", "2026-08-20"],
    ["Resep Dodol Lomba 1966", lain[12]!.nik, "2026-11-02", "2026-11-09"],
    ["Peta Rawa Sisi Barat", suryo.nik, "2026-10-01", "2026-10-03"],
  ];
  return {
    slug: "tujuh-puluh-lima-gram",
    title: "Tujuh Puluh Lima Gram",
    tagline: "Selisih sekecil itu cukup untuk menyembunyikan satu nama.",
    synopsis: "Lampion Pertama kembali, tapi daftar nama di dalamnya sudah diambil, bahkan sebelum lampionnya dicuri. Hanya orang dalam yang bisa melakukannya. Semua yang kamu pelajari di Rawa Teratai dipakai malam ini.",
    minutes: 18,
    date: HARI,
    district: "Rawa Teratai",
    briefing: `
      **Pos DID Rawa Teratai, Rabu 3 Februari 2027 — 22.10 WIB**

      Lampion Pertama ada di atas meja: utuh, berkilat, dan kosong.

      Di luar, kampung belum tahu. Kursi sudah disusun menghadap panggung. Semua orang menunggu Mak Sri membacakan nama-nama dari tahun 1952.

      "Tujuh puluh lima gram," kata Tegar. "Itu berat gulungan kertas dan tabungnya. Dodi tidak tahu. Rosalina tidak tahu. Hengky tidak tahu. Berarti daftarnya diambil *sebelum* lampionnya dicuri."

      "Oleh orang yang tahu harus mencari di mana," kata Bu Ratih. "Orang yang mendengar akta itu dibacakan tadi pagi. Orang kita sendiri."

      Beberapa saat tidak ada yang bicara. Lalu ia menarik kursi dan duduk di sebelahmu.

      "Kita punya hampir dua jam," katanya. "Pelan-pelan saja. Kali ini saya tidak buru-buru ingin tahu jawabannya."
    `,
    tables: [
      w.penduduk(),
      table("timbang", "Penimbangan Lampion", "dokumen", "Setiap kali Lampion Pertama ditimbang hari ini.", [
        ["id", "INTEGER", "Nomor catatan", "PK"],
        ["waktu", "TEXT", "YYYY-MM-DD HH:MM"],
        ["tempat", "TEXT", "Tempat penimbangan"],
        ["keperluan", "TEXT", "Alasan ditimbang"],
        ["berat_gram", "INTEGER", "Berat dalam gram"],
      ], numbered(timbang)),
      table("pinjam_kunci", "Kunci Ruang Pusaka", "buku", "Peminjam kunci Ruang Pusaka hari ini. Kuncinya hanya satu.", [
        ["id", "INTEGER", "Nomor pinjaman", "PK"],
        ["waktu_ambil", "TEXT", "YYYY-MM-DD HH:MM"],
        ["nik", "TEXT", "NIK peminjam", NIK],
        ["lama_menit", "INTEGER", "Berapa menit kunci dipegang"],
        ["keperluan", "TEXT", "Keperluan"],
      ], numbered(kunci.map(([j, o, lama, perlu]) => [dt(HARI, j), o.nik, lama, perlu]))),
      table("jadwal_tugas", "Jadwal Tugas Syukuran", "orang", "Warga yang mendapat tugas hari ini.", [
        ["id", "INTEGER", "Nomor", "PK"],
        ["nik", "TEXT", "NIK", NIK],
        ["tugas", "TEXT", "Tugasnya"],
      ], tugas.map(([o, t], i) => [i + 1, o.nik, t])),
      table("pinjam_arsip", "Buku Pinjam Arsip", "buku", "Dokumen yang dipinjam dari arsip kelurahan.", [
        ["id", "INTEGER", "Nomor pinjaman", "PK"],
        ["dokumen", "TEXT", "Judul dokumen"],
        ["nik", "TEXT", "NIK peminjam", NIK],
        ["tanggal_pinjam", "TEXT", "YYYY-MM-DD"],
        ["tanggal_kembali", "TEXT", "YYYY-MM-DD. NULL bila belum kembali."],
      ], numbered(arsip, 2)),
    ],
    steps: [
      {
        id: "lebih-ringan", title: "Kapan jadi lebih ringan", concepts: ["subquery", "aggregate", "where"], tables: ["timbang"], rows: 3,
        story: `
          "Lampion ini ditimbang lima kali hari ini," kata Tegar. "Bahkan ada yang membuat lomba tebak berat, hadiahnya dodol."

          "Cari yang lebih ringan dari seharusnya," kata Bu Ratih. "Angka terbesarnya tidak perlu kamu hafal. Taruh pertanyaannya di dalam kurung, biar SQL yang mencarinya."`,
        objective: "Tampilkan waktu, tempat, dan berat_gram dari penimbangan yang beratnya KURANG DARI berat terbesar. Cari berat terbesarnya dengan subquery.",
        solution: `
          SELECT waktu, tempat, berat_gram
          FROM timbang
          WHERE berat_gram «<» (
            SELECT «MAX(berat_gram)» FROM timbang
          );`,
        mistakes: [["SELECT waktu, tempat, berat_gram FROM timbang WHERE berat_gram = (SELECT MAX(berat_gram) FROM timbang)", "Itu saat beratnya masih utuh. Cari yang KURANG DARI angka itu."], ["SELECT waktu, tempat, berat_gram FROM timbang", "Semua penimbangan tampil. Bandingkan dengan berat terbesarnya."]],
        h1: "Dua pertanyaan dalam satu: berapa berat terbesarnya, dan mana yang kurang dari itu?",
        h2: "`WHERE berat_gram < (SELECT MAX(berat_gram) FROM timbang)`.",
        explain: ["Query di dalam kurung dikerjakan lebih dulu dan menghasilkan satu angka.", "Angka itu lalu dipakai seperti angka biasa di `WHERE`."],
        done: "Pukul 13.35 masih utuh. Pukul 14.30, di depan semua peserta lomba tebak berat, sudah kurang tujuh puluh lima gram.",
        note: "Saat lampion menjadi lebih ringan",
      },
      {
        id: "pemegang-kunci", title: "Dua belas sekrup", concepts: ["join", "between", "where"], tables: ["pinjam_kunci", "penduduk"], rows: 4, key: "nama",
        story: `
          "Dari pukul 13.35 sampai 14.30 petinya terkunci di Ruang Pusaka," kata Bu Ratih. "Kuncinya cuma satu, dan dipinjam bergantian."

          Wening mengangkat obengnya. "Dua belas sekrup. Saya saja butuh sepuluh menit."`,
        objective: "Siapa yang mengambil kunci antara '2027-02-03 13:35' dan '2027-02-03 14:30' dan memegangnya SEPULUH MENIT ATAU LEBIH? Tampilkan nama, keperluan, dan lama_menit.",
        solution: `
          SELECT w.nama, k.keperluan, k.lama_menit
          FROM pinjam_kunci AS k
          JOIN penduduk AS w ON w.nik = «k.nik»
          WHERE k.waktu_ambil BETWEEN '«2027-02-03 13:35»' AND '«2027-02-03 14:30»'
            AND k.lama_menit «>= 10»;`,
        mistakes: [["SELECT w.nama, k.keperluan, k.lama_menit FROM pinjam_kunci AS k JOIN penduduk AS w ON w.nik = k.nik WHERE k.waktu_ambil BETWEEN '2027-02-03 13:35' AND '2027-02-03 14:30'", "Bu Sulastri hanya tiga menit di sana, mengambil taplak. Itu tidak cukup untuk dua belas sekrup."], ["SELECT w.nama, k.keperluan, k.lama_menit FROM pinjam_kunci AS k JOIN penduduk AS w ON w.nik = k.nik WHERE k.lama_menit >= 10", "Itu sepanjang hari. Batasi ke waktu peti ada di Ruang Pusaka."]],
        h1: "Dua syarat: rentang waktunya, dan lamanya. Namanya ada di sheet lain.",
        h2: "`pinjam_kunci JOIN penduduk` lewat `nik`, lalu `BETWEEN` dan `lama_menit >= 10`.",
        explain: ["`>=` berarti lebih besar atau sama dengan, jadi tepat sepuluh menit pun ikut."],
        done: "Empat orang. Tidak satu pun orang asing.",
        note: "Pemegang kunci Ruang Pusaka",
      },
      {
        id: "tanpa-tugas", title: "Tidak ada di jadwal", concepts: ["join", "subquery", "in", "between"], tables: ["pinjam_kunci", "jadwal_tugas", "penduduk"], rows: 2, key: "nama",
        story: `Bu Ratih tidak menyentuh tehnya. "Semua orang ini saya kenal," katanya. "Buang dulu yang memang ditugaskan ke sana."`,
        objective: "Dari keempat orang itu, tampilkan nama dan keperluan yang NIK-nya TIDAK ADA di sheet jadwal_tugas.",
        solution: `
          SELECT w.nama, k.keperluan
          FROM pinjam_kunci AS k
          JOIN penduduk AS w ON w.nik = k.nik
          WHERE k.waktu_ambil BETWEEN '2027-02-03 13:35' AND '2027-02-03 14:30'
            AND k.lama_menit >= 10
            AND k.nik «NOT IN» (
              SELECT «nik» FROM jadwal_tugas
            );`,
        pass: ["SELECT w.nama, k.keperluan FROM pinjam_kunci AS k JOIN penduduk AS w ON w.nik = k.nik LEFT JOIN jadwal_tugas AS j ON j.nik = k.nik WHERE k.waktu_ambil BETWEEN '2027-02-03 13:35' AND '2027-02-03 14:30' AND k.lama_menit >= 10 AND j.nik IS NULL"],
        mistakes: [["SELECT w.nama, k.keperluan FROM pinjam_kunci AS k JOIN penduduk AS w ON w.nik = k.nik WHERE k.waktu_ambil BETWEEN '2027-02-03 13:35' AND '2027-02-03 14:30' AND k.lama_menit >= 10 AND k.nik IN (SELECT nik FROM jadwal_tugas)", "Itu yang BERTUGAS. Tambahkan NOT di depan IN."]],
        h1: "Kamu pernah memakai IN dengan query di dalamnya. Sekarang kebalikannya.",
        h2: "`k.nik NOT IN (SELECT nik FROM jadwal_tugas)`.",
        explain: ["`NOT IN (SELECT ...)` membuang semua yang ada di daftar itu.", "`LEFT JOIN` dengan `IS NULL` memberi hasil yang sama."],
        done: "Dua nama. Tidak seorang pun di pos mau mengucapkannya.",
        note: "Pemegang kunci tanpa tugas",
      },
      {
        id: "daftar-yang-lain", title: "Daftar yang lain", concepts: ["join", "subquery", "in", "like", "between"], tables: ["pinjam_kunci", "jadwal_tugas", "pinjam_arsip", "penduduk"], rows: 1, key: "nama",
        story: `
          "Siapa yang begitu takut pada sebuah daftar nama?" tanya Bu Ratih akhirnya.

          Tegar menjawab tanpa menoleh dari layarnya. "Orang yang sudah pernah mencari sebuah nama di daftar yang lain, dan tidak menemukannya." Ia membuka buku pinjam arsip, sheet yang sama yang kalian pakai tadi pagi untuk menangkap Melani.`,
        objective: "Dari kedua orang itu, siapa yang pernah meminjam dokumen yang judulnya diawali 'Daftar Warga'? Tampilkan nama dan keperluannya mengambil kunci.",
        solution: `
          SELECT w.nama, k.keperluan
          FROM pinjam_kunci AS k
          JOIN penduduk AS w ON w.nik = k.nik
          WHERE k.waktu_ambil BETWEEN '2027-02-03 13:35' AND '2027-02-03 14:30'
            AND k.lama_menit >= 10
            AND k.nik NOT IN (
              SELECT nik FROM jadwal_tugas
            )
            AND k.nik «IN» (
              SELECT nik FROM pinjam_arsip
              WHERE dokumen LIKE '«Daftar Warga%»'
            );`,
        mistakes: [["SELECT w.nama, a.dokumen FROM pinjam_arsip AS a JOIN penduduk AS w ON w.nik = a.nik WHERE a.dokumen LIKE 'Daftar Warga%'", "Itu semua peminjam Daftar Warga. Pertahankan syarat kunci dan jadwalnya."], ["SELECT w.nama, k.keperluan FROM pinjam_kunci AS k JOIN penduduk AS w ON w.nik = k.nik WHERE k.waktu_ambil BETWEEN '2027-02-03 13:35' AND '2027-02-03 14:30' AND k.lama_menit >= 10 AND k.nik IN (SELECT nik FROM pinjam_arsip WHERE dokumen LIKE 'Daftar Warga%')", "Pak Darto juga pernah meminjam Daftar Warga, tapi ia memang bertugas. Tambahkan lagi syarat jadwalnya."]],
        h1: "Satu daftar untuk membuang, satu daftar untuk mencari.",
        h2: "Tambahkan `AND k.nik IN (SELECT nik FROM pinjam_arsip WHERE dokumen LIKE 'Daftar Warga%')`.",
        explain: ["`NOT IN` dan `IN` boleh dipakai bersama dalam satu `WHERE`."],
        done: "Satu nama. Bu Ratih memejamkan mata sebentar, lalu mengambil senternya.",
        note: "Orang yang mencari daftar nama",
      },
    ],
    culprit: pelaku.nama,
    culpritLabel: "Nama yang mengambil daftar",
    wrong: [
      [lasmi.nama, "Bu Lasmi memotret lampion untuk majalah dinding sekolah. Yang ia pinjam dari arsip buku sejarah, bukan daftar nama."],
      [darto.nama, "Pak Darto memang bertugas menaruh peti itu. Namanya ada di jadwal."],
      [wening.nama, "Wening bertugas merawat lampion, dan dialah yang membuka ruang rahasia itu di depan kalian."],
      [sulastri.nama, "Bu Sulastri hanya tiga menit mengambil taplak. Dua belas sekrup butuh lebih lama."],
      [dodi.nama, "Waktu Dodi mengambil lampionnya, beratnya sudah berkurang."],
      [hengky.nama, "Lampion itu sudah kosong jauh sebelum sampai ke tangan Hengky."],
    ],
    defaultWrong: "Orang ini tidak memegang kunci cukup lama, atau memang bertugas di sana, atau tidak pernah mencari Daftar Warga.",
    subtitle: "Ia tidak mencuri apa pun yang berharga, kecuali untuk dirinya sendiri.",
    epilogue: `
      Pos ronda di ujung dermaga gelap. Pak Suparman duduk sendirian di sana, dengan tabung kuningan kecil di pangkuannya. Segel lilinnya masih utuh.

      "Belum saya buka," katanya. "Saya tidak berani." Tiga puluh tahun ia menjadi Ketua RT, dan tiga puluh tahun ia bercerita bahwa ayahnya ikut menyalakan lampion pertama. Bulan lalu ia mencari nama ayahnya di Daftar Warga 1950. Tidak ada. "Kalau tengah malam nanti nama Wiryo tidak disebut, semua orang akan tahu keluarga saya cuma pendatang."

      Bu Ratih duduk di sebelahnya. Tidak ada borgol malam itu.

      Pukul dua belas kurang lima, Mak Sri memecahkan segelnya di depan seluruh kampung. Halaman pertama berisi empat puluh satu nama. Tidak ada Wiryo. Pak Suparman menunduk. Lalu Mak Sri membalik kertasnya.

      *Untuk yang datang sesudah kami*, begitu judulnya, dengan tulisan tangan ibunya. Di baris pertama: *Wiryo. Datang naik perahu bocor, seminggu sesudah kami tanda tangan. Kami tambal bersama.* Baris-baris di bawahnya kosong, sampai ke tepi kertas.

      "Ibu saya menyisakan tempat," kata Mak Sri. Ia menyodorkan pena kepadamu.

      Kamu menulis namamu di baris kedua. Lampion Pertama menyala tepat tengah malam.

      Pukul satu kurang lima, telepon pos berdering. Bu Ratih mendengarkan, lalu meletakkan sebuah lencana kecil dan selembar surat tugas di depanmu. "Kamu datang ke sini hampir empat minggu lalu tanpa bisa menulis satu query pun," katanya. "Unit Rel kekurangan orang. Keretanya baru tiba, dan ada koper yang hilang. Kasus mereka lebih sulit daripada kasus kita."

      Tegar sudah menyalakan motor. Bu Ratih mengantarmu sampai ke pintu.

      "Namamu sudah tertulis di sini," katanya. "Pulanglah kapan saja."
    `,
  };
}

export const mudah13sampai16 = (): ChapterDef[] => [bab13(), bab14(), bab15(), bab16()];
