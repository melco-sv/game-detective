/**
 * Level Sedang, Bab 17-24: "Camar Biru" (docs/05-level.md).
 * Sebulan menjelang perjalanan perdana Kereta Wisata Pesisir Camar Biru
 * (Sabtu 29 Mei 2027), tujuh gangguan kecil menimpa PT Rel Pesisir Nusantara.
 * Tiap pelaku menerima voucher perjalanan perdana gratis; Bab 24 menemukan
 * siapa yang menyetujui semua voucher itu tanpa berwenang.
 *
 * Bab ini ditulis berdiri sendiri: nomor babnya eksplisit (`order`), sehingga
 * aman digabung dengan bab 13-16 yang ditulis di berkas lain.
 */
import { dt, hari, jamLoket, numbered, pad, table, world, type ChapterDef, type Sql } from "./lib";

const NIK = "FK penduduk.nik" as const;

// ─────────────────────────── Bab 17 ───────────────────────────
function bab17(): ChapterDef {
  const w = world(81717, true);
  const pelaku = w.orang("Marlina Sitompul", "P", "1987-03-14", "Petugas loket", "Gerbang Timur");
  const hendri = w.orang("Hendri Kusnadi", "L", "1991-08-02", "Petugas loket", "Gerbang Timur");
  const rina = w.orang("Rina Mulyani", "P", "1989-12-19", "Petugas loket", "Niagaraya");
  const penumpang = w.warga(60);
  const trips = ["CB-0529", "CB-0530", "CB-0531", "CB-0601", "CB-0602", "CB-0603"];
  const perjalanan: Sql[][] = trips.map((id, i) => [id, hari("2027-05-29", i), "Gerbang Timur - Pelabuhan Lama", i % 2 === 0 ? "07:30" : "16:00"]);

  const kursi = (): [number, string][] => {
    const out: [number, string][] = [];
    for (let g = 1; g <= 4; g++) for (let r = 1; r <= 8; r++) for (const l of "ABCD") out.push([g, `${r}${l}`]);
    return out;
  };
  const petugas = [pelaku, hendri, rina];
  type Dasar = { trip: string; gerbong: number; kursi: string; menit: number; nik: string };
  const dasar: Dasar[] = [];
  const tiket: Sql[][] = [];
  const jual = (trip: string, gerbong: number, no: string, nik: string, menit: number, kanal: "loket" | "online", pj: { nik: string } | null) =>
    tiket.push([trip, gerbong, no, nik, dt("2027-05-01", 480 + menit), kanal, pj ? pj.nik : null]);

  for (const trip of trips) {
    for (const [g, k] of w.shuffle(kursi()).slice(0, 18)) {
      const menit = w.int(0, 2000);
      const nik = w.pick(penumpang).nik;
      dasar.push({ trip, gerbong: g, kursi: k, menit, nik });
      if (w.rand() < 0.25) jual(trip, g, k, nik, menit, "online", null);
      else jual(trip, g, k, nik, menit, "loket", w.pick(petugas));
    }
  }
  const dipilih = w.shuffle(dasar).slice(0, 9);
  dipilih.forEach((d, i) => {
    let nik = w.pick(penumpang).nik;
    while (nik === d.nik) nik = w.pick(penumpang).nik;
    const menit = d.menit + w.int(60, 600);
    if (i < 6) jual(d.trip, d.gerbong, d.kursi, nik, menit, "loket", pelaku);
    else if (i === 6) jual(d.trip, d.gerbong, d.kursi, nik, menit, "loket", hendri);
    else jual(d.trip, d.gerbong, d.kursi, nik, menit, "online", null);
  });

  return {
    order: 17,
    slug: "kursi-terjual-dua-kali",
    title: "Kursi Terjual Dua Kali",
    tagline: "Satu kursi, dua tiket. Salah satunya tidak akan pernah duduk.",
    synopsis: "Penjualan tiket perdana Kereta Wisata Pesisir Camar Biru baru dibuka dua hari, dan penumpang sudah melaporkan nomor kursi yang sama muncul di dua tiket berbeda.",
    minutes: 22,
    date: "2027-05-03",
    district: "Gerbang Timur",
    briefing: `
      **Kantor Unit Rel, Senin 3 Mei 2027 — 08.00 WIB**

      "Akhir bulan ini, Sabtu 29 Mei, *Camar Biru* berangkat untuk pertama kali," kata Bu Meutia sambil membuka tirai. Di bawah jendela, peron lima sudah dicat ulang dengan warna biru muda. "Penjualan tiketnya baru dibuka dua hari lalu. Hari ini sudah delapan penumpang mengeluh."

      Bayu memutar laptopnya. "Mereka sama-sama memegang tiket untuk kursi yang sama, di gerbong yang sama, di perjalanan yang sama. Satu duduk, satu berdiri."

      "Sistemnya tidak seharusnya mengizinkan itu," kata Bu Meutia. "Berarti ada yang mengizinkannya."
    `,
    tables: [
      w.penduduk(),
      table("perjalanan", "Perjalanan Camar Biru", "peta", "Perjalanan perdana Camar Biru, 29 Mei sampai 3 Juni 2027.", [
        ["id_perjalanan", "TEXT", "Kode perjalanan, mis. CB-0529", "PK"],
        ["tanggal", "TEXT", "YYYY-MM-DD"],
        ["rute", "TEXT", "Rute perjalanan"],
        ["jam", "TEXT", "Jam berangkat (HH:MM)"],
      ], perjalanan),
      table("tiket", "Tiket Terjual", "dokumen", "Setiap tiket Camar Biru yang terjual sejak penjualan dibuka 1 Mei.", [
        ["id", "INTEGER", "Nomor tiket (naik menurut waktu beli)", "PK"],
        ["id_perjalanan", "TEXT", "Perjalanan yang dituju", "FK perjalanan.id_perjalanan"],
        ["gerbong", "INTEGER", "Nomor gerbong"],
        ["no_kursi", "TEXT", "Nomor kursi, mis. 12A"],
        ["nik_penumpang", "TEXT", "NIK penumpang", NIK],
        ["waktu_beli", "TEXT", "YYYY-MM-DD HH:MM"],
        ["kanal", "TEXT", "'loket' atau 'online'"],
        ["nik_petugas", "TEXT", "NIK petugas loket yang menjual; kosong (NULL) untuk penjualan online", NIK],
      ], numbered(tiket.map((r) => r.map((v, k) => (k === 4 ? jamLoket(String(v)) : v))), 4)),
    ],
    steps: [
      {
        id: "kursi-ganda", title: "Kursi yang terjual lebih dari sekali", concepts: ["group-by", "having", "aggregate"], tables: ["tiket"], rows: 9,
        story: `"Kita mulai dari kursinya," kata Bayu. "Satu kursi sebenarnya ditentukan tiga hal: perjalanan, gerbong, dan nomor kursi. Kelompokkan menurut ketiganya."`,
        objective: "Tampilkan id_perjalanan, gerbong, dan no_kursi untuk kursi yang terjual lebih dari satu kali.",
        solution: `
          SELECT id_perjalanan, gerbong, no_kursi
          FROM tiket
          GROUP BY «id_perjalanan, gerbong, no_kursi»
          HAVING COUNT(*) «> 1»;`,
        mistakes: [["SELECT id_perjalanan, gerbong, no_kursi FROM tiket GROUP BY no_kursi HAVING COUNT(*) > 1", "Nomor kursi '3B' ada di setiap gerbong dan setiap perjalanan. Kursi harus ditentukan oleh ketiga kolomnya."], ["SELECT id_perjalanan, gerbong, no_kursi FROM tiket GROUP BY id_perjalanan, gerbong, no_kursi HAVING COUNT(*) >= 1", "Semua kursi terjual setidaknya sekali. Yang dicari yang lebih dari sekali."]],
        h1: "Kelompokkan tiket per kursi, lalu saring kelompok yang isinya lebih dari satu tiket.",
        h2: "`GROUP BY id_perjalanan, gerbong, no_kursi` dan `HAVING COUNT(*) > 1`.",
        explain: ["`GROUP BY` boleh memuat beberapa kolom: satu kelompok untuk tiap kombinasi.", "`HAVING COUNT(*) > 1` menyisakan kombinasi yang muncul lebih dari sekali."],
        done: "Sembilan kursi terjual dua kali. Sekarang pertemukan kedua tiketnya.",
        note: "Kursi yang terjual dua kali",
      },
      {
        id: "pasangan-tiket", title: "Mempertemukan kedua tiket", concepts: ["self-join", "join"], tables: ["tiket"], rows: 9, key: "tiket_kedua",
        story: `"Untuk melihat kedua tiketnya sekaligus, sheet tiket harus disambung dengan *dirinya sendiri*," kata Bayu. "Beri dua alias, \`a\` dan \`b\`. Syaratnya: perjalanan, gerbong, dan kursinya sama, dan \`b.id > a.id\` supaya setiap pasangan hanya tampil sekali."`,
        objective: "Tampilkan id tiket pertama (sebagai tiket_pertama), id tiket kedua (sebagai tiket_kedua), serta id_perjalanan, gerbong, dan no_kursi untuk setiap kursi yang terjual dua kali.",
        solution: `
          SELECT a.id AS tiket_pertama, b.id AS tiket_kedua, a.id_perjalanan, a.gerbong, a.no_kursi
          FROM tiket AS a
          JOIN tiket AS b
            ON b.id_perjalanan = a.id_perjalanan
           AND b.gerbong = «a.gerbong»
           AND b.no_kursi = a.no_kursi
           AND b.id «>» a.id;`,
        mistakes: [["SELECT a.id AS tiket_pertama, b.id AS tiket_kedua, a.id_perjalanan, a.gerbong, a.no_kursi FROM tiket AS a JOIN tiket AS b ON b.id_perjalanan = a.id_perjalanan AND b.gerbong = a.gerbong AND b.no_kursi = a.no_kursi AND b.id <> a.id", "Setiap pasangan tampil dua kali, sekali dari tiap arah, sehingga tiket pertama ikut dianggap kedua. Pakai b.id > a.id."], ["SELECT a.id AS tiket_pertama, b.id AS tiket_kedua, a.id_perjalanan, a.gerbong, a.no_kursi FROM tiket AS a JOIN tiket AS b ON b.id_perjalanan = a.id_perjalanan AND b.no_kursi = a.no_kursi AND b.id > a.id", "Gerbong belum dicocokkan, jadi kursi '3B' di gerbong lain ikut dipasangkan."]],
        h1: "Sambungkan sheet tiket dengan dirinya sendiri, dan cocokkan ketiga kolom yang menentukan kursi.",
        h2: "`FROM tiket AS a JOIN tiket AS b ON ...` dengan `b.id > a.id`.",
        explain: ["Self-join memakai sheet yang sama dua kali dengan alias berbeda.", "`b.id > a.id` membuat tiket yang lebih awal selalu menjadi `a`, dan tiap pasangan hanya sekali."],
        done: "Sembilan pasangan. Tiket kedua selalu dijual belakangan. Sekarang cari siapa yang menjualnya.",
        note: "Pasangan tiket kursi ganda",
      },
      {
        id: "penjual-kedua", title: "Siapa yang menjual tiket kedua", concepts: ["self-join", "left-join", "group-by", "aggregate", "order-by"], tables: ["tiket", "penduduk"], rows: 3, ordered: true,
        story: `"Tiket kedua itulah yang seharusnya ditolak," kata Bu Meutia. "Kalau dijual lewat loket, ada petugas yang mencatatnya. Kalau online, kolom petugasnya kosong, jadi pakai **LEFT JOIN** supaya baris online tidak hilang. Dan \`COALESCE(x, 'teks')\` mengganti nilai kosong dengan teks."`,
        objective: "Untuk tiap penjual tiket KEDUA, tampilkan penjual (nama petugas, atau '(online)' bila dijual online) dan jumlah tiket kedua yang ia jual. Urut dari yang terbanyak.",
        solution: `
          SELECT COALESCE(w.nama, '(online)') AS penjual, COUNT(*) AS tiket_kedua
          FROM tiket AS a
          JOIN tiket AS b
            ON b.id_perjalanan = a.id_perjalanan
           AND b.gerbong = a.gerbong
           AND b.no_kursi = a.no_kursi
           AND b.id > a.id
          «LEFT JOIN» penduduk AS w ON w.nik = b.nik_petugas
          GROUP BY w.nik, w.nama
          ORDER BY «tiket_kedua DESC»;`,
        mistakes: [["SELECT COALESCE(w.nama, '(online)') AS penjual, COUNT(*) AS tiket_kedua FROM tiket AS a JOIN tiket AS b ON b.id_perjalanan = a.id_perjalanan AND b.gerbong = a.gerbong AND b.no_kursi = a.no_kursi AND b.id > a.id JOIN penduduk AS w ON w.nik = b.nik_petugas GROUP BY w.nik, w.nama ORDER BY tiket_kedua DESC", "JOIN biasa membuang tiket online karena kolom petugasnya kosong. Pakai LEFT JOIN supaya baris itu tetap ada."]],
        h1: "Pakai query pasangan tiket, sambungkan tiket kedua (b) ke penduduk lewat petugas, dan jangan buang baris online.",
        h2: "`LEFT JOIN penduduk AS w ON w.nik = b.nik_petugas`, `COALESCE(w.nama, '(online)')`, lalu `GROUP BY` dan `ORDER BY`.",
        explain: ["Penjualan online tidak punya `nik_petugas`, sehingga sambungan ke penduduk kosong; `LEFT JOIN` mempertahankannya.", "`COALESCE` mengganti `NULL` dengan teks yang bisa dibaca."],
        done: "Satu petugas menjual enam tiket kedua. Satu petugas lain hanya satu, dan dua lagi lewat online.",
        note: "Penjual tiket kedua",
      },
      {
        id: "penjual-berulang", title: "Bukan kekeliruan satu kali", concepts: ["self-join", "join", "group-by", "having", "aggregate"], tables: ["tiket", "penduduk"], rows: 1, key: "nama",
        story: `"Satu tiket ganda bisa kekeliruan," kata Bayu. "Enam tidak. Dan penjualan online kita lewati dulu: itu urusan tim sistem."`,
        objective: "Siapa petugas loket yang menjual 3 tiket kedua atau lebih? Tampilkan nama dan jumlahnya.",
        solution: `
          SELECT w.nama, COUNT(*) AS tiket_kedua
          FROM tiket AS a
          JOIN tiket AS b
            ON b.id_perjalanan = a.id_perjalanan
           AND b.gerbong = a.gerbong
           AND b.no_kursi = a.no_kursi
           AND b.id > a.id
          JOIN penduduk AS w ON w.nik = «b.nik_petugas»
          GROUP BY w.nik, w.nama
          HAVING COUNT(*) «>= 3»;`,
        mistakes: [["SELECT w.nama, COUNT(*) AS tiket_kedua FROM tiket AS a JOIN tiket AS b ON b.id_perjalanan = a.id_perjalanan AND b.gerbong = a.gerbong AND b.no_kursi = a.no_kursi AND b.id > a.id JOIN penduduk AS w ON w.nik = b.nik_petugas GROUP BY w.nik, w.nama", "Petugas yang hanya sekali ikut tampil. Saring dengan HAVING."]],
        h1: "Kembali ke JOIN biasa, supaya penjualan online gugur, lalu saring petugas yang berulang.",
        h2: "`JOIN penduduk AS w ON w.nik = b.nik_petugas` dan `HAVING COUNT(*) >= 3`.",
        explain: ["`JOIN` biasa otomatis membuang baris online karena tidak punya pasangan petugas.", "`HAVING` memisahkan kebiasaan dari kekeliruan."],
        done: "Marlina Sitompul. Enam kursi, enam kali, selalu menjual belakangan.",
        note: "Petugas penjual kursi ganda",
      },
    ],
    culprit: pelaku.nama,
    culpritLabel: "Nama petugas loket",
    wrong: [
      [hendri.nama, "Hendri hanya satu kali menjual tiket kedua. Kursi yang ia jual ternyata tidak muncul lagi di layar karena sistem sedang lambat."],
      [rina.nama, "Rina tidak pernah menjual tiket kedua untuk kursi yang sama."],
      [penumpang[0]!.nama, "Penumpang ini hanya membeli tiket, bukan menjualnya."],
    ],
    defaultWrong: "Orang ini bukan petugas loket yang berulang kali menjual tiket kedua untuk kursi yang sama.",
    subtitle: "Ia menjual kursi yang sama dua kali, lalu mengantongi selisihnya.",
    epilogue: `
      Marlina Sitompul tidak menyangkal. Ia hanya bertanya apakah ia boleh mengambil tasnya.

      "Kursi di gerbong satu paling laku," katanya. "Kalau kursinya sudah terjual, saya tawarkan lagi ke yang datang belakangan dengan harga lebih mahal. Yang pertama biasanya tidak tahu." Ia menarik napas. "Saya tidak pernah mengambil uang kas. Saya hanya menjual yang sudah terjual."

      Dari tasnya, Bayu menemukan selembar kertas tebal dengan cap timbul: *Voucher Perjalanan Perdana, Kelas Eksekutif, Camar Biru.* Tidak ada nama penerima. Di bagian penyetuju, hanya paraf.

      "Dari siapa?" tanya Bu Meutia.

      "Dititipkan di loket." Marlina mengangkat bahu. "Katanya hadiah, untuk yang membantu kelancaran penjualan."

      Bu Meutia memotret voucher itu, lalu menyerahkannya kepada Bayu. "Simpan baik-baik. Saya punya firasat voucher ini tidak sendirian."
    `,
  };
}

