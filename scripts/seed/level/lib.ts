/**
 * Pembangun bab jalur level (docs/05-level.md). Tiap bab ditulis ringkas
 * sebagai `ChapterDef` di mudah.ts / sedang.ts / sulit.ts; berkas ini
 * mengubahnya menjadi folder content/chapters/s7..s9-NN-slug yang formatnya
 * sama dengan Season 1 (daftar misi teks, tanpa foto bukti).
 *
 * Di `solution`, bagian yang diapit «…» menjadi ____ pada Petunjuk 3.
 *
 * Yang diperiksa sebelum menulis (gagal = berhenti):
 * - tiap langkah menghasilkan tepat `rows` baris,
 * - tiap jawaban jebakan memberi hasil yang berbeda dari solusi,
 * - tiap `pass` memberi nilai kunci yang sama dengan solusi,
 * - langkah terakhir memuat nama pelaku.
 */
import { mkdirSync, rmSync, writeFileSync } from "node:fs";
import path from "node:path";
import { DatabaseSync } from "node:sqlite";
import { stringify } from "yaml";

export type Sql = string | number | null;
type Col = [name: string, type: "TEXT" | "INTEGER" | "REAL", description: string, key?: "PK" | `FK ${string}`];
export interface TableDef {
  name: string;
  label: string;
  icon: string;
  description: string;
  cols: Col[];
  rows: Sql[][];
}
export interface StepDef {
  id: string;
  title: string;
  story: string;
  objective: string;
  concepts: string[];
  tables: string[];
  starter?: string;
  solution: string;
  /** Kolom kunci: cukup kolom ini yang cocok. Tanpa `key`, seluruh hasil dibandingkan. */
  key?: string;
  /** Urutan baris ikut dinilai. */
  ordered?: boolean;
  rows: number;
  mistakes: [sql: string, message: string][];
  pass?: string[];
  h1: string;
  h2: string;
  explain: string[];
  done: string;
  note: string;
}
export interface ChapterDef {
  /** Nomor bab bila tidak mengikuti urutan array (mis. Bab 17 saat Bab 13-16 ditulis di berkas lain). */
  order?: number;
  slug: string;
  title: string;
  tagline: string;
  synopsis: string;
  minutes: number;
  date: string;
  district: string;
  briefing: string;
  tables: TableDef[];
  steps: StepDef[];
  culprit: string;
  culpritLabel?: string;
  wrong: [name: string, note: string][];
  defaultWrong: string;
  subtitle: string;
  epilogue: string;
}
export interface LevelDef {
  season: 7 | 8 | 9;
  difficulty: "pemula" | "menengah" | "mahir";
  chief: string;
  chiefRole: string;
  helper: string;
  helperRole: string;
  chapters: ChapterDef[];
}

// ─────────────────────────── PRNG & warga ───────────────────────────

export interface Orang {
  nik: string;
  nama: string;
  kel: string;
}
export const KELURAHAN = ["Rawa Teratai", "Tirtamaya", "Banyu Asri", "Sendang Mulyo", "Kali Jernih", "Niagaraya", "Candrawati", "Gerbang Timur", "Pelabuhan Lama"];
const JALAN = ["Jl. Kenanga", "Jl. Melati", "Jl. Tirta Kencana", "Jl. Sendang", "Jl. Mawar", "Jl. Pahlawan", "Jl. Cempaka", "Jl. Anggrek", "Jl. Nangka", "Jl. Delima", "Jl. Seroja"];
const DEPAN_L = ["Adi", "Agung", "Andi", "Arif", "Bambang", "Dedi", "Dimas", "Eko", "Hadi", "Imam", "Joko", "Kevin", "Lukman", "Made", "Oki", "Putu", "Rizky", "Sigit", "Slamet", "Wahyu", "Yoga", "Zainal", "Iwan", "Stefanus", "Marthen", "Rahmat", "Anton", "Irfan"];
const DEPAN_P = ["Ani", "Ayu", "Citra", "Dian", "Eka", "Fitri", "Gita", "Indah", "Intan", "Kartika", "Lia", "Maya", "Mega", "Novi", "Putri", "Rina", "Tika", "Umi", "Vina", "Yuni", "Desi", "Nanik", "Yohana", "Maria", "Lusi", "Hesti"];
const BELAKANG = ["Santoso", "Wijaya", "Saputra", "Hidayat", "Pratama", "Kusuma", "Setiawan", "Nugraha", "Siregar", "Nasution", "Harahap", "Simanjuntak", "Gunawan", "Halim", "Rahman", "Hakim", "Utomo", "Susanto", "Hartono", "Purnomo", "Manurung", "Sinaga", "Mahendra", "Permana", "Situmorang", "Pangestu", "Hasibuan"];
const KERJA = ["Karyawan swasta", "Wiraswasta", "Guru", "Pedagang", "Ibu rumah tangga", "Pensiunan", "Buruh", "Mahasiswa", "Sopir", "Perawat", "Petani", "Nelayan", "Penjahit"];

