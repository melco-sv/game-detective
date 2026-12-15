/**
 * Foto bukti Season 2 Bab 4 (bab mode bukti: Daftar Bukti).
 *
 * Gambar dibuat dari angka yang SAMA dengan database bab: sebelum menulis,
 * skrip ini memuat schema + seed ke database sementara dan memeriksa setiap
 * fakta yang tergambar. Bila seed berubah dan gambar tidak lagi cocok,
 * skrip berhenti dengan galat.
 *
 * Fakta yang SENGAJA hanya ada di foto (tidak ada di database):
 * - ruangan tiap terminal (inventaris terminal),
 * - siapa saja pemegang sandi akun layanan svc_arsip (berita acara),
 * - pintu Ruang Arsip Lt. 2 mencatat tap masuk DAN keluar.
 *
 * Jalankan: npm run content:bukti:s2ch04
 */
import { mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";

const CHAPTER_DIR = path.resolve(import.meta.dirname, "..", "..", "content", "chapters", "s2-04-satu-perintah-tanpa-where");
const OUT_DIR = path.join(CHAPTER_DIR, "bukti");

// ─────────────────────────── fakta yang tergambar ───────────────────────────

const PROYEK = "Tirtamaya Residence";
const INSPEKTUR = "Fikri Ramadhan";

const SURAT = {
  penulis: "Hartono Wirawan",
  jabatan: "Kepala Bidang Pengawasan Bangunan",
  pelapor: "Kepala Seksi Pengawasan",
  tanggal: "2026-10-13",
};

const TERMINAL: [string, string, string][] = [
  ["DPB-INSP-01", "Ruang Inspektur, Lt. 1", "Fikri Ramadhan, Sari Anggraeni"],
  ["DPB-INSP-02", "Ruang Inspektur, Lt. 1", "Dodi Kurniadi, Novi Handayani"],
  ["DPB-INSP-03", "Ruang Inspektur, Lt. 1", "Tomi Gunawan"],
  ["DPB-OPS-03", "Ruang Operator, Lt. 1", "Wina Kartika"],
  ["DPB-OPS-04", "Ruang Operator, Lt. 1", "Rendi Saputra"],
  ["DPB-ARSIP-01", "Loket Arsip, Lt. 1", "bersama (akun svc_arsip)"],
  ["DPB-ARSIP-02", "Ruang Arsip, Lt. 2", "bersama (akun svc_arsip)"],
];

const PEMEGANG_SANDI: [string, string][] = [
  ["Agus Salim", "Staf TI"],
  ["Yudha Prakoso", "Kepala Seksi Pengawasan"],
  ["Mirna Lestari", "Kepala Subbagian Umum dan Arsip"],
  ["Rendi Saputra", "Operator Data"],
];

const PINTU_ARSIP = "Ruang Arsip Lt. 2";

// ─────────────────────────── pemeriksaan terhadap seed ───────────────────────────

function openSeedDb(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  db.exec(readFileSync(path.join(CHAPTER_DIR, "schema.sql"), "utf-8"));
  const seedDir = path.join(CHAPTER_DIR, "seed");
  for (const f of readdirSync(seedDir).sort()) db.exec(readFileSync(path.join(seedDir, f), "utf-8"));
  return db;
}

interface JadwalFikri {
  tanggal_rencana: string;
  rujukan: string;
  status: string;
  hasil: string | null;
}

function jadwalFikri(db: DatabaseSync): JadwalFikri[] {
  return db
    .prepare(
      `SELECT j.tanggal_rencana, j.rujukan, j.status, j.hasil
       FROM jadwal_inspeksi j JOIN proyek pr ON pr.id = j.id_proyek JOIN pegawai p ON p.id = j.id_inspektur
       WHERE pr.nama = ? AND p.nama = ? AND j.tanggal_rencana >= '2026-10-14' ORDER BY j.tanggal_rencana`
    )
    .all(PROYEK, INSPEKTUR) as unknown as JadwalFikri[];
}

function verifyAgainstSeed(db: DatabaseSync): void {
  const check = (cond: boolean, what: string) => {
    if (!cond) throw new Error(`Gambar bukti tidak cocok dengan seed: ${what}`);
  };
  const jab = (nama: string) => (db.prepare("SELECT jabatan FROM pegawai WHERE nama = ?").get(nama) as { jabatan: string } | undefined)?.jabatan;

  const fikri = jadwalFikri(db);
  check(fikri.length >= 5 && fikri.every((j) => j.status === "selesai" && j.hasil === "Layak"), "jadwal Fikri di layar: semua selesai/Layak");
  check(jab(SURAT.penulis) === SURAT.jabatan, "jabatan penulis surat");
  check(PEMEGANG_SANDI.every(([n, j]) => jab(n) === j), "nama & jabatan pemegang sandi svc_arsip");
  check(jab("Yudha Prakoso") === SURAT.pelapor, "Kasi Pengawasan = Yudha Prakoso");
  const belum = db.prepare("SELECT count(*) AS n FROM jadwal_inspeksi WHERE status = 'dijadwalkan'").get() as { n: number };
  check(belum.n > 20, "masih banyak jadwal 'dijadwalkan' (klaim 'semua jadwal' terbantah)");

  const terminalDb = (db.prepare("SELECT DISTINCT terminal FROM log_perubahan ORDER BY terminal").all() as { terminal: string }[]).map((r) => r.terminal);
  check(terminalDb.join() === TERMINAL.map(([t]) => t).sort().join(), "daftar terminal di inventaris = terminal di log_perubahan");
  for (const [t, , pengguna] of TERMINAL) {
    const akun = (db.prepare("SELECT DISTINCT akun_db FROM log_perubahan WHERE terminal = ?").all(t) as { akun_db: string }[]).map((r) => r.akun_db);
    if (pengguna.startsWith("bersama")) check(akun.join() === "svc_arsip", `terminal ${t} hanya dipakai svc_arsip`);
    else {
      const akunPengguna = (db.prepare(`SELECT akun FROM pegawai WHERE nama IN (${pengguna.split(", ").map(() => "?").join(",")})`).all(...pengguna.split(", ")) as { akun: string }[]).map((r) => r.akun);
      check(akun.every((a) => akunPengguna.includes(a)), `pengguna terminal ${t}`);
    }
  }

  const arah = (db.prepare("SELECT DISTINCT arah FROM akses_ruang WHERE pintu = ? ORDER BY arah").all(PINTU_ARSIP) as { arah: string }[]).map((r) => r.arah);
  check(arah.join() === "keluar,masuk", "pintu Ruang Arsip mencatat masuk & keluar");
}

// ─────────────────────────── utilitas ───────────────────────────

const HARI = ["Min", "Sen", "Sel", "Rab", "Kam", "Jum", "Sab"];
const BULAN = ["Januari", "Februari", "Maret", "April", "Mei", "Juni", "Juli", "Agustus", "September", "Oktober", "November", "Desember"];
const tanggalPanjang = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  return `${d.getUTCDate()} ${BULAN[d.getUTCMonth()]} ${d.getUTCFullYear()}`;
};
const tanggalPendek = (iso: string) => {
  const d = new Date(`${iso}T00:00:00Z`);
  return `${HARI[d.getUTCDay()]}, ${String(d.getUTCDate()).padStart(2, "0")}/${String(d.getUTCMonth() + 1).padStart(2, "0")}`;
};