// ─────────────────────────── Bab 18 ───────────────────────────
function bab18(): ChapterDef {
  const w = world(81818, true);
  const pelaku = w.orang("Fendi Kurniawan", "L", "1990-06-06", "Petugas loket", "Gerbang Timur");
  const maya = w.orang("Maya Pertiwi", "P", "1993-02-23", "Petugas loket", "Niagaraya");
  const dodo = w.orang("Dodo Hartanto", "L", "1985-09-30", "Petugas loket", "Candrawati");
  const pembeli = w.warga(45);
  const promo: Sql[][] = [
    ["PERDANA10", "Diskon Perdana", 10, "2027-05-01", "2027-05-15", 20],
    ["PELAJAR25", "Diskon Pelajar", 25, "2027-05-01", "2027-06-30", 60],
    ["AKHIRPEKAN15", "Akhir Pekan Pesisir", 15, "2027-05-01", "2027-05-31", 60],
    ["DINI30", "Burung Awal", 30, "2027-04-10", "2027-04-30", 40],
  ];
  const persen = new Map(promo.map((p) => [p[0] as string, p[2] as number]));
  const beli: Sql[][] = [];
  const jual = (kode: string | null, nik: string, waktu: string, normal: number, pj: { nik: string }) =>
    beli.push([kode, nik, waktu, normal, kode ? (normal * (100 - (persen.get(kode) as number))) / 100 : normal, pj.nik]);
  const NORMAL = [90000, 120000, 180000];
  const loket = [pelaku, maya, dodo];
  // Pemakaian sah.
  for (let i = 0; i < 26; i++) jual("PERDANA10", w.pick(pembeli).nik, dt("2027-05-01", 480 + i * 70 + w.int(0, 30)), w.pick(NORMAL), w.pick(loket));
  for (let i = 0; i < 12; i++) jual("PELAJAR25", w.pick(pembeli).nik, dt("2027-05-01", 500 + i * 190 + w.int(0, 40)), w.pick(NORMAL), w.pick(loket));
  for (let i = 0; i < 8; i++) jual("AKHIRPEKAN15", w.pick(pembeli).nik, dt("2027-05-01", 540 + i * 160 + w.int(0, 40)), w.pick(NORMAL), w.pick([maya, dodo]));
  for (let i = 0; i < 10; i++) jual("DINI30", w.pick(pembeli).nik, dt("2027-04-12", 500 + i * 1900 + w.int(0, 60)), w.pick(NORMAL), w.pick([maya, dodo, pelaku]));
  for (let i = 0; i < 14; i++) jual(null, w.pick(pembeli).nik, dt("2027-05-01", 480 + i * 130 + w.int(0, 50)), w.pick(NORMAL), w.pick(loket));
  // DINI30 sudah kedaluwarsa 30 April, tetapi masih dipakai di Mei.
  for (let i = 0; i < 7; i++) jual("DINI30", w.pick(pembeli).nik, dt("2027-05-02", 600 + i * 250 + w.int(0, 40)), w.pick(NORMAL), pelaku);
  jual("DINI30", w.pick(pembeli).nik, dt("2027-05-01", 615), 120000, maya);
  const jumlahLuar = 8;

  return {
    order: 18,
    slug: "diskon-yang-tak-pernah-disetujui",
    title: "Diskon yang Tak Pernah Disetujui",
    tagline: "Kode promo kedaluwarsa tiga hari yang lalu. Loketnya masih menerimanya.",
    synopsis: "Laporan keuangan pra-penjualan Camar Biru menunjukkan potongan harga jauh lebih besar dari anggaran promo. Beberapa kode promo dipakai setelah masa berlakunya habis.",
    minutes: 22,
    date: "2027-05-07",
    district: "Gerbang Timur",
    briefing: `
      **Kantor Unit Rel, Jumat 7 Mei 2027 — 09.30 WIB**

      Seorang akuntan PT Rel Pesisir Nusantara menaruh laporan di meja Bu Meutia. "Anggaran promo pekan pertama di stasiun ini satu juta rupiah," katanya. "Yang terpakai satu seperempat juta."

      Bayu memeriksa lampirannya. "Empat kode promo, masing-masing punya masa berlaku. Sistem kasirnya seharusnya menolak kode di luar masa itu."

      "Tapi kenyataannya tidak." Bu Meutia mengetukkan pulpen ke meja. "Mungkin kasir bisa dilewati. Mungkin juga bukan sistemnya yang salah."
    `,
    tables: [
      w.penduduk(),
      table("promo", "Kode Promo", "dokumen", "Kode promo yang disahkan, lengkap dengan masa berlaku dan kuota.", [
        ["kode", "TEXT", "Kode promo", "PK"],
        ["nama", "TEXT", "Nama promo"],
        ["diskon_persen", "INTEGER", "Potongan harga dalam persen"],
        ["berlaku_mulai", "TEXT", "YYYY-MM-DD, hari pertama berlaku"],
        ["berlaku_sampai", "TEXT", "YYYY-MM-DD, hari terakhir berlaku"],
        ["kuota", "INTEGER", "Jumlah pemakaian yang dianggarkan"],
      ], promo),
      table("pembelian", "Pembelian Tiket", "bank", "Setiap pembelian tiket, dengan atau tanpa kode promo.", [
        ["id", "INTEGER", "Nomor pembelian", "PK"],
        ["kode_promo", "TEXT", "Kode promo yang dipakai; kosong bila tanpa promo", "FK promo.kode"],
        ["nik_pembeli", "TEXT", "NIK pembeli", NIK],
        ["waktu", "TEXT", "YYYY-MM-DD HH:MM"],
        ["harga_normal", "INTEGER", "Harga sebelum potongan (rupiah)"],
        ["harga_bayar", "INTEGER", "Harga yang dibayar (rupiah)"],
        ["nik_petugas", "TEXT", "Petugas loket yang memproses", NIK],
      ], numbered(beli.map((r) => r.map((v, k) => (k === 2 ? jamLoket(String(v)) : v))), 2)),
    ],
    steps: [
      {
        id: "di-luar-masa", title: "Di luar masa berlaku", concepts: ["join", "date-time", "where"], tables: ["pembelian", "promo"], rows: jumlahLuar, key: "id",
        story: `"Waktunya tersimpan lengkap dengan jam," kata Bayu. "Masa berlaku hanya tanggal. \`date(waktu)\` memotong jamnya, supaya keduanya bisa dibandingkan."`,
        objective: "Tampilkan id, kode_promo, dan waktu untuk pembelian yang memakai kode promo di LUAR masa berlakunya (tanggal pembelian lebih awal dari berlaku_mulai atau lebih akhir dari berlaku_sampai).",
        solution: `
          SELECT p.id, p.kode_promo, p.waktu
          FROM pembelian AS p
          JOIN promo AS r ON r.kode = «p.kode_promo»
          WHERE date(p.waktu) < r.berlaku_mulai
             «OR» date(p.waktu) > r.berlaku_sampai;`,
        mistakes: [["SELECT p.id, p.kode_promo, p.waktu FROM pembelian AS p JOIN promo AS r ON r.kode = p.kode_promo WHERE date(p.waktu) < r.berlaku_mulai AND date(p.waktu) > r.berlaku_sampai", "Satu tanggal tidak mungkin lebih awal sekaligus lebih akhir. Gunakan OR."], ["SELECT p.id, p.kode_promo, p.waktu FROM pembelian AS p JOIN promo AS r ON r.kode = p.kode_promo WHERE date(p.waktu) BETWEEN r.berlaku_mulai AND r.berlaku_sampai", "Itu pemakaian yang SAH, kebalikan dari yang dicari."]],
        h1: "Sambungkan pembelian ke promonya, lalu cari tanggal yang jatuh sebelum masa mulai atau sesudah masa selesai.",
        h2: "`date(p.waktu)` dibandingkan dengan `r.berlaku_mulai` dan `r.berlaku_sampai`, dihubungkan dengan `OR`.",
        explain: ["`date()` mengubah 'YYYY-MM-DD HH:MM' menjadi 'YYYY-MM-DD'.", "Di luar masa berlaku berarti terlalu awal ATAU terlalu akhir."],
        done: `${jumlahLuar} pembelian memakai kode yang sudah tidak berlaku. Semuanya satu kode yang sama.`,
        note: "Pemakaian di luar masa berlaku",
      },
      {
        id: "sah-dan-tidak", title: "Yang sah dan yang tidak", concepts: ["case", "join", "date-time", "group-by", "aggregate"], tables: ["pembelian", "promo"], rows: 4,
        story: `"Sekarang bandingkan tiap kode," kata Bu Meutia. "Berapa pemakaian yang sah dan berapa yang di luar masa. Pakai **CASE**: ia seperti *kalau-maka* di dalam query."`,
        objective: "Untuk tiap kode promo yang pernah dipakai, tampilkan kode, jumlah pemakaian SAH (dalam masa berlaku), dan jumlah pemakaian DI LUAR masa berlaku.",
        solution: `
          SELECT p.kode_promo AS kode,
                 SUM(CASE WHEN date(p.waktu) BETWEEN r.berlaku_mulai AND r.berlaku_sampai THEN 1 ELSE 0 END) AS sah,
                 SUM(CASE WHEN date(p.waktu) BETWEEN r.berlaku_mulai AND r.berlaku_sampai THEN «0» ELSE «1» END) AS di_luar
          FROM pembelian AS p
          JOIN promo AS r ON r.kode = p.kode_promo
          GROUP BY «p.kode_promo»;`,
        mistakes: [["SELECT p.kode_promo AS kode, COUNT(*) AS sah, COUNT(*) AS di_luar FROM pembelian AS p JOIN promo AS r ON r.kode = p.kode_promo GROUP BY p.kode_promo", "COUNT(*) menghitung semua pemakaian tanpa membedakan sah dan tidak. Pakai SUM dengan CASE."], ["SELECT p.kode_promo AS kode, COUNT(*) AS sah, 0 AS di_luar FROM pembelian AS p JOIN promo AS r ON r.kode = p.kode_promo WHERE date(p.waktu) BETWEEN r.berlaku_mulai AND r.berlaku_sampai GROUP BY p.kode_promo", "Pemakaian di luar masa hilang karena disaring di WHERE. Jangan menyaring: hitung keduanya sekaligus dengan CASE."]],
        h1: "Hitung dua kali dalam satu query: sekali untuk tanggal dalam masa berlaku, sekali untuk di luarnya.",
        h2: "`SUM(CASE WHEN ... THEN 1 ELSE 0 END)` untuk tiap kolom, `GROUP BY p.kode_promo`.",
        explain: ["`CASE WHEN syarat THEN a ELSE b END` menghasilkan `a` bila syarat benar, selain itu `b`.", "Menjumlahkan 1 dan 0 sama dengan menghitung baris yang memenuhi syarat."],
        done: "Hanya satu kode yang punya pemakaian di luar masa berlaku. Kode lain memang dipakai melebihi kuota, tapi itu urusan anggaran, bukan pelanggaran masa.",
        note: "Pemakaian promo sah dan tidak sah",
      },
      {
        id: "potongan-per-petugas", title: "Kerugian tiap petugas", concepts: ["join", "date-time", "group-by", "aggregate", "order-by"], tables: ["pembelian", "promo", "penduduk"], rows: 2, ordered: true,
        story: `"Kerugian paling mudah dihitung dari selisih harga," kata Bayu. "Tinggal kurangkan harga yang dibayar dari harga normal, jumlahkan per petugas."`,
        objective: "Untuk pembelian di luar masa berlaku, tampilkan nama petugas, jumlah pembelian, dan total potongan (harga_normal dikurangi harga_bayar). Urut dari potongan terbesar.",
        solution: `
          SELECT w.nama, COUNT(*) AS pembelian, SUM(p.harga_normal - p.harga_bayar) AS potongan
          FROM pembelian AS p
          JOIN promo AS r ON r.kode = p.kode_promo
          JOIN penduduk AS w ON w.nik = «p.nik_petugas»
          WHERE date(p.waktu) < r.berlaku_mulai OR date(p.waktu) > r.berlaku_sampai
          GROUP BY w.nik, w.nama
          ORDER BY «potongan DESC»;`,
        mistakes: [["SELECT w.nama, COUNT(*) AS pembelian, SUM(p.harga_normal - p.harga_bayar) AS potongan FROM pembelian AS p JOIN promo AS r ON r.kode = p.kode_promo JOIN penduduk AS w ON w.nik = p.nik_petugas WHERE date(p.waktu) < r.berlaku_mulai OR date(p.waktu) > r.berlaku_sampai GROUP BY w.nik, w.nama ORDER BY potongan", "Urutannya dari yang terkecil. Tambahkan DESC."]],
        h1: "Pakai syarat luar-masa dari langkah pertama, lalu kelompokkan per petugas dan jumlahkan selisih harganya.",
        h2: "`SUM(p.harga_normal - p.harga_bayar)`, `JOIN penduduk` lewat `nik_petugas`, `ORDER BY potongan DESC`.",
        explain: ["Ekspresi aritmetika boleh dipakai di dalam fungsi agregat."],
        done: "Dua petugas, tapi angkanya jauh berbeda.",
        note: "Potongan di luar masa per petugas",
      },
      {
        id: "petugas-berulang", title: "Berulang bukan berarti tidak sengaja", concepts: ["join", "date-time", "group-by", "having", "aggregate"], tables: ["pembelian", "promo", "penduduk"], rows: 1, key: "nama",
        story: `"Satu kali itu salah klik," kata Bu Meutia. "Tujuh kali itu keputusan."`,
        objective: "Siapa petugas yang memproses 3 pembelian di luar masa berlaku atau lebih? Tampilkan nama dan jumlahnya.",
        solution: `
          SELECT w.nama, COUNT(*) AS pembelian
          FROM pembelian AS p
          JOIN promo AS r ON r.kode = p.kode_promo
          JOIN penduduk AS w ON w.nik = p.nik_petugas
          WHERE date(p.waktu) < r.berlaku_mulai OR date(p.waktu) > r.berlaku_sampai
          GROUP BY w.nik, w.nama
          HAVING COUNT(*) «>= 3»;`,
        mistakes: [["SELECT w.nama, COUNT(*) AS pembelian FROM pembelian AS p JOIN promo AS r ON r.kode = p.kode_promo JOIN penduduk AS w ON w.nik = p.nik_petugas WHERE date(p.waktu) < r.berlaku_mulai OR date(p.waktu) > r.berlaku_sampai GROUP BY w.nik, w.nama", "Petugas yang hanya sekali ikut tampil. Saring dengan HAVING."]],
        h1: "Pakai query sebelumnya, lalu saring petugas yang memprosesnya berkali-kali.",
        h2: "Tambahkan `HAVING COUNT(*) >= 3`.",
        explain: ["`WHERE` menyaring pembelian, `HAVING` menyaring petugas."],
        done: "Fendi Kurniawan. Tujuh pembelian dengan kode yang sudah mati, semuanya dalam dua hari.",
        note: "Petugas pemroses kode kedaluwarsa",
      },
    ],
    culprit: pelaku.nama,
    culpritLabel: "Nama petugas loket",
    wrong: [
      [maya.nama, "Maya hanya sekali memproses kode itu, sehari setelah kedaluwarsa. Ia mengira masa promonya diperpanjang."],
      [dodo.nama, "Dodo tidak pernah memproses kode yang masa berlakunya sudah habis."],
      [pembeli[0]!.nama, "Pembeli ini hanya memakai kode yang disodorkan petugas loket."],
    ],
    defaultWrong: "Orang ini bukan petugas yang berulang kali memproses kode promo di luar masa berlakunya.",
    subtitle: "Tujuh potongan tiga puluh persen untuk kode yang sudah mati.",
    epilogue: `
      Fendi Kurniawan menyerahkan kunci loketnya sebelum diminta.

      "Mereka teman-teman saya," katanya. "Tujuh orang. Saya bilang kodenya masih hidup." Ia menatap jemarinya. "Tidak ada uang yang pindah ke saya."

      "Lalu apa yang pindah ke Anda?" tanya Bayu.

      Fendi diam, lalu mengeluarkan selembar kertas tebal dari dompet. Cap timbul di bagian atasnya: *Voucher Perjalanan Perdana, Kelas Eksekutif, Camar Biru.* Tidak ada nama penerima. Di bagian penyetuju, hanya satu paraf.

      "Kata orang di loket sebelah, kalau saya bantu 'melancarkan' promo ini, saya dapat satu." Ia menunduk. "Sembilan ratus ribu, perjalanan pulang-pergi kelas eksekutif. Tidak sebanding dengan pekerjaan saya."

      Bu Meutia memotret voucher itu dan menaruhnya di sebelah voucher dari Marlina. Dua lembar, kertas yang sama, paraf yang sama.
    `,
  };
}