export const pad = (n: number, w = 2) => String(n).padStart(w, "0");
/** Menit sejak 00:00 menjadi 'HH:MM'. */
export const hm = (min: number) => `${pad(Math.floor(min / 60))}:${pad(min % 60)}`;
/** Tanggal ISO digeser `n` hari. */
export const hari = (iso: string, n: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + n * 86400000).toISOString().slice(0, 10);
/** 'YYYY-MM-DD HH:MM' dari tanggal + menit (boleh negatif atau lewat 24 jam). */
export const dt = (iso: string, min: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + min * 60000).toISOString().slice(0, 16).replace("T", " ");
/** Rapatkan jam apa pun ke jam buka loket (08:00-20:00) tanpa mengubah tanggal maupun urutannya. */
export const jamLoket = (waktu: string) => {
  const menit = Number(waktu.slice(11, 13)) * 60 + Number(waktu.slice(14, 16));
  return dt(waktu.slice(0, 10), 480 + Math.floor(menit / 2));
};
/** 'YYYY-MM-DD HH:MM:SS' dari tanggal + detik. */
export const dts = (iso: string, sec: number) => new Date(Date.parse(`${iso}T00:00:00Z`) + sec * 1000).toISOString().slice(0, 19).replace("T", " ");

/**
 * Dunia satu bab. `umurCocok` menyesuaikan pekerjaan warga acak dengan umurnya
 * (tidak ada pensiunan umur 23). Bab 1-12 tidak memakainya supaya data yang
 * sudah terbit tidak berubah.
 */
