/**
 * Level Sedang, Bab 13-16: "Museum Berjalan" (docs/05-level.md).
 * Kelima belas benda museum yang dulu diselundupkan kini dipamerkan di tiga
 * gerbong kaca. Tiga orang disewa menyiapkan "kecelakaan" pada malam penutup;
 * Bab 16 menemukan penyewanya.
 *
 * Isi data tiap bab berhenti di tanggal dan jam briefing-nya; jangan menambah
 * catatan yang waktunya lewat dari itu. Lima tanggal di `LATIHAN` dipakai
 * bersama oleh Bab 15 dan 16.
 */
import { dt, hari, hm, numbered, table, world, type ChapterDef, type Orang, type Sql } from "./lib";

const NIK = "FK penduduk.nik" as const;
/** Malam latihan melepas gerbong: tanggal dan lama berhenti di Karang Sari (menit). */
const LATIHAN: [tanggal: string, menit: number][] = [["2027-04-15", 19], ["2027-04-18", 16], ["2027-04-20", 14], ["2027-04-23", 12], ["2027-04-26", 11]];

// ─────────────────────────── Bab 13 ───────────────────────────
function bab13(): ChapterDef {
  const w = world(81313, true);
  const pelaku = w.orang("Nadia Kusumawardani", "P", "1996-03-14", "Admin tiket", "Niagaraya");
  const calo = w.orang("Darmawan Sitompul", "L", "1984-01-09", "Wiraswasta", "Gerbang Timur");
  const guru = w.orang("Yustina Kelen", "P", "1987-10-07", "Guru sejarah", "Tirtamaya");
  const kakek = w.orang("Sarjono Kartodirjo", "L", "1948-06-06", "Pensiunan", "Banyu Asri");
  const lupa = w.orang("Putut Wicaksana", "L", "1993-09-19", "Karyawan swasta", "Candrawati");
  const org = w.warga(90);
  const KURSI = 120;
  const sesi: [tanggal: string, jam: string, stasiun: string][] = [
    ["2027-04-17", "10:00", "Gerbang Timur"], ["2027-04-17", "14:00", "Gerbang Timur"], ["2027-04-17", "19:00", "Gerbang Timur"],
    ["2027-04-18", "10:00", "Gerbang Timur"], ["2027-04-18", "14:00", "Gerbang Timur"], ["2027-04-18", "19:00", "Gerbang Timur"],
    ["2027-04-22", "16:00", "Kali Jernih"], ["2027-04-26", "16:00", "Sendang Mulyo"], ["2027-04-30", "21:00", "Gerbang Timur"],
  ];
  const nomor = new Map<string, string>();
  const nomorBaru = (o: Orang) => {
    let n: string;
    do n = `08${w.pick(["12", "13", "21", "57", "81"])}${w.int(10_000_000, 99_999_999)}`;
    while (nomor.has(n));
    nomor.set(n, o.nik);
    return n;
  };
  interface Akun {
    nama: string;
    hp: string;
    dibuat: string;
  }
  const akun: Akun[] = [];
  const buat = (nama: string, hp: string, dibuat: string): Akun => {
    const a = { nama, hp, dibuat };
    akun.push(a);
    return a;
  };
  const titik = (o: Orang) => o.nama.toLowerCase().replace(" ", ".");
  interface Pesanan {
    sesi: number;
    akun: Akun;
    kursi: number;
    waktu: string;
    masuk?: [waktu: string, orang: number];
  }
  const pesanan: Pesanan[] = [];
  const terisi = Array.from({ length: 10 }, () => 0);
  const pesan = (s: number, a: Akun, kursi: number, datang: boolean) => {
    const [t, jam] = sesi[s - 1]!;
    const mulai = Number(jam.slice(0, 2)) * 60;
    terisi[s]! += kursi;
    pesanan.push({ sesi: s, akun: a, kursi, waktu: dt(s <= 6 ? "2027-04-12" : "2027-04-18", (s <= 6 ? 540 : 1200) + w.int(0, 3)), ...(datang && s <= 6 ? { masuk: [dt(t, mulai + w.int(-8, 35)), kursi > 2 && w.rand() < 0.3 ? kursi - 1 : kursi] as [string, number] } : {}) });
  };
  // Pelaku: 18 akun di dua nomor. Tiap akun memborong 3-4 sesi dan tidak pernah datang.
  const hpPelaku = [nomorBaru(pelaku), nomorBaru(pelaku)];
  let giliran = 0;
  const julukan = w.shuffle(["pecinta", "sahabat", "kawan", "penikmat"].flatMap((a) => ["laut", "kapal", "museum", "kompas", "jangkar"].map((b) => `${a}_${b}`)));
  for (let i = 0; i < 18; i++) {
    const a = buat(`${julukan[i]}${w.int(10, 99)}`, hpPelaku[i < 10 ? 0 : 1]!, "2027-04-11");
    // Digilir merata, supaya tidak satu pun sesi akhir pekan terisi setengahnya.
    for (let k = 0; k < 3 + (i % 2); k++) pesan((giliran++ % 6) + 1, a, 6, false);
    pesan(9, a, 6, false);
  }
  // Calo: lima akun, tiketnya dijual lagi dan benar-benar dipakai.
  const hpCalo = nomorBaru(calo);
  for (let i = 0; i < 5; i++) {
    const a = buat(`tiket_murah${i + 1}`, hpCalo, "2027-04-10");
    for (const s of w.shuffle([1, 2, 3, 4, 5, 6]).slice(0, 3)) pesan(s, a, 4, true);
    if (i === 0) pesan(9, a, 6, false);
  }
  // Guru: empat sesi untuk muridnya, hanya satu yang terpakai.
  const akunGuru = buat(titik(guru), nomorBaru(guru), "2027-04-09");
  for (const s of [1, 2, 4, 5]) pesan(s, akunGuru, 6, s === 2);
  // Pasangan lansia berbagi satu nomor; satu orang pelupa.
  const hpKakek = nomorBaru(kakek);
  const [mbahKung, mbahUti] = [buat("mbah.sarjono", hpKakek, "2027-04-08"), buat("mbah.uti", hpKakek, "2027-04-08")];
  for (const s of [1, 3, 5]) pesan(s, mbahKung!, 1, false);
  for (const s of [2, 4, 6]) pesan(s, mbahUti!, 1, false);
  const akunLupa = buat(titik(lupa), nomorBaru(lupa), "2027-04-12");
  for (const s of [3, 4, 6]) pesan(s, akunLupa, 2, false);
  pesan(9, akunLupa, 2, false);
  // Pengunjung biasa: paling banyak dua pesanan, sampai semua sesi habis.
  const biasa = org.map((o) => buat(titik(o), nomorBaru(o), hari("2027-04-05", w.int(0, 7))));
  const antre = [...w.shuffle(biasa), ...w.shuffle(biasa)];
  for (let s = 1; s <= 9; s++)
    while (terisi[s]! < KURSI) {
      const a = antre.shift();
      if (!a) throw new Error("Bab 13: pengunjung biasa kurang");
      pesan(s, a, Math.min(w.int(1, 6), KURSI - terisi[s]!), w.rand() < 0.82);
    }
  const urutAkun = w.shuffle(akun);
  const idAkun = new Map(urutAkun.map((a, i) => [a, i + 1]));
  pesanan.sort((a, b) => a.waktu.localeCompare(b.waktu));
  const pindai = pesanan.flatMap((p, i): Sql[][] => (p.masuk ? [[i + 1, ...p.masuk]] : []));
  const HANTU = `
              SELECT p.akun_id
              FROM pesanan AS p
              LEFT JOIN pindai AS d ON d.pesanan_id = p.id
              WHERE p.sesi_id BETWEEN 1 AND 6
              GROUP BY p.akun_id
              HAVING COUNT(DISTINCT p.sesi_id) >= 3
                 AND COUNT(d.id) = 0`;
  return {
    slug: "tiket-habis-gerbong-kosong",
    title: "Tiket Habis, Gerbong Kosong",
    tagline: "Tiketnya gratis. Siapa yang untung kalau tidak ada yang datang?",
    synopsis: "Museum Bahari naik kereta: tiga gerbong kaca, lima belas benda, gratis untuk semua orang. Semua sesinya habis dipesan, dan gerbongnya kosong.",
    minutes: 26,
    date: "2027-04-19",
    district: "Gerbang Timur",
    briefing: `
      **Stasiun Gerbang Timur, Senin 19 April 2027 — 09.00 WIB**

      Di peron satu berdiri tiga gerbong berdinding kaca. Di dalamnya, lima belas benda yang dulu naik kereta ini dalam gelap kini dipajang di bawah matahari. *Museum Berjalan*, begitu tulisan di sampingnya. Tiga stasiun, lalu satu perjalanan malam penutup. Gratis.

      "Semua sesi akhir pekan kemarin habis dipesan dalam empat menit!" kata Bu Theodora Wenas, direktur acaranya, sambil menekan alat di telinganya. "Dan gerbongnya *kosong*. Di luar pagar ada dua ratus orang marah karena tidak kebagian tiket!"

      "Sepi itu tidak selalu buruk, lho," sela seorang laki-laki berhelm putih yang sedang membagikan kotak P3K. Pak Indrajit Pranoto, manajer risiko. "Keselamatan nomor satu."

      Bu Meutia menunggu keduanya pergi. "Memborong tiket untuk dijual lagi, itu namanya calo," katanya. "Memborong tiket *gratis* lalu membiarkannya hangus, itu apa?"
    `,
    tables: [
      w.penduduk(),
      table("sesi", "Jadwal Sesi", "peta", "Sesi kunjungan Museum Berjalan. Sesi 9 adalah perjalanan malam penutup.", [["id", "INTEGER", "Nomor sesi", "PK"], ["tanggal", "TEXT", "YYYY-MM-DD"], ["jam", "TEXT", "Jam mulai (HH:MM)"], ["stasiun", "TEXT", "Stasiun"], ["kapasitas", "INTEGER", "Jumlah kursi"]], sesi.map((s, i) => [i + 1, ...s, KURSI])),
      table("pemilik_nomor", "Pemilik Nomor HP", "telepon", "Data operator seluler.", [["nomor_hp", "TEXT", "Nomor HP", "PK"], ["nik", "TEXT", "NIK pemilik", NIK]], [...nomor].sort((a, b) => a[0].localeCompare(b[0]))),
      table("akun", "Akun Pemesan", "orang", "Akun di situs pemesanan tiket.", [["id", "INTEGER", "Nomor akun", "PK"], ["nama_akun", "TEXT", "Nama akun (bebas)"], ["nomor_hp", "TEXT", "Nomor HP yang didaftarkan", "FK pemilik_nomor.nomor_hp"], ["dibuat", "TEXT", "Tanggal dibuat (YYYY-MM-DD)"]], urutAkun.map((a, i) => [i + 1, a.nama, a.hp, a.dibuat])),
      table("pesanan", "Pesanan Tiket", "dokumen", "Pesanan kursi, paling banyak enam kursi sekali pesan.", [["id", "INTEGER", "Nomor pesanan", "PK"], ["sesi_id", "INTEGER", "Sesi", "FK sesi.id"], ["akun_id", "INTEGER", "Akun pemesan", "FK akun.id"], ["kursi", "INTEGER", "Jumlah kursi"], ["waktu", "TEXT", "YYYY-MM-DD HH:MM"]], pesanan.map((p, i) => [i + 1, p.sesi, idAkun.get(p.akun)!, p.kursi, p.waktu])),
      table("pindai", "Pindai Masuk", "kamera", "Tiket yang dipindai di pintu gerbong. Pesanan yang tidak dipakai tidak punya catatan.", [["id", "INTEGER", "Nomor pindai", "PK"], ["pesanan_id", "INTEGER", "Pesanan", "FK pesanan.id"], ["waktu", "TEXT", "YYYY-MM-DD HH:MM"], ["masuk", "INTEGER", "Jumlah orang yang masuk"]], numbered(pindai, 1)),
    ],
    steps: [
      {
        id: "dipesan-dan-datang", title: "Dipesan dan didatangi", concepts: ["left-join", "null", "group-by", "aggregate"], tables: ["sesi", "pesanan", "pindai"], rows: 9,
        story: `
          "Dua angka untuk tiap sesi," kata Bu Meutia. "Yang memesan, dan yang benar-benar masuk."

          Bayu menunjuk sesi-sesi yang belum berlangsung. "Yang belum ada pemindaiannya akan kosong. **COALESCE** mengganti yang kosong dengan angka pilihan kita. Nol, misalnya."`,
        objective: "Untuk tiap sesi, tampilkan id sesi, jumlah kursi yang dipesan, dan jumlah orang yang masuk. Sesi yang belum punya pemindaian harus menampilkan 0, bukan kosong.",
        solution: `
          SELECT s.id, SUM(p.kursi) AS dipesan, «COALESCE(SUM(d.masuk), 0)» AS datang
          FROM sesi AS s
          JOIN pesanan AS p ON p.sesi_id = s.id
          «LEFT JOIN» pindai AS d ON d.pesanan_id = p.id
          GROUP BY s.id;`,
        mistakes: [["SELECT s.id, SUM(p.kursi) AS dipesan, COALESCE(SUM(d.masuk), 0) AS datang FROM sesi AS s JOIN pesanan AS p ON p.sesi_id = s.id JOIN pindai AS d ON d.pesanan_id = p.id GROUP BY s.id", "Pesanan yang tidak dipakai ikut hilang, padahal justru itu yang dicari. Pakai LEFT JOIN ke pindai."], ["SELECT s.id, SUM(p.kursi) AS dipesan, SUM(d.masuk) AS datang FROM sesi AS s JOIN pesanan AS p ON p.sesi_id = s.id LEFT JOIN pindai AS d ON d.pesanan_id = p.id GROUP BY s.id", "Sesi yang belum berlangsung masih kosong (NULL). Bungkus jumlahnya dengan COALESCE(..., 0)."]],
        h1: "Semua pesanan harus tetap terhitung, dipakai atau tidak.",
        h2: "`pesanan LEFT JOIN pindai`, `SUM` keduanya per sesi, dan `COALESCE(SUM(d.masuk), 0)`.",
        explain: ["`COALESCE(a, b)` memakai `a`, kecuali `a` kosong; kalau kosong, pakai `b`.", "Tiap pesanan punya paling banyak satu pemindaian, jadi jumlah kursinya tidak terhitung dua kali."],
        done: "Keenam sesi akhir pekan kemarin penuh di atas kertas, dan tidak satu pun terisi setengahnya.",
        note: "Kursi dipesan dibanding orang datang",
      },
      {
        id: "tak-pernah-datang", title: "Rajin memesan, tak pernah datang", concepts: ["left-join", "null", "group-by", "having", "aggregate"], tables: ["pesanan", "pindai"], rows: 21, key: "akun_id",
        story: `
          "Orang bisa berhalangan," kata Bu Meutia. "Sekali, dua kali. Cari yang terus memesan dan tidak pernah datang *sekali pun*."

          "COUNT(*) menghitung semua baris," Bayu mengingatkan. "**COUNT(kolom)** hanya menghitung yang tidak kosong. Bedanya penting di sini."`,
        objective: "Dari sesi 1 sampai 6, tampilkan akun_id yang memesan di 3 SESI BERBEDA atau lebih tetapi tidak punya satu pun pemindaian. Tampilkan juga jumlah sesinya.",
        solution: `
          SELECT p.akun_id, COUNT(DISTINCT p.sesi_id) AS sesi
          FROM pesanan AS p
          LEFT JOIN pindai AS d ON d.pesanan_id = p.id
          WHERE p.sesi_id BETWEEN 1 AND 6
          GROUP BY «p.akun_id»
          HAVING COUNT(DISTINCT p.sesi_id) >= «3»
             AND «COUNT(d.id) = 0»;`,
        pass: ["SELECT akun_id, COUNT(DISTINCT sesi_id) FROM pesanan WHERE sesi_id <= 6 AND akun_id NOT IN (SELECT p.akun_id FROM pesanan AS p JOIN pindai AS d ON d.pesanan_id = p.id) GROUP BY akun_id HAVING COUNT(DISTINCT sesi_id) >= 3"],
        mistakes: [["SELECT p.akun_id, COUNT(DISTINCT p.sesi_id) AS sesi FROM pesanan AS p LEFT JOIN pindai AS d ON d.pesanan_id = p.id WHERE p.sesi_id BETWEEN 1 AND 6 AND d.id IS NULL GROUP BY p.akun_id HAVING COUNT(DISTINCT p.sesi_id) >= 3", "Orang yang pernah datang sekali ikut tertuduh, karena pesanan lainnya kosong. Hitung pemindaiannya per akun: COUNT(d.id) harus 0."], ["SELECT p.akun_id, COUNT(DISTINCT p.sesi_id) AS sesi FROM pesanan AS p LEFT JOIN pindai AS d ON d.pesanan_id = p.id WHERE p.sesi_id BETWEEN 1 AND 6 GROUP BY p.akun_id HAVING COUNT(DISTINCT p.sesi_id) >= 3", "Itu semua yang rajin memesan, termasuk yang benar-benar datang. Tambahkan syarat pemindaiannya nol."]],
        h1: "Kelompokkan per akun, lalu ajukan dua syarat ke setiap kelompok.",
        h2: "`LEFT JOIN pindai`, `GROUP BY p.akun_id`, `HAVING` jumlah sesi >= 3 `AND COUNT(d.id) = 0`.",
        explain: ["Di hasil `LEFT JOIN`, pesanan yang hangus punya `d.id` kosong.", "`COUNT(d.id)` melewati yang kosong, jadi nol berarti tidak pernah datang sama sekali."],
        done: "Dua puluh satu akun yang belum pernah dilihat orangnya.",
        note: "Akun yang tidak pernah datang",
      },
      {
        id: "satu-nomor", title: "Satu nomor, banyak akun", concepts: ["cte", "join", "left-join", "group-by", "having", "aggregate"], tables: ["pesanan", "pindai", "akun"], rows: 3, key: "nomor_hp",
        story: `"Nama akun boleh dikarang," kata Bayu. "Nomor HP lebih susah. Bungkus saja query yang tadi dengan **WITH**, lalu pakai seperti sheet biasa."`,
        objective: "Dari akun-akun di langkah 2, tampilkan nomor_hp yang dipakai LEBIH DARI SATU akun, beserta jumlah akunnya.",
        solution: `
            WITH hantu AS (${HANTU}
            )
            SELECT a.nomor_hp, COUNT(*) AS akun
            FROM hantu AS h
            JOIN akun AS a ON a.id = «h.akun_id»
            GROUP BY «a.nomor_hp»
            HAVING «COUNT(*) > 1»;`,
        mistakes: [["SELECT nomor_hp, COUNT(*) AS akun FROM akun GROUP BY nomor_hp HAVING COUNT(*) > 1", "Itu semua nomor yang punya banyak akun, termasuk calo yang tiketnya dipakai. Batasi ke akun dari langkah 2."], ["WITH hantu AS (SELECT p.akun_id FROM pesanan AS p LEFT JOIN pindai AS d ON d.pesanan_id = p.id WHERE p.sesi_id BETWEEN 1 AND 6 GROUP BY p.akun_id HAVING COUNT(DISTINCT p.sesi_id) >= 3 AND COUNT(d.id) = 0) SELECT a.nomor_hp, COUNT(*) AS akun FROM hantu AS h JOIN akun AS a ON a.id = h.akun_id GROUP BY a.nomor_hp", "Seorang pelupa dengan satu akun ikut tampil. Saring yang lebih dari satu akun."]],
        h1: "Hasil langkah 2 menjadi sebuah daftar. Sambungkan ke nomor HP-nya, lalu hitung.",
        h2: "`WITH hantu AS (langkah 2, cukup akun_id)`, `JOIN akun`, `GROUP BY nomor_hp`.",
        explain: ["Di dalam CTE cukup sisakan kolom yang dibutuhkan, yaitu `akun_id`."],
        done: "Tiga nomor. Satu dipakai sepasang kakek-nenek. Dua lainnya dipakai delapan belas orang yang tidak pernah ada.",
        note: "Nomor HP dengan banyak akun",
      },
      {
        id: "sesi-penutup", title: "Sesi penutup", concepts: ["cte", "join", "left-join", "group-by", "having", "aggregate"], tables: ["pesanan", "pindai", "akun", "pemilik_nomor", "penduduk"], rows: 1, key: "nama",
        story: `
          Bu Theodora menempelkan jadwal baru di kaca. "Sesi sembilan yang paling ditunggu! Perjalanan malam penutup, tanggal 30!"

          Bu Meutia menatap angka pesanannya. "Batasnya enam kursi untuk satu orang," katanya. "Cari *orangnya*, bukan akunnya."`,
        objective: "Untuk sesi 9, siapa pemilik nomor yang akun-akunnya (dari langkah 2) memesan LEBIH DARI 6 kursi seluruhnya? Tampilkan nama pemilik dan jumlah kursinya.",
        solution: `
            WITH hantu AS (${HANTU}
            )
            SELECT w.nama, SUM(p.kursi) AS kursi
            FROM hantu AS h
            JOIN akun AS a ON a.id = h.akun_id
            JOIN pemilik_nomor AS n ON n.nomor_hp = «a.nomor_hp»
            JOIN penduduk AS w ON w.nik = «n.nik»
            JOIN pesanan AS p ON p.akun_id = «h.akun_id»
            WHERE p.sesi_id = 9
            GROUP BY w.nik, w.nama
            HAVING «SUM(p.kursi) > 6»;`,
        mistakes: [["WITH hantu AS (SELECT p.akun_id FROM pesanan AS p LEFT JOIN pindai AS d ON d.pesanan_id = p.id WHERE p.sesi_id BETWEEN 1 AND 6 GROUP BY p.akun_id HAVING COUNT(DISTINCT p.sesi_id) >= 3 AND COUNT(d.id) = 0) SELECT w.nama, SUM(p.kursi) AS kursi FROM hantu AS h JOIN akun AS a ON a.id = h.akun_id JOIN pemilik_nomor AS n ON n.nomor_hp = a.nomor_hp JOIN penduduk AS w ON w.nik = n.nik JOIN pesanan AS p ON p.akun_id = h.akun_id GROUP BY w.nik, w.nama HAVING SUM(p.kursi) > 6", "Kursi dari semua sesi ikut terjumlah. Batasi ke sesi 9."], ["WITH hantu AS (SELECT p.akun_id FROM pesanan AS p LEFT JOIN pindai AS d ON d.pesanan_id = p.id WHERE p.sesi_id BETWEEN 1 AND 6 GROUP BY p.akun_id HAVING COUNT(DISTINCT p.sesi_id) >= 3 AND COUNT(d.id) = 0) SELECT w.nama, SUM(p.kursi) AS kursi FROM hantu AS h JOIN akun AS a ON a.id = h.akun_id JOIN pemilik_nomor AS n ON n.nomor_hp = a.nomor_hp JOIN penduduk AS w ON w.nik = n.nik JOIN pesanan AS p ON p.akun_id = h.akun_id WHERE p.sesi_id = 9 GROUP BY w.nik, w.nama", "Ada yang hanya memesan dua kursi, dan itu masih wajar. Saring yang melewati batas enam."]],
        h1: "Dari akun ke nomor, dari nomor ke orang, lalu jumlahkan kursinya untuk sesi 9.",
        h2: "`hantu` disambung ke `akun`, `pemilik_nomor`, `penduduk`, dan sekali lagi ke `pesanan`.",
        explain: ["`GROUP BY` orangnya menyatukan akun dari dua nomor yang berbeda.", "`pesanan` dipakai dua kali: di dalam CTE untuk mencari akunnya, di luar untuk menjumlahkan kursi sesi 9."],
        done: "Seratus delapan dari seratus dua puluh kursi, lewat delapan belas akun dan dua ponsel.",
        note: "Pemborong sesi penutup",
      },
    ],
    culprit: pelaku.nama,
    wrong: [
      [calo.nama, "Darmawan memang calo, dan petugas stasiun sudah menunggunya. Tapi tiketnya ia jual lagi, dan pembelinya benar-benar datang."],
      [guru.nama, "Bu Yustina memesan empat sesi untuk murid-muridnya. Bus sekolahnya mogok tiga kali."],
      [kakek.nama, "Pak Sarjono dan istrinya sakit bergantian. Mereka hanya memesan satu kursi setiap kali."],
      [lupa.nama, "Putut memesan tiga kali dan lupa tiga kali. Di sesi penutup ia hanya memesan dua kursi."],
    ],
    defaultWrong: "Orang ini tidak memborong sesi penutup lewat akun-akun yang tidak pernah datang.",
    subtitle: "Ia mengisi seluruh gerbong dengan orang yang tidak ada.",
    epilogue: `
      Nadia Kusumawardani bekerja di meja tiket *Museum Berjalan* itu sendiri. Dua ponselnya bergetar bergantian di dalam laci.

      "Saya kira ini semacam pemasaran," katanya. "Dibuat terlihat habis, supaya orang penasaran." Ia menggeser sebuah kontrak pendek dari *CV Lintas Aksara*. "Tapi sesi akhir pekan itu cuma supaya kelihatan wajar. Yang benar-benar mereka minta hanya satu: perjalanan malam penutup, tanggal 30. Harus kosong." Ia ragu sebentar. "Bukan *sepi*. Mereka bilang *kosong*."

      "Buka semua kursinya untuk umum!" seru Bu Theodora. "Sekarang juga!"

      "Untuk sesi malam, sebaiknya jangan dulu," kata Pak Indrajit lembut. "Kereta berjalan, gelap, penumpang berdiri. Keselamatan nomor satu."

      Semua orang mengangguk. Itu terdengar sangat masuk akal.

      Hanya Bu Meutia yang menulis sesuatu di buku kecilnya. *Siapa yang butuh kereta tanpa saksi?*
    `,
  };
}