// ─────────────────────────── Bab 19 ───────────────────────────
function bab19(): ChapterDef {
  const w = world(81919, true);
  const pelaku = w.orang("Bambang Setiyono", "L", "1976-11-29", "Staf penjadwalan", "Niagaraya");
  const indra = w.orang("Indra Kusuma", "L", "1988-04-08", "Staf penjadwalan", "Gerbang Timur");
  const fitria = w.orang("Fitria Nurhayati", "P", "1992-01-17", "Staf penjadwalan", "Candrawati");
  const kru = w.warga(14);
  const jadwal: Sql[][] = [];
  const berangkat: Sql[][] = [];
  const honor: Sql[][] = [];
  let id = 0;
  const buat = (pembuat: { nik: string }, d: number, jam: string, hantu: boolean) => {
    id++;
    const tgl = hari("2027-04-19", d);
    jadwal.push([id, `CB-U${pad(id, 2)}`, tgl, jam, pembuat.nik]);
    if (!hantu) berangkat.push([id, `${tgl} ${jam}`]);
    honor.push([id, w.pick(kru).nik, 350000]);
    honor.push([id, w.pick(kru).nik, 250000]);
    return id;
  };
  for (let i = 0; i < 12; i++) buat(pelaku, (i * 2) % 21, i < 2 ? "08:00" : "23:30", i >= 2);
  for (let i = 0; i < 12; i++) buat(indra, (i * 2 + 1) % 21, "09:30", i === 5);
  for (let i = 0; i < 6; i++) buat(fitria, (i * 3 + 2) % 21, "14:15", false);
  const hantu = jadwal.length - berangkat.length;

  return {
    order: 19,
    slug: "jadwal-bayangan",
    title: "Jadwal Bayangan",
    tagline: "Honor kru dibayar penuh untuk perjalanan yang tidak pernah berangkat.",
    synopsis: "Audit keuangan menemukan honor kru uji coba dibayarkan untuk puluhan jadwal, padahal catatan stasiun menunjukkan sebagian kereta itu tidak pernah meninggalkan peron.",
    minutes: 24,
    date: "2027-05-11",
    district: "Niagaraya",
    briefing: `
      **Kantor Unit Rel, Selasa 11 Mei 2027 — 10.05 WIB**

      Auditor PT Rel Pesisir Nusantara menyodorkan tiga lembar daftar honor. "Tiga minggu uji coba Camar Biru," katanya. "Setiap perjalanan membayar dua orang kru. Total honor yang keluar tidak cocok dengan jumlah keberangkatan yang tercatat di stasiun."

      "Selisihnya?" tanya Bu Meutia.

      "Enam juta lebih." Auditor itu menyeka dahinya. "Saya tidak menuduh siapa pun. Saya hanya mencocokkan dua daftar."

      Bayu sudah membuka sheetnya. "Jadwal, keberangkatan yang benar-benar tercatat, dan honor kru. Tiga sheet, satu kunci: *id jadwal*."
    `,
    tables: [
      w.penduduk(),
      table("jadwal", "Jadwal Uji Coba", "peta", "Jadwal perjalanan uji coba Camar Biru, 19 April sampai 9 Mei 2027.", [
        ["id", "INTEGER", "Nomor jadwal", "PK"],
        ["no_ka", "TEXT", "Nomor kereta uji coba"],
        ["tanggal", "TEXT", "YYYY-MM-DD"],
        ["jam", "TEXT", "Jam berangkat yang dijadwalkan (HH:MM)"],
        ["nik_pembuat", "TEXT", "NIK staf yang membuat jadwal", NIK],
      ], jadwal),
      table("keberangkatan", "Keberangkatan Tercatat", "kamera", "Kereta yang benar-benar terdeteksi meninggalkan peron.", [
        ["id", "INTEGER", "Nomor catatan", "PK"],
        ["id_jadwal", "INTEGER", "Jadwal yang berangkat", "FK jadwal.id"],
        ["waktu_nyata", "TEXT", "YYYY-MM-DD HH:MM"],
      ], numbered(berangkat, 1)),
      table("honor_kru", "Honor Kru", "bank", "Honor yang dibayarkan untuk tiap jadwal.", [
        ["id", "INTEGER", "Nomor pembayaran", "PK"],
        ["id_jadwal", "INTEGER", "Jadwal yang dibayar", "FK jadwal.id"],
        ["nik_kru", "TEXT", "NIK penerima honor", NIK],
        ["jumlah", "INTEGER", "Rupiah"],
      ], numbered(honor, 0)),
    ],
    steps: [
      {
        id: "tidak-berangkat", title: "Dijadwalkan tapi tidak berangkat", concepts: ["left-join", "null"], tables: ["jadwal", "keberangkatan"], rows: hantu, key: "id",
        story: `"Jadwal yang benar-benar berangkat pasti punya catatan di sheet keberangkatan," kata Bayu. "Yang tidak punya pasangan di sana: itu yang kita cari."`,
        objective: "Tampilkan id, no_ka, dan tanggal untuk jadwal yang TIDAK punya catatan keberangkatan.",
        solution: `
          SELECT j.id, j.no_ka, j.tanggal
          FROM jadwal AS j
          «LEFT JOIN» keberangkatan AS k ON k.id_jadwal = j.id
          WHERE k.id «IS NULL»;`,
        mistakes: [["SELECT j.id, j.no_ka, j.tanggal FROM jadwal AS j JOIN keberangkatan AS k ON k.id_jadwal = j.id", "JOIN biasa hanya menyisakan jadwal yang berangkat, kebalikan dari yang dicari."], ["SELECT j.id, j.no_ka, j.tanggal FROM jadwal AS j LEFT JOIN keberangkatan AS k ON k.id_jadwal = j.id", "Semua jadwal tampil. Ambil yang pasangannya kosong dengan WHERE k.id IS NULL."]],
        h1: "Pertahankan semua jadwal, lalu ambil yang tidak punya pasangan di keberangkatan.",
        h2: "`jadwal LEFT JOIN keberangkatan` lewat `id_jadwal`, `WHERE k.id IS NULL`.",
        explain: ["`LEFT JOIN` + `IS NULL` adalah pola 'ada di kiri tapi tidak ada di kanan'."],
        done: `${hantu} jadwal tidak pernah berangkat. Tapi apakah honornya tetap dibayar?`,
        note: "Jadwal yang tidak pernah berangkat",
      },
      {
        id: "honor-hantu", title: "Honor yang tetap dibayar", concepts: ["left-join", "join", "null", "group-by", "aggregate"], tables: ["jadwal", "keberangkatan", "honor_kru"], rows: hantu, key: "id",
        story: `"Sekarang sambungkan ke sheet honor," kata Bu Meutia. "Untuk tiap jadwal yang tidak berangkat, berapa total yang sudah dibayarkan?"`,
        objective: "Untuk tiap jadwal yang tidak punya catatan keberangkatan, tampilkan id, no_ka, dan total honor yang dibayarkan (sebagai honor).",
        solution: `
          SELECT j.id, j.no_ka, SUM(h.jumlah) AS honor
          FROM jadwal AS j
          LEFT JOIN keberangkatan AS k ON k.id_jadwal = j.id
          JOIN honor_kru AS h ON h.id_jadwal = «j.id»
          WHERE k.id IS NULL
          GROUP BY «j.id, j.no_ka»;`,
        mistakes: [["SELECT j.id, j.no_ka, SUM(h.jumlah) AS honor FROM jadwal AS j LEFT JOIN keberangkatan AS k ON k.id_jadwal = j.id JOIN honor_kru AS h ON h.id_jadwal = j.id GROUP BY j.id, j.no_ka", "Jadwal yang berangkat ikut tampil dengan honornya. Saring yang tidak punya catatan keberangkatan."]],
        h1: "Pakai query tadi, tambahkan sambungan ke honor, lalu jumlahkan per jadwal.",
        h2: "`JOIN honor_kru AS h ON h.id_jadwal = j.id`, `SUM(h.jumlah)`, `GROUP BY j.id, j.no_ka`.",
        explain: ["Satu jadwal punya dua baris honor, jadi `GROUP BY` melipatnya menjadi satu."],
        done: "Honor tetap dibayar penuh untuk setiap jadwal yang tidak pernah berangkat.",
        note: "Honor jadwal yang tidak berangkat",
      },
      {
        id: "pembuat-jadwal", title: "Siapa yang membuat jadwal", concepts: ["left-join", "join", "case", "group-by", "aggregate", "order-by"], tables: ["jadwal", "keberangkatan", "penduduk"], rows: 3, ordered: true,
        story: `"Semua jadwal punya pembuat," kata Bayu. "Hitung jadwal buatan tiap staf, dan berapa yang tidak berangkat. **CASE** akan menolong: beri 1 untuk yang tidak berangkat, 0 untuk yang berangkat, lalu jumlahkan."`,
        objective: "Untuk tiap staf penjadwalan, tampilkan nama, jumlah jadwal yang ia buat, dan jumlah yang tidak berangkat (sebagai tidak_berangkat). Urut dari tidak_berangkat terbanyak.",
        solution: `
          SELECT w.nama,
                 COUNT(*) AS jadwal,
                 SUM(CASE WHEN k.id IS NULL THEN «1» ELSE «0» END) AS tidak_berangkat
          FROM jadwal AS j
          LEFT JOIN keberangkatan AS k ON k.id_jadwal = j.id
          JOIN penduduk AS w ON w.nik = j.nik_pembuat
          GROUP BY w.nik, w.nama
          ORDER BY «tidak_berangkat DESC»;`,
        mistakes: [["SELECT w.nama, COUNT(*) AS jadwal, COUNT(k.id) AS tidak_berangkat FROM jadwal AS j LEFT JOIN keberangkatan AS k ON k.id_jadwal = j.id JOIN penduduk AS w ON w.nik = j.nik_pembuat GROUP BY w.nik, w.nama ORDER BY tidak_berangkat DESC", "COUNT(k.id) menghitung jadwal yang BERANGKAT (yang punya id), kebalikan dari yang dicari. Pakai SUM dengan CASE."]],
        h1: "Sambungkan jadwal ke pembuatnya, lalu hitung dua hal sekaligus per pembuat.",
        h2: "`SUM(CASE WHEN k.id IS NULL THEN 1 ELSE 0 END)` untuk jadwal yang tidak berangkat.",
        explain: ["`k.id IS NULL` benar bila jadwal tidak punya pasangan keberangkatan.", "Menjumlahkan 1 dan 0 menghitung banyaknya baris yang memenuhi syarat."],
        done: "Tiga staf. Satu di antaranya hampir tidak pernah membuat jadwal yang berangkat.",
        note: "Jadwal tak berangkat per pembuat",
      },
      {
        id: "lebih-separuh", title: "Lebih dari separuh", concepts: ["left-join", "join", "case", "group-by", "having", "aggregate"], tables: ["jadwal", "keberangkatan", "penduduk"], rows: 1, key: "nama",
        story: `"Satu kereta batal karena hujan itu wajar," kata Bu Meutia. "Yang tidak wajar: lebih dari separuh jadwal seseorang tidak pernah berangkat."`,
        objective: "Siapa staf yang lebih dari separuh jadwalnya tidak pernah berangkat? Tampilkan nama.",
        solution: `
          SELECT w.nama
          FROM jadwal AS j
          LEFT JOIN keberangkatan AS k ON k.id_jadwal = j.id
          JOIN penduduk AS w ON w.nik = j.nik_pembuat
          GROUP BY w.nik, w.nama
          HAVING SUM(CASE WHEN k.id IS NULL THEN 1 ELSE 0 END) * «2» > COUNT(*);`,
        mistakes: [["SELECT w.nama FROM jadwal AS j LEFT JOIN keberangkatan AS k ON k.id_jadwal = j.id JOIN penduduk AS w ON w.nik = j.nik_pembuat GROUP BY w.nik, w.nama HAVING SUM(CASE WHEN k.id IS NULL THEN 1 ELSE 0 END) >= 1", "Staf yang hanya satu kali jadwalnya batal ikut tampil. Harus lebih dari separuh jadwalnya."]],
        h1: "Bandingkan jumlah jadwal yang tidak berangkat dengan separuh jumlah jadwalnya, di HAVING.",
        h2: "`HAVING SUM(CASE ...) * 2 > COUNT(*)`: dua kali yang tidak berangkat lebih besar dari semua jadwal.",
        explain: ["Mengalikan dua menghindari pembagian: `x > separuh` sama dengan `2x > total`."],
        done: "Bambang Setiyono. Sepuluh dari dua belas jadwalnya tidak pernah berangkat, semua di pukul 23.30.",
        note: "Pembuat jadwal bayangan",
      },
    ],
    culprit: pelaku.nama,
    culpritLabel: "Nama staf penjadwalan",
    wrong: [
      [indra.nama, "Indra hanya satu dari dua belas jadwalnya yang tidak berangkat: kereta itu dibatalkan karena banjir di Niagaraya."],
      [fitria.nama, "Semua jadwal Fitria tercatat berangkat sesuai rencana."],
      [kru[0]!.nama, "Kru ini hanya menerima honor sesuai jadwal yang ditugaskan padanya."],
    ],
    defaultWrong: "Orang ini bukan staf yang lebih dari separuh jadwalnya tidak pernah berangkat.",
    subtitle: "Kereta yang dijadwalkan pukul 23.30 itu tidak pernah ada di peron.",
    epilogue: `
      Bambang Setiyono menghitung jarinya satu per satu, seperti orang yang sedang menghitung utang.

      "Honornya tidak masuk kantong saya," katanya. "Kru yang dibayar adalah teman-teman saya di bagian kebersihan dan keamanan. Mereka tidak pernah naik kereta apa pun." Ia mengangkat bahu. "Mereka membagi hasilnya dengan saya. Tidak banyak."

      Bayu tidak berkomentar. Ia hanya memutar layarnya supaya Bambang bisa melihat selisih enam juta yang disorot warna merah.

      Dari laci mejanya, Bambang mengeluarkan selembar kertas tebal. *Voucher Perjalanan Perdana, Kelas Eksekutif, Camar Biru.* Paraf penyetujunya sama persis dengan yang Bu Meutia pegang. "Ini yang membuat saya berani," katanya pelan. "Orang yang memberikannya bilang, kalau ada yang bertanya, tinggal tunjukkan paraf itu."

      "Dan paraf itu milik siapa?" tanya Bu Meutia.

      Bambang menggeleng. "Itu baru saya sadari sekarang. Saya tidak pernah tahu."
    `,
  };
}