export function world(seed: number, umurCocok = false) {
  let a = seed >>> 0;
  const rand = () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
  const int = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1));
  const pick = <T>(arr: readonly T[]): T => arr[int(0, arr.length - 1)] as T;
  const shuffle = <T>(arr: readonly T[]): T[] => {
    const out = [...arr];
    for (let i = out.length - 1; i > 0; i--) {
      const j = int(0, i);
      [out[i], out[j]] = [out[j] as T, out[i] as T];
    }
    return out;
  };
  const rows: Sql[][] = [];
  const names = new Set<string>();
  const orang = (nama: string, jk: "L" | "P", lahir: string, pekerjaan: string, kel = pick(KELURAHAN)): Orang => {
    if (names.has(nama)) throw new Error(`Nama ganda: ${nama}`);
    names.add(nama);
    const [y, m, d] = lahir.split("-").map(Number) as [number, number, number];
    const nik = `9971${pad(KELURAHAN.indexOf(kel) + 1)}${pad(jk === "P" ? d + 40 : d)}${pad(m)}${pad(y % 100)}${pad(rows.length + 1, 4)}`;
    rows.push([nik, nama, jk, lahir, pekerjaan, `${pick(JALAN)} No. ${int(1, 90)}`, kel]);
    return { nik, nama, kel };
  };
  const warga = (n: number, pekerjaan?: string, kel?: string): Orang[] => {
    const out: Orang[] = [];
    while (out.length < n) {
      const jk = rand() < 0.5 ? "L" : "P";
      const nama = `${pick(jk === "L" ? DEPAN_L : DEPAN_P)} ${pick(BELAKANG)}`;
      if (names.has(nama)) continue;
      const lahir = `${int(1958, 2006)}-${pad(int(1, 12))}-${pad(int(1, 28))}`;
      let kerja = pekerjaan ?? pick(KERJA);
      if (umurCocok && ((kerja === "Pensiunan" && lahir > "1971") || (kerja === "Mahasiswa" && lahir < "1998"))) kerja = "Karyawan swasta";
      out.push(orang(nama, jk, lahir, kerja, kel));
    }
    return out;
  };
  /** Tabel penduduk berisi semua orang yang sudah dibuat (panggil terakhir). */
  const penduduk = (): TableDef => ({
    name: "penduduk",
    label: "Data Penduduk",
    icon: "orang",
    description: "Data kependudukan Kota Wiralaga (fiktif).",
    cols: [
      ["nik", "TEXT", "Nomor Induk Kependudukan (fiktif)", "PK"],
      ["nama", "TEXT", "Nama lengkap"],
      ["jenis_kelamin", "TEXT", "'L' atau 'P'"],
      ["tanggal_lahir", "TEXT", "YYYY-MM-DD"],
      ["pekerjaan", "TEXT", "Pekerjaan"],
      ["alamat", "TEXT", "Alamat"],
      ["kelurahan", "TEXT", "Kelurahan di Wiralaga"],
    ],
    rows: [...rows].sort((x, y) => String(x[0]).localeCompare(String(y[0]))),
  });
  return { rand, int, pick, shuffle, orang, warga, penduduk };
}

export const table = (name: string, label: string, icon: string, description: string, cols: Col[], rows: Sql[][]): TableDef => ({ name, label, icon, description, cols, rows });
/** Beri nomor urut di kolom pertama setelah diurutkan menurut kolom `by` (default: kolom pertama data). */
export const numbered = (rows: Sql[][], by = 0, start = 1): Sql[][] =>
  [...rows].sort((x, y) => String(x[by]).localeCompare(String(y[by]))).map((r, i) => [i + start, ...r]);

// ─────────────────────────── tulis bab ───────────────────────────

const ROOT = path.resolve(import.meta.dirname, "..", "..", "..", "content", "chapters");
const HEADER = "Dihasilkan oleh scripts/seed/level (npm run content:seed:level). Jangan diedit manual.";
const lit = (v: Sql) => (v === null ? "NULL" : typeof v === "number" ? String(v) : `'${v.replace(/'/g, "''")}'`);
const clean = (sql: string) => sql.replace(/[«»]/g, "").trim();
const dedent = (s: string) => {
  const lines = s.replace(/^\n+|\s+$/g, "").split("\n");
  const indent = Math.min(...lines.filter((l) => l.trim()).map((l) => l.length - l.trimStart().length));
  return lines.map((l) => l.slice(indent)).join("\n");
};

function schemaSql(tables: TableDef[]): string {
  return tables
    .map((t) => {
      const cols = t.cols.map(([n, type, , key]) => {
        const ref = key?.startsWith("FK ") ? key.slice(3).split(".") : undefined;
        return `  ${n} ${type}${key === "PK" ? " PRIMARY KEY" : ""}${ref ? ` REFERENCES ${ref[0]}(${ref[1]})` : ""}`;
      });
      return `CREATE TABLE ${t.name} (\n${cols.join(",\n")}\n);`;
    })
    .join("\n\n");
}
function seedSql(t: TableDef): string {
  const out = [`-- ${HEADER}`];
  for (let i = 0; i < t.rows.length; i += 400) {
    out.push(`INSERT INTO ${t.name} (${t.cols.map((c) => c[0]).join(", ")}) VALUES`);
    out.push(t.rows.slice(i, i + 400).map((r) => `  (${r.map(lit).join(", ")})`).join(",\n") + ";");
  }
  return out.join("\n") + "\n";
}

