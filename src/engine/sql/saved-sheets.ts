/**
 * "Sheet buatanmu": hasil query yang disimpan pemain lalu bisa dipakai lagi
 * seperti sheet biasa (`SELECT * FROM tersangka_awal`).
 *
 * Database kasus tetap HANYA-BACA (lihat sqlite.worker.ts). Sheet buatan
 * tidak pernah ditulis ke DB: yang disimpan adalah query-nya, dan sebelum
 * dijalankan query pemain diperluas dengan CTE
 * (`WITH tersangka_awal AS (...) SELECT ...`). Jadi sheet buatan berperilaku
 * seperti VIEW yang dihitung ulang setiap kali dipakai.
 *
 * Isi `sql` sheet selalu berdiri sendiri: saat disimpan, sheet lain yang
 * dipakainya sudah ikut diperluas. Karena itu urutan dan ketergantungan
 * antar-sheet tidak perlu dilacak, dan menghapus satu sheet tidak merusak
 * sheet lain yang dibuat darinya.
 */
import type { ChapterId, StepId } from "../content/types";
import type { ResultColumn } from "./types";
import { maskCommentsAndStrings } from "./tokenizer";

export interface SavedSheet {
  id: string;
  chapterId: ChapterId;
  /** Nama sheet: huruf kecil, angka, garis bawah (`tersangka_awal`). */
  name: string;
  /** Query yang berdiri sendiri (sheet lain yang dipakai sudah diperluas), tanpa `;`. */
  sql: string;
  /** Query persis seperti ditulis pemain, untuk ditampilkan. */
  sourceSql: string;
  columns: ResultColumn[];
  /** Jumlah baris saat disimpan (informasi saja; isi selalu dihitung ulang). */
  rowCount: number;
  /** Step tempat sheet ini dibuat. */
  stepId: StepId;
  createdAt: number;
}

export const MAX_SAVED_SHEETS = 12;
export const MAX_SHEET_NAME_LENGTH = 40;
/**
 * Batas panjang query SETELAH diperluas dengan sheet buatan. Query yang
 * diketik pemain sendiri tetap dibatasi `DEFAULT_QUERY_LIMITS.maxSqlLength`
 * (dicek di main thread sebelum perluasan); batas ini hanya menampung isi
 * sheet yang ikut disisipkan.
 */
export const MAX_EXPANDED_SQL_LENGTH = 20_000;

const NAME_PATTERN = /^[a-z_][a-z0-9_]*$/;

/**
 * Kata kunci SQLite yang tidak boleh jadi nama sheet tanpa kutip. Daftar
 * lengkap dari https://sqlite.org/lang_keywords.html, huruf kecil.
 */
const SQL_KEYWORDS: ReadonlySet<string> = new Set(
  (
    "abort action add after all alter always analyze and as asc attach autoincrement before begin between by " +
    "cascade case cast check collate column commit conflict constraint create cross current current_date " +
    "current_time current_timestamp database default deferrable deferred delete desc detach distinct do drop " +
    "each else end escape except exclude exclusive exists explain fail filter first following for foreign from " +
    "full generated glob group groups having if ignore immediate in index indexed initially inner insert instead " +
    "intersect into is isnull join key last left like limit match materialized natural no not nothing notnull " +
    "null nulls of offset on or order others outer over partition plan pragma preceding primary query raise " +
    "range recursive references regexp reindex release rename replace restrict returning right rollback row " +
    "rows savepoint select set table temp temporary then ties to transaction trigger unbounded union unique " +
    "update using vacuum values view virtual when where window with without"
  ).split(" ")
);

export type SheetNameCheck = { ok: true; name: string } | { ok: false; message: string };

/** Ubah ketikan bebas menjadi kandidat nama: huruf kecil, spasi/strip jadi `_`. */
export function normalizeSheetName(input: string): string {
  return input.trim().toLowerCase().replace(/[\s-]+/g, "_");
}

export function checkSheetName(
  input: string,
  ctx: { tableNames: readonly string[]; existingNames: readonly string[] }
): SheetNameCheck {
  const name = normalizeSheetName(input);
  if (name === "") return { ok: false, message: "Beri nama sheet-nya dulu." };
  if (name.length > MAX_SHEET_NAME_LENGTH) {
    return { ok: false, message: `Nama terlalu panjang (maksimal ${MAX_SHEET_NAME_LENGTH} karakter).` };
  }
  if (!NAME_PATTERN.test(name)) {
    return {
      ok: false,
      message: "Pakai huruf, angka, dan garis bawah saja, dan jangan diawali angka. Contoh: tersangka_awal.",
    };
  }
  if (name.startsWith("sqlite_")) return { ok: false, message: "Nama yang diawali sqlite_ dipakai sistem." };
  if (SQL_KEYWORDS.has(name)) {
    return { ok: false, message: `"${name}" adalah kata kunci SQL. Pilih nama lain, misalnya ${name}_saya.` };
  }
  if (ctx.tableNames.some((t) => t.toLowerCase() === name)) {
    return { ok: false, message: `Sudah ada sheet asli bernama "${name}" di berkas kasus. Pilih nama lain.` };
  }
  if (ctx.existingNames.some((n) => n.toLowerCase() === name)) {
    return { ok: false, message: `Kamu sudah punya sheet bernama "${name}". Hapus dulu atau pilih nama lain.` };
  }
  return { ok: true, name };
}