// ─────────────────────────── Bab 20 ───────────────────────────
function bab20(): ChapterDef {
  const w = world(82020, true);
  const pelaku = w.orang("Teguh Wibisono", "L", "1984-02-11", "Operator pengisian saldo", "Gerbang Timur");
  const rini = w.orang("Rini Puspita", "P", "1990-09-05", "Operator pengisian saldo", "Niagaraya");
  const yani = w.orang("Yani Maharani", "P", "1995-07-26", "Operator pengisian saldo", "Candrawati");
  const pemilik = w.warga(26);
  const operator = [pelaku, rini, yani];
  const kartu: Sql[][] = pemilik.map((o, i) => [`KL-${pad(i + 1, 4)}`, o.nik, hari("2027-04-01", i % 20)]);
  const isi: Sql[][] = [];
  const isiSaldo = (no: string, waktu: string, jumlah: number, op: { nik: string }, kanal: string) => isi.push([no, waktu, jumlah, op.nik, kanal]);
  for (let i = 0; i < 100; i++) {
    const hariKe = w.int(0, 40);
    isiSaldo(kartu[w.int(0, kartu.length - 1)]![0] as string, dt("2027-04-01", hariKe * 1440 + w.int(420, 1200)), w.int(2, 12) * 25000, w.pick(operator), w.pick(["loket", "mesin"]));
  }
  // Teguh memecah isi ulang tepat di bawah batas verifikasi (Rp500.000): 7 kartu, 3 kali sehari.
  const kartuSasaran = [2, 5, 8, 11, 14, 17, 20];
  kartuSasaran.forEach((idx, i) => {
    const tgl = i < 4 ? "2027-05-09" : "2027-05-12";
    [0, 1, 2].forEach((n) => isiSaldo(kartu[idx]![0] as string, dt(tgl, 540 + i * 41 + n * 17), 495000 + n * 1500, pelaku, "loket"));
  });
  // Rini memproses empat isi ulang tunggal mendekati batas, tersebar di kartu dan hari berbeda.
  [1, 4, 9, 13].forEach((idx, n) => isiSaldo(kartu[idx]![0] as string, dt("2027-04-10", n * 4000 + 700), 495000, rini, "loket"));
  // Seorang pelanggan setia mengisi Rp495.000 seminggu sekali: tiga kali, tetapi di tiga hari berbeda.
  ["2027-04-20", "2027-04-27", "2027-05-04"].forEach((tgl, n) => isiSaldo(kartu[23]![0] as string, dt(tgl, 780 + n * 7), 495000, yani, "loket"));
  // Rini juga mengisi saldo biasa pada dua kartu sasaran di hari yang sama.
  isiSaldo(kartu[2]![0] as string, dt("2027-05-09", 840), 100000, rini, "loket");
  isiSaldo(kartu[14]![0] as string, dt("2027-05-12", 880), 75000, rini, "loket");

  return {
    order: 20,
    slug: "saldo-kartu-langganan",
    title: "Saldo Kartu Langganan",
    tagline: "Rp499.000 sebanyak tiga kali, di kartu yang sama, di hari yang sama.",
    synopsis: "Sistem pelaporan anti-pencucian uang menandai kartu langganan Camar Biru yang berulang kali diisi tepat di bawah batas verifikasi identitas.",
    minutes: 25,
    date: "2027-05-14",
    district: "Gerbang Timur",
    briefing: `
      **Kantor Unit Rel, Jumat 14 Mei 2027 — 08.50 WIB**

      "Setiap isi ulang di atas lima ratus ribu rupiah harus disertai verifikasi identitas," kata petugas kepatuhan PT Rel Pesisir Nusantara. "Itu aturan bank mitra kami."

      Bayu menggulir daftar yang ia bawa. "Dan ada kartu yang diisi empat ratus sembilan puluh lima ribu, lalu lagi, lalu lagi, di hari yang sama."

      "Memecah uang supaya tidak diperiksa," kata Bu Meutia. "Dalam kamus bank, namanya *structuring*." Ia menoleh ke Bayu. "Mulai dari operatornya. Siapa yang paling sering mengisi tepat di bawah batas?"
    `,
    tables: [
      w.penduduk(),
      table("kartu_langganan", "Kartu Langganan", "dokumen", "Kartu langganan Camar Biru dan pemiliknya.", [
        ["nomor", "TEXT", "Nomor kartu, mis. KL-0007", "PK"],
        ["nik_pemilik", "TEXT", "NIK pemilik kartu", NIK],
        ["tanggal_terbit", "TEXT", "YYYY-MM-DD"],
      ], kartu),
      table("isi_saldo", "Isi Ulang Saldo", "bank", "Setiap isi ulang saldo kartu langganan, April sampai Mei 2027.", [
        ["id", "INTEGER", "Nomor transaksi", "PK"],
        ["nomor_kartu", "TEXT", "Kartu yang diisi", "FK kartu_langganan.nomor"],
        ["waktu", "TEXT", "YYYY-MM-DD HH:MM"],
        ["jumlah", "INTEGER", "Rupiah"],
        ["nik_operator", "TEXT", "Operator yang memproses", NIK],
        ["kanal", "TEXT", "'loket' atau 'mesin'"],
      ], numbered(isi, 1)),
    ],
    steps: [
      {
        id: "dekat-batas", title: "Mendekati batas", concepts: ["join", "between", "group-by", "aggregate", "order-by"], tables: ["isi_saldo", "penduduk"], rows: 3, ordered: true,
        story: `"Kita sebut *mendekati batas* untuk isi ulang antara Rp490.000 dan Rp499.999," kata Bayu. "Hitung per operator."`,
        objective: "Untuk isi ulang antara 490000 dan 499999, tampilkan nama operator dan jumlah isi ulangnya (sebagai isi_ulang), urut dari yang terbanyak.",
        solution: `
          SELECT w.nama, COUNT(*) AS isi_ulang
          FROM isi_saldo AS i
          JOIN penduduk AS w ON w.nik = i.nik_operator
          WHERE i.jumlah BETWEEN «490000» AND «499999»
          GROUP BY w.nik, w.nama
          ORDER BY isi_ulang DESC;`,
        mistakes: [["SELECT w.nama, COUNT(*) AS isi_ulang FROM isi_saldo AS i JOIN penduduk AS w ON w.nik = i.nik_operator GROUP BY w.nik, w.nama ORDER BY isi_ulang DESC", "Itu menghitung semua isi ulang, termasuk yang kecil. Batasi ke rentang 490000 sampai 499999."]],
        h1: "Saring jumlah dalam rentang, lalu hitung per operator.",
        h2: "`WHERE i.jumlah BETWEEN 490000 AND 499999`, `JOIN penduduk`, `GROUP BY`, `ORDER BY isi_ulang DESC`.",
        explain: ["`BETWEEN` mencakup kedua batasnya."],
        done: "Tiga operator mengisi di rentang itu. Jumlahnya sangat berbeda.",
        note: "Operator isi ulang mendekati batas",
      },
      {
        id: "kartu-berulang", title: "Kartu yang diisi berulang", concepts: ["cte", "date-time", "between", "group-by", "having", "aggregate"], tables: ["isi_saldo"], rows: 7,
        story: `"Satu isi ulang mendekati batas bisa kebetulan," kata Bu Meutia. "Yang kita cari satu kartu yang diisi tiga kali atau lebih *di hari yang sama*. Buat CTE bernama harian supaya query-nya mudah dibaca."`,
        objective: "Buat CTE harian berisi nomor_kartu, hari (tanggal saja), jumlah isi ulang (kali), dan total rupiahnya (total) untuk isi ulang antara 490000 dan 499999. Tampilkan baris dari harian yang kali-nya 3 atau lebih.",
        solution: `
          WITH harian AS (
            SELECT nomor_kartu, date(waktu) AS hari, COUNT(*) AS kali, SUM(jumlah) AS total
            FROM isi_saldo
            WHERE jumlah BETWEEN 490000 AND 499999
            GROUP BY nomor_kartu, «date(waktu)»
          )
          SELECT nomor_kartu, hari, kali, total
          FROM harian
          WHERE kali «>= 3»;`,
        mistakes: [["WITH harian AS (SELECT nomor_kartu, date(waktu) AS hari, COUNT(*) AS kali, SUM(jumlah) AS total FROM isi_saldo WHERE jumlah BETWEEN 490000 AND 499999 GROUP BY nomor_kartu, date(waktu)) SELECT nomor_kartu, hari, kali, total FROM harian", "Kartu yang diisi sekali di rentang itu ikut tampil. Saring yang kali-nya 3 atau lebih."], ["WITH harian AS (SELECT nomor_kartu, date(waktu) AS hari, COUNT(*) AS kali, SUM(jumlah) AS total FROM isi_saldo WHERE jumlah BETWEEN 490000 AND 499999 GROUP BY nomor_kartu) SELECT nomor_kartu, hari, kali, total FROM harian WHERE kali >= 3", "Tanpa memisahkan per hari, isi ulang di hari berbeda ikut terhitung. Kelompokkan juga menurut date(waktu)."]],
        h1: "Tulis query pengelompokan di dalam CTE, lalu saring hasilnya di query luar.",
        h2: "`WITH harian AS (SELECT ... GROUP BY nomor_kartu, date(waktu))` lalu `SELECT ... FROM harian WHERE kali >= 3`.",
        explain: ["CTE (`WITH nama AS (...)`) memberi nama pada hasil sementara.", "Query luar menyaring hasil CTE seperti menyaring sheet biasa."],
        done: "Tujuh kartu, masing-masing diisi tiga kali di bawah batas, dalam satu hari.",
        note: "Kartu yang diisi berulang di bawah batas",
      },
      {
        id: "total-lolos", title: "Total yang lolos verifikasi", concepts: ["cte", "date-time", "between", "group-by", "having", "aggregate"], tables: ["isi_saldo"], rows: 1,
        story: `"Berapa uang yang berhasil lolos dari verifikasi lewat cara ini?" tanya Bu Meutia. "Satu angka saja."`,
        objective: "Dengan CTE yang sama, tampilkan satu angka: total rupiah (sebagai total_lolos) dari semua kartu-hari yang diisi 3 kali atau lebih di bawah batas.",
        solution: `
          WITH harian AS (
            SELECT nomor_kartu, date(waktu) AS hari, COUNT(*) AS kali, SUM(jumlah) AS total
            FROM isi_saldo
            WHERE jumlah BETWEEN 490000 AND 499999
            GROUP BY nomor_kartu, date(waktu)
          )
          SELECT SUM(«total») AS total_lolos
          FROM harian
          WHERE kali >= 3;`,
        mistakes: [["WITH harian AS (SELECT nomor_kartu, date(waktu) AS hari, COUNT(*) AS kali, SUM(jumlah) AS total FROM isi_saldo WHERE jumlah BETWEEN 490000 AND 499999 GROUP BY nomor_kartu, date(waktu)) SELECT SUM(kali) AS total_lolos FROM harian WHERE kali >= 3", "SUM(kali) menjumlahkan banyaknya isi ulang, bukan rupiahnya. Jumlahkan kolom total."]],
        h1: "Pakai CTE yang sama, tapi jumlahkan satu kolom dari hasilnya.",
        h2: "`SELECT SUM(total) AS total_lolos FROM harian WHERE kali >= 3`.",
        explain: ["Hasil CTE bisa dijumlahkan lagi di query luar: agregat di atas agregat."],
        done: "Lebih dari sepuluh juta rupiah lolos dari verifikasi lewat tujuh kartu.",
        note: "Total uang yang lolos verifikasi",
      },
      {
        id: "operator-structuring", title: "Operator di balik tujuh kartu", concepts: ["cte", "join", "date-time", "between", "group-by", "aggregate"], tables: ["isi_saldo", "penduduk"], rows: 1, key: "nama",
        story: `Bayu mengetuk meja. "Tinggal satu langkah: siapa yang memproses isi ulang bawah-batas itu di kartu-hari yang tadi kita temukan."`,
        objective: "Dengan CTE harian dan sasaran (kartu-hari dengan kali 3 atau lebih), tampilkan nama operator yang memproses isi ulang antara 490000 dan 499999 pada kartu-hari itu, beserta jumlah kartu berbeda yang ia tangani (sebagai kartu).",
        solution: `
          WITH harian AS (
            SELECT nomor_kartu, date(waktu) AS hari, COUNT(*) AS kali
            FROM isi_saldo
            WHERE jumlah BETWEEN 490000 AND 499999
            GROUP BY nomor_kartu, date(waktu)
          ),
          sasaran AS (
            SELECT nomor_kartu, hari FROM harian WHERE kali >= 3
          )
          SELECT w.nama, COUNT(DISTINCT i.nomor_kartu) AS kartu
          FROM isi_saldo AS i
          JOIN sasaran AS s ON s.nomor_kartu = «i.nomor_kartu» AND s.hari = date(i.waktu)
          JOIN penduduk AS w ON w.nik = i.nik_operator
          WHERE i.jumlah BETWEEN 490000 AND 499999
          GROUP BY w.nik, w.nama;`,
        mistakes: [["WITH harian AS (SELECT nomor_kartu, date(waktu) AS hari, COUNT(*) AS kali FROM isi_saldo WHERE jumlah BETWEEN 490000 AND 499999 GROUP BY nomor_kartu, date(waktu)), sasaran AS (SELECT nomor_kartu, hari FROM harian WHERE kali >= 3) SELECT w.nama, COUNT(DISTINCT i.nomor_kartu) AS kartu FROM isi_saldo AS i JOIN sasaran AS s ON s.nomor_kartu = i.nomor_kartu AND s.hari = date(i.waktu) JOIN penduduk AS w ON w.nik = i.nik_operator GROUP BY w.nik, w.nama", "Operator yang hanya mengisi saldo biasa di kartu-hari yang sama ikut tampil. Batasi ke isi ulang 490000 sampai 499999."]],
        h1: "Jadikan kartu-hari bermasalah sebagai CTE kedua, lalu sambungkan isi ulang aslinya ke CTE itu.",
        h2: "`JOIN sasaran AS s ON s.nomor_kartu = i.nomor_kartu AND s.hari = date(i.waktu)` dan pertahankan syarat `BETWEEN` pada jumlah.",
        explain: ["Satu `WITH` bisa memuat beberapa CTE, dipisah koma; CTE kedua boleh memakai yang pertama.", "Sambungan dengan dua syarat (kartu DAN hari) menunjuk tepat kartu-hari yang bermasalah."],
        done: "Teguh Wibisono. Tujuh kartu, semuanya diproses oleh tangan yang sama.",
        note: "Operator pemecah isi ulang",
      },
    ],
    culprit: pelaku.nama,
    culpritLabel: "Nama operator",
    wrong: [
      [rini.nama, "Rini memang empat kali mengisi mendekati batas, tapi masing-masing di kartu dan hari berbeda. Tidak ada kartu yang diisi berulang olehnya."],
      [yani.nama, "Yani tiga kali mengisi mendekati batas, tapi di tiga hari berbeda untuk satu pelanggan setia yang mengisi seminggu sekali. Tidak ada pemecahan dalam satu hari."],
      [pemilik[0]!.nama, "Pemilik kartu ini hanya menerima isi ulang biasa dan kecil."],
    ],
    defaultWrong: "Orang ini bukan operator yang memproses isi ulang di bawah batas secara berulang di kartu dan hari yang sama.",
    subtitle: "Ia tidak pernah melewati lima ratus ribu. Ia hanya mengulanginya.",
    epilogue: `
      Teguh Wibisono tidak menolak ketika Bayu menaruh daftar tujuh kartu itu di depannya.

      "Pemiliknya bukan orang yang saya kenal," katanya. "Kartu-kartu itu dititipkan. Saya diminta mengisi sebanyak mungkin tanpa melewati lima ratus." Ia menyeka telapak tangannya di celana. "Uangnya tunai, dari orang yang tidak mau namanya masuk sistem."

      "Anda tahu nama itu pencucian uang?" tanya Bu Meutia.

      Teguh mengangguk pelan. "Saya tahu setelah kejadiannya." Ia mengeluarkan selembar kertas tebal bercap timbul dari saku kemejanya. *Voucher Perjalanan Perdana, Kelas Eksekutif, Camar Biru.* "Katanya ini ucapan terima kasih. Parafnya sama dengan paraf yang menyetujui kasus-kasus lain."

      Bayu mengambil voucher itu dengan sarung tangan. Di bawah lampu meja, paraf di bagian penyetuju tampak seperti dua huruf yang saling mengait.

      "Empat voucher," gumam Bu Meutia. "Empat orang. Satu tanda tangan."
    `,
  };
}