const esc = (s: string) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const MONO = "'Courier New', Courier, monospace";
const SANS = "'Segoe UI', Arial, sans-serif";
const HAND = "'Segoe Print', 'Bradley Hand', 'Comic Sans MS', cursive";
const BAYANG = `<filter id="bayang" x="-10%" y="-10%" width="120%" height="120%">
      <feDropShadow dx="0" dy="10" stdDeviation="12" flood-color="#000" flood-opacity=".5"/>
    </filter>`;

// ─────────────────────────── 1 · layar HP Fikri ───────────────────────────

function layarFikri(rows: JadwalFikri[]): string {
  const top = 236;
  const rowH = 74;
  const items = rows
    .map((r, i) => {
      const y = top + i * rowH;
      return `<rect x="58" y="${y}" width="324" height="${rowH - 10}" rx="10" fill="#ffffff" stroke="#dfe3ea"/>
    <text x="74" y="${y + 24}" font-family="${SANS}" font-size="15" font-weight="700" fill="#1d2330">${esc(tanggalPendek(r.tanggal_rencana))}</text>
    <text x="74" y="${y + 46}" font-family="${MONO}" font-size="12.5" fill="#5d6472">${esc(r.rujukan === "rutin" ? "Inspeksi rutin" : `Aduan ${r.rujukan}`)}</text>
    <rect x="290" y="${y + 10}" width="80" height="20" rx="10" fill="#dcf5e6"/>
    <text x="330" y="${y + 24}" text-anchor="middle" font-family="${SANS}" font-size="11" font-weight="800" fill="#127a43">SELESAI</text>
    <text x="370" y="${y + 47}" text-anchor="end" font-family="${SANS}" font-size="12" font-weight="700" fill="#127a43">${esc(r.hasil ?? "")}</text>`;
    })
    .join("\n    ");
  const hpH = top + rows.length * rowH + 50;
  const H = hpH + 150;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 ${H}" role="img">
  <defs>${BAYANG}</defs>
  <rect width="560" height="${H}" rx="18" fill="#2b2f38"/>
  <g transform="rotate(-2 220 ${hpH / 2})" filter="url(#bayang)">
    <rect x="30" y="40" width="380" height="${hpH}" rx="36" fill="#111318"/>
    <rect x="44" y="56" width="352" height="${hpH - 32}" rx="26" fill="#eef1f5"/>
    <text x="64" y="84" font-family="${SANS}" font-size="13" font-weight="700" fill="#1d2330">07.55</text>
    <rect x="44" y="96" width="352" height="64" fill="#7a4b12"/>
    <text x="64" y="124" font-family="${SANS}" font-size="16" font-weight="800" fill="#ffffff">SiPantau DPB</text>
    <text x="64" y="146" font-family="${SANS}" font-size="12" fill="#f5dcb7">Jadwal Inspeksi Saya · ${esc(INSPEKTUR)}</text>
    <text x="64" y="194" font-family="${SANS}" font-size="13" fill="#5d6472">Filter: proyek ${esc(PROYEK)}</text>
    <text x="64" y="216" font-family="${SANS}" font-size="13" fill="#5d6472">Mulai Rabu 14 Oktober 2026</text>
    ${items}
  </g>
  <g transform="rotate(3 420 ${hpH - 40})" filter="url(#bayang)">
    <rect x="280" y="${hpH - 10}" width="250" height="140" fill="#f7e463"/>
    <text x="296" y="${hpH + 22}" font-family="${HAND}" font-size="15" fill="#26318a">Saya belum berangkat</text>
    <text x="296" y="${hpH + 46}" font-family="${HAND}" font-size="15" fill="#26318a">ke satu pun! Pagi ini</text>
    <text x="296" y="${hpH + 70}" font-family="${HAND}" font-size="15" fill="#26318a">pemancangan jalan lagi.</text>
    <text x="296" y="${hpH + 100}" font-family="${HAND}" font-size="15" fill="#26318a">— Fikri</text>
  </g>
</svg>
`;
}

// ─────────────────────────── 2 · surat Kepala Bidang ───────────────────────────

function suratKabid(): string {
  const s = SURAT;
  const p = (y: number, t: string, opts = "") => `<text x="64" y="${y}" font-family="${SANS}" font-size="15" fill="#1d2330" ${opts}>${esc(t)}</text>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 800" role="img">
  <defs>${BAYANG}</defs>
  <rect width="560" height="800" rx="18" fill="#2b2f38"/>
  <g transform="rotate(0.8 280 400)" filter="url(#bayang)">
    <rect x="34" y="34" width="492" height="728" fill="#fbfbf8"/>
    <text x="280" y="80" text-anchor="middle" font-family="${SANS}" font-size="13" letter-spacing="3" fill="#5d6472">PEMERINTAH KOTA WIRALAGA</text>
    <text x="280" y="106" text-anchor="middle" font-family="${SANS}" font-size="19" font-weight="800" fill="#1d2330">DINAS PENATAAN BANGUNAN</text>
    <text x="280" y="126" text-anchor="middle" font-family="${SANS}" font-size="12" fill="#5d6472">Bidang Pengawasan Bangunan</text>
    <line x1="64" y1="140" x2="496" y2="140" stroke="#1d2330" stroke-width="2"/>
    <line x1="64" y1="145" x2="496" y2="145" stroke="#1d2330" stroke-width="1"/>
    <text x="496" y="176" text-anchor="end" font-family="${SANS}" font-size="14" fill="#1d2330">Wiralaga, ${esc(tanggalPanjang(s.tanggal))}</text>
    ${p(206, "Kepada Yth. Kepala Unit Divisi Investigasi Data")}
    ${p(228, "Perihal: Status jadwal inspeksi Tirtamaya Residence", 'font-weight="700"')}

    ${p(270, "Dengan hormat,")}
    ${p(300, `Berdasarkan laporan ${s.pelapor}, berubahnya`)}
    ${p(322, "status jadwal inspeksi menjadi “selesai” disebabkan")}
    ${p(344, "kesalahan ketik operator data pada Senin sore,")}
    ${p(366, "12 Oktober 2026.")}
    <rect x="56" y="384" width="448" height="72" rx="4" fill="#fff6d6"/>
    <text x="68" y="410" font-family="${SANS}" font-size="15" font-weight="700" fill="#1d2330">Satu perintah UPDATE dijalankan tanpa WHERE,</text>
    <text x="68" y="432" font-family="${SANS}" font-size="15" font-weight="700" fill="#1d2330">sehingga SEMUA jadwal inspeksi yang belum</text>
    <text x="68" y="452" font-family="${SANS}" font-size="15" font-weight="700" fill="#1d2330">dilaksanakan ikut berubah menjadi selesai.</text>
    ${p(490, "Tidak ada unsur kesengajaan. Operator yang")}
    ${p(512, "bersangkutan sudah ditegur dan jadwal akan")}
    ${p(534, "dipulihkan secepatnya.")}
    ${p(570, "Demikian kami sampaikan.")}

    <text x="496" y="616" text-anchor="end" font-family="${SANS}" font-size="12.5" fill="#5d6472">${esc(s.jabatan)},</text>
    <path d="M306 662 c12 -30 24 -6 32 -18 s12 -18 26 -2 s14 4 30 -14" fill="none" stroke="#26418f" stroke-width="2.2" stroke-linecap="round"/>
    <text x="300" y="700" font-family="${SANS}" font-size="14" font-weight="700" fill="#1d2330">${esc(s.penulis)}</text>
    <line x1="300" y1="706" x2="470" y2="706" stroke="#1d2330" stroke-width="1"/>
  </g>
</svg>
`;
}

// ─────────────────────────── 3 · inventaris terminal ───────────────────────────

function inventarisTerminal(): string {
  const top = 150;
  const rowH = 40;
  const rows = TERMINAL.map(([t, ruang, pengguna], i) => {
    const y = top + i * rowH;
    const sorot = t === "DPB-ARSIP-02";
    return `${i % 2 === 0 ? `<rect x="56" y="${y}" width="688" height="${rowH}" fill="#f1ede2"/>` : ""}
    <text x="70" y="${y + 26}" font-family="${MONO}" font-size="16" font-weight="700" fill="#1d2330">${esc(t)}</text>
    <text x="240" y="${y + 26}" font-family="${SANS}" font-size="15" fill="#1d2330"${sorot ? ' font-weight="700"' : ""}>${esc(ruang)}</text>
    <text x="460" y="${y + 26}" font-family="${SANS}" font-size="14" fill="#3d4350">${esc(pengguna)}</text>`;
  }).join("\n    ");
  const end = top + TERMINAL.length * rowH;
  const H = end + 120;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 ${H}" role="img">
  <defs>${BAYANG}</defs>
  <rect width="800" height="${H}" rx="18" fill="#2b2f38"/>
  <g transform="rotate(-0.8 400 ${H / 2})" filter="url(#bayang)">
    <rect x="30" y="30" width="740" height="${H - 60}" fill="#fbf8ef"/>
    <text x="56" y="74" font-family="${SANS}" font-size="13" letter-spacing="2" fill="#5d6472">DINAS PENATAAN BANGUNAN · SUBBAGIAN UMUM</text>
    <text x="56" y="102" font-family="${SANS}" font-size="21" font-weight="800" fill="#1d2330">Inventaris Terminal Basis Data (per 1 Oktober 2026)</text>
    <text x="70" y="138" font-family="${SANS}" font-size="12" font-weight="700" letter-spacing="1.5" fill="#5d6472">TERMINAL</text>
    <text x="240" y="138" font-family="${SANS}" font-size="12" font-weight="700" letter-spacing="1.5" fill="#5d6472">RUANGAN</text>
    <text x="460" y="138" font-family="${SANS}" font-size="12" font-weight="700" letter-spacing="1.5" fill="#5d6472">PENGGUNA TETAP</text>
    <line x1="56" y1="${top}" x2="744" y2="${top}" stroke="#1d2330" stroke-width="1.5"/>
    ${rows}
    <line x1="56" y1="${end}" x2="744" y2="${end}" stroke="#1d2330" stroke-width="1.5"/>
    <text x="56" y="${end + 30}" font-family="${SANS}" font-size="13" fill="#3d4350">Terminal hanya bisa dipakai dari dalam gedung. Setiap perubahan data tercatat di</text>
    <text x="56" y="${end + 50}" font-family="${SANS}" font-size="13" fill="#3d4350">log perubahan: akun yang dipakai dan terminal asalnya.</text>
    <ellipse cx="300" cy="${top + 6 * rowH + 20}" rx="92" ry="22" fill="none" stroke="#c8372d" stroke-width="2.5" transform="rotate(-2 300 ${top + 6 * rowH + 20})"/>
  </g>
</svg>
`;
}