// ─────────────────────────── Bab 14 ───────────────────────────
function bab14(): ChapterDef {
  const w = world(81414, true);
  const pelaku = w.orang("Ronald Pasaribu", "L", "1983-11-28", "Pemeriksa sarana", "Pelabuhan Lama");
  const martha = w.orang("Martha Kilikily", "P", "1977-02-17", "Pemeriksa sarana", "Sendang Mulyo");
  const agus = w.orang("Agus Salimun", "L", "1990-09-05", "Pemeriksa sarana", "Gerbang Timur");
  const fitri = w.orang("Fitriana Djafar", "P", "1994-06-30", "Pemeriksa sarana", "Kali Jernih");
  w.warga(9);
  const jujur = [martha, agus, fitri];
  // Kopling gerbong tiga dilonggarkan sedikit demi sedikit sejak 14 April (indeks hari 4).
  const TURUN = [48, 45, 41.5, 39, 36, 34, 32, 30, 29];
  const asli = (g: number, d: number) => (g === 2 && d >= 4 ? TURUN[d - 4]! : [52.4, 51.1, 52.8][g]!);
  const komponen: [nama: string, satuan: string, minimal: number][] = [["rem", "bar", 4.5], ["kopling", "kN", 40], ["roda", "mm", 22], ["pemadam", "bar", 10]];
  const periksa: Sql[][] = [];
  const sensor: Sql[][] = [];
  const acak = (tengah: number, lebar: number) => tengah + (w.rand() * 2 - 1) * lebar;
  let sekaligus = false;
  for (let d = 0; d < 13; d++) {
    const t = hari("2027-04-10", d);
    for (let g = 0; g < 3; g++) sensor.push([t, `G-${g + 1}`, d === 2 && g === 0 ? 38.2 : Math.round(acak(asli(g, d), 0.8) * 10) / 10]);
    (["P", "M"] as const).forEach((slot, s) => {
      for (let g = 0; g < 3; g++) {
        const palsu = g === 2 && d >= 4;
        const o = palsu ? pelaku : jujur[(d * 2 + s + g) % 3]!;
        // Sekali saja Bu Martha mengetik satu ronde sekaligus karena tabletnya mati.
        const borongan = !palsu && !sekaligus && o === martha && d >= 6;
        if (borongan) sekaligus = true;
        let menit = (slot === "P" ? 360 : 1200) + w.int(0, 40);
        komponen.forEach(([nama], k) => {
          if (k > 0) menit += palsu ? (k === 2 ? w.int(0, 1) : 0) : borongan ? 0 : w.int(3, 6);
          const nilai = palsu
            ? [w.rand() < 0.8 ? 5.2 : 5.3, 52, w.rand() < 0.8 ? 25 : 25.5, 12][k]!
            : [acak(5.3, 0.9), acak(asli(g, d), 1.2), acak(25, 3.4), acak(12.2, 2.4)][k]!;
          periksa.push([dt(t, menit), `R-${t.slice(5, 7)}${t.slice(8, 10)}-${slot}${g + 1}`, `G-${g + 1}`, nama, o === martha ? (k === 0 ? Math.round(nilai * 2) / 2 : Math.round(nilai)) : Math.round(nilai * 100) / 100, o.nik]);
        });
      }
    });
  }
  return {
    slug: "angka-yang-terlalu-rapi",
    title: "Angka yang Terlalu Rapi",
    tagline: "Alat ukur tidak pernah seragam. Kecuali kalau tidak pernah dipakai.",
    synopsis: "Buku pemeriksaan kereta tidak punya cela, tapi masinisnya mendengar bunyi yang salah. Hitung persen, ukur keragaman angkanya, lalu bandingkan dengan sensor yang tidak pernah dibaca siapa pun.",
    minutes: 27,
    date: "2027-04-23",
    district: "Kali Jernih",
    briefing: `
      **Depo Kali Jernih, Jumat 23 April 2027 — 07.15 WIB**

      Pak Gunawan Sasongko, masinis yang dulu hampir dipecat, tidak mau duduk.

      "Gerbong tiga bunyinya salah," katanya. "Tiap tikungan, *klak*. Sudah empat hari saya melapor. Kata mereka, buku pemeriksaannya bersih."

      Bukunya memang bersih. Tiga belas hari, dua ronde sehari: rem, kopling, roda, pemadam, semua tercatat rapi. Di sampulnya tertulis besar-besar: *Rencana Keselamatan Museum Berjalan, disusun oleh I. Pranoto*.

      "Tiga puluh tahun saya di kereta," kata Pak Gunawan, "belum pernah saya lihat alat ukur yang tidak pernah berubah pikiran."

      Bayu sudah menyalin semuanya ke database. "Satu per satu, angkanya masuk akal," katanya.

      "Kalau begitu jangan dibaca satu per satu," kata Bu Meutia. "Hitung *persennya*."
    `,
    tables: [
      w.penduduk(),
      table("komponen", "Batas Aman", "dokumen", "Nilai terkecil yang masih aman untuk tiap komponen.", [["nama", "TEXT", "Nama komponen", "PK"], ["satuan", "TEXT", "Satuan ukur"], ["minimal", "REAL", "Nilai terkecil yang masih lulus"]], komponen),
      table("periksa", "Buku Pemeriksaan", "buku", "Hasil pemeriksaan gerbong, 10–22 April 2027.", [["id", "INTEGER", "Nomor catatan", "PK"], ["waktu", "TEXT", "YYYY-MM-DD HH:MM"], ["kode_ronde", "TEXT", "Satu ronde = satu gerbong, empat komponen. Mis. R-0414-P3: 14 April, pagi, gerbong 3"], ["gerbong", "TEXT", "'G-1', 'G-2', atau 'G-3'"], ["komponen", "TEXT", "Komponen yang diperiksa", "FK komponen.nama"], ["nilai", "REAL", "Angka yang ditulis pemeriksa"], ["nik", "TEXT", "NIK pemeriksa", NIK]], numbered(periksa)),
      table("sensor_kopling", "Sensor Kopling", "kamera", "Kekencangan kopling menurut sensor otomatis, sekali sehari.", [["id", "INTEGER", "Nomor catatan", "PK"], ["tanggal", "TEXT", "YYYY-MM-DD"], ["gerbong", "TEXT", "Kode gerbong"], ["nilai", "REAL", "Kekencangan (kN)"]], numbered(sensor)),
    ],
    steps: [
      {
        id: "persen-lulus", title: "Persen lulus", concepts: ["join", "case", "group-by", "aggregate"], tables: ["periksa", "komponen"], rows: 4,
        story: `
          "Alat yang sehat pun sesekali meleset," kata Pak Gunawan. "Tekanan turun, karet menipis. Itu wajar."

          "Awas pembagiannya," kata Bayu. "Bilangan bulat dibagi bilangan bulat membuang pecahannya. Tiga dibagi empat jadi *nol*. Kalikan **100.0** dulu."`,
        objective: "Untuk tiap komponen, tampilkan PERSEN pemeriksaan yang lulus (nilai >= minimal), dibulatkan satu angka di belakang koma. Kolom: komponen dan persennya.",
        solution: `
          SELECT p.komponen,
                 ROUND(«100.0» * SUM(CASE WHEN p.nilai >= «k.minimal» THEN 1 ELSE 0 END) / «COUNT(*)», 1) AS persen_lulus
          FROM periksa AS p
          JOIN komponen AS k ON k.nama = p.komponen
          GROUP BY p.komponen;`,
        pass: ["SELECT p.komponen, ROUND(AVG(p.nilai >= k.minimal) * 100, 1) FROM periksa AS p JOIN komponen AS k ON k.nama = p.komponen GROUP BY p.komponen"],
        mistakes: [["SELECT p.komponen, ROUND(SUM(CASE WHEN p.nilai >= k.minimal THEN 1 ELSE 0 END) / COUNT(*) * 100, 1) AS persen_lulus FROM periksa AS p JOIN komponen AS k ON k.nama = p.komponen GROUP BY p.komponen", "Pecahannya sudah terbuang sebelum dikali 100. Tulis 100.0 di depan, sebelum pembagian."], ["SELECT p.komponen, SUM(CASE WHEN p.nilai >= k.minimal THEN 1 ELSE 0 END) AS persen_lulus FROM periksa AS p JOIN komponen AS k ON k.nama = p.komponen GROUP BY p.komponen", "Itu jumlah yang lulus. Bagi dengan jumlah pemeriksaannya, lalu jadikan persen."]],
        h1: "Persen = yang lulus dibagi semuanya, dikali seratus.",
        h2: "`SUM(CASE WHEN ... THEN 1 ELSE 0 END)` untuk yang lulus, `COUNT(*)` untuk semuanya, `ROUND(..., 1)`.",
        explain: ["`100.0` adalah bilangan pecahan, jadi hasil pembagiannya ikut menjadi pecahan.", "`ROUND(angka, 1)` menyisakan satu angka di belakang koma."],
        done: "Rem, roda, dan pemadam sesekali gagal, seperti seharusnya. Kopling: seratus persen, tiga belas hari berturut-turut.",
        note: "Persen lulus tiap komponen",
      },
      {
        id: "angka-berulang", title: "Angka yang berulang", concepts: ["join", "group-by", "aggregate", "distinct"], tables: ["periksa", "penduduk"], rows: 4,
        story: `"Kalau saya mengukur dua puluh kali, saya dapat dua puluh angka," kata Pak Gunawan. "Orang yang *menyalin* dua puluh kali cuma punya satu."`,
        objective: "Untuk tiap pemeriksa, tampilkan nama dan PERSEN nilai yang berbeda-beda: jumlah nilai BERBEDA dibagi jumlah pemeriksaannya, dibulatkan satu angka di belakang koma.",
        solution: `
          SELECT w.nama,
                 ROUND(100.0 * «COUNT(DISTINCT p.nilai)» / «COUNT(*)», 1) AS persen_beragam
          FROM periksa AS p
          JOIN penduduk AS w ON w.nik = p.nik
          GROUP BY «w.nik, w.nama»;`,
        mistakes: [["SELECT w.nama, COUNT(DISTINCT p.nilai) AS persen_beragam FROM periksa AS p JOIN penduduk AS w ON w.nik = p.nik GROUP BY w.nik, w.nama", "Orang yang lebih sering bertugas wajar punya lebih banyak angka. Bagi dengan jumlah pemeriksaannya."], ["SELECT w.nama, COUNT(DISTINCT p.nilai) / COUNT(*) AS persen_beragam FROM periksa AS p JOIN penduduk AS w ON w.nik = p.nik GROUP BY w.nik, w.nama", "Hasilnya nol semua, karena bilangan bulat dibagi bilangan bulat. Kalikan 100.0 lebih dulu."]],
        h1: "Bandingkan banyaknya angka yang berbeda dengan banyaknya pengukuran.",
        h2: "`100.0 * COUNT(DISTINCT p.nilai) / COUNT(*)`, dikelompokkan per pemeriksa.",
        explain: ["`COUNT(DISTINCT kolom)` menghitung nilai yang berbeda saja.", "Membagi dengan `COUNT(*)` membuat orang yang jarang dan sering bertugas bisa dibandingkan."],
        done: "Bu Martha suka membulatkan, jadi angkanya agak seragam. Tapi satu orang lagi hampir tidak pernah menulis angka baru.",
        note: "Keragaman angka tiap pemeriksa",
      },
      {
        id: "ronde-kilat", title: "Ronde kilat", concepts: ["date-time", "group-by", "having", "aggregate"], tables: ["periksa"], rows: 19, key: "kode_ronde",
        story: `"Satu alat butuh tiga sampai enam menit," kata Pak Gunawan. "Membungkuk, memasang, membaca, mencatat. Punggung saya masih ingat."`,
        objective: "Satu ronde berisi empat pemeriksaan. Tampilkan kode_ronde dan lamanya dalam MENIT (pemeriksaan terakhir dikurangi yang pertama), hanya untuk ronde yang selesai KURANG DARI 3 menit.",
        solution: `
          SELECT kode_ronde,
                 (unixepoch(«MAX(waktu)») - unixepoch(«MIN(waktu)»)) / 60 AS menit
          FROM periksa
          GROUP BY «kode_ronde»
          HAVING (unixepoch(MAX(waktu)) - unixepoch(MIN(waktu))) / 60 < «3»;`,
        mistakes: [["SELECT kode_ronde, (unixepoch(MAX(waktu)) - unixepoch(MIN(waktu))) / 60 AS menit FROM periksa GROUP BY kode_ronde", "Semua ronde masih tampil. Saring lamanya dengan HAVING."], ["SELECT kode_ronde, unixepoch(MAX(waktu)) - unixepoch(MIN(waktu)) AS menit FROM periksa GROUP BY kode_ronde HAVING unixepoch(MAX(waktu)) - unixepoch(MIN(waktu)) < 3", "Itu masih dalam detik. Bagi 60 supaya menjadi menit."]],
        h1: "Tiap ronde punya waktu paling awal dan paling akhir. Kurangkan.",
        h2: "`GROUP BY kode_ronde`, lalu `unixepoch(MAX(waktu)) - unixepoch(MIN(waktu))` dibagi 60.",
        explain: ["`MIN` dan `MAX` bekerja juga untuk waktu, karena tulisannya urut dari tahun sampai menit.", "`unixepoch` mengubahnya menjadi detik supaya bisa dikurangkan."],
        done: "Sembilan belas ronde yang selesai lebih cepat daripada membuka tutup kotak alat. Hampir semuanya di gerbong tiga.",
        note: "Ronde yang terlalu cepat",
      },
      {
        id: "kata-sensor", title: "Kata sensor", concepts: ["join", "date-time", "group-by", "having", "aggregate"], tables: ["periksa", "sensor_kopling", "penduduk"], rows: 1, key: "nama",
        story: `"Gerbong kaca ini baru," kata Pak Gunawan. "Ada sensor di koplingnya. Tidak ada yang membacanya, karena semua orang percaya bukunya."`,
        objective: "Cocokkan pemeriksaan 'kopling' dengan sensor_kopling pada GERBONG dan TANGGAL yang sama. Siapa pemeriksa yang angkanya 10 atau lebih DI ATAS sensor, LEBIH DARI SEKALI? Tampilkan nama dan berapa kali.",
        solution: `
          SELECT w.nama, COUNT(*) AS kali
          FROM periksa AS p
          JOIN sensor_kopling AS s
            ON s.gerbong = p.gerbong
           AND s.tanggal = «date(p.waktu)»
          JOIN penduduk AS w ON w.nik = p.nik
          WHERE p.komponen = 'kopling'
            AND «p.nilai - s.nilai» >= 10
          GROUP BY w.nik, w.nama
          HAVING «COUNT(*) > 1»;`,
        mistakes: [["SELECT w.nama, COUNT(*) AS kali FROM periksa AS p JOIN sensor_kopling AS s ON s.gerbong = p.gerbong JOIN penduduk AS w ON w.nik = p.nik WHERE p.komponen = 'kopling' AND p.nilai - s.nilai >= 10 GROUP BY w.nik, w.nama HAVING COUNT(*) > 1", "Angka hari ini dibandingkan dengan sensor hari lain, jadi semua orang tampak salah. Cocokkan juga tanggalnya."], ["SELECT w.nama, COUNT(*) AS kali FROM periksa AS p JOIN sensor_kopling AS s ON s.gerbong = p.gerbong AND s.tanggal = date(p.waktu) JOIN penduduk AS w ON w.nik = p.nik WHERE p.komponen = 'kopling' AND p.nilai - s.nilai >= 10 GROUP BY w.nik, w.nama", "Sensor gerbong satu sempat rusak sehari, dan dua pemeriksa kena getahnya. Saring yang berulang dengan HAVING."]],
        h1: "Dua kolom sekaligus menjadi jembatan: gerbongnya sama, dan harinya sama.",
        h2: "`JOIN sensor_kopling` dengan dua syarat; `date(p.waktu)` mengambil tanggal dari waktu.",
        explain: ["`ON` boleh berisi beberapa syarat yang digabung `AND`.", "`date(waktu)` membuang jamnya, supaya cocok dengan kolom `tanggal`."],
        done: "Menurut bukunya, kopling itu kencang. Menurut sensornya, tinggal separuh.",
        note: "Pemeriksa yang dibantah sensor",
      },
    ],
    culprit: pelaku.nama,
    wrong: [
      [martha.nama, "Bu Martha suka membulatkan angka, dan sekali ia mengetik satu ronde sekaligus karena tabletnya mati. Tapi angkanya cocok dengan sensor."],
      [agus.nama, "Angka Agus benar. Sensor gerbong satu yang rusak pada hari itu."],
      [fitri.nama, "Angka Fitriana benar. Sensor gerbong satu yang rusak pada hari itu."],
    ],
    defaultWrong: "Orang ini bukan pemeriksa yang angkanya berulang kali dibantah sensor.",
    subtitle: "Tujuh puluh dua pemeriksaan, enam angka, nol pengukuran.",
    epilogue: `
      Ronald Pasaribu tidak menyangkal. Alat ukurnya masih terbungkus plastik di dalam tas.

      "Saya tidak melonggarkan apa-apa," katanya. "Saya cuma disuruh menulis bahwa gerbong tiga baik-baik saja, dan jangan menyentuh koplingnya." Kontraknya dari *CV Karya Rambu*, perusahaan yang tidak pernah didengar siapa pun di depo itu.

      Pak Gunawan sudah di kolong gerbong dengan senter. Ketika keluar, tangannya hitam dan wajahnya putih. "Penguncinya tinggal separuh," katanya. "Di tanah datar masih kuat. Di tanjakan Karang Sari, gerbong ini akan lepas dan tertinggal sendirian."

      "Karang Sari," ulang Bayu. "Halte mati itu lagi."

      Koplingnya diganti hari itu juga. Bu Ratih Paramita, kurator baru museum, datang memeriksa etalase dengan wajah tegang. "Untuk malam penutup, kelima belas benda dikumpulkan di gerbong tiga," katanya. "Supaya suhunya gampang dijaga. Sudah tertulis di *Rencana Keselamatan*."

      "Semuanya?" tanya Bu Meutia. "Di gerbong yang *itu*?"
    `,
  };
}