// ─────────────────────────── Bab 21 ───────────────────────────
function bab21(): ChapterDef {
  const w = world(82121, true);
  const pelaku = w.orang("Agus Prabowo", "L", "1979-08-15", "Teknisi CCTV", "Gerbang Timur");
  const samuel = w.orang("Samuel Tanuwidjaja", "L", "1986-12-03", "Teknisi CCTV", "Niagaraya");
  const heru = w.orang("Heru Gunawan", "L", "1983-05-21", "Teknisi CCTV", "Candrawati");
  const warga = w.warga(6);
  const kamera: Sql[][] = [["KM-01", "Peron 1"], ["KM-02", "Peron 1"], ["KM-03", "Peron 2"], ["KM-04", "Peron 3"], ["KM-05", "Peron 4"], ["KM-06", "Peron 5"]];
  const peronDari = new Map(kamera.map((k) => [k[0] as string, k[1] as string]));
  // [hari ke-, kamera, menit mulai (dari 00:00), durasi menit]
  const padamDef: [number, string, number, number][] = [
    [0, "KM-01", 1380, 35], [2, "KM-03", 1410, 30], [4, "KM-04", 1395, 40], [6, "KM-05", 1420, 25],
    [8, "KM-02", 1385, 45], [9, "KM-06", 1400, 30], [11, "KM-04", 1390, 35], [13, "KM-03", 1415, 28],
  ];
  const JENIS = ["Pencopetan", "Tas disayat", "Grafiti", "Pencopetan", "Tas disayat", "Barang tertinggal dicuri", "Pencopetan", "Grafiti"];
  const padam: Sql[][] = [];
  const insiden: Sql[][] = [];
  const servis: Sql[][] = [];
  padamDef.forEach(([d, cam, mulai, dur], i) => {
    const tgl = hari("2027-05-03", d);
    padam.push([cam, dt(tgl, mulai), dt(tgl, mulai + dur)]);
    insiden.push([dt(tgl, mulai + 10), peronDari.get(cam) as string, JENIS[i] as string]);
    servis.push([cam, dt(tgl, mulai - 10), dt(tgl, mulai + dur + 10), pelaku.nik]);
    if (i < 5) servis.push([cam, dt(tgl, mulai - 5), dt(tgl, mulai + dur + 5), samuel.nik]);
  });
  // Empat insiden lain terjadi siang hari saat semua kamera menyala.
  [[1, "Peron 2", 14 * 60 + 20, "Pencopetan"], [5, "Peron 1", 9 * 60 + 40, "Tas disayat"], [7, "Peron 3", 17 * 60 + 5, "Pencopetan"], [12, "Peron 5", 11 * 60 + 15, "Grafiti"]].forEach(([d, peron, menit, jenis]) =>
    insiden.push([dt(hari("2027-05-03", d as number), menit as number), peron as string, jenis as string])
  );
  // Servis rutin siang hari oleh Heru, tidak berimpit dengan padam mana pun.
  [[1, "KM-02"], [3, "KM-05"], [7, "KM-06"], [10, "KM-01"]].forEach(([d, cam]) => servis.push([cam as string, dt(hari("2027-05-03", d as number), 10 * 60), dt(hari("2027-05-03", d as number), 11 * 60), heru.nik]));
  const total = padamDef.length;

  return {
    order: 21,
    slug: "kamera-peron-padam-bergiliran",
    title: "Kamera Peron Padam Bergiliran",
    tagline: "Delapan kali kamera mati. Delapan kali ada yang kehilangan sesuatu.",
    synopsis: "Menjelang perjalanan perdana, kamera pengawas di beberapa peron mati bergiliran selama 25 sampai 45 menit di tengah malam. Insiden pencurian dan perusakan mulai bermunculan di peron yang sama.",
    minutes: 25,
    date: "2027-05-18",
    district: "Gerbang Timur",
    briefing: `
      **Kantor Unit Rel, Selasa 18 Mei 2027 — 08.15 WIB**

      Kepala keamanan stasiun menyerahkan laporan sepanjang dua halaman. "Dua minggu terakhir, kamera peron mati bergiliran, tiap kali sekitar setengah jam, selalu tengah malam. Tim teknis bilang itu servis."

      "Dan insidennya?" tanya Bu Meutia.

      "Dua belas insiden sejak 3 Mei." Ia menurunkan suaranya. "Delapan di antaranya terjadi *persis* saat kamera di peron itu padam."

      Bayu memutar kursinya. "Empat sheet: kamera, jadwal padamnya, insiden, dan catatan servis. Kalau ini kebetulan, polanya terlalu rapi."
    `,
    tables: [
      w.penduduk(),
      table("kamera", "Kamera Peron", "kamera", "Kamera pengawas dan peron yang diawasinya.", [
        ["id_kamera", "TEXT", "Kode kamera, mis. KM-03", "PK"],
        ["peron", "TEXT", "Peron yang diawasi"],
      ], kamera),
      table("padam", "Kamera Padam", "dokumen", "Rentang waktu kamera tidak merekam, 3 sampai 16 Mei 2027.", [
        ["id", "INTEGER", "Nomor catatan", "PK"],
        ["id_kamera", "TEXT", "Kamera yang padam", "FK kamera.id_kamera"],
        ["mulai", "TEXT", "YYYY-MM-DD HH:MM"],
        ["selesai", "TEXT", "YYYY-MM-DD HH:MM"],
      ], numbered(padam, 1)),
      table("insiden", "Insiden Peron", "buku", "Kejadian yang dilaporkan di peron, 3 sampai 16 Mei 2027.", [
        ["id", "INTEGER", "Nomor insiden", "PK"],
        ["waktu", "TEXT", "YYYY-MM-DD HH:MM"],
        ["peron", "TEXT", "Peron tempat kejadian"],
        ["jenis", "TEXT", "Jenis insiden"],
      ], numbered(insiden, 0)),
      table("servis", "Jadwal Servis Kamera", "orang", "Teknisi yang sedang menangani kamera pada rentang waktu tertentu.", [
        ["id", "INTEGER", "Nomor jadwal", "PK"],
        ["id_kamera", "TEXT", "Kamera yang diservis", "FK kamera.id_kamera"],
        ["mulai", "TEXT", "YYYY-MM-DD HH:MM"],
        ["selesai", "TEXT", "YYYY-MM-DD HH:MM"],
        ["nik_teknisi", "TEXT", "NIK teknisi", NIK],
      ], numbered(servis, 1)),
    ],
    steps: [
      {
        id: "insiden-saat-padam", title: "Insiden saat kamera padam", concepts: ["join", "date-time", "between"], tables: ["insiden", "kamera", "padam"], rows: total, key: "id",
        story: `"Satu insiden hanya relevan kalau kamera di *peronnya* sedang padam," kata Bayu. "Peron terhubung ke kamera lewat sheet kamera, dan kamera terhubung ke jadwal padam. Tiga sheet, dua sambungan."`,
        objective: "Tampilkan id, waktu, peron, dan jenis untuk insiden yang terjadi saat kamera di peron itu SEDANG padam (waktu insiden berada di antara mulai dan selesai padam).",
        solution: `
          SELECT i.id, i.waktu, i.peron, i.jenis
          FROM insiden AS i
          JOIN kamera AS k ON k.peron = «i.peron»
          JOIN padam AS p ON p.id_kamera = «k.id_kamera»
          WHERE i.waktu BETWEEN p.mulai AND p.selesai;`,
        mistakes: [["SELECT i.id, i.waktu, i.peron, i.jenis FROM insiden AS i JOIN kamera AS k ON k.peron = i.peron JOIN padam AS p ON p.id_kamera = k.id_kamera", "Semua insiden di peron yang pernah padam ikut tampil, apa pun waktunya. Tambahkan syarat waktu BETWEEN."]],
        h1: "Sambungkan insiden ke kamera peronnya, lalu ke jadwal padam kamera itu, dan bandingkan waktunya.",
        h2: "`JOIN kamera ON k.peron = i.peron`, `JOIN padam ON p.id_kamera = k.id_kamera`, `WHERE i.waktu BETWEEN p.mulai AND p.selesai`.",
        explain: ["Sambungan bisa memakai kolom bukan nomor, mis. nama peron.", "Teks waktu `YYYY-MM-DD HH:MM` bisa dibandingkan dengan `BETWEEN`."],
        done: `${total} dari 12 insiden terjadi saat kamera padam. Sisanya empat. Apakah keduanya memang berbeda?`,
        note: "Insiden saat kamera padam",
      },
      {
        id: "insiden-lain", title: "Yang tidak bertepatan", concepts: ["set-ops", "join", "date-time", "between"], tables: ["insiden", "kamera", "padam"], rows: 12 - total, key: "id",
        story: `"Untuk membuktikan polanya tidak kebetulan, kita juga perlu yang sebaliknya," kata Bu Meutia. "Insiden yang TIDAK bertepatan dengan padam. SQL punya cara untuk itu: **EXCEPT**, semua dari daftar pertama dikurangi yang ada di daftar kedua."`,
        objective: "Tampilkan id insiden yang TIDAK terjadi saat kamera di peronnya padam, dengan EXCEPT: semua id insiden dikurangi id insiden dari langkah sebelumnya.",
        solution: `
          SELECT id FROM insiden
          «EXCEPT»
          SELECT i.id
          FROM insiden AS i
          JOIN kamera AS k ON k.peron = i.peron
          JOIN padam AS p ON p.id_kamera = k.id_kamera
          WHERE i.waktu BETWEEN p.mulai AND p.selesai;`,
        mistakes: [["SELECT id FROM insiden INTERSECT SELECT i.id FROM insiden AS i JOIN kamera AS k ON k.peron = i.peron JOIN padam AS p ON p.id_kamera = k.id_kamera WHERE i.waktu BETWEEN p.mulai AND p.selesai", "INTERSECT mengambil irisan, yaitu yang BERTEPATAN dengan padam. Pakai EXCEPT untuk yang tidak."], ["SELECT id FROM insiden", "Semua insiden tampil. Kurangi dengan yang bertepatan memakai EXCEPT."]],
        h1: "Ambil semua id insiden, lalu keluarkan yang ada di daftar langkah pertama.",
        h2: "`SELECT id FROM insiden EXCEPT SELECT i.id FROM ...` dengan query langkah 1 di bagian kedua.",
        explain: ["`EXCEPT` menyisakan baris di daftar pertama yang tidak ada di daftar kedua.", "Kedua `SELECT` harus punya jumlah kolom yang sama."],
        done: "Empat insiden terjadi siang hari, saat semua kamera menyala. Delapan lainnya hanya terjadi saat gelap.",
        note: "Insiden tanpa kamera padam",
      },
      {
        id: "servis-saat-padam", title: "Siapa yang sedang servis", concepts: ["join", "date-time", "group-by", "aggregate", "order-by"], tables: ["padam", "servis", "penduduk"], rows: 2, ordered: true,
        story: `"Kamera tidak mati sendiri," kata Bayu. "Setiap padam harus punya alasan. Lihat teknisi yang jadwal servisnya *mencakup seluruh rentang* padam itu: mulainya sebelum atau tepat saat padam, selesainya sesudah atau tepat saat padam berakhir."`,
        objective: "Untuk tiap teknisi yang jadwal servisnya mencakup SELURUH rentang suatu padam (pada kamera yang sama), tampilkan nama dan jumlah padam berbeda yang tercakup (sebagai padam). Urut dari yang terbanyak.",
        solution: `
          SELECT w.nama, COUNT(DISTINCT p.id) AS padam
          FROM padam AS p
          JOIN servis AS s
            ON s.id_kamera = p.id_kamera
           AND s.mulai «<=» p.mulai
           AND s.selesai «>=» p.selesai
          JOIN penduduk AS w ON w.nik = s.nik_teknisi
          GROUP BY w.nik, w.nama
          ORDER BY padam DESC;`,
        mistakes: [["SELECT w.nama, COUNT(DISTINCT p.id) AS padam FROM padam AS p JOIN servis AS s ON s.id_kamera = p.id_kamera JOIN penduduk AS w ON w.nik = s.nik_teknisi GROUP BY w.nik, w.nama ORDER BY padam DESC", "Tanpa syarat waktu, servis siang hari pada kamera yang sama ikut terhitung. Jadwal servis harus mencakup seluruh rentang padam."]],
        h1: "Sambungkan padam dan servis pada kamera yang sama, lalu minta servis itu mencakup seluruh rentang padam.",
        h2: "`ON s.id_kamera = p.id_kamera AND s.mulai <= p.mulai AND s.selesai >= p.selesai`, lalu `COUNT(DISTINCT p.id)`.",
        explain: ["Sambungan boleh memuat syarat pertidaksamaan, bukan hanya kesamaan.", "`COUNT(DISTINCT p.id)` menghitung padam berbeda yang tercakup, bukan jumlah baris servis."],
        done: "Dua teknisi. Yang satu mencakup lima padam. Yang lain, semuanya.",
        note: "Teknisi saat kamera padam",
      },
      {
        id: "setiap-padam", title: "Di setiap padam", concepts: ["join", "date-time", "group-by", "having", "aggregate", "subquery"], tables: ["padam", "servis", "penduduk"], rows: 1, key: "nama",
        story: `Bu Meutia menatap angka delapan di layar. "Lima dari delapan bisa jadwal bersama. Delapan dari delapan tidak. Bandingkan dengan jumlah seluruh padam, jangan ketik angkanya langsung. **Subquery** bisa menghitungnya untukmu."`,
        objective: "Siapa teknisi yang jadwal servisnya mencakup SETIAP padam? Gunakan subquery untuk jumlah seluruh padam. Tampilkan nama dan jumlah padamnya.",
        solution: `
          SELECT w.nama, COUNT(DISTINCT p.id) AS padam
          FROM padam AS p
          JOIN servis AS s
            ON s.id_kamera = p.id_kamera
           AND s.mulai <= p.mulai
           AND s.selesai >= p.selesai
          JOIN penduduk AS w ON w.nik = s.nik_teknisi
          GROUP BY w.nik, w.nama
          HAVING COUNT(DISTINCT p.id) = («SELECT COUNT(*) FROM padam»);`,
        mistakes: [["SELECT w.nama, COUNT(DISTINCT p.id) AS padam FROM padam AS p JOIN servis AS s ON s.id_kamera = p.id_kamera AND s.mulai <= p.mulai AND s.selesai >= p.selesai JOIN penduduk AS w ON w.nik = s.nik_teknisi GROUP BY w.nik, w.nama HAVING COUNT(DISTINCT p.id) >= 5", "Teknisi yang hanya mencakup lima padam ikut tampil. Harus mencakup SEMUA padam."]],
        h1: "Pakai query tadi dan bandingkan hitungannya dengan jumlah seluruh baris di sheet padam.",
        h2: "`HAVING COUNT(DISTINCT p.id) = (SELECT COUNT(*) FROM padam)`.",
        explain: ["Subquery di dalam tanda kurung menghasilkan satu angka: jumlah seluruh padam.", "Bila padam bertambah, query ini tidak perlu diubah."],
        done: "Agus Prabowo. Setiap malam kamera padam, ia sedang 'servis'.",
        note: "Teknisi di semua padam",
      },
    ],
    culprit: pelaku.nama,
    culpritLabel: "Nama teknisi",
    wrong: [
      [samuel.nama, "Samuel ikut menjaga kamera dalam lima padam sebagai teknisi kedua, tapi ia tidak hadir di tiga lainnya. Ia ditugasi pelaku untuk 'menemani'."],
      [heru.nama, "Servis Heru semuanya siang hari dan tidak pernah bertepatan dengan padam mana pun."],
      [warga[0]!.nama, "Warga ini tidak punya hubungan dengan jadwal servis kamera."],
    ],
    defaultWrong: "Orang ini bukan teknisi yang jadwal servisnya mencakup setiap kamera padam.",
    subtitle: "Ia mematikan kamera, lalu mencatatnya sebagai servis.",
    epilogue: `
      Agus Prabowo menyerahkan kunci panel kamera tanpa banyak bicara. Di dalamnya, tersimpan jadwal yang ia susun sendiri: delapan malam, delapan peron, delapan jendela waktu.

      "Saya hanya mematikan kamera," katanya. "Saya tidak pernah menyentuh apa pun di peron." Ia memandang Samuel yang berdiri jauh di ujung ruangan. "Samuel tidak tahu. Saya bilang saya butuh ditemani karena pekerjaannya berat."

      "Dan siapa yang mengambil barang di peron itu?" tanya Bu Meutia.

      "Orang-orang yang membayar saya." Agus mengeluarkan lipatan kertas tebal dari saku jaketnya. *Voucher Perjalanan Perdana, Kelas Eksekutif, Camar Biru.* "Satu untuk tiap malam yang berhasil."

      Bayu mengambilnya dengan sarung tangan. Parafnya sama dengan yang ia pegang dari empat kasus sebelumnya.

      "Lima voucher," katanya pelan. "Lima orang. Satu paraf yang selalu sama."
    `,
  };
}