/** Nama kolom yang muncul lebih dari sekali (mis. `p.nama` dan `k.nama`). */
export function duplicateColumnNames(columns: readonly ResultColumn[]): string[] {
  const seen = new Map<string, number>();
  for (const c of columns) {
    const key = c.name.toLowerCase();
    seen.set(key, (seen.get(key) ?? 0) + 1);
  }
  return [...seen.entries()].filter(([, n]) => n > 1).map(([name]) => name);
}

/** Nama kolom yang tidak bisa ditulis tanpa kutip, mis. `COUNT(*)` atau `total transfer`. */
export function awkwardColumnNames(columns: readonly ResultColumn[]): string[] {
  return columns.map((c) => c.name).filter((n) => !/^[A-Za-z_][A-Za-z0-9_]*$/.test(n));
}

/** Nama CTE yang didefinisikan query itu sendiri: `nama AS (` atau `nama(kol, ...) AS (`. */
function definedCteNames(masked: string): Set<string> {
  const names = new Set<string>();
  const re = /\b([a-z_][a-z0-9_]*)\s*(?:\([^()]*\))?\s+as\s*(?:(?:not\s+)?materialized\s+)?\(/gi;
  for (const m of masked.matchAll(re)) names.add((m[1] ?? "").toLowerCase());
  return names;
}

/**
 * Sheet buatan yang dirujuk query. Kemunculan di dalam string/komentar
 * diabaikan, begitu juga sheet yang namanya ditimpa CTE milik query itu
 * sendiri (CTE pemain menang, sama seperti aturan cakupan SQL).
 */
export function referencedSheets(sql: string, sheets: readonly SavedSheet[]): SavedSheet[] {
  if (sheets.length === 0) return [];
  const masked = maskCommentsAndStrings(sql);
  const words = new Set((masked.match(/[A-Za-z_][A-Za-z0-9_]*/g) ?? []).map((w) => w.toLowerCase()));
  const own = definedCteNames(masked);
  return sheets.filter((s) => words.has(s.name) && !own.has(s.name));
}

export interface ExpandedQuery {
  /** SQL yang dikirim ke mesin. Sama dengan input bila tidak ada sheet buatan yang dipakai. */
  sql: string;
  used: SavedSheet[];
  /**
   * Teks untuk deteksi konsep (`queryUses`): query pemain ditambah isi sheet
   * yang dipakai, TANPA pembungkus `WITH ... AS (` buatan sistem, supaya
   * pembungkus itu tidak terhitung sebagai CTE/subquery yang ditulis pemain.
   */
  analysisSql: string;
}

function stripTrailingSemicolons(sql: string): string {
  let out = sql.trim();
  while (out.endsWith(";")) out = out.slice(0, -1).trimEnd();
  return out;
}

/** Perluas query pemain dengan CTE untuk setiap sheet buatan yang dirujuknya. */
export function expandSavedSheets(sql: string, sheets: readonly SavedSheet[]): ExpandedQuery {
  const used = referencedSheets(sql, sheets);
  if (used.length === 0) return { sql, used, analysisSql: sql };

  const body = stripTrailingSemicolons(sql);
  const ctes = used.map((s) => `${s.name} AS (\n${s.sql}\n)`).join(",\n");
  const masked = maskCommentsAndStrings(body);
  const leadingWith = masked.match(/^\s*with(\s+recursive)?\b/i);

  let expanded: string;
  if (leadingWith) {
    // Query pemain sudah punya WITH: gabungkan ke daftar CTE yang sama
    // (SQLite tidak mengizinkan dua klausa WITH berturut-turut). CTE biasa
    // boleh berada di dalam WITH RECURSIVE.
    const keyword = leadingWith[1] ? "WITH RECURSIVE" : "WITH";
    expanded = `${keyword} ${ctes},\n${body.slice(leadingWith[0].length).trimStart()}`;
  } else {
    expanded = `WITH ${ctes}\n${body}`;
  }

  return { sql: expanded, used, analysisSql: [sql, ...used.map((s) => s.sql)].join("\n") };
}