export function writeLevel(level: LevelDef, verbose: boolean): void {
  const seen = new Set<number>();
  level.chapters.forEach((c, i) => {
    const order = c.order ?? i + 1;
    if (seen.has(order)) throw new Error(`[${c.slug}] nomor bab ${order} dipakai dua kali di level yang sama`);
    seen.add(order);
    writeChapter(level, c, order, verbose);
  });
}

function writeChapter(level: LevelDef, c: ChapterDef, order: number, verbose: boolean): void {
  const tag = `s${level.season}-${pad(order)}`;
  const die = (m: string): never => {
    throw new Error(`[${tag} ${c.slug}] ${m}`);
  };
  const db = new DatabaseSync(":memory:");
  db.exec(schemaSql(c.tables));
  for (const t of c.tables) {
    for (const r of t.rows) if (r.length !== t.cols.length) die(`${t.name}: ${r.length} nilai untuk ${t.cols.length} kolom: ${r.join("|")}`);
    db.exec(seedSql(t));
  }
  const run = (sql: string) => {
    try {
      return db.prepare(sql).all() as Record<string, Sql>[];
    } catch (e) {
      return die(`SQL error: ${(e as Error).message}\n${sql}`);
    }
  };
  if (verbose) console.log(`\n=== ${tag} ${c.title}`);
  const tests: Record<string, unknown> = {};
  const steps = c.steps.map((s, i) => {
    const solution = clean(dedent(s.solution));
    const rows = run(solution);
    if (verbose) {
      console.log(`-- ${s.id}: ${rows.length} baris`);
      for (const r of rows.slice(0, 7)) console.log("   " + Object.values(r).join(" | "));
    }
    if (rows.length !== s.rows) die(`${s.id}: ${rows.length} baris, seharusnya ${s.rows}`);
    const canon = (rs: Record<string, Sql>[]) => {
      if (s.key && !(s.key in (rs[0] ?? {}))) return `tanpa kolom ${s.key}`;
      const list = s.key ? [...new Set(rs.map((r) => String(r[s.key as string])))] : rs.map((r) => Object.values(r).map(String).sort().join("|"));
      return (s.ordered ? list : list.sort()).join("\n");
    };
    const right = canon(rows);
    for (const [sql] of s.mistakes) if (canon(run(sql)) === right) die(`${s.id}: jebakan ternyata benar: ${sql}`);
    for (const sql of s.pass ?? []) if (canon(run(sql)) !== right) die(`${s.id}: 'pass' tidak cocok: ${sql}`);
    if (i === c.steps.length - 1 && !rows.some((r) => Object.values(r).includes(c.culprit))) die(`langkah terakhir tidak memuat ${c.culprit}`);
    if (!s.solution.includes("«")) die(`${s.id}: solusi tanpa bagian kosong «…»`);
    tests[s.id] = {
      pass: [solution, ...(s.pass ?? [])],
      fail: s.mistakes.map(([sql]) => sql),
      expectMistake: s.mistakes.map(([sql], mistake) => ({ sql, mistake })),
    };
    return {
      id: s.id,
      title: s.title,
      story: { file: `story/langkah-${i + 1}.md` },
      objective: s.objective,
      concepts: s.concepts,
      relatedTables: s.tables,
      ...(s.starter ? { starterSql: s.starter } : {}),
      validator: s.key
        ? { type: "keyColumn", column: s.key, compare: "set", solution }
        : { type: "resultEquals", solution, options: { rowOrder: s.ordered ? "exact" : "any", columnOrder: "any", columnNames: "ignore" } },
      feedback: { rowCount: "relative", ...(s.key ? {} : { columnCount: true }), mistakes: s.mistakes.map(([sql, message]) => ({ sql, message })) },
      hints: [
        { level: 1, kind: "direction", body: s.h1 },
        { level: 2, kind: "tables", body: s.h2 },
        { level: 3, kind: "skeleton", body: "Lengkapi bagian yang kosong:", insertSql: dedent(s.solution).replace(/«[^»]*»/g, "____") },
        { level: 4, kind: "solution", body: s.explain.map((e) => `- ${e}`).join("\n"), insertSql: solution },
      ],
      onComplete: s.done,
      suggestNote: { title: s.note, tags: [i === c.steps.length - 1 ? "tersangka" : "bukti"] },
    };
  });

  const seeds = c.tables.map((t, i) => `seed/${pad(i + 1)}_${t.name}.sql`);
  const identity = [{ table: "penduduk", key: "nik", name: "nama" }];
  const doc = {
    formatVersion: 1,
    id: `s${level.season}-ch${pad(order)}-${c.slug}`,
    slug: c.slug,
    season: level.season,
    order,
    version: "1.0.0",
    locale: "id-ID",
    title: c.title,
    tagline: c.tagline,
    synopsis: c.synopsis,
    difficulty: level.difficulty,
    estimatedMinutes: c.minutes,
    concepts: [...new Set(c.steps.flatMap((s) => s.concepts))],
    engine: "sqlite",
    violence: "none",
    setting: { city: "Wiralaga", district: c.district, date: c.date, timezone: "WIB" },
    characters: [
      { id: "kepala", name: level.chief, role: level.chiefRole },
      { id: "analis", name: level.helper, role: level.helperRole },
    ],
    database: {
      schema: "schema.sql",
      seed: seeds,
      tables: c.tables.map((t) => ({
        name: t.name,
        label: t.label,
        icon: t.icon,
        description: t.description,
        columns: t.cols.map(([name, type, description, key]) => ({
          name,
          type,
          ...(key ? { key: key.slice(0, 2) } : {}),
          ...(key?.startsWith("FK ") ? { references: key.slice(3) } : {}),
          description,
        })),
      })),
    },
    briefing: { file: "story/briefing.md" },
    steps,
    report: {
      suspects: [{ id: "tersangka", label: c.culpritLabel ?? "Nama Tersangka", answers: [c.culprit] }],
      identity,
      lookup: { table: "penduduk", column: "nama" },
      wrongSuspectNotes: c.wrong.map(([name, note]) => ({ name, note })),
      defaultWrongNote: c.defaultWrong,
      arrest: { scene: `penangkapan-${c.slug}`, subtitle: c.subtitle, epilogue: { file: "story/epilog.md" } },
    },
  };

  const dir = path.join(ROOT, `${tag}-${c.slug}`);
  rmSync(path.join(dir, "seed"), { recursive: true, force: true });
  rmSync(path.join(dir, "story"), { recursive: true, force: true });
  for (const d of ["seed", "story"]) mkdirSync(path.join(dir, d), { recursive: true });
  const put = (f: string, s: string) => writeFileSync(path.join(dir, f), s.trimEnd() + "\n");
  put("chapter.yaml", `# ${HEADER}\n` + stringify(doc, { lineWidth: 110 }));
  put("schema.sql", `-- ${HEADER}\n${schemaSql(c.tables)}`);
  c.tables.forEach((t, i) => put(seeds[i] as string, seedSql(t)));
  put("story/briefing.md", dedent(c.briefing));
  c.steps.forEach((s, i) => put(`story/langkah-${i + 1}.md`, dedent(s.story)));
  put("story/epilog.md", dedent(c.epilogue));
  put(
    "tests.yaml",
    `# ${HEADER}\n` +
      stringify(
        { steps: tests, report: { pass: [c.culprit, `  ${c.culprit.toUpperCase()} `], fail: [...c.wrong.map(([n]) => n), c.culprit.split(" ")[0]] } },
        { lineWidth: 0 }
      )
  );
}