// ─────────────────────────── Bab 22 ───────────────────────────
function bab22(): ChapterDef {
  const w = world(82222, true);
  const pelaku = w.orang("Kevin Hartanto", "L", "1994-03-27", "Pengusaha daring", "Niagaraya");
  const susanti = w.orang("Susanti Wibowo", "P", "1982-10-18", "Guru", "Candrawati");
  const reni = w.orang("Reni Ariyanti", "P", "1990-01-30", "Petugas barang temuan", "Gerbang Timur");
  const oki = w.orang("Oki Sumantri", "L", "1987-06-12", "Petugas barang temuan", "Gerbang Timur");
  const warga = w.warga(40);
  const petugas = [reni, oki];
  const BARANG = ["Tas ransel hitam", "Laptop abu-abu", "Dompet cokelat", "Payung biru", "Jaket denim", "Kamera saku", "Koper kecil merah", "Ponsel putih", "Jam tangan perak", "Topi hitam"];
  const LOKASI = ["Peron 1", "Peron 2", "Peron 3", "Ruang tunggu", "Gerbong 2", "Loket tiket"];
  const barang: Sql[][] = [];
  const klaim: Sql[][] = [];
  for (let i = 1; i <= 30; i++) {
    // Ditemukan dua sampai empat hari sebelum klaim pertamanya.
    const klaimPertama = Math.floor((600 + i * 450) / 1440);
    barang.push([i, `${BARANG[(i - 1) % BARANG.length]}`, LOKASI[i % LOKASI.length] as string, hari("2027-04-20", klaimPertama - (i % 3))]);
  };
  const klaimBaru = (idBarang: number, o: { nik: string }, menit: number, diserahkan: "ya" | "tidak") =>
    klaim.push([idBarang, o.nik, dt("2027-04-22", menit), diserahkan, w.pick(petugas).nik]);
  for (let i = 1; i <= 20; i++) klaimBaru(i, w.pick(warga), 600 + i * 450, "ya");
  const awal = (i: number) => {
    let o = w.pick(warga);
    while (o.nik === pelaku.nik || o.nik === susanti.nik) o = w.pick(warga);
    klaimBaru(i, o, 600 + i * 450, "tidak");
  };
  for (let i = 21; i <= 26; i++) {
    awal(i);
    klaimBaru(i, pelaku, 600 + i * 450 + w.int(120, 800), "ya");
  }
  for (let i = 27; i <= 28; i++) {
    awal(i);
    klaimBaru(i, susanti, 600 + i * 450 + w.int(120, 800), "ya");
  }
  // Pasangan terakhir ditangani dengan benar: pengklaim pertama menerima barangnya.
  let o29 = w.pick(warga);
  while (o29.nik === pelaku.nik || o29.nik === susanti.nik) o29 = w.pick(warga);
  klaimBaru(29, o29, 600 + 29 * 450, "ya");
  klaimBaru(29, w.pick(warga), 600 + 29 * 450 + 300, "tidak");
  const kedua = 9;

  return {
    order: 22,
    slug: "barang-temuan-yang-diklaim-dua-kali",
    title: "Barang Temuan yang Diklaim Dua Kali",
    tagline: "Pemilik yang datang pertama pulang tanpa barangnya.",
    synopsis: "Beberapa penumpang melapor bahwa barang temuan yang mereka klaim lebih dulu justru diserahkan kepada orang lain yang datang belakangan.",
    minutes: 26,
    date: "2027-05-22",
    district: "Gerbang Timur",
    briefing: `
      **Kantor Unit Rel, Sabtu 22 Mei 2027 — 09.00 WIB**

      Tujuh penumpang memenuhi ruang tunggu pos layanan. Semuanya berkata hal serupa: mereka datang mengambil barang yang hilang, dan petugas bilang barangnya sudah diambil orang lain.

      "Sudah diambil *oleh siapa*?" tanya Bu Meutia.

      "Katanya pemiliknya," jawab seorang ibu sambil meremas ujung jilbabnya. "Padahal saya mengklaimnya lebih dulu."

      Bayu mengangkat dua sheet. "Barang temuan, dan klaim atas barang itu. Barang bisa diklaim lebih dari sekali kalau dua orang mengaku miliknya. Pertanyaannya: siapa yang akhirnya menerima barangnya?"
    `,
    tables: [
      w.penduduk(),
      table("barang", "Barang Temuan", "dokumen", "Barang yang ditemukan di stasiun dan gerbong.", [
        ["id", "INTEGER", "Nomor barang", "PK"],
        ["deskripsi", "TEXT", "Ciri barang"],
        ["lokasi", "TEXT", "Tempat ditemukan"],
        ["tanggal_temu", "TEXT", "YYYY-MM-DD"],
      ], barang),
      table("klaim", "Klaim Barang", "buku", "Setiap orang yang datang mengklaim barang temuan.", [
        ["id", "INTEGER", "Nomor klaim (naik menurut waktu klaim)", "PK"],
        ["id_barang", "INTEGER", "Barang yang diklaim", "FK barang.id"],
        ["nik_pengklaim", "TEXT", "NIK pengklaim", NIK],
        ["waktu", "TEXT", "YYYY-MM-DD HH:MM"],
        ["diserahkan", "TEXT", "'ya' bila barang diserahkan kepada pengklaim ini, selain itu 'tidak'"],
        ["nik_petugas", "TEXT", "Petugas yang memproses", NIK],
      ], numbered(klaim.map((r) => r.map((v, k) => (k === 2 ? jamLoket(String(v)) : v))), 2)),
    ],
    steps: [
      {
        id: "klaim-ganda", title: "Barang yang diklaim berkali-kali", concepts: ["group-by", "having", "aggregate"], tables: ["klaim"], rows: kedua, key: "id_barang",
        story: `"Barang biasa hanya diklaim sekali oleh pemiliknya," kata Bayu. "Kita cari yang diklaim lebih dari itu."`,
        objective: "Tampilkan id_barang dan jumlah klaim untuk barang yang diklaim lebih dari satu kali.",
        solution: `
          SELECT id_barang, COUNT(*) AS klaim
          FROM klaim
          GROUP BY «id_barang»
          HAVING COUNT(*) «> 1»;`,
        mistakes: [["SELECT id_barang, COUNT(*) AS klaim FROM klaim GROUP BY id_barang", "Semua barang yang pernah diklaim tampil. Saring yang klaimnya lebih dari satu dengan HAVING."], ["SELECT id_barang, COUNT(*) AS klaim FROM klaim GROUP BY id_barang HAVING COUNT(*) > 2", "Tidak ada barang yang diklaim lebih dari dua kali. Yang dicari: lebih dari satu."]],
        h1: "Kelompokkan klaim per barang, lalu saring kelompok yang berisi lebih dari satu klaim.",
        h2: "`GROUP BY id_barang` dan `HAVING COUNT(*) > 1`.",
        explain: ["Pola `GROUP BY ... HAVING COUNT(*) > 1` adalah cara baku mencari duplikat."],
        done: `${kedua} barang diklaim dua orang. Siapa yang datang duluan, dan siapa yang menang?`,
        note: "Barang yang diklaim dua kali",
      },
      {
        id: "pasangan-klaim", title: "Mempertemukan dua klaim", concepts: ["self-join", "join"], tables: ["klaim"], rows: kedua, key: "klaim_kedua",
        story: `"Sheet klaim harus disambung dengan dirinya sendiri lagi," kata Bayu. "Klaim \`a\` lebih awal, klaim \`b\` lebih akhir, barang yang sama."`,
        objective: "Tampilkan id klaim pertama (klaim_pertama), id klaim kedua (klaim_kedua), dan id_barang untuk setiap pasangan klaim pada barang yang sama.",
        solution: `
          SELECT a.id AS klaim_pertama, b.id AS klaim_kedua, a.id_barang
          FROM klaim AS a
          JOIN klaim AS b ON b.id_barang = «a.id_barang» AND b.id «>» a.id;`,
        mistakes: [["SELECT a.id AS klaim_pertama, b.id AS klaim_kedua, a.id_barang FROM klaim AS a JOIN klaim AS b ON b.id_barang = a.id_barang AND b.id <> a.id", "Setiap pasangan tampil dua kali, sekali dari tiap arah. Pakai b.id > a.id."]],
        h1: "Sambungkan sheet klaim dengan dirinya sendiri pada barang yang sama, dan hanya pasangan yang urutannya benar.",
        h2: "`FROM klaim AS a JOIN klaim AS b ON b.id_barang = a.id_barang AND b.id > a.id`.",
        explain: ["Nomor klaim naik menurut waktu, jadi `b.id > a.id` berarti `b` datang belakangan."],
        done: "Sembilan pasangan. Pada kebanyakan, yang datang belakangan membawa pulang barangnya.",
        note: "Pasangan klaim pada barang yang sama",
      },
      {
        id: "yang-menang-belakangan", title: "Menang walau belakangan", concepts: ["self-join", "join", "where"], tables: ["klaim", "penduduk"], rows: 8, key: "id_barang",
        story: `"Wajar kalau yang datang pertama yang menerima," kata Bu Meutia. "Yang aneh: yang pertama ditolak dan yang belakangan diserahi."`,
        objective: "Dari pasangan klaim, ambil yang klaim PERTAMA-nya 'tidak' diserahkan dan klaim KEDUA-nya 'ya'. Tampilkan id_barang, nama pemenang (pemenang), dan nama pengklaim pertama (pengklaim_awal).",
        solution: `
          SELECT a.id_barang, pw.nama AS pemenang, pa.nama AS pengklaim_awal
          FROM klaim AS a
          JOIN klaim AS b ON b.id_barang = a.id_barang AND b.id > a.id
          JOIN penduduk AS pw ON pw.nik = «b.nik_pengklaim»
          JOIN penduduk AS pa ON pa.nik = «a.nik_pengklaim»
          WHERE a.diserahkan = 'tidak' AND b.diserahkan = '«ya»';`,
        mistakes: [["SELECT a.id_barang, pw.nama AS pemenang, pa.nama AS pengklaim_awal FROM klaim AS a JOIN klaim AS b ON b.id_barang = a.id_barang AND b.id > a.id JOIN penduduk AS pw ON pw.nik = b.nik_pengklaim JOIN penduduk AS pa ON pa.nik = a.nik_pengklaim", "Pasangan yang ditangani dengan benar ikut tampil. Tambahkan syarat: klaim pertama 'tidak', klaim kedua 'ya'."]],
        h1: "Pakai pasangan klaim, sambungkan kedua pihak ke nama mereka, dan saring hasil serahnya.",
        h2: "`JOIN penduduk AS pw` untuk klaim kedua, `JOIN penduduk AS pa` untuk klaim pertama, lalu `WHERE a.diserahkan = 'tidak' AND b.diserahkan = 'ya'`.",
        explain: ["Satu sheet (`penduduk`) dipakai dua kali dengan alias berbeda: satu untuk tiap pihak."],
        done: "Delapan barang jatuh ke pengklaim kedua. Beberapa nama muncul berulang kali.",
        note: "Pemenang yang datang belakangan",
      },
      {
        id: "pemenang-berulang", title: "Selalu menang belakangan", concepts: ["self-join", "join", "where", "group-by", "having", "aggregate"], tables: ["klaim", "penduduk"], rows: 1, key: "nama",
        story: `"Dua kali bisa kebetulan, bahkan ada kemungkinan alasan sah," kata Bu Meutia. "Enam kali tidak."`,
        objective: "Siapa yang menjadi pemenang belakangan sebanyak 3 kali atau lebih? Tampilkan nama dan jumlah barangnya.",
        solution: `
          SELECT pw.nama, COUNT(*) AS barang
          FROM klaim AS a
          JOIN klaim AS b ON b.id_barang = a.id_barang AND b.id > a.id
          JOIN penduduk AS pw ON pw.nik = b.nik_pengklaim
          WHERE a.diserahkan = 'tidak' AND b.diserahkan = 'ya'
          GROUP BY pw.nik, pw.nama
          HAVING COUNT(*) «>= 3»;`,
        mistakes: [["SELECT pw.nama, COUNT(*) AS barang FROM klaim AS a JOIN klaim AS b ON b.id_barang = a.id_barang AND b.id > a.id JOIN penduduk AS pw ON pw.nik = b.nik_pengklaim WHERE a.diserahkan = 'tidak' AND b.diserahkan = 'ya' GROUP BY pw.nik, pw.nama", "Pemenang yang hanya dua kali ikut tampil. Saring dengan HAVING."]],
        h1: "Kelompokkan pemenang belakangan per orang, lalu saring yang berkali-kali.",
        h2: "`GROUP BY pw.nik, pw.nama` dan `HAVING COUNT(*) >= 3`.",
        explain: ["Hanya pemenang yang perlu dikelompokkan, jadi pengklaim awal tidak perlu disambungkan ke penduduk."],
        done: "Kevin Hartanto. Enam barang, enam kali datang belakangan.",
        note: "Pemenang klaim yang berulang",
      },
    ],
    culprit: pelaku.nama,
    culpritLabel: "Nama pengklaim",
    wrong: [
      [susanti.nama, "Bu Susanti menang belakangan dua kali, tapi dua pengklaim pertama itu tidak membawa kartu identitas yang cocok dengan nama di barang."],
      [reni.nama, "Reni hanya memproses klaim sesuai berkas yang diajukan. Ia tidak mengajukan klaim sendiri."],
      [oki.nama, "Oki memproses sebagian klaim yang sama, tapi ia bukan pengklaim."],
    ],
    defaultWrong: "Orang ini bukan pengklaim yang berulang kali menang meski datang belakangan.",
    subtitle: "Ia selalu datang setelah pemilik aslinya, dan selalu pulang membawa barangnya.",
    epilogue: `
      Kevin Hartanto tidak membawa tas apa pun ke pos. Dari balik jaketnya, hanya ada map biru berisi salinan identitas orang lain.

      "Saya menjual barang temuan di toko online," katanya. "Saya tunggu sampai ada yang mengklaim. Kalau ada yang mencari, berarti barangnya laku." Ia memandang Bu Meutia. "Yang saya tidak sangka: pemilik aslinya sudah datang lebih dulu, dan petugasnya tetap memberikan barang itu kepada saya."

      "Karena?" tanya Bayu.

      "Karena paraf di lembar persetujuan." Kevin mengeluarkan kertas tebal dari map. *Voucher Perjalanan Perdana, Kelas Eksekutif, Camar Biru.* "Katanya ini jaminan. Siapa pun yang membawa ini, serahkan saja."

      Reni Ariyanti, petugas yang berdiri di pintu, mengangguk kecil dengan wajah pucat. "Saya diberi tahu begitu juga."

      Bu Meutia menjajarkan voucher itu di meja bersama lima lainnya. "Enam voucher," katanya. "Satu paraf. Dan saya belum tahu ini tangan siapa."
    `,
  };
}