// ─────────────────────────── Bab 15 ───────────────────────────
function bab15(): ChapterDef {
  const w = world(81515, true);
  const pelaku = w.orang("Winda Larasati", "P", "1990-05-21", "Pengendali perjalanan", "Sendang Mulyo");
  const retno = w.orang("Retno Palupi", "P", "1990-02-08", "Operator sinyal", "Tirtamaya");
  const obet = w.orang("Obet Kambuaya", "L", "1994-07-19", "Operator sinyal", "Banyu Asri");
  const gunawan = w.orang("Gunawan Sasongko", "L", "1969-10-31", "Masinis", "Gerbang Timur");
  const lucia = w.orang("Lucia Hartanti", "P", "1986-12-12", "Masinis", "Candrawati");
  w.warga(9);
  // Urutan dan jaraknya mengikuti jadwal di Bab 4 (sedang.ts).
  const titik: [nama: string, km: number, pencatat: string][] = [
    ["Gerbang Timur", 0, "petugas"], ["Sendang Mulyo", 20, "petugas"], ["Halte Karang Sari", 39, "sensor"],
    ["Palang Kebun Tebu", 44, "sensor"], ["Kali Jernih", 58, "sensor"], ["Jembatan Wai Karang", 63, "sensor"], ["Pelabuhan Karang", 86, "petugas"],
  ];
  interface Jalan {
    tanggal: string;
    mulai: number;
    jenis: string;
    masinis: Orang;
    laju: [number, number];
    tahan?: number;
    salahKetik?: boolean;
    jembatanMati?: boolean;
  }
  const jalan: Jalan[] = [];
  for (let d = 0; d < 15; d++) {
    const t = hari("2027-04-12", d);
    jalan.push({ tanggal: t, mulai: 1080 + w.int(0, 12), jenis: "penumpang", masinis: d % 2 ? lucia : gunawan, laju: [50, 57], salahKetik: t === "2027-04-19", jembatanMati: [3, 9].includes(d) });
    if (d % 2 === 0) jalan.push({ tanggal: t, mulai: 780 + w.int(0, 30), jenis: "barang", masinis: lucia, laju: [36, 44], jembatanMati: d === 6 });
  }
  for (const t of ["2027-04-13", "2027-04-14"]) jalan.push({ tanggal: t, mulai: 1265, jenis: "uji coba", masinis: gunawan, laju: [54, 56] });
  // Dua latihan pertama luput dari "urut + 1" karena sensor jembatan sedang mati.
  LATIHAN.forEach(([t, tahan], i) => jalan.push({ tanggal: t, mulai: 1265, jenis: "uji coba", masinis: gunawan, laju: [54, 56], tahan, jembatanMati: i < 2 }));
  jalan.sort((a, b) => a.tanggal.localeCompare(b.tanggal) || a.mulai - b.mulai);
  const ID0 = 201;
  const lintasan: { jalan: number; urut: number; tanggal: string; menit: number }[] = [];
  const sunting: { lintasan: number; waktu: string; oleh: Orang; alasan: string }[] = [];
  const catatSunting = (l: number, oleh: Orang, alasan: string) => {
    const x = lintasan[l]!;
    sunting.push({ lintasan: l + 1, waktu: dt(x.tanggal, x.menit + w.int(25, 90)), oleh, alasan });
  };
  let asliTiba = 0;
  jalan.forEach((j, n) => {
    const menit: number[] = [j.mulai];
    for (let i = 1; i < 7; i++) {
      const jarak = titik[i]![1] - titik[i - 1]![1];
      // Berhenti dua menit di Sendang Mulyo dan Kali Jernih; saat latihan ditahan di Karang Sari.
      menit.push(menit[i - 1]! + (jarak / (j.laju[0] + w.rand() * (j.laju[1] - j.laju[0]))) * 60 + (i === 2 || i === 5 ? 2 : 0) + (i === 3 ? (j.tahan ?? 0) : 0));
    }
    const bulat = menit.map(Math.round);
    if (n === jalan.length - 1) asliTiba = bulat[6]!;
    if (j.tahan) bulat[6]! -= j.tahan;
    if (j.salahKetik) bulat[1] = bulat[0]! + 12;
    bulat.forEach((m, i) => {
      if (i === 5 && j.jembatanMati) return;
      lintasan.push({ jalan: ID0 + n, urut: i + 1, tanggal: j.tanggal, menit: m });
    });
    const baris = (urut: number) => lintasan.findIndex((l) => l.jalan === ID0 + n && l.urut === urut);
    if (j.tahan) {
      catatSunting(baris(7), pelaku, w.pick(["Penyesuaian jam", "Sinkronisasi jam stasiun"]));
      if (j.tahan === 16 || j.tahan === 12) catatSunting(baris(1), obet, "Jam stasiun terlambat satu menit");
    } else if (j.salahKetik) catatSunting(baris(2), retno, "Salah ketik menit, sudah dilaporkan");
    else if (n % 3 === 0) catatSunting(baris(w.pick([1, 2, 7])), w.pick([pelaku, retno, obet]), "Jam stasiun terlambat satu menit");
  });
  const terakhir = ID0 + jalan.length - 1;
  const di = (urut: number) => lintasan.find((l) => l.jalan === terakhir && l.urut === urut)!.menit;
  const KATA = ["nol", "satu", "dua", "tiga", "empat", "lima", "enam", "tujuh", "delapan", "sembilan", "sepuluh", "sebelas", "dua belas", "tiga belas", "empat belas", "lima belas", "enam belas", "tujuh belas", "delapan belas", "sembilan belas"];
  const titikJam = (m: number) => hm(m).replace(":", ".");
  const LAJU = "(tb.km - ta.km) * 3600.0 / (unixepoch(b.waktu) - unixepoch(a.waktu))";
  return {
    slug: "kereta-yang-terlalu-cepat",
    title: "Kereta yang Terlalu Cepat",
    tagline: "Relnya hanya kuat enam puluh. Catatannya bilang seratus dua puluh sembilan.",
    synopsis: "Buku catatan masinis dan layar pengendali berbeda sebelas menit. Waktu tidak bisa dihapus, hanya bisa dipindahkan, dan di suatu tempat keretanya jadi terlihat terlalu cepat.",
    minutes: 30,
    date: "2027-04-27",
    district: "Sendang Mulyo",
    briefing: `
      **Kantor Unit Rel, Selasa 27 April 2027 — 08.30 WIB**

      Pak Gunawan meletakkan buku catatannya di meja, terbuka di halaman terakhir. "Uji coba tadi malam. Saya tiba di Pelabuhan Karang pukul ${titikJam(asliTiba)}," katanya. "Di layar kalian tertulis berapa?"

      Bayu menggulir. "${titikJam(di(7))}."

      "Jam saya tidak pernah salah."

      "Kalian berhenti di jalan?" tanya Bu Meutia.

      "Di Karang Sari. Ada perintah: pemeriksaan keselamatan. Saya disuruh tetap di kabin." Pak Gunawan mengerutkan kening. "Katanya sudah dicatat."

      Bayu memeriksa dua kali. Tidak ada pemberhentian apa pun di Karang Sari. "Ada yang menghapus sebelas menit," katanya.

      "Menit tidak bisa dihapus," kata Bu Meutia. "Hanya bisa dipindahkan. Kalau jam tibanya dimajukan, di suatu tempat keretanya akan terlihat *terlalu cepat*."
    `,
    tables: [
      w.penduduk(),
      table("titik", "Titik Catat", "peta", "Tujuh titik di jalur Gerbang Timur – Pelabuhan Karang.", [["urut", "INTEGER", "Urutan titik dari Gerbang Timur", "PK"], ["nama", "TEXT", "Nama titik"], ["km", "REAL", "Jarak dari Gerbang Timur (kilometer)"], ["pencatat", "TEXT", "'petugas' (diketik orang) atau 'sensor' (otomatis)"]], titik.map((t, i) => [i + 1, ...t])),
      table("perjalanan", "Perjalanan Kereta", "kendaraan", "Perjalanan 12–26 April 2027.", [["id", "INTEGER", "Nomor perjalanan", "PK"], ["tanggal", "TEXT", "YYYY-MM-DD"], ["jenis", "TEXT", "'penumpang', 'barang', atau 'uji coba'"], ["nik_masinis", "TEXT", "NIK masinis", NIK]], jalan.map((j, i) => [ID0 + i, j.tanggal, j.jenis, j.masinis.nik])),
      table("lintasan", "Catatan Lintasan", "dokumen", "Jam kereta melewati tiap titik. Sensor yang mati tidak meninggalkan catatan.", [["id", "INTEGER", "Nomor catatan", "PK"], ["perjalanan_id", "INTEGER", "Perjalanan", "FK perjalanan.id"], ["urut", "INTEGER", "Titik yang dilewati", "FK titik.urut"], ["waktu", "TEXT", "YYYY-MM-DD HH:MM"]], lintasan.map((l, i) => [i + 1, l.jalan, l.urut, dt(l.tanggal, l.menit)])),
      table("suntingan", "Riwayat Suntingan", "buku", "Catatan lintasan yang pernah diubah setelah disimpan.", [["id", "INTEGER", "Nomor suntingan", "PK"], ["lintasan_id", "INTEGER", "Catatan yang diubah", "FK lintasan.id"], ["waktu", "TEXT", "Waktu diubah (YYYY-MM-DD HH:MM)"], ["nik", "TEXT", "NIK pengubah", NIK], ["alasan", "TEXT", "Alasan yang ditulis"]], numbered(sunting.map((s) => [s.lintasan, s.waktu, s.oleh.nik, s.alasan]), 1)),
    ],
    steps: [
      {
        id: "titik-ke-titik", title: "Dari titik ke titik", concepts: ["self-join", "join", "date-time"], tables: ["lintasan"], rows: 6,
        story: `"Mulai dari yang tadi malam," kata Bu Meutia. "Sandingkan setiap titik dengan titik sesudahnya. Berapa menit di antaranya?"`,
        objective: `Untuk perjalanan ${terakhir}, sambungkan lintasan dengan dirinya sendiri: titik kedua = urut titik pertama + 1. Tampilkan urut titik pertama, urut titik kedua, dan lama tempuhnya dalam menit.`,
        solution: `
          SELECT a.urut AS dari, b.urut AS ke,
                 (unixepoch(b.waktu) - unixepoch(a.waktu)) / «60» AS menit
          FROM lintasan AS a
          JOIN lintasan AS b
            ON b.perjalanan_id = «a.perjalanan_id»
           AND b.urut = «a.urut + 1»
          WHERE a.perjalanan_id = ${terakhir};`,
        mistakes: [[`SELECT a.urut AS dari, b.urut AS ke, (unixepoch(b.waktu) - unixepoch(a.waktu)) / 60 AS menit FROM lintasan AS a JOIN lintasan AS b ON b.urut = a.urut + 1 WHERE a.perjalanan_id = ${terakhir}`, "Titik berikutnya diambil dari perjalanan lain juga. Samakan perjalanan_id-nya."], [`SELECT a.urut AS dari, b.urut AS ke, unixepoch(b.waktu) - unixepoch(a.waktu) AS menit FROM lintasan AS a JOIN lintasan AS b ON b.perjalanan_id = a.perjalanan_id AND b.urut = a.urut + 1 WHERE a.perjalanan_id = ${terakhir}`, "Itu masih dalam detik. Bagi 60."]],
        h1: "Satu sheet dipakai dua kali: titik asal dan titik tujuan.",
        h2: "Self-join `lintasan` lewat `perjalanan_id` yang sama dan `b.urut = a.urut + 1`.",
        explain: ["`a.urut + 1` boleh ditulis langsung di dalam `ON`.", "Tujuh titik menghasilkan enam potongan jalan."],
        done: `Lima kilometer dari Karang Sari ke kebun tebu: ${KATA[di(4) - di(3)]} menit. Dua puluh tiga kilometer terakhir: ${KATA[di(7) - di(6)]} menit.`,
        note: "Lama tempuh tiap potongan jalan",
      },
      {
        id: "lebih-dari-delapan-puluh", title: "Lebih dari delapan puluh", concepts: ["self-join", "join", "date-time"], tables: ["lintasan", "titik"], rows: 4, key: "perjalanan_id",
        story: `
          "Rel setua ini hanya kuat enam puluh kilometer per jam," kata Pak Gunawan. "Turun bukit pun tidak akan sampai delapan puluh."

          "Kecepatan itu jarak dibagi waktu," kata Bayu. "Jaraknya ada di sheet \`titik\`. Waktunya dalam detik, jadi kalikan 3600 supaya menjadi *per jam*."`,
        objective: "Dari SEMUA perjalanan, tampilkan perjalanan_id, urut titik tujuan, dan kecepatannya (km/jam) untuk potongan jalan yang LEBIH DARI 80 km/jam.",
        solution: `
          SELECT a.perjalanan_id, b.urut,
                 ROUND(${LAJU}) AS kecepatan
          FROM lintasan AS a
          JOIN lintasan AS b
            ON b.perjalanan_id = a.perjalanan_id
           AND b.urut = a.urut + 1
          JOIN titik AS ta ON ta.urut = «a.urut»
          JOIN titik AS tb ON tb.urut = «b.urut»
          WHERE (tb.km - ta.km) * «3600.0» / (unixepoch(b.waktu) - unixepoch(a.waktu)) > «80»;`,
        mistakes: [["SELECT a.perjalanan_id, b.urut, (tb.km - ta.km) / (unixepoch(b.waktu) - unixepoch(a.waktu)) AS kecepatan FROM lintasan AS a JOIN lintasan AS b ON b.perjalanan_id = a.perjalanan_id AND b.urut = a.urut + 1 JOIN titik AS ta ON ta.urut = a.urut JOIN titik AS tb ON tb.urut = b.urut WHERE (tb.km - ta.km) / (unixepoch(b.waktu) - unixepoch(a.waktu)) > 80", "Tidak ada yang lolos. Selisih waktunya dalam detik, jadi kalikan 3600 supaya kecepatannya menjadi per jam."]],
        h1: "Tambahkan jarak ke query tadi. Dua titik berarti sheet titik disambung dua kali.",
        h2: "`JOIN titik AS ta` lewat `a.urut`, `AS tb` lewat `b.urut`, lalu `(tb.km - ta.km) * 3600.0 / detik`.",
        explain: ["Satu jam ada 3600 detik, jadi km per detik dikali 3600 menjadi km per jam.", "Hitungannya ditulis dua kali: untuk ditampilkan, dan untuk disaring."],
        done: "Empat perjalanan yang seharusnya sudah keluar rel.",
        note: "Potongan jalan yang terlalu cepat",
      },
      {
        id: "titik-yang-hilang", title: "Titik yang hilang", concepts: ["correlated-subquery", "subquery", "self-join", "join", "date-time", "aggregate"], tables: ["lintasan", "titik"], rows: 6, key: "perjalanan_id",
        story: `
          "Tunggu," kata Bayu. "Sensor di jembatan sering mati. Kalau titik 6 tidak tercatat, *urut + 1* tidak menemukan apa-apa, dan keretanya lolos."

          Bu Meutia mengetuk meja. "Berarti titik sebelumnya bukan *kurang satu*. Titik sebelumnya adalah yang *terakhir tercatat* sebelum ini."`,
        objective: "Ulangi pencarian kecepatan lebih dari 80 km/jam, tetapi pasangkan tiap titik dengan titik TERCATAT terakhir sebelumnya di perjalanan yang sama, walaupun ada titik yang hilang. Tampilkan perjalanan_id, urut titik tujuan, dan kecepatannya.",
        solution: `
          SELECT b.perjalanan_id, b.urut,
                 ROUND(${LAJU}) AS kecepatan
          FROM lintasan AS b
          JOIN lintasan AS a
            ON a.perjalanan_id = b.perjalanan_id
           AND a.urut = (
             SELECT «MAX(x.urut)»
             FROM lintasan AS x
             WHERE x.perjalanan_id = «b.perjalanan_id»
               AND x.urut «<» b.urut
           )
          JOIN titik AS ta ON ta.urut = a.urut
          JOIN titik AS tb ON tb.urut = b.urut
          WHERE ${LAJU} > 80;`,
        pass: ["WITH u AS (SELECT l.perjalanan_id, l.urut, l.waktu, t.km, LAG(l.waktu) OVER w AS waktu_lalu, LAG(t.km) OVER w AS km_lalu FROM lintasan AS l JOIN titik AS t ON t.urut = l.urut WINDOW w AS (PARTITION BY l.perjalanan_id ORDER BY l.urut)) SELECT perjalanan_id, urut, (km - km_lalu) * 3600.0 / (unixepoch(waktu) - unixepoch(waktu_lalu)) AS kecepatan FROM u WHERE kecepatan > 80"],
        mistakes: [["SELECT a.perjalanan_id, b.urut FROM lintasan AS a JOIN lintasan AS b ON b.perjalanan_id = a.perjalanan_id AND b.urut = a.urut + 1 JOIN titik AS ta ON ta.urut = a.urut JOIN titik AS tb ON tb.urut = b.urut WHERE (tb.km - ta.km) * 3600.0 / (unixepoch(b.waktu) - unixepoch(a.waktu)) > 80", "Dua perjalanan masih lolos karena titik 6-nya hilang. Cari urut terbesar yang masih lebih kecil, di perjalanan yang sama."]],
        h1: "Untuk tiap titik, tanyakan: urut terbesar mana yang masih di bawah saya, di perjalanan ini?",
        h2: "Subquery `MAX(x.urut)` dengan `x.perjalanan_id = b.perjalanan_id AND x.urut < b.urut`.",
        explain: ["Subquery ini dihitung ulang untuk tiap titik, karena memakai `b.perjalanan_id` dan `b.urut`.", "Cara ini tetap benar walaupun ada satu atau beberapa titik yang hilang."],
        done: "Enam perjalanan, bukan empat. Dua yang tadi lolos justru yang paling awal.",
        note: "Semua perjalanan yang terlalu cepat",
      },
      {
        id: "yang-menyunting", title: "Yang merapikan jam", concepts: ["cte", "correlated-subquery", "subquery", "self-join", "join", "date-time", "group-by", "having", "aggregate"], tables: ["lintasan", "titik", "suntingan", "penduduk"], rows: 1, key: "nama",
        story: `Retno mengangkat tangan dari meja seberang. "Tanggal sembilan belas itu saya. Salah ketik, sudah saya laporkan." Bu Meutia mengangguk. "Satu kali itu salah ketik. Cari yang mengulanginya."`,
        objective: "Bungkus langkah 3 dengan WITH, tetapi ambil id lintasan titik tujuannya. Siapa yang menyunting LEBIH DARI SATU catatan itu? Tampilkan nama dan jumlahnya.",
        solution: `
          WITH kilat AS (
            SELECT «b.id»
            FROM lintasan AS b
            JOIN lintasan AS a
              ON a.perjalanan_id = b.perjalanan_id
             AND a.urut = (
               SELECT MAX(x.urut)
               FROM lintasan AS x
               WHERE x.perjalanan_id = b.perjalanan_id
                 AND x.urut < b.urut
             )
            JOIN titik AS ta ON ta.urut = a.urut
            JOIN titik AS tb ON tb.urut = b.urut
            WHERE ${LAJU} > 80
          )
          SELECT w.nama, COUNT(*) AS suntingan
          FROM kilat AS k
          JOIN suntingan AS s ON s.lintasan_id = «k.id»
          JOIN penduduk AS w ON w.nik = «s.nik»
          GROUP BY w.nik, w.nama
          HAVING «COUNT(*) > 1»;`,
        mistakes: [["SELECT w.nama, COUNT(*) AS suntingan FROM suntingan AS s JOIN penduduk AS w ON w.nik = s.nik GROUP BY w.nik, w.nama HAVING COUNT(*) > 1", "Semua petugas pernah menyunting jam, dan kebanyakan wajar. Batasi ke catatan yang membuat kereta terlalu cepat."], [`WITH kilat AS (SELECT b.id FROM lintasan AS b JOIN lintasan AS a ON a.perjalanan_id = b.perjalanan_id AND a.urut = (SELECT MAX(x.urut) FROM lintasan AS x WHERE x.perjalanan_id = b.perjalanan_id AND x.urut < b.urut) JOIN titik AS ta ON ta.urut = a.urut JOIN titik AS tb ON tb.urut = b.urut WHERE ${LAJU} > 80) SELECT w.nama, COUNT(*) AS suntingan FROM kilat AS k JOIN suntingan AS s ON s.lintasan_id = k.id JOIN penduduk AS w ON w.nik = s.nik GROUP BY w.nik, w.nama`, "Retno yang salah ketik sekali ikut tampil. Saring dengan HAVING."]],
        h1: "Langkah 3 memberi enam catatan. Cari siapa saja yang pernah mengubahnya.",
        h2: "`WITH kilat AS (langkah 3, cukup b.id)`, `JOIN suntingan` lewat `lintasan_id`, lalu `GROUP BY` dan `HAVING`.",
        explain: ["Yang disambungkan nomor catatannya, bukan nomor perjalanannya, supaya suntingan di titik lain tidak ikut."],
        done: "Lima malam, lima jam tiba yang dirapikan, satu tangan.",
        note: "Penyunting jam tiba",
      },
    ],
    culprit: pelaku.nama,
    wrong: [
      [retno.nama, "Retno sekali salah mengetik menit, dan sudah melaporkannya sendiri."],
      [obet.nama, "Obet hanya membetulkan jam berangkat yang meleset satu menit. Suntingannya tidak mengubah kecepatan apa pun."],
      [gunawan.nama, "Pak Gunawan mengikuti perintah dan mencatat semuanya dengan jujur. Tanpa bukunya, kasus ini tidak ada."],
      [lucia.nama, "Bu Lucia tidak pernah mengemudikan uji coba malam."],
    ],
    defaultWrong: "Orang ini tidak berulang kali menyunting catatan yang membuat kereta terlihat terlalu cepat.",
    subtitle: "Ia merapikan jam, dan membuat kereta tua itu terbang.",
    epilogue: `
      Winda Larasati mengendalikan enam puluh kereta seminggu tanpa pernah meninggikan suara.

      "Saya hanya merapikan jam," katanya. "Supaya laporannya bersih. Bayarannya lewat *PT Sinar Palang*." Ia menatap daftar buatanmu. Lima malam, lima pemberhentian yang ia hapus: sembilan belas menit, enam belas, empat belas, dua belas, sebelas.

      "Makin lama makin cepat," kata Bayu pelan. "Seperti orang berlatih."

      "Berlatih apa?" tanya Bu Meutia.

      Winda menunduk. "Melepas gerbong."

      Di papan, Bu Meutia menempelkan tiga kertas. *Kereta tanpa penonton. Kopling yang longgar. Sebelas menit di halte mati.* Di bawahnya ia menulis sebuah tanggal: Jumat, 30 April.

      "Kita batalkan saja acaranya," kata Bayu.

      "Kalau dibatalkan, ia akan menunggu pameran berikutnya." Bu Meutia mengambil jaketnya. "Kita punya tiga hari untuk mencari tahu siapa yang *untung* kalau gerbong itu hilang."
    `,
  };
}