// ─────────────────────────── 4 · berita acara sandi svc_arsip ───────────────────────────

function beritaAcara(): string {
  const top = 380;
  const rowH = 58;
  const rows = PEMEGANG_SANDI.map(([nama, jabatan], i) => {
    const y = top + i * rowH;
    const paraf = `M${388 + (i % 2) * 8} ${y + 38} c10 -22 20 -4 28 -14 s10 -14 22 -2 s12 4 24 -10`;
    return `<text x="70" y="${y + 26}" font-family="${SANS}" font-size="15" font-weight="700" fill="#1d2330">${i + 1}. ${esc(nama)}</text>
    <text x="88" y="${y + 46}" font-family="${SANS}" font-size="12.5" fill="#5d6472">${esc(jabatan)}</text>
    <path d="${paraf}" fill="none" stroke="#26418f" stroke-width="2" stroke-linecap="round"/>
    <line x1="64" y1="${y + rowH}" x2="496" y2="${y + rowH}" stroke="#d6d2c6" stroke-width="1"/>`;
  }).join("\n    ");
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 560 800" role="img">
  <defs>${BAYANG}</defs>
  <rect width="560" height="800" rx="18" fill="#2b2f38"/>
  <g transform="rotate(-1.2 280 400)" filter="url(#bayang)">
    <rect x="34" y="34" width="492" height="728" fill="#fbfbf8"/>
    <rect x="34" y="34" width="492" height="10" fill="#7a4b12"/>
    <text x="280" y="84" text-anchor="middle" font-family="${SANS}" font-size="13" letter-spacing="3" fill="#5d6472">DINAS PENATAAN BANGUNAN</text>
    <text x="280" y="116" text-anchor="middle" font-family="${SANS}" font-size="19" font-weight="800" fill="#1d2330">BERITA ACARA SERAH TERIMA</text>
    <text x="280" y="140" text-anchor="middle" font-family="${SANS}" font-size="19" font-weight="800" fill="#1d2330">KATA SANDI AKUN LAYANAN</text>
    <line x1="64" y1="158" x2="496" y2="158" stroke="#1d2330" stroke-width="2"/>
    <text x="64" y="196" font-family="${SANS}" font-size="14" fill="#5d6472">Akun basis data</text>
    <text x="220" y="196" font-family="${MONO}" font-size="18" font-weight="700" fill="#1d2330">svc_arsip</text>
    <text x="64" y="226" font-family="${SANS}" font-size="14" fill="#5d6472">Kegunaan</text>
    <text x="220" y="226" font-family="${SANS}" font-size="14" fill="#1d2330">Mencatat lokasi rak berkas inspeksi</text>
    <text x="64" y="256" font-family="${SANS}" font-size="14" fill="#5d6472">Tanggal</text>
    <text x="220" y="256" font-family="${SANS}" font-size="14" fill="#1d2330">Senin, 6 Juli 2026</text>
    <text x="64" y="298" font-family="${SANS}" font-size="14" fill="#1d2330">Kata sandi akun di atas diserahkan kepada dan</text>
    <text x="64" y="320" font-family="${SANS}" font-size="14" fill="#1d2330">hanya boleh diketahui oleh:</text>
    <text x="400" y="366" font-family="${SANS}" font-size="12" font-weight="700" letter-spacing="1.5" fill="#5d6472">PARAF</text>
    <line x1="64" y1="${top}" x2="496" y2="${top}" stroke="#1d2330" stroke-width="1.2"/>
    ${rows}
    <text x="64" y="${top + 4 * rowH + 40}" font-family="${SANS}" font-size="13" fill="#5d6472">Akun ini tidak terhubung ke satu orang. Penggunaan di luar</text>
    <text x="64" y="${top + 4 * rowH + 60}" font-family="${SANS}" font-size="13" fill="#5d6472">keperluan arsip dilarang.</text>
    <g transform="rotate(-10 420 700)" opacity=".7">
      <rect x="350" y="676" width="150" height="42" rx="6" fill="none" stroke="#b3261e" stroke-width="3"/>
      <text x="425" y="704" text-anchor="middle" font-family="${SANS}" font-size="18" font-weight="900" letter-spacing="3" fill="#b3261e">RAHASIA</text>
    </g>
  </g>
</svg>
`;
}

// ─────────────────────────── 5 · pintu Ruang Arsip Lt. 2 ───────────────────────────

function pintuArsip(): string {
  const pembaca = (x: number, label: string, warna: string) => `<g filter="url(#bayang)">
    <rect x="${x}" y="196" width="92" height="128" rx="10" fill="#1d2330"/>
    <rect x="${x + 10}" y="208" width="72" height="34" rx="4" fill="#0f2b28"/>
    <text x="${x + 46}" y="230" text-anchor="middle" font-family="${MONO}" font-size="11" font-weight="700" fill="${warna}">${label}</text>
    <circle cx="${x + 46}" cy="280" r="20" fill="none" stroke="${warna}" stroke-width="2.5"/>
    <path d="M${x + 37} 280 a9 9 0 0 1 18 0 M${x + 41} 280 a5 5 0 0 1 10 0" fill="none" stroke="${warna}" stroke-width="2"/>
  </g>`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 800 520" role="img">
  <defs>
    <filter id="bayang" x="-20%" y="-20%" width="140%" height="140%">
      <feDropShadow dx="0" dy="6" stdDeviation="6" flood-color="#000" flood-opacity=".45"/>
    </filter>
    <linearGradient id="dinding" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#3b4254"/>
      <stop offset="1" stop-color="#2a2f3c"/>
    </linearGradient>
  </defs>
  <rect width="800" height="520" rx="18" fill="url(#dinding)"/>

  <!-- kiri: pintu dari lorong -->
  <text x="40" y="52" font-family="${SANS}" font-size="15" font-weight="700" letter-spacing="2" fill="#a9b2c6">DARI LORONG</text>
  <rect x="40" y="76" width="340" height="410" rx="6" fill="#4a5266"/>
  <rect x="54" y="90" width="200" height="396" rx="4" fill="#6a5440"/>
  <rect x="64" y="104" width="180" height="52" rx="4" fill="#7a4b12"/>
  <text x="154" y="130" text-anchor="middle" font-family="${SANS}" font-size="18" font-weight="900" letter-spacing="1.5" fill="#ffffff">RUANG ARSIP</text>
  <text x="154" y="148" text-anchor="middle" font-family="${SANS}" font-size="11" fill="#f5dcb7">LANTAI 2 · KHUSUS PEGAWAI</text>
  <rect x="226" y="290" width="10" height="56" rx="5" fill="#c8ccd6"/>
  ${pembaca(272, "TAP MASUK", "#3cc8b4")}
  <rect x="262" y="350" width="110" height="112" rx="4" fill="#fbfbf8"/>
  <text x="317" y="374" text-anchor="middle" font-family="${SANS}" font-size="11.5" font-weight="700" fill="#1d2330">Pintu terkunci</text>
  <text x="317" y="390" text-anchor="middle" font-family="${SANS}" font-size="11.5" font-weight="700" fill="#1d2330">otomatis.</text>
  <text x="317" y="410" text-anchor="middle" font-family="${SANS}" font-size="11" fill="#1d2330">Masuk DAN keluar</text>
  <text x="317" y="425" text-anchor="middle" font-family="${SANS}" font-size="11" fill="#1d2330">wajib tap kartu.</text>
  <text x="317" y="448" text-anchor="middle" font-family="${SANS}" font-size="10" fill="#5d6472">Subbag Umum</text>

  <!-- kanan: dari dalam ruangan -->
  <text x="420" y="52" font-family="${SANS}" font-size="15" font-weight="700" letter-spacing="2" fill="#a9b2c6">DARI DALAM</text>
  <rect x="420" y="76" width="340" height="410" rx="6" fill="#535c70"/>
  ${pembaca(440, "TAP KELUAR", "#f5b84a")}
  <rect x="430" y="340" width="120" height="60" rx="4" fill="#fbfbf8"/>
  <text x="490" y="364" text-anchor="middle" font-family="${SANS}" font-size="11" font-weight="700" fill="#1d2330">Tercatat: nama,</text>
  <text x="490" y="380" text-anchor="middle" font-family="${SANS}" font-size="11" font-weight="700" fill="#1d2330">pintu, arah, jam</text>
  <!-- meja terminal -->
  <rect x="566" y="330" width="184" height="16" rx="3" fill="#8a5a36"/>
  <rect x="580" y="346" width="10" height="130" fill="#6b4227"/>
  <rect x="726" y="346" width="10" height="130" fill="#6b4227"/>
  <rect x="596" y="214" width="132" height="92" rx="6" fill="#111318"/>
  <rect x="604" y="222" width="116" height="74" rx="3" fill="#1f3550"/>
  <text x="662" y="252" text-anchor="middle" font-family="${MONO}" font-size="10" fill="#9fc3ea">login:</text>
  <text x="662" y="270" text-anchor="middle" font-family="${MONO}" font-size="10" fill="#9fc3ea">_</text>
  <rect x="652" y="306" width="20" height="24" fill="#111318"/>
  <rect x="618" y="312" width="92" height="22" rx="3" fill="#fbfbf8"/>
  <text x="664" y="327" text-anchor="middle" font-family="${MONO}" font-size="11" font-weight="700" fill="#1d2330">DPB-ARSIP-02</text>
  <text x="566" y="420" font-family="${SANS}" font-size="12" fill="#dbe1ee">Satu-satunya terminal</text>
  <text x="566" y="438" font-family="${SANS}" font-size="12" fill="#dbe1ee">di Ruang Arsip Lt. 2.</text>
</svg>
`;
}

// ─────────────────────────── main ───────────────────────────

const db = openSeedDb();
verifyAgainstSeed(db);
const fikri = jadwalFikri(db);
db.close();
mkdirSync(OUT_DIR, { recursive: true });
const files: [string, string][] = [
  ["layar-jadwal-fikri.svg", layarFikri(fikri)],
  ["surat-kepala-bidang.svg", suratKabid()],
  ["inventaris-terminal.svg", inventarisTerminal()],
  ["berita-acara-svc-arsip.svg", beritaAcara()],
  ["pintu-ruang-arsip.svg", pintuArsip()],
];
for (const [name, svg] of files) writeFileSync(path.join(OUT_DIR, name), svg);
console.log(`bukti s2ch04 — ${files.length} gambar ditulis ke ${path.relative(process.cwd(), OUT_DIR)}`);