// ─────────────────────────── Bab 23 ───────────────────────────
function bab23(): ChapterDef {
  const w = world(82323, true);
  const pelaku = w.orang("Rahmat Sulistyo", "L", "1982-12-09", "Karyawan depo", "Gerbang Timur");
  const wulan = w.orang("Wulan Septiani", "P", "1991-06-14", "Karyawan depo", "Niagaraya");
  const dwi = w.orang("Dwi Hartati", "P", "1988-02-28", "Karyawan depo", "Candrawati");
  const pengesah = w.orang("Hariyadi Putra", "L", "1972-09-03", "Supervisor depo", "Gerbang Timur");
  const rekan = w.warga(8);
  const karyawan = [...rekan, pelaku, wulan, dwi];
  const hariKerja: string[] = [];
  for (const mulai of ["2027-05-03", "2027-05-10", "2027-05-17"]) for (let i = 0; i < 5; i++) hariKerja.push(hari(mulai, i));

  const lembur: Sql[][] = [];
  const klaimLembur = (nik: string, tgl: string) => lembur.push([nik, tgl, "17:00", "21:00", pengesah.nik]);
  const absen = new Map<string, Set<string>>(); // tanpa jejak gerbang sama sekali
  const pulangAwal = new Map<string, Set<string>>(); // keluar pukul 16:05
  const lemburSah = new Map<string, Set<string>>(); // keluar pukul 21:15
  const tandai = (peta: Map<string, Set<string>>, nik: string, tgl: string) => {
    if (!peta.has(nik)) peta.set(nik, new Set());
    peta.get(nik)!.add(tgl);
  };
  rekan.forEach((o, i) => [0, 5, 10].forEach((n) => {
    const tgl = hariKerja[(n + i + 1) % hariKerja.length] as string;
    klaimLembur(o.nik, tgl);
    tandai(lemburSah, o.nik, tgl);
  }));
  ["2027-05-03", "2027-05-05"].forEach((tgl) => {
    klaimLembur(pelaku.nik, tgl);
    tandai(lemburSah, pelaku.nik, tgl);
  });
  ["2027-05-04", "2027-05-06", "2027-05-11", "2027-05-13"].forEach((tgl) => {
    klaimLembur(pelaku.nik, tgl);
    tandai(absen, pelaku.nik, tgl);
  });
  ["2027-05-12", "2027-05-17", "2027-05-19"].forEach((tgl) => {
    klaimLembur(pelaku.nik, tgl);
    tandai(pulangAwal, pelaku.nik, tgl);
  });
  ["2027-05-05", "2027-05-18"].forEach((tgl) => {
    klaimLembur(wulan.nik, tgl);
    tandai(absen, wulan.nik, tgl);
  });
  klaimLembur(dwi.nik, "2027-05-14");
  tandai(pulangAwal, dwi.nik, "2027-05-14");

  const gerbang: Sql[][] = [];
  karyawan.forEach((o) =>
    hariKerja.forEach((tgl) => {
      if (absen.get(o.nik)?.has(tgl)) return;
      gerbang.push([o.nik, dt(tgl, 450 + w.int(0, 25)), "masuk"]);
      const keluar = lemburSah.get(o.nik)?.has(tgl) ? 21 * 60 + 15 : pulangAwal.get(o.nik)?.has(tgl) ? 16 * 60 + 5 : 16 * 60 + w.int(0, 12);
      gerbang.push([o.nik, dt(tgl, keluar), "keluar"]);
    })
  );
  const tanpaJejak = [...absen.values()].reduce((n, s) => n + s.size, 0);
  const pulangAwalTotal = [...pulangAwal.values()].reduce((n, s) => n + s.size, 0);

  return {
    order: 23,
    slug: "lembur-yang-tidak-pernah-terjadi",
    title: "Lembur yang Tidak Pernah Terjadi",
    tagline: "Honor lembur dibayar. Gerbang depo bersaksi tidak ada yang lembur.",
    synopsis: "Menjelang perjalanan perdana, depo kereta membayar honor lembur lebih besar dari biasanya. Catatan gerbang depo menunjukkan sebagian pengaju bahkan tidak ada di sana.",
    minutes: 28,
    date: "2027-05-26",
    district: "Gerbang Timur",
    briefing: `
      **Kantor Unit Rel, Rabu 26 Mei 2027 — 08.40 WIB**

      "Honor lembur di depo naik tiga kali lipat bulan ini," kata bagian keuangan PT Rel Pesisir Nusantara. "Camar Biru memang butuh persiapan ekstra. Tapi ada hal yang aneh."

      Ia membuka lampiran. "Ada orang yang mengajukan lembur di hari ketika gerbang depo bahkan tidak mencatat kehadirannya."

      Bayu mengangguk. "Klaim lembur dan catatan gerbang. Lembur yang sah berarti orangnya *ada* di depo sampai lewat jam mulai lembur. Kita bandingkan keduanya."

      "Dan mulai dari yang paling sederhana," tambah Bu Meutia. "Jejak terakhir tiap orang di tiap hari."
    `,
    tables: [
      w.penduduk(),
      table("lembur", "Klaim Lembur", "dokumen", "Klaim honor lembur karyawan depo, Mei 2027.", [
        ["id", "INTEGER", "Nomor klaim", "PK"],
        ["nik", "TEXT", "NIK karyawan yang mengajukan", NIK],
        ["tanggal", "TEXT", "YYYY-MM-DD"],
        ["jam_mulai", "TEXT", "HH:MM, awal lembur yang diklaim"],
        ["jam_selesai", "TEXT", "HH:MM, akhir lembur yang diklaim"],
        ["nik_pengesah", "TEXT", "NIK supervisor yang menyetujui", NIK],
      ], numbered(lembur, 1)),
      table("akses_gerbang", "Akses Gerbang Depo", "kamera", "Setiap kali kartu karyawan di-tap pada gerbang depo.", [
        ["id", "INTEGER", "Nomor catatan", "PK"],
        ["nik", "TEXT", "NIK karyawan", NIK],
        ["waktu", "TEXT", "YYYY-MM-DD HH:MM"],
        ["arah", "TEXT", "'masuk' atau 'keluar'"],
      ], numbered(gerbang, 1)),
    ],
    steps: [
      {
        id: "jejak-terakhir", title: "Jejak terakhir tiap hari", concepts: ["cte", "date-time", "group-by", "aggregate"], tables: ["akses_gerbang"], rows: karyawan.length,
        story: `"Satu karyawan punya banyak catatan sehari: masuk, keluar, kadang keluar-masuk lagi," kata Bayu. "Yang kita butuh cuma yang paling akhir. Bungkus dalam **CTE** supaya bisa dipakai ulang."`,
        objective: "Buat CTE terakhir berisi nik, hari (tanggal saja), dan waktu catatan terakhir (sebagai terakhir) tiap karyawan tiap hari. Tampilkan baris dari CTE itu untuk hari 2027-05-10.",
        solution: `
          WITH terakhir AS (
            SELECT nik, date(waktu) AS hari, MAX(waktu) AS terakhir
            FROM akses_gerbang
            GROUP BY «nik, date(waktu)»
          )
          SELECT nik, hari, terakhir
          FROM terakhir
          WHERE hari = '«2027-05-10»';`,
        mistakes: [["WITH terakhir AS (SELECT nik, date(waktu) AS hari, MAX(waktu) AS terakhir FROM akses_gerbang GROUP BY nik, date(waktu)) SELECT nik, hari, terakhir FROM terakhir", "Semua hari tampil. Saring ke hari 2027-05-10."], ["WITH terakhir AS (SELECT nik, date(waktu) AS hari, MIN(waktu) AS terakhir FROM akses_gerbang GROUP BY nik, date(waktu)) SELECT nik, hari, terakhir FROM terakhir WHERE hari = '2027-05-10'", "MIN memberi catatan PERTAMA (masuk). Yang diminta catatan terakhir: pakai MAX."]],
        h1: "Kelompokkan catatan per karyawan per hari, ambil waktu paling besar, lalu saring harinya di luar CTE.",
        h2: "`WITH terakhir AS (SELECT nik, date(waktu) AS hari, MAX(waktu) AS terakhir ... GROUP BY nik, date(waktu))`.",
        explain: ["`MAX()` pada teks waktu ISO memberi waktu paling akhir.", "CTE memberi nama pada hasil sementara, dan query luar memakainya seperti sheet."],
        done: "Sebelas karyawan hadir di hari itu. CTE `terakhir` sekarang siap dipakai untuk membandingkan dengan klaim lembur.",
        note: "Jejak gerbang terakhir tiap hari",
      },
      {
        id: "klaim-tanpa-jejak", title: "Klaim tanpa jejak", concepts: ["cte", "left-join", "null", "date-time"], tables: ["lembur", "akses_gerbang"], rows: tanpaJejak, key: "id",
        story: `"Sekarang pasangkan tiap klaim lembur dengan jejak terakhir di tanggal klaim itu," kata Bu Meutia. "Yang tidak punya pasangan: orangnya bahkan tidak ke depo."`,
        objective: "Dengan CTE terakhir yang sama, tampilkan id dan tanggal klaim lembur yang karyawannya TIDAK punya catatan gerbang sama sekali pada tanggal itu.",
        solution: `
          WITH terakhir AS (
            SELECT nik, date(waktu) AS hari, MAX(waktu) AS terakhir
            FROM akses_gerbang
            GROUP BY nik, date(waktu)
          )
          SELECT l.id, l.tanggal
          FROM lembur AS l
          LEFT JOIN terakhir AS t ON t.nik = «l.nik» AND t.hari = «l.tanggal»
          WHERE t.nik «IS NULL»;`,
        mistakes: [["WITH terakhir AS (SELECT nik, date(waktu) AS hari, MAX(waktu) AS terakhir FROM akses_gerbang GROUP BY nik, date(waktu)) SELECT l.id, l.tanggal FROM lembur AS l JOIN terakhir AS t ON t.nik = l.nik AND t.hari = l.tanggal", "JOIN biasa menyisakan klaim yang ADA jejaknya, kebalikan dari yang dicari. Pakai LEFT JOIN dan IS NULL."]],
        h1: "Pertahankan semua klaim, lalu ambil yang tidak punya pasangan di CTE.",
        h2: "`lembur LEFT JOIN terakhir` lewat `nik` dan `hari = tanggal`, lalu `WHERE t.nik IS NULL`.",
        explain: ["Sambungan dengan dua syarat (orang DAN hari) menunjuk jejak orang itu pada hari klaimnya."],
        done: "Enam klaim lembur diajukan di hari ketika orangnya tidak muncul di gerbang sama sekali.",
        note: "Klaim lembur tanpa jejak gerbang",
      },
      {
        id: "pulang-sebelum-lembur", title: "Atau pulang sebelum lembur dimulai", concepts: ["cte", "left-join", "null", "date-time", "string-fn"], tables: ["lembur", "akses_gerbang"], rows: tanpaJejak + pulangAwalTotal, key: "id",
        story: `"Ada cara lain berbohong," kata Bayu. "Hadir di depo, tapi pulang jam empat sore, lalu mengklaim lembur jam lima sampai sembilan. Jam terakhirnya bisa dibandingkan memakai \`substr(teks, mulai, panjang)\`: jam ada di huruf ke-12 sampai ke-16 pada 'YYYY-MM-DD HH:MM'."`,
        objective: "Tampilkan id dan tanggal klaim lembur yang tidak punya jejak gerbang pada hari itu, ATAU jejak terakhirnya (jam) lebih awal dari jam_mulai lembur.",
        solution: `
          WITH terakhir AS (
            SELECT nik, date(waktu) AS hari, MAX(waktu) AS terakhir
            FROM akses_gerbang
            GROUP BY nik, date(waktu)
          )
          SELECT l.id, l.tanggal
          FROM lembur AS l
          LEFT JOIN terakhir AS t ON t.nik = l.nik AND t.hari = l.tanggal
          WHERE t.nik IS NULL
             «OR» substr(t.terakhir, «12», 5) < l.jam_mulai;`,
        mistakes: [["WITH terakhir AS (SELECT nik, date(waktu) AS hari, MAX(waktu) AS terakhir FROM akses_gerbang GROUP BY nik, date(waktu)) SELECT l.id, l.tanggal FROM lembur AS l LEFT JOIN terakhir AS t ON t.nik = l.nik AND t.hari = l.tanggal WHERE t.nik IS NULL AND substr(t.terakhir, 12, 5) < l.jam_mulai", "AND tidak mungkin benar: bila t.nik kosong, t.terakhir juga kosong sehingga perbandingannya tidak pernah benar. Pakai OR."], ["WITH terakhir AS (SELECT nik, date(waktu) AS hari, MAX(waktu) AS terakhir FROM akses_gerbang GROUP BY nik, date(waktu)) SELECT l.id, l.tanggal FROM lembur AS l LEFT JOIN terakhir AS t ON t.nik = l.nik AND t.hari = l.tanggal WHERE t.nik IS NULL", "Itu hanya yang tanpa jejak sama sekali. Tambahkan yang pulang sebelum jam_mulai lembur."]],
        h1: "Tambahkan syarat kedua di WHERE: jam terakhir lebih awal dari jam mulai lembur.",
        h2: "`WHERE t.nik IS NULL OR substr(t.terakhir, 12, 5) < l.jam_mulai`.",
        explain: ["`substr(t.terakhir, 12, 5)` memotong 'HH:MM' dari 'YYYY-MM-DD HH:MM'.", "Teks 'HH:MM' bisa dibandingkan langsung dengan `<`."],
        done: "Sepuluh klaim bermasalah: enam tanpa jejak, empat pulang lebih awal dari jam lembur yang diklaim.",
        note: "Klaim lembur yang tidak mungkin",
      },
      {
        id: "pengaju-berulang", title: "Pengaju berulang", concepts: ["cte", "left-join", "null", "join", "string-fn", "group-by", "having", "aggregate"], tables: ["lembur", "akses_gerbang", "penduduk"], rows: 1, key: "nama",
        story: `"Satu klaim bermasalah bisa kartu hilang atau salah catat," kata Bu Meutia. "Tujuh klaim tidak."`,
        objective: "Siapa karyawan yang mengajukan 5 klaim bermasalah atau lebih? Tampilkan nama dan jumlah klaim bermasalahnya.",
        solution: `
          WITH terakhir AS (
            SELECT nik, date(waktu) AS hari, MAX(waktu) AS terakhir
            FROM akses_gerbang
            GROUP BY nik, date(waktu)
          )
          SELECT w.nama, COUNT(*) AS bermasalah
          FROM lembur AS l
          LEFT JOIN terakhir AS t ON t.nik = l.nik AND t.hari = l.tanggal
          JOIN penduduk AS w ON w.nik = «l.nik»
          WHERE t.nik IS NULL OR substr(t.terakhir, 12, 5) < l.jam_mulai
          GROUP BY w.nik, w.nama
          HAVING COUNT(*) «>= 5»;`,
        mistakes: [["WITH terakhir AS (SELECT nik, date(waktu) AS hari, MAX(waktu) AS terakhir FROM akses_gerbang GROUP BY nik, date(waktu)) SELECT w.nama, COUNT(*) AS bermasalah FROM lembur AS l LEFT JOIN terakhir AS t ON t.nik = l.nik AND t.hari = l.tanggal JOIN penduduk AS w ON w.nik = l.nik WHERE t.nik IS NULL OR substr(t.terakhir, 12, 5) < l.jam_mulai GROUP BY w.nik, w.nama", "Karyawan yang hanya satu-dua kali bermasalah ikut tampil. Saring dengan HAVING."]],
        h1: "Sambungkan karyawan ke penduduk, kelompokkan klaim bermasalah per orang, lalu saring yang berkali-kali.",
        h2: "Tambahkan `JOIN penduduk AS w ON w.nik = l.nik`, `GROUP BY w.nik, w.nama`, dan `HAVING COUNT(*) >= 5`.",
        explain: ["Kelima langkah tadi bertemu di sini: CTE, LEFT JOIN, penyaringan teks, dan agregat."],
        done: "Rahmat Sulistyo. Tujuh klaim yang tidak mungkin, dan semuanya disahkan supervisor yang sama.",
        note: "Pengaju klaim lembur palsu",
      },
    ],
    culprit: pelaku.nama,
    culpritLabel: "Nama karyawan",
    wrong: [
      [wulan.nama, "Kartu gerbang Bu Wulan hilang selama dua hari itu, dan ia memang bekerja lembur. Pengesahnya punya catatan kehadirannya di buku piket."],
      [dwi.nama, "Dwi hanya sekali pulang lebih awal dari jam lembur yang ia klaim, karena menjemput anaknya yang sakit. Klaimnya sudah ia tarik."],
      [pengesah.nama, "Pak Hariyadi menyetujui klaim itu, tapi ia mengandalkan laporan karyawan dan tidak memeriksa gerbang."],
    ],
    defaultWrong: "Orang ini bukan karyawan yang berulang kali mengajukan lembur yang tidak didukung catatan gerbang.",
    subtitle: "Ia dibayar untuk malam-malam yang ia habiskan di rumah.",
    epilogue: `
      Rahmat Sulistyo tidak menyangkal satu pun angka di layar. "Tujuh malam," katanya. "Tidak pernah saya duduk di depo lewat jam empat."

      "Dan Pak Hariyadi?" tanya Bayu. "Ia menandatangani semuanya."

      "Pak Hariyadi percaya saya." Rahmat memandang ujung sepatunya. "Karena ada yang meyakinkannya."

      Dari saku kemejanya, ia mengeluarkan lipatan kertas tebal, sama dengan yang ada di meja Bu Meutia. *Voucher Perjalanan Perdana, Kelas Eksekutif, Camar Biru.* "Satu setiap kali klaim saya disetujui tanpa ditanya."

      Bu Meutia memandang voucher ketujuh itu lama. Ia menaruhnya berdampingan dengan enam lainnya. Tujuh lembar, satu paraf: dua huruf yang saling mengait.

      "Pelakunya sudah berhenti jadi orang tak dikenal," katanya. "Tinggal satu pertanyaan."

      "Siapa yang berhak memberikan voucher ini?" Bayu menyelesaikan kalimatnya.
    `,
  };
}