// ─────────────────────────── Bab 16 ───────────────────────────
function bab16(): ChapterDef {
  const w = world(81616, true);
  const pelaku = w.orang("Indrajit Pranoto", "L", "1971-04-03", "Manajer risiko", "Niagaraya");
  const theodora = w.orang("Theodora Wenas", "P", "1975-09-12", "Direktur acara", "Candrawati");
  const ratih = w.orang("Ratih Paramita", "P", "1986-10-10", "Kurator museum", "Candrawati");
  const agustina = w.orang("Agustina Rumbiak", "P", "1972-08-08", "Kepala stasiun", "Gerbang Timur");
  const gunawan = w.orang("Gunawan Sasongko", "L", "1969-10-31", "Masinis", "Gerbang Timur");
  const lukas = w.orang("Lukas Fernandez", "L", "1991-03-03", "Satpam museum", "Candrawati");
  const meidy = w.orang("Meidy Tumbelaka", "P", "1982-05-27", "Bendahara acara", "Tirtamaya");
  const faisal = w.orang("Faisal Anshari", "L", "1979-11-13", "Hubungan masyarakat", "Banyu Asri");
  const tiga = [w.orang("Nadia Kusumawardani", "P", "1996-03-14", "Admin tiket", "Niagaraya"), w.orang("Ronald Pasaribu", "L", "1983-11-28", "Pemeriksa sarana", "Pelabuhan Lama"), w.orang("Winda Larasati", "P", "1990-05-21", "Pengendali perjalanan", "Sendang Mulyo")] as const;
  const [nadia, ronald, winda] = tiga;
  // Direktur di atas kertas: tiga pensiunan yang namanya dipinjam.
  const papan = [w.orang("Sutarmi Wongsodirjo", "P", "1949-02-27", "Pensiunan", "Sendang Mulyo"), w.orang("Semuel Latuconsina", "L", "1951-07-16", "Pensiunan", "Pelabuhan Lama"), w.orang("Amiruddin Latief", "L", "1950-12-05", "Pensiunan", "Tirtamaya")];
  const lain = w.warga(34);
  const panitia: [Orang, string][] = [[theodora, "Direktur acara"], [ratih, "Kurator"], [pelaku, "Manajer risiko"], [agustina, "Kepala stasiun"], [gunawan, "Masinis"], [lukas, "Keamanan"], [meidy, "Bendahara"], [faisal, "Humas"]];
  const [MUSEUM, ADIKARYA, PANGGUNG, KOPERASI, AKSARA, RAMBU, PALANG, BOGA, CETAK] = [1, 2, 3, 4, 5, 6, 7, 8, 9] as const;
  const perusahaan: Sql[][] = [
    [MUSEUM, "Museum Bahari Wiralaga", ratih.nik, null],
    [ADIKARYA, "PT Adikarya Lindung", pelaku.nik, null],
    [PANGGUNG, "PT Panggung Rel Nusantara", theodora.nik, null],
    [KOPERASI, "Koperasi Karyawan Rel", agustina.nik, null],
    [AKSARA, "CV Lintas Aksara", papan[0]!.nik, ADIKARYA],
    [RAMBU, "CV Karya Rambu", papan[1]!.nik, ADIKARYA],
    [PALANG, "PT Sinar Palang", papan[2]!.nik, ADIKARYA],
    [BOGA, "CV Boga Kereta", lain[0]!.nik, PANGGUNG],
    [CETAK, "CV Cetak Maju", lain[1]!.nik, null],
  ];
  const polis: Sql[][] = [
    ["G-1", "2027-03-30", 2400, MUSEUM], ["G-2", "2027-03-30", 1800, MUSEUM], ["G-3", "2027-03-30", 2000, MUSEUM],
    ["G-3", "2027-04-08", 9000, MUSEUM], ["G-1", "2027-04-09", 2100, MUSEUM], ["G-2", "2027-04-12", 1850, MUSEUM],
    ["G-3", "2027-04-13", 26000, ADIKARYA], ["G-3", "2027-04-16", 48000, ADIKARYA],
  ];
  const transfer: Sql[][] = [];
  const tunai: Sql[][] = [];
  const bayar = (buku: Sql[][], tanggal: string, dari: number, ke: Orang, jumlah: number) => buku.push([tanggal, dari, ke.nik, jumlah]);
  bayar(transfer, "2027-04-11", AKSARA, nadia, 4_000_000);
  bayar(transfer, "2027-04-13", AKSARA, nadia, 4_000_000);
  bayar(transfer, "2027-04-17", AKSARA, nadia, 2_500_000);
  for (const t of ["2027-04-14", "2027-04-18", "2027-04-22"]) bayar(tunai, t, RAMBU, ronald, 3_500_000);
  bayar(transfer, "2027-04-16", PALANG, winda, 5_000_000);
  bayar(transfer, "2027-04-19", PALANG, winda, 5_000_000);
  for (const t of ["2027-04-21", "2027-04-24", "2027-04-26"]) bayar(tunai, t, PALANG, winda, 5_000_000);
  // Uang makan koperasi untuk semua pekerja, dan gaji resmi dari penyelenggara.
  for (const t of ["2027-04-10", "2027-04-17"]) {
    bayar(transfer, t, KOPERASI, nadia, 150_000);
    bayar(transfer, t, KOPERASI, winda, 150_000);
    bayar(tunai, hari(t, 5), KOPERASI, ronald, 150_000);
  }
  bayar(transfer, "2027-04-01", PANGGUNG, nadia, 3_200_000);
  bayar(tunai, "2027-04-15", PANGGUNG, ronald, 1_000_000);
  for (let i = 0; i < 44; i++) bayar(i % 5 < 3 ? transfer : tunai, hari("2027-04-01", w.int(0, 28)), w.pick([PANGGUNG, KOPERASI, BOGA, CETAK, MUSEUM]), w.pick(lain), w.int(3, 60) * 50_000);
  const pintu: Sql[][] = [];
  const buka = (t: string, menit: number, g: number, o: Orang) => pintu.push([dt(t, menit), `G-${g}`, o.nik]);
  const latihan = LATIHAN.map(([t]) => t);
  for (let d = 0; d < 20; d++) {
    const t = hari("2027-04-10", d);
    const n = latihan.indexOf(t);
    buka(t, 1195 + w.int(0, 25), 3, ratih);
    if (d % 2 === 0) buka(t, 1195 + w.int(26, 50), w.int(1, 2), ratih);
    // Satpam berkeliling; pada latihan ketiga ia berjaga di gerbong satu.
    buka(t, 1340 + w.int(0, 40), n === 2 ? 1 : n >= 0 ? 3 : w.int(1, 3), lukas);
    if (n >= 0) buka(t, 1255 + w.int(0, 8), 3, pelaku);
    if (n === 0 || n === 3) buka(t, 1130 + w.int(0, 30), 3, theodora);
    if (d % 4 === 1) buka(t, 600 + w.int(0, 200), w.int(1, 2), faisal);
    if (d % 6 === 2) buka(t, 700 + w.int(0, 120), w.int(1, 3), meidy);
  }
  buka("2027-04-13", 860, 3, pelaku);
  buka("2027-04-22", 905, 2, pelaku);
  return {
    slug: "gerbong-nomor-tiga",
    title: "Gerbong Nomor Tiga",
    tagline: "Delapan orang tahu rencananya. Satu orang untung kalau semuanya terbakar.",
    synopsis: "Malam ini kelima belas benda berangkat dalam satu gerbong. Polis asuransi, dua buku kas, perusahaan induk, dan log pintu disatukan menjadi papan skor: satu poin untuk setiap bukti.",
    minutes: 38,
    date: "2027-04-30",
    district: "Gerbang Timur",
    briefing: `
      **Stasiun Gerbang Timur, Jumat 30 April 2027 — 17.30 WIB**

      Tiga setengah jam lagi *Museum Berjalan* berangkat untuk terakhir kalinya. Kelima belas benda sudah ada di gerbong tiga, sesuai rencana.

      "Delapan orang duduk di panitia," kata Bu Meutia. "Delapan orang tahu jadwalnya, denahnya, dan gerbong mana yang diisi. Salah satunya menyewa tiga orang lewat tiga perusahaan."

      "CV Lintas Aksara, CV Karya Rambu, PT Sinar Palang," kata Bayu. "Direkturnya tiga pensiunan yang bahkan tidak tahu mereka direktur."

      Di luar jendela, Bu Theodora berteriak ke alat di telinganya. Bu Ratih Paramita, kurator museum, mengunci etalase terakhir. Pak Indrajit menghitung tabung pemadam. Bu Agustina menatap jam stasiun.

      "Jangan menuduh dari wajahnya," kata Bu Meutia. "Beri satu poin untuk setiap bukti. Yang poinnya paling banyak, dialah orangnya."
    `,
    tables: [
      w.penduduk(),
      table("panitia", "Panitia", "orang", "Delapan orang yang mengetahui seluruh rencana.", [["id", "INTEGER", "Nomor", "PK"], ["nik", "TEXT", "NIK", NIK], ["jabatan", "TEXT", "Jabatan di panitia"]], panitia.map(([o, j], i) => [i + 1, o.nik, j])),
      table("tersangka", "Tiga Tersangka Terakhir", "orang", "Pelaku tiga kasus sebelumnya.", [["bab", "INTEGER", "Nomor kasus", "PK"], ["nik", "TEXT", "NIK", NIK], ["peran", "TEXT", "Peran"]], tiga.map((o, i) => [13 + i, o.nik, ["Pemborong tiket", "Pemeriksa palsu", "Perapi jam"][i]!])),
      table("perusahaan", "Perusahaan", "dokumen", "Perusahaan yang terkait acara ini.", [["id", "INTEGER", "Nomor perusahaan", "PK"], ["nama", "TEXT", "Nama perusahaan"], ["nik_direktur", "TEXT", "NIK direktur", NIK], ["induk_id", "INTEGER", "Perusahaan induknya. NULL bila tidak punya induk.", "FK perusahaan.id"]], perusahaan),
      table("polis", "Polis Asuransi", "dokumen", "Setiap revisi polis asuransi gerbong.", [["id", "INTEGER", "Nomor revisi", "PK"], ["gerbong", "TEXT", "Kode gerbong"], ["tanggal", "TEXT", "Tanggal berlaku (YYYY-MM-DD)"], ["nilai_juta", "INTEGER", "Nilai pertanggungan (juta rupiah)"], ["penerima_id", "INTEGER", "Yang dibayar bila gerbongnya hilang", "FK perusahaan.id"]], polis.map((p, i) => [i + 1, ...p])),
      table("transfer", "Transfer Bank", "bank", "Pembayaran lewat bank, April 2027.", [["id", "INTEGER", "Nomor transfer", "PK"], ["tanggal", "TEXT", "YYYY-MM-DD"], ["perusahaan_id", "INTEGER", "Perusahaan pembayar", "FK perusahaan.id"], ["nik_penerima", "TEXT", "NIK penerima", NIK], ["jumlah", "INTEGER", "Rupiah"]], numbered(transfer)),
      table("kas_tunai", "Kuitansi Tunai", "bank", "Pembayaran tunai, April 2027.", [["id", "INTEGER", "Nomor kuitansi", "PK"], ["tanggal", "TEXT", "YYYY-MM-DD"], ["perusahaan_id", "INTEGER", "Perusahaan pembayar", "FK perusahaan.id"], ["nik_penerima", "TEXT", "NIK penerima", NIK], ["jumlah", "INTEGER", "Rupiah"]], numbered(tunai)),
      table("latihan", "Malam Latihan", "peta", "Lima malam kereta ditahan di Halte Karang Sari.", [["tanggal", "TEXT", "YYYY-MM-DD", "PK"], ["lama_menit", "INTEGER", "Lama berhenti (menit)"]], LATIHAN),
      table("pintu_gerbong", "Log Pintu Gerbong", "kamera", "Pintu gerbong kaca yang dibuka dengan kartu, 10–29 April 2027.", [["id", "INTEGER", "Nomor log", "PK"], ["waktu", "TEXT", "YYYY-MM-DD HH:MM"], ["gerbong", "TEXT", "'G-1', 'G-2', atau 'G-3'"], ["nik", "TEXT", "NIK pemegang kartu", NIK]], numbered(pintu)),
    ],
    steps: [
      {
        id: "polis-terakhir", title: "Polis terakhir", concepts: ["correlated-subquery", "subquery", "join", "aggregate"], tables: ["polis", "perusahaan"], rows: 3,
        story: `
          "Pertanyaan paling sederhana dulu," kata Bu Meutia. "Kalau gerbongnya hilang, siapa yang dibayar?"

          Bayu membuka setumpuk polis. "Direvisi terus. Yang berlaku hanya yang *terakhir*, dan tanggal terakhirnya berbeda untuk tiap gerbong."`,
        objective: "Untuk tiap gerbong, tampilkan kode gerbong, nilai_juta, dan nama perusahaan penerima dari revisi polis yang TERAKHIR.",
        solution: `
          SELECT p.gerbong, p.nilai_juta, c.nama AS penerima
          FROM polis AS p
          JOIN perusahaan AS c ON c.id = «p.penerima_id»
          WHERE p.tanggal = (
            SELECT «MAX(x.tanggal)»
            FROM polis AS x
            WHERE x.gerbong = «p.gerbong»
          );`,
        mistakes: [["SELECT p.gerbong, p.nilai_juta, c.nama AS penerima FROM polis AS p JOIN perusahaan AS c ON c.id = p.penerima_id WHERE p.tanggal = (SELECT MAX(tanggal) FROM polis)", "Itu satu revisi terakhir dari semua gerbong. Batasi subquery-nya ke gerbong yang sama."], ["SELECT p.gerbong, p.nilai_juta, c.nama AS penerima FROM polis AS p JOIN perusahaan AS c ON c.id = p.penerima_id WHERE p.nilai_juta = (SELECT MAX(x.nilai_juta) FROM polis AS x WHERE x.gerbong = p.gerbong)", "Nilai terbesar belum tentu yang terakhir. Bandingkan tanggalnya."]],
        h1: "Untuk tiap revisi, tanyakan: adakah revisi yang lebih baru untuk gerbong ini?",
        h2: "Subquery `MAX(x.tanggal)` dengan `x.gerbong = p.gerbong`, seperti pemenang lot di kasus lelang.",
        explain: ["Pola ini berguna setiap kali kamu butuh catatan terakhir untuk tiap sesuatu."],
        done: "Dua gerbong pertama wajar. Gerbong tiga bernilai empat puluh delapan miliar, dan yang dibayar bukan museum.",
        note: "Polis terakhir tiap gerbong",
      },
      {
        id: "dua-buku-kas", title: "Dua buku kas", concepts: ["cte", "set-ops", "join", "group-by", "aggregate"], tables: ["transfer", "kas_tunai", "tersangka", "perusahaan"], rows: 5,
        story: `
          "Uangnya keluar lewat dua pintu," kata Bayu. "Sebagian lewat bank, sebagian tunai. Dilihat sendiri-sendiri, tidak ada yang aneh."

          "Kalau begitu tumpuk jadi satu," kata Bu Meutia. "Dan jangan pakai UNION biasa. Itu membuang baris yang kembar, padahal dua pembayaran yang sama tetap *dua* pembayaran. Pakai **UNION ALL**."`,
        objective: "Gabungkan transfer dan kas_tunai. Untuk tiap perusahaan yang pernah membayar orang di sheet tersangka, tampilkan nama perusahaan, jumlah tersangka BERBEDA yang dibayar, dan total uangnya.",
        solution: `
          WITH bayar AS (
            SELECT perusahaan_id, nik_penerima, jumlah FROM transfer
            «UNION ALL»
            SELECT perusahaan_id, nik_penerima, jumlah FROM kas_tunai
          )
          SELECT c.nama, «COUNT(DISTINCT b.nik_penerima)» AS orang, SUM(b.jumlah) AS total
          FROM bayar AS b
          JOIN tersangka AS t ON t.nik = «b.nik_penerima»
          JOIN perusahaan AS c ON c.id = b.perusahaan_id
          GROUP BY c.id, c.nama;`,
        mistakes: [["WITH bayar AS (SELECT perusahaan_id, nik_penerima, jumlah FROM transfer UNION SELECT perusahaan_id, nik_penerima, jumlah FROM kas_tunai) SELECT c.nama, COUNT(DISTINCT b.nik_penerima) AS orang, SUM(b.jumlah) AS total FROM bayar AS b JOIN tersangka AS t ON t.nik = b.nik_penerima JOIN perusahaan AS c ON c.id = b.perusahaan_id GROUP BY c.id, c.nama", "Totalnya terlalu kecil: UNION membuang pembayaran yang kembar. Pakai UNION ALL."], ["SELECT c.nama, COUNT(DISTINCT b.nik_penerima) AS orang, SUM(b.jumlah) AS total FROM transfer AS b JOIN tersangka AS t ON t.nik = b.nik_penerima JOIN perusahaan AS c ON c.id = b.perusahaan_id GROUP BY c.id, c.nama", "Itu baru yang lewat bank. Gabungkan dengan kas_tunai."]],
        h1: "Tumpuk kedua buku menjadi satu daftar, lalu perlakukan seperti satu sheet.",
        h2: "`WITH bayar AS (SELECT ... FROM transfer UNION ALL SELECT ... FROM kas_tunai)`, lalu `JOIN tersangka` dan `perusahaan`.",
        explain: ["`UNION ALL` menumpuk baris tanpa membuang yang kembar.", "Kolom di kedua `SELECT` harus sama banyak dan sama urutannya."],
        done: "Lima perusahaan. Yang membayar ketiganya hanya koperasi, dan itu uang makan.",
        note: "Pembayar para tersangka",
      },
      {
        id: "perusahaan-induk", title: "Perusahaan induk", concepts: ["cte", "set-ops", "self-join", "null", "join", "group-by", "having", "aggregate"], tables: ["transfer", "kas_tunai", "tersangka", "perusahaan"], rows: 2, key: "nama",
        story: `
          "Tiga perusahaan itu masing-masing hanya membayar satu orang," kata Bayu kecewa. "Tidak ada benang merahnya."

          Bu Meutia menunjuk satu kolom yang belum dibaca siapa pun. *induk_id*. "Anak perusahaan memakai dompet induknya. Naik satu tingkat."`,
        objective: "Ulangi langkah 2 untuk perusahaan INDUK. Perusahaan yang tidak punya induk dihitung sebagai dirinya sendiri. Tampilkan nama induk dan total uangnya, hanya yang membayar KETIGA tersangka.",
        solution: `
          WITH bayar AS (
            SELECT perusahaan_id, nik_penerima, jumlah FROM transfer
            UNION ALL
            SELECT perusahaan_id, nik_penerima, jumlah FROM kas_tunai
          )
          SELECT i.nama, SUM(b.jumlah) AS total
          FROM bayar AS b
          JOIN tersangka AS t ON t.nik = b.nik_penerima
          JOIN perusahaan AS c ON c.id = «b.perusahaan_id»
          JOIN perusahaan AS i ON i.id = «COALESCE(c.induk_id, c.id)»
          GROUP BY i.id, i.nama
          HAVING «COUNT(DISTINCT b.nik_penerima)» = 3;`,
        mistakes: [["WITH bayar AS (SELECT perusahaan_id, nik_penerima, jumlah FROM transfer UNION ALL SELECT perusahaan_id, nik_penerima, jumlah FROM kas_tunai) SELECT i.nama, SUM(b.jumlah) AS total FROM bayar AS b JOIN tersangka AS t ON t.nik = b.nik_penerima JOIN perusahaan AS c ON c.id = b.perusahaan_id JOIN perusahaan AS i ON i.id = c.induk_id GROUP BY i.id, i.nama HAVING COUNT(DISTINCT b.nik_penerima) = 3", "Perusahaan yang tidak punya induk ikut hilang, padahal koperasi pun harus diperiksa. Pakai COALESCE(c.induk_id, c.id)."], ["WITH bayar AS (SELECT perusahaan_id, nik_penerima, jumlah FROM transfer UNION ALL SELECT perusahaan_id, nik_penerima, jumlah FROM kas_tunai) SELECT c.nama, SUM(b.jumlah) AS total FROM bayar AS b JOIN tersangka AS t ON t.nik = b.nik_penerima JOIN perusahaan AS c ON c.id = b.perusahaan_id GROUP BY c.id, c.nama HAVING COUNT(DISTINCT b.nik_penerima) = 3", "Itu perusahaan pembayarnya langsung. Sambungkan perusahaan sekali lagi untuk mendapatkan induknya."]],
        h1: "Sheet perusahaan dipakai dua kali: sebagai pembayar, dan sebagai induknya.",
        h2: "`JOIN perusahaan AS c` lewat pembayar, `JOIN perusahaan AS i ON i.id = COALESCE(c.induk_id, c.id)`.",
        explain: ["`COALESCE(c.induk_id, c.id)` berarti: pakai induknya, kalau tidak ada pakai dirinya sendiri.", "Setelah dikelompokkan per induk, tiga dompet kecil menjadi satu."],
        done: "Dua nama: koperasi, dan satu perusahaan yang baru saja kamu lihat di polis gerbong tiga.",
        note: "Induk yang membayar ketiganya",
      },
      {
        id: "malam-latihan", title: "Pelatihnya", concepts: ["join", "date-time", "group-by", "having", "aggregate", "subquery"], tables: ["pintu_gerbong", "latihan", "penduduk"], rows: 2, key: "nama",
        story: `"Sembilan belas menit, enam belas, empat belas, dua belas, sebelas," ulang Bu Meutia. "Latihan perlu pelatih. Siapa yang masuk gerbong tiga pada *setiap* malam itu?"`,
        objective: "Siapa yang membuka pintu gerbong 'G-3' pada SEMUA tanggal di sheet latihan? Tampilkan nama dan jumlah tanggalnya.",
        solution: `
          SELECT w.nama, COUNT(DISTINCT l.tanggal) AS malam
          FROM pintu_gerbong AS g
          JOIN latihan AS l ON l.tanggal = «date(g.waktu)»
          JOIN penduduk AS w ON w.nik = g.nik
          WHERE g.gerbong = '«G-3»'
          GROUP BY w.nik, w.nama
          HAVING COUNT(DISTINCT l.tanggal) = («SELECT COUNT(*) FROM latihan»);`,
        mistakes: [["SELECT w.nama, COUNT(DISTINCT l.tanggal) AS malam FROM pintu_gerbong AS g JOIN latihan AS l ON l.tanggal = date(g.waktu) JOIN penduduk AS w ON w.nik = g.nik GROUP BY w.nik, w.nama HAVING COUNT(DISTINCT l.tanggal) = (SELECT COUNT(*) FROM latihan)", "Pintu gerbong lain ikut terhitung, jadi satpamnya terseret. Batasi ke G-3."], ["SELECT w.nama, COUNT(DISTINCT l.tanggal) AS malam FROM pintu_gerbong AS g JOIN latihan AS l ON l.tanggal = date(g.waktu) JOIN penduduk AS w ON w.nik = g.nik WHERE g.gerbong = 'G-3' GROUP BY w.nik, w.nama", "Yang hanya hadir di sebagian malam ikut tampil. Ambil yang hadir di semuanya."]],
        h1: "Cocokkan tanggal pintunya dengan malam latihan, lalu cari yang hadir di semuanya.",
        h2: "`JOIN latihan ON l.tanggal = date(g.waktu)`, lalu `HAVING` jumlah tanggalnya sama dengan jumlah latihan.",
        explain: ["Hadir di semua tanggal berarti hitungan tanggalnya sama dengan jumlah baris di `latihan`."],
        done: "Bu Ratih memeriksa suhu setiap malam, latihan atau tidak. Yang satu lagi membawa stopwatch.",
        note: "Pengunjung gerbong tiga tiap latihan",
      },
      {
        id: "papan-skor", title: "Papan skor", concepts: ["cte", "set-ops", "left-join", "self-join", "null", "correlated-subquery", "subquery", "date-time", "group-by", "having", "aggregate"], tables: ["panitia", "penduduk", "polis", "perusahaan", "transfer", "kas_tunai", "tersangka", "pintu_gerbong", "latihan"], rows: 8,
        story: `
          Pukul 20.35. Peron mulai penuh.

          "Satu papan skor," kata Bu Meutia. "Delapan nama, *termasuk* yang nilainya nol. Kita tidak menuduh siapa pun sebelum menunjukkan bahwa yang lain juga sudah diperiksa."`,
        objective: "Beri satu poin untuk tiap bukti: (1) direktur perusahaan penerima polis terakhir G-3, (2) direktur perusahaan induk yang membayar ketiga tersangka, (3) membuka G-3 di semua malam latihan. Tampilkan nama SEMUA panitia dan poinnya, termasuk yang 0.",
        solution: `
          WITH bayar AS (
            SELECT perusahaan_id, nik_penerima FROM transfer
            UNION ALL
            SELECT perusahaan_id, nik_penerima FROM kas_tunai
          ),
          bukti AS (
            SELECT c.nik_direktur AS nik
            FROM polis AS p
            JOIN perusahaan AS c ON c.id = p.penerima_id
            WHERE p.gerbong = 'G-3'
              AND p.tanggal = (SELECT MAX(tanggal) FROM polis WHERE gerbong = 'G-3')
            «UNION ALL»
            SELECT i.nik_direktur
            FROM bayar AS b
            JOIN tersangka AS t ON t.nik = b.nik_penerima
            JOIN perusahaan AS c ON c.id = b.perusahaan_id
            JOIN perusahaan AS i ON i.id = COALESCE(c.induk_id, c.id)
            GROUP BY i.id, i.nik_direktur
            HAVING COUNT(DISTINCT b.nik_penerima) = 3
            «UNION ALL»
            SELECT g.nik
            FROM pintu_gerbong AS g
            JOIN latihan AS l ON l.tanggal = date(g.waktu)
            WHERE g.gerbong = 'G-3'
            GROUP BY g.nik
            HAVING COUNT(DISTINCT l.tanggal) = (SELECT COUNT(*) FROM latihan)
          )
          SELECT w.nama, COUNT(«k.nik») AS poin
          FROM panitia AS a
          JOIN penduduk AS w ON w.nik = a.nik
          «LEFT JOIN» bukti AS k ON k.nik = a.nik
          GROUP BY w.nik, w.nama;`,
        mistakes: [["WITH bayar AS (SELECT perusahaan_id, nik_penerima FROM transfer UNION ALL SELECT perusahaan_id, nik_penerima FROM kas_tunai), bukti AS (SELECT c.nik_direktur AS nik FROM polis AS p JOIN perusahaan AS c ON c.id = p.penerima_id WHERE p.gerbong = 'G-3' AND p.tanggal = (SELECT MAX(tanggal) FROM polis WHERE gerbong = 'G-3') UNION ALL SELECT i.nik_direktur FROM bayar AS b JOIN tersangka AS t ON t.nik = b.nik_penerima JOIN perusahaan AS c ON c.id = b.perusahaan_id JOIN perusahaan AS i ON i.id = COALESCE(c.induk_id, c.id) GROUP BY i.id, i.nik_direktur HAVING COUNT(DISTINCT b.nik_penerima) = 3 UNION ALL SELECT g.nik FROM pintu_gerbong AS g JOIN latihan AS l ON l.tanggal = date(g.waktu) WHERE g.gerbong = 'G-3' GROUP BY g.nik HAVING COUNT(DISTINCT l.tanggal) = (SELECT COUNT(*) FROM latihan)) SELECT w.nama, COUNT(*) AS poin FROM panitia AS a JOIN penduduk AS w ON w.nik = a.nik LEFT JOIN bukti AS k ON k.nik = a.nik GROUP BY w.nik, w.nama", "Orang tanpa bukti pun mendapat satu poin, karena COUNT(*) menghitung barisnya. Hitung kolom dari bukti: COUNT(k.nik)."], ["WITH bayar AS (SELECT perusahaan_id, nik_penerima FROM transfer UNION ALL SELECT perusahaan_id, nik_penerima FROM kas_tunai), bukti AS (SELECT c.nik_direktur AS nik FROM polis AS p JOIN perusahaan AS c ON c.id = p.penerima_id WHERE p.gerbong = 'G-3' AND p.tanggal = (SELECT MAX(tanggal) FROM polis WHERE gerbong = 'G-3') UNION ALL SELECT i.nik_direktur FROM bayar AS b JOIN tersangka AS t ON t.nik = b.nik_penerima JOIN perusahaan AS c ON c.id = b.perusahaan_id JOIN perusahaan AS i ON i.id = COALESCE(c.induk_id, c.id) GROUP BY i.id, i.nik_direktur HAVING COUNT(DISTINCT b.nik_penerima) = 3 UNION ALL SELECT g.nik FROM pintu_gerbong AS g JOIN latihan AS l ON l.tanggal = date(g.waktu) WHERE g.gerbong = 'G-3' GROUP BY g.nik HAVING COUNT(DISTINCT l.tanggal) = (SELECT COUNT(*) FROM latihan)) SELECT w.nama, COUNT(k.nik) AS poin FROM panitia AS a JOIN penduduk AS w ON w.nik = a.nik JOIN bukti AS k ON k.nik = a.nik GROUP BY w.nik, w.nama", "Yang poinnya nol hilang dari papan. Pakai LEFT JOIN ke bukti supaya kedelapan nama tetap tampil."], ["WITH bayar AS (SELECT perusahaan_id, nik_penerima FROM transfer UNION ALL SELECT perusahaan_id, nik_penerima FROM kas_tunai), bukti AS (SELECT c.nik_direktur AS nik FROM polis AS p JOIN perusahaan AS c ON c.id = p.penerima_id WHERE p.gerbong = 'G-3' AND p.tanggal = (SELECT MAX(tanggal) FROM polis WHERE gerbong = 'G-3') UNION SELECT i.nik_direktur FROM bayar AS b JOIN tersangka AS t ON t.nik = b.nik_penerima JOIN perusahaan AS c ON c.id = b.perusahaan_id JOIN perusahaan AS i ON i.id = COALESCE(c.induk_id, c.id) GROUP BY i.id, i.nik_direktur HAVING COUNT(DISTINCT b.nik_penerima) = 3 UNION SELECT g.nik FROM pintu_gerbong AS g JOIN latihan AS l ON l.tanggal = date(g.waktu) WHERE g.gerbong = 'G-3' GROUP BY g.nik HAVING COUNT(DISTINCT l.tanggal) = (SELECT COUNT(*) FROM latihan)) SELECT w.nama, COUNT(k.nik) AS poin FROM panitia AS a JOIN penduduk AS w ON w.nik = a.nik LEFT JOIN bukti AS k ON k.nik = a.nik GROUP BY w.nik, w.nama", "Orang yang muncul di beberapa bukti hanya mendapat satu poin, karena UNION membuang baris yang kembar. Pakai UNION ALL."]],
        h1: "Kumpulkan NIK dari tiga langkah sebelumnya ke satu daftar bukti. Satu baris, satu poin.",
        h2: "CTE `bukti` berisi tiga `SELECT` yang ditumpuk `UNION ALL`, lalu `panitia LEFT JOIN bukti` dan `COUNT(k.nik)`.",
        explain: ["Orang yang muncul tiga kali di `bukti` mendapat tiga poin.", "`LEFT JOIN` menjaga nama yang tidak punya bukti, dan `COUNT(kolom)` memberinya nol."],
        done: "Lima nama tanpa poin. Dua nama dengan satu poin. Satu nama dengan tiga.",
        note: "Papan skor panitia",
      },
    ],
    culprit: pelaku.nama,
    culpritLabel: "Nama dalang malam penutup",
    wrong: [
      [theodora.nama, "Bu Theodora menolak membatalkan acara karena keras kepala, bukan karena jahat. Perusahaannya hanya membayar gaji resmi, dan tidak ke ketiga tersangka."],
      [ratih.nama, "Bu Ratih membuka gerbong tiga setiap malam untuk memeriksa suhu, latihan atau tidak. Kalau benda-bendanya hilang, museumnya tidak dibayar sepeser pun."],
      [agustina.nama, "Koperasi yang dipimpin Bu Agustina memberi uang makan kepada semua pekerja, termasuk ketiga tersangka."],
      [lukas.nama, "Lukas berjaga di gerbong tiga hampir setiap malam latihan, tapi satu malam ia di gerbong satu."],
      [gunawan.nama, "Pak Gunawan disuruh tetap di kabin setiap kali kereta berhenti. Bukunya justru yang membongkar semuanya."],
      [meidy.nama, "Bu Meidy hanya mencocokkan inventaris di siang hari. Tidak ada satu bukti pun yang menunjuk kepadanya."],
      [faisal.nama, "Pak Faisal hanya mengantar wartawan ke gerbong satu dan dua. Poinnya nol."],
    ],
    defaultWrong: "Orang ini bukan anggota panitia dengan poin bukti terbanyak.",
    subtitle: "Ia selalu bertanya: bagaimana kalau terjadi kebakaran?",
    epilogue: `
      Pukul 21.47, *Argo Wiralaga* melambat di Halte Karang Sari. Di peron yang gelap hanya ada satu orang yang menunggu, dengan helm putih di kepala dan stopwatch di tangan.

      Indrajit Pranoto mengira gerbong tiga kosong. Kursinya sudah ia borong, pemeriksanya sudah ia bayar, jamnya sudah ia atur. Yang turun dari pintunya justru dua puluh murid Bu Yustina, disusul Pak Suwarno, pensiunan yang selalu kalah lelang, disusul seratus orang lain yang dua minggu ini tidak kebagian tiket.

      "Dijual, meriam itu laku dua miliar," kata Bu Meutia sambil mengambil stopwatch itu dari tangannya. Jarumnya masih berjalan. "Terbakar, seluruh gerbongnya dibayar empat puluh delapan. Sayang sekali, Pak. Gerbong yang penuh orang tidak bisa terbakar diam-diam."

      Lalu lampu-lampu menyala.

      Dua ratus lampion kertas tergantung di sepanjang halte yang sudah mati sejak Bayu kecil. Kiriman dari Rawa Teratai, kata kartunya, dari seorang perajin bernama Wening. Di bawahnya berdiri warga Karang Sari, tua dan muda, yang seumur hidup hanya melihat kereta *lewat*.

      Malam itu keretanya berhenti. Bukan sebelas menit, tapi dua jam lebih. Mereka naik bergiliran, mendengarkan lonceng kapal dibunyikan, lalu duduk di kursi kulit yang menghadap meriam. Pak Gunawan mencatat keterlambatannya dengan tulisan paling rapi yang pernah ia buat.

      Menjelang subuh, kalian kembali ke Gerbang Timur. Di peron lima, seorang tukang cat masih bekerja di bawah lampu sorot. Dindingnya setengah biru muda.

      "*Camar Biru*," kata Bu Meutia. "Kereta pesisir yang baru. Penjualan tiketnya dibuka pagi ini."

      "Kereta baru, tiket baru, belum ada berkasnya," kata Bayu. "Apa yang bisa salah?"

      Bu Meutia tidak menjawab. Ia menuang kopi untuk tiga orang.
    `,
  };
}

export const sedang13sampai16 = (): ChapterDef[] => [bab13(), bab14(), bab15(), bab16()];