// ─────────────────────────── Bab 24 ───────────────────────────
function bab24(): ChapterDef {
  const w = world(82424, true);
  const pelaku = w.orang("Harjanto Salim", "L", "1968-04-21", "Wakil Direktur Operasional", "Candrawati");
  const sulaiman = w.orang("Sulaiman Aryanto", "L", "1961-10-02", "Direktur Utama", "Niagaraya");
  const yulia = w.orang("Yulia Prastiwi", "P", "1980-07-19", "Kepala Pemasaran", "Niagaraya");
  const dewi = w.orang("Dewi Larasati", "P", "1991-03-05", "Staf administrasi", "Gerbang Timur");
  const tujuh = [
    w.orang("Marlina Sitompul", "P", "1987-03-14", "Petugas loket", "Gerbang Timur"),
    w.orang("Fendi Kurniawan", "L", "1990-06-06", "Petugas loket", "Gerbang Timur"),
    w.orang("Bambang Setiyono", "L", "1976-11-29", "Staf penjadwalan", "Niagaraya"),
    w.orang("Teguh Wibisono", "L", "1984-02-11", "Operator pengisian saldo", "Gerbang Timur"),
    w.orang("Agus Prabowo", "L", "1979-08-15", "Teknisi CCTV", "Gerbang Timur"),
    w.orang("Kevin Hartanto", "L", "1994-03-27", "Pengusaha daring", "Niagaraya"),
    w.orang("Rahmat Sulistyo", "L", "1982-12-09", "Karyawan depo", "Gerbang Timur"),
  ];
  const ulah = ["Menjual kursi dua kali", "Memakai kode promo kedaluwarsa", "Membuat jadwal bayangan", "Memecah isi ulang saldo", "Mematikan kamera peron", "Menyerobot klaim barang temuan", "Mengajukan lembur palsu"];
  const mitra = w.warga(18);

  const voucher: Sql[][] = [];
  let no = 0;
  const terbit = (penerima: { nik: string }, penyetuju: { nik: string }, tgl: string) =>
    voucher.push([`VP-${pad(++no, 3)}`, tgl, penerima.nik, penyetuju.nik]);
  tujuh.forEach((o, i) => [0, 1].forEach((n) => terbit(o, pelaku, hari("2027-04-20", i * 3 + n * 11))));
  [0, 2, 3, 5].forEach((idx, i) => terbit(tujuh[idx]!, yulia, hari("2027-04-22", i * 4)));
  terbit(tujuh[1]!, dewi, "2027-05-02");
  mitra.slice(0, 8).forEach((o, i) => terbit(o, yulia, hari("2027-04-25", i * 2)));
  mitra.slice(8, 12).forEach((o, i) => terbit(o, sulaiman, hari("2027-04-28", i * 3)));
  mitra.slice(12, 18).forEach((o, i) => terbit(o, yulia, hari("2027-05-05", i)));
  const urut = [...voucher].sort((a, b) => String(a[0]).localeCompare(String(b[0])));

  return {
    order: 24,
    slug: "voucher-perdana",
    title: "Voucher Perdana",
    tagline: "Tujuh voucher gratis, tujuh pelaku, satu paraf yang tak berhak.",
    synopsis: "Besok Camar Biru berangkat untuk pertama kali. Tujuh orang yang mengacaukan persiapannya memegang voucher kelas eksekutif yang disetujui seseorang, tapi bukan semua penyetuju berhak menyetujuinya.",
    minutes: 30,
    date: "2027-05-28",
    district: "Gerbang Timur",
    briefing: `
      **Kantor Unit Rel, Jumat 28 Mei 2027 — 20.00 WIB**

      Besok pukul 07.30, *Camar Biru* akan meninggalkan peron lima untuk pertama kalinya. Peron itu sudah penuh balon biru, dan seorang penyanyi keroncong sedang gladi di ujung peron.

      Bu Meutia menegakkan tujuh voucher bercap timbul di atas meja. "Tujuh orang, tujuh kasus, tujuh voucher. Parafnya sama." Ia memandang Bayu. "Tapi paraf bisa dipalsukan. Kita tidak mencari paraf. Kita mencari *wewenang*."

      Bayu memutar layar. "Setiap voucher punya penyetuju resmi dalam sistem. Perusahaan juga punya daftar siapa saja yang berwenang menyetujui voucher perdana. Kalau ada penyetuju yang tidak ada di daftar itu, itulah orangnya."
    `,
    tables: [
      w.penduduk(),
      table("pelaku_camar", "Pelaku Gangguan Camar Biru", "orang", "Tujuh orang yang ditangkap dalam tujuh kasus sebelumnya.", [
        ["bab", "INTEGER", "Nomor kasus", "PK"],
        ["nik", "TEXT", "NIK pelaku", NIK],
        ["ulah", "TEXT", "Apa yang ia lakukan"],
      ], tujuh.map((o, i) => [17 + i, o.nik, ulah[i] as string])),
      table("voucher", "Voucher Perdana", "dokumen", "Setiap voucher perjalanan perdana yang diterbitkan.", [
        ["kode", "TEXT", "Kode voucher, mis. VP-014", "PK"],
        ["tanggal", "TEXT", "YYYY-MM-DD"],
        ["nik_penerima", "TEXT", "NIK penerima voucher", NIK],
        ["nik_penyetuju", "TEXT", "NIK yang menyetujui penerbitan", NIK],
      ], urut),
      table("wewenang_voucher", "Wewenang Menyetujui Voucher", "buku", "Orang yang berwenang menyetujui voucher perdana menurut SK Direksi.", [
        ["nik", "TEXT", "NIK pejabat berwenang", "PK"],
        ["jabatan", "TEXT", "Jabatan"],
      ], [[sulaiman.nik, "Direktur Utama"], [yulia.nik, "Kepala Pemasaran"]].sort((a, b) => String(a[0]).localeCompare(String(b[0])))),
    ],
    steps: [
      {
        id: "voucher-pelaku", title: "Voucher di tangan para pelaku", concepts: ["join", "group-by", "aggregate", "order-by"], tables: ["voucher", "pelaku_camar", "penduduk"], rows: 7, ordered: true,
        story: `"Mulai dari ujung yang paling kelihatan," kata Bayu. "Tiap pelaku memegang berapa voucher?"`,
        objective: "Untuk tiap pelaku di sheet pelaku_camar, tampilkan nama dan jumlah voucher yang ia terima. Urut dari terbanyak, lalu nama (A-Z) bila sama.",
        solution: `
          SELECT w.nama, COUNT(*) AS voucher
          FROM voucher AS v
          JOIN pelaku_camar AS p ON p.nik = «v.nik_penerima»
          JOIN penduduk AS w ON w.nik = v.nik_penerima
          GROUP BY w.nik, w.nama
          ORDER BY voucher DESC, «w.nama»;`,
        mistakes: [["SELECT w.nama, COUNT(*) AS voucher FROM voucher AS v JOIN pelaku_camar AS p ON p.nik = v.nik_penerima JOIN penduduk AS w ON w.nik = v.nik_penerima GROUP BY w.nik, w.nama ORDER BY voucher DESC", "Pelaku dengan jumlah sama belum urut abjad. Tambahkan w.nama sebagai kunci kedua."], ["SELECT w.nama, COUNT(*) AS voucher FROM voucher AS v JOIN penduduk AS w ON w.nik = v.nik_penerima GROUP BY w.nik, w.nama ORDER BY voucher DESC, w.nama", "Semua penerima voucher ikut tampil, bukan hanya para pelaku. Sambungkan juga ke pelaku_camar."]],
        h1: "Batasi penerima ke tujuh pelaku lewat satu sambungan, lalu hitung per orang.",
        h2: "`JOIN pelaku_camar AS p ON p.nik = v.nik_penerima`, `GROUP BY`, `ORDER BY voucher DESC, w.nama`.",
        explain: ["`JOIN pelaku_camar` bekerja seperti penyaring: hanya penerima yang ada di sheet itu yang tersisa."],
        done: "Tiap pelaku memegang dua sampai tiga voucher. Tidak ada yang menerimanya dari satu tangan saja.",
        note: "Voucher yang diterima para pelaku",
      },
      {
        id: "penyetuju-voucher", title: "Siapa yang menyetujui", concepts: ["join", "group-by", "aggregate", "order-by"], tables: ["voucher", "pelaku_camar", "penduduk"], rows: 3, ordered: true,
        story: `"Penerima sudah jelas," kata Bu Meutia. "Sekarang lihat tanda tangan di baliknya. Siapa yang menyetujui voucher untuk para pelaku, dan berapa pelaku berbeda yang ia setujui?"`,
        objective: "Untuk voucher yang diterima para pelaku, tampilkan nama penyetuju, jumlah voucher, dan jumlah pelaku BERBEDA yang menerimanya (sebagai pelaku). Urut dari pelaku terbanyak.",
        solution: `
          SELECT w.nama, COUNT(*) AS voucher, COUNT(DISTINCT v.nik_penerima) AS pelaku
          FROM voucher AS v
          JOIN pelaku_camar AS p ON p.nik = v.nik_penerima
          JOIN penduduk AS w ON w.nik = «v.nik_penyetuju»
          GROUP BY w.nik, w.nama
          ORDER BY «pelaku DESC»;`,
        mistakes: [["SELECT w.nama, COUNT(*) AS voucher, COUNT(DISTINCT v.nik_penerima) AS pelaku FROM voucher AS v JOIN pelaku_camar AS p ON p.nik = v.nik_penerima JOIN penduduk AS w ON w.nik = v.nik_penyetuju GROUP BY w.nik, w.nama ORDER BY voucher", "Urutannya menurut jumlah voucher dari yang terkecil. Urutkan dari jumlah pelaku terbanyak."]],
        h1: "Pakai penerima pelaku dari langkah sebelumnya, tapi kelompokkan menurut penyetujunya.",
        h2: "`JOIN penduduk AS w ON w.nik = v.nik_penyetuju`, `COUNT(DISTINCT v.nik_penerima)`, `ORDER BY pelaku DESC`.",
        explain: ["`COUNT(DISTINCT ...)` menghitung pelaku berbeda, bukan banyaknya voucher.", "Dua hitungan boleh dipakai dalam satu `SELECT`."],
        done: "Tiga penyetuju. Satu menyetujui untuk ketujuh pelaku. Dua lainnya hanya untuk sebagian.",
        note: "Penyetuju voucher para pelaku",
      },
      {
        id: "tanpa-wewenang", title: "Yang tidak berwenang", concepts: ["cte", "set-ops", "join", "group-by", "aggregate"], tables: ["voucher", "pelaku_camar", "wewenang_voucher", "penduduk"], rows: 2, key: "nama",
        story: `"Daftar tadi memuat siapa saja yang menyetujui," kata Bayu. "Sekarang keluarkan yang berwenang. Siapa pun yang tersisa menyetujui sesuatu yang bukan haknya. Pakai dua CTE: \`penyetuju\` dan, dengan **EXCEPT**, \`tanpa_wewenang\`."`,
        objective: "Dengan CTE penyetuju (nik dan jumlah pelaku berbeda yang ia setujui vouchernya) dan tanpa_wewenang (nik penyetuju dikurangi nik di wewenang_voucher), tampilkan nama dan jumlah pelaku untuk penyetuju tanpa wewenang.",
        solution: `
          WITH penyetuju AS (
            SELECT v.nik_penyetuju AS nik, COUNT(DISTINCT v.nik_penerima) AS pelaku
            FROM voucher AS v
            JOIN pelaku_camar AS p ON p.nik = v.nik_penerima
            GROUP BY v.nik_penyetuju
          ),
          tanpa_wewenang AS (
            SELECT nik FROM penyetuju
            «EXCEPT»
            SELECT nik FROM wewenang_voucher
          )
          SELECT w.nama, s.pelaku
          FROM tanpa_wewenang AS t
          JOIN penyetuju AS s ON s.nik = t.nik
          JOIN penduduk AS w ON w.nik = «t.nik»;`,
        mistakes: [["WITH penyetuju AS (SELECT v.nik_penyetuju AS nik, COUNT(DISTINCT v.nik_penerima) AS pelaku FROM voucher AS v JOIN pelaku_camar AS p ON p.nik = v.nik_penerima GROUP BY v.nik_penyetuju), tanpa_wewenang AS (SELECT nik FROM penyetuju INTERSECT SELECT nik FROM wewenang_voucher) SELECT w.nama, s.pelaku FROM tanpa_wewenang AS t JOIN penyetuju AS s ON s.nik = t.nik JOIN penduduk AS w ON w.nik = t.nik", "INTERSECT mengambil yang BERWENANG, kebalikan dari yang dicari. Pakai EXCEPT."]],
        h1: "Tulis dua CTE: pertama semua penyetuju, kedua penyetuju dikurangi daftar berwenang.",
        h2: "`SELECT nik FROM penyetuju EXCEPT SELECT nik FROM wewenang_voucher`, lalu sambungkan ke `penyetuju` dan `penduduk`.",
        explain: ["`EXCEPT` menyisakan penyetuju yang tidak ada di daftar berwenang.", "CTE kedua boleh memakai CTE pertama yang ditulis sebelumnya."],
        done: "Dua nama. Yang satu hanya sekali menyetujui, mungkin karena keliru. Yang lain menyetujui untuk setiap pelaku.",
        note: "Penyetuju tanpa wewenang",
      },
      {
        id: "ketujuhnya", title: "Untuk ketujuhnya", concepts: ["cte", "set-ops", "join", "group-by", "having", "aggregate", "subquery"], tables: ["voucher", "pelaku_camar", "wewenang_voucher", "penduduk"], rows: 1, key: "nama",
        story: `Bu Meutia tersenyum tipis. "Satu salah klik bisa dimaklumi. Menyetujui ketujuhnya tidak. Bandingkan dengan jumlah baris di pelaku_camar, jangan menulis angkanya langsung."`,
        objective: "Siapa penyetuju tanpa wewenang yang vouchernya diterima SEMUA pelaku? Gunakan subquery untuk jumlah pelaku. Tampilkan nama.",
        solution: `
          WITH penyetuju AS (
            SELECT v.nik_penyetuju AS nik, COUNT(DISTINCT v.nik_penerima) AS pelaku
            FROM voucher AS v
            JOIN pelaku_camar AS p ON p.nik = v.nik_penerima
            GROUP BY v.nik_penyetuju
          ),
          tanpa_wewenang AS (
            SELECT nik FROM penyetuju
            EXCEPT
            SELECT nik FROM wewenang_voucher
          )
          SELECT w.nama
          FROM tanpa_wewenang AS t
          JOIN penyetuju AS s ON s.nik = t.nik
          JOIN penduduk AS w ON w.nik = t.nik
          WHERE s.pelaku = («SELECT COUNT(*) FROM pelaku_camar»);`,
        mistakes: [["WITH penyetuju AS (SELECT v.nik_penyetuju AS nik, COUNT(DISTINCT v.nik_penerima) AS pelaku FROM voucher AS v JOIN pelaku_camar AS p ON p.nik = v.nik_penerima GROUP BY v.nik_penyetuju), tanpa_wewenang AS (SELECT nik FROM penyetuju EXCEPT SELECT nik FROM wewenang_voucher) SELECT w.nama FROM tanpa_wewenang AS t JOIN penyetuju AS s ON s.nik = t.nik JOIN penduduk AS w ON w.nik = t.nik", "Staf yang hanya sekali menyetujui ikut tampil. Harus untuk SEMUA pelaku: bandingkan s.pelaku dengan jumlah baris pelaku_camar."]],
        h1: "Pakai dua CTE tadi, lalu saring yang jumlah pelakunya sama dengan jumlah seluruh pelaku.",
        h2: "`WHERE s.pelaku = (SELECT COUNT(*) FROM pelaku_camar)`.",
        explain: ["Subquery menghasilkan satu angka: jumlah seluruh pelaku.", "Tujuh kasus, tujuh bab, dan satu nama yang menyatukan semuanya."],
        done: "Harjanto Salim, Wakil Direktur Operasional. Ia tidak ada di daftar yang berwenang, dan namanya ada di balik ketujuh voucher.",
        note: "Penyetuju ketujuh voucher",
      },
    ],
    culprit: pelaku.nama,
    culpritLabel: "Nama penyetuju",
    wrong: [
      [yulia.nama, "Bu Yulia berwenang menyetujui voucher dan hanya menyetujui untuk empat dari tujuh pelaku, sesuai permintaan Harjanto yang menyamarkannya sebagai program promosi."],
      [sulaiman.nama, "Pak Sulaiman berwenang, dan tidak pernah menyetujui voucher untuk satu pun pelaku."],
      [dewi.nama, "Dewi hanya sekali menyetujui voucher untuk salah satu pelaku, dan itu karena disuruh atasannya. Ia tidak mengetahui isinya."],
    ],
    defaultWrong: "Orang ini tidak menyetujui voucher untuk ketujuh pelaku tanpa wewenang.",
    subtitle: "Ia tidak pernah menyentuh siapa pun. Ia hanya menandatangani.",
    epilogue: `
      Harjanto Salim sedang membetulkan dasinya di depan cermin lobi ketika Bu Meutia berdiri di belakangnya.

      "Anda diundang naik ke kereta perdana besok," katanya ramah. "Tapi saya khawatir ada voucher yang harus Anda jelaskan lebih dulu."

      Wajahnya tidak berubah. Ia hanya menurunkan tangannya. "PO Lintas Pantai tiga puluh persen milik saya," katanya. "Kalau Camar Biru gagal berangkat atau ditunda berbulan-bulan, rute pesisir tetap milik bus kami selama tiga tahun lagi." Ia menoleh. "Saya tidak merusak apa-apa. Saya hanya membuat orang-orang yang sudah tidak nyaman... semakin tidak nyaman."

      Bayu memasukkan ketujuh voucher ke dalam kantong bukti, satu per satu. "Dan paraf *HS* ini?"

      "Itu tanda tangan saya." Ia menatap ke arah peron yang sedang dihias. "Seharusnya saya tahu, setiap kali menandatangani sesuatu yang bukan hak saya, namanya akan ada di sana."

      Sabtu pagi, 29 Mei 2027, pukul 07.30, *Camar Biru* meninggalkan peron lima. Penyanyi keroncong menyanyikan lagu pelepasan. Dua puluh empat kursi di gerbong satu terisi penuh, tidak ada yang berdiri.

      Bu Meutia berdiri di peron, memandang lampu belakang kereta itu menghilang di tikungan. Bayu menyusulnya dengan dua cangkir kopi.

      "Berkasnya sudah saya tutup, Bu."

      "Simpan di rak." Ia menerima cangkirnya. "Besok pasti ada berkas baru." Lalu ia menoleh kepadamu. "Tapi bukan untukmu."

      Ia menyerahkan sebuah tiket, sekali jalan. "Unit Forensik Digital di Menara Angin meminta orang terbaik saya," katanya. "Saya bilang saya tidak punya orang terbaik." Ia tersenyum tipis. "Saya bilang saya punya *kamu*."
    `,
  };
}

export const sedangAkhir = (): ChapterDef[] => [bab17(), bab18(), bab19(), bab20(), bab21(), bab22(), bab23(), bab24()];
