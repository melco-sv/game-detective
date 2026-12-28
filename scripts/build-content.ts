#!/usr/bin/env -S npx tsx
/**
 * Pipeline build konten (docs/02-arsitektur.md §4.2). Menghasilkan
 * `public/generated/chapters/<id>/manifest.<hash>.json` +
 * `case.<hash>.db.gz` per chapter, plus katalog `index.json`.
 *
 * Deviasi dari dokumen yang disengaja (dicatat di README, bukan disembunyikan):
 * DB dibangun dengan `node:sqlite` (bawaan Node), BUKAN
 * `@sqlite.org/sqlite-wasm` seperti runtime browser (ADR-02: "engine build =
 * engine runtime"). Keduanya SQLite, jadi perilaku SQL standar identik;
 * risikonya ada di perilaku sangat spesifik-implementasi yang jarang dipakai
 * konten MVP. Menyamakan mesin build dengan WASM adalah pekerjaan lanjutan
 * (lihat design/README atau catatan proyek).
 *
 * Pemakaian: `npm run content:build` (dipanggil otomatis oleh `prebuild`/`predev`).
 * Tanpa argumen: build semua chapter di content/chapters/*, tulis ke public/.
 * `--check`: jalankan seluruh pipeline (termasuk tests.yaml) TANPA menulis
 * berkas keluaran — dipakai `npm run content:verify` (CI).
 */
import { DatabaseSync } from "node:sqlite";
import { createHash } from "node:crypto";
import {
  copyFileSync,
  existsSync,
  mkdirSync,
  readdirSync,
  readFileSync,
  rmSync,
  unlinkSync,
  writeFileSync,
} from "node:fs";
import os from "node:os";
import path from "node:path";
import zlib from "node:zlib";
import { parse as parseYaml } from "yaml";

import {
  chapterSourceSchema,
  seasonsSourceSchema,
} from "../src/engine/content/schema.zod";
import {
  assignUniquePortrait,
  type PortraitTraits,
} from "../src/engine/portrait/traits";
import {
  DEFAULT_HINT_OFFER,
  DEFAULT_NORMALIZE_OPTIONS,
  DEFAULT_SCORING,
  REPORT_ONLY_VALIDATOR,
  type Chapter,
  type Hint,
  type NormalizeOptions,
  type SandboxSpec,
  type ScoringSpec,
  type Step,
  type Validator,
} from "../src/engine/content/types";
import type {
  ChapterManifest,
  ChapterSummary,
  CompiledEvidence,
  CompiledHint,
  CompiledReport,
  CompiledStep,
  CompiledValidator,
  SeasonSummary,
} from "../src/engine/content/manifest";
import {
  canonicalColumn,
  canonicalResult,
} from "../src/engine/validation/canonical";
import {
  fingerprintOf,
  keyColumnFingerprintKey,
} from "../src/engine/validation/fingerprint";
import {
  evaluateValidator,
  findTableState,
  resolveFingerprintOptions,
} from "../src/engine/validation/validators";
import {
  hashSuspectName,
  normalizeName,
  verifySuspectsLocal,
} from "../src/engine/validation/suspect";
import { basePointsPerStep } from "../src/engine/scoring/score";
import { obfuscateText } from "../src/engine/content/obfuscate";
import { sha256Hex } from "../src/lib/sha256";
import { checkQueryGuard } from "../src/engine/sql/guard";
import { splitStatements } from "../src/engine/sql/tokenizer";
import { DEFAULT_QUERY_LIMITS, type Cell } from "../src/engine/sql/types";
import type { RunMeta } from "../src/engine/validation/types";

const ROOT = path.resolve(import.meta.dirname, "..");
const CONTENT_DIR = path.join(ROOT, "content", "chapters");
const POLICY_PATH = path.join(ROOT, "content", "policy.yaml");
const SEASONS_PATH = path.join(ROOT, "content", "seasons.yaml");
const PORTRAIT_ORDER_PATH = path.join(ROOT, "content", "portrait-order.yaml");
const OUT_DIR = path.join(ROOT, "public", "generated", "chapters");

const CHECK_ONLY = process.argv.includes("--check");
const IDENT_RE = /^[a-zA-Z_][a-zA-Z0-9_]*$/;

class ContentBuildError extends Error {}
function fail(message: string): never {
  throw new ContentBuildError(message);
}

// ─────────────────────────── util: baca konten ───────────────────────────

function resolveRichText(
  rt: string | { file: string },
  chapterDir: string,
): string {
  if (typeof rt === "string") return rt;
  const filePath = path.join(chapterDir, rt.file);
  if (!existsSync(filePath))
    fail(`Berkas RichText tidak ditemukan: ${rt.file}`);
  return readFileSync(filePath, "utf-8").trim();
}

interface Policy {
  violenceFromOrder: number;
  maxRawDbBytesSmall: number;
  maxRawDbBytesLarge: number;
}

function loadPolicy(): Policy {
  const raw = parseYaml(readFileSync(POLICY_PATH, "utf-8")) as Policy;
  return raw;
}

// ─────────────────────────── util: SQLite (node:sqlite) ───────────────────────────

/**
 * `node:sqlite` di versi Node yang dipakai belum mengekspos
 * `serialize()`/`deserialize()` (ada di definisi tipe @types/node, tapi
 * tidak di runtime terpasang — lihat catatan deviasi di kepala berkas).
 * Sebagai gantinya, DB dibangun di berkas sementara lalu byte-nya dibaca
 * langsung dari disk.
 */
function buildDatabase(
  chapterDir: string,
  source: Chapter,
): { db: DatabaseSync; tmpPath: string } {
  const tmpPath = path.join(
    os.tmpdir(),
    `detektif-sql-build-${source.id}-${Date.now()}-${Math.random().toString(36).slice(2)}.db`,
  );
  const db = new DatabaseSync(tmpPath);
  const schemaPath = path.join(chapterDir, source.database.schema);
  db.exec(readFileSync(schemaPath, "utf-8"));
  for (const seedFile of source.database.seed) {
    if (!seedFile.endsWith(".sql")) {
      fail(`Format seed belum didukung untuk MVP: ${seedFile} (hanya .sql)`);
    }
    const seedPath = path.join(chapterDir, seedFile);
    db.exec(readFileSync(seedPath, "utf-8"));
  }
  return { db, tmpPath };
}

function introspectAndValidateTables(db: DatabaseSync, source: Chapter): void {
  for (const table of source.database.tables) {
    if (!IDENT_RE.test(table.name))
      fail(`Nama tabel tidak valid: ${table.name}`);
    const cols = db.prepare(`PRAGMA table_info(${table.name})`).all() as {
      name: string;
    }[];
    if (cols.length === 0)
      fail(
        `Tabel '${table.name}' dideklarasikan di chapter.yaml tapi tidak ada di schema.sql`,
      );
    const actual = new Set(cols.map((c) => c.name));
    for (const col of table.columns) {
      if (!actual.has(col.name)) {
        fail(
          `Kolom '${col.name}' pada tabel '${table.name}' tidak ada di schema.sql (chapter.yaml tidak sinkron)`,
        );
      }
    }
  }
}

interface QueryResult {
  columns: string[];
  rows: Cell[][];
}

function runQuery(db: DatabaseSync, sql: string): QueryResult {
  const stmt = db.prepare(sql);
  stmt.setReturnArrays(true);
  const columns = stmt.columns().map((c) => c.name);
  const rows = stmt.all() as unknown as Cell[][];
  return { columns, rows };
}

// ─────────────────────────── mode tulis (Season 2) ───────────────────────────

/**
 * Database tempat validator dikompilasi. Untuk bab ber-`sandbox` ini adalah
 * SALINAN simulasi yang dimajukan langkah demi langkah sepanjang jalur
 * kanonik (docs/04-season-2.md §7.2); database yang dikirim ke browser tetap
 * kondisi awal. `path` dipakai untuk membuat salinan sekali pakai.
 */
interface BuildDb {
  db: DatabaseSync;
  path: string;
}

interface CompileCtx {
  sandbox?: SandboxSpec;
  chapterId: string;
  /** Berkas gambar bukti yang harus disalin ke folder keluaran bab. */
  assets: { from: string; name: string }[];
}

/**
 * Gambar bukti langkah (Season 2): divalidasi (SVG dengan viewBox, tanpa
 * skrip/tautan luar), lalu disalin dengan nama ber-hash isi supaya cache
 * browser langsung diperbarui bila gambarnya berubah.
 */
function compileEvidence(
  step: Step,
  chapterDir: string,
  ctx: CompileCtx,
): CompiledEvidence[] | undefined {
  if (!step.evidence) return undefined;
  return step.evidence.map((ev) => {
    const filePath = path.join(chapterDir, ev.image);
    if (!existsSync(filePath))
      fail(`[${step.id}] gambar bukti tidak ditemukan: ${ev.image}`);
    const svg = readFileSync(filePath, "utf-8");
    if (/<script|\son[a-z]+\s*=|href\s*=\s*["']https?:/i.test(svg)) {
      fail(
        `[${step.id}] ${ev.image}: SVG bukti tidak boleh memuat skrip, atribut event, atau tautan luar.`,
      );
    }
    const viewBox =
      /viewBox\s*=\s*["']\s*[-\d.]+[\s,]+[-\d.]+[\s,]+([\d.]+)[\s,]+([\d.]+)\s*["']/.exec(
        svg,
      );
    if (!viewBox) fail(`[${step.id}] ${ev.image}: SVG wajib punya viewBox.`);
    // Browser menolak SVG dengan atribut ganda di satu tag (gambar jadi kosong).
    for (const tag of svg.matchAll(
      /<([a-zA-Z][\w:-]*)((?:\s+[\w:-]+\s*=\s*(?:"[^"]*"|'[^']*'))*)\s*\/?>/g,
    )) {
      const names = [...(tag[2] ?? "").matchAll(/([\w:-]+)\s*=/g)].map(
        (m) => m[1],
      );
      const dupe = names.find((n, i) => names.indexOf(n) !== i);
      if (dupe)
        fail(
          `[${step.id}] ${ev.image}: atribut '${dupe}' ganda di <${tag[1]}>.`,
        );
    }
    const hash = createHash("sha256").update(svg).digest("hex").slice(0, 10);
    const name = `bukti/${path.basename(ev.image, ".svg")}.${hash}.svg`;
    ctx.assets.push({ from: filePath, name });
    return {
      url: `/generated/chapters/${ctx.chapterId}/${name}`,
      alt: ev.alt,
      caption: ev.caption,
      note: ev.note,
      width: Number(viewBox[1]),
      height: Number(viewBox[2]),
    };
  });
}

/** Salinan sekali pakai dari kondisi `source` saat ini (semua perintah sudah ter-commit). */
async function withScratchCopy<T>(
  source: BuildDb,
  fn: (scratch: DatabaseSync) => Promise<T> | T,
): Promise<T> {
  const scratchPath = `${source.path}-scratch-${Math.random().toString(36).slice(2)}.db`;
  copyFileSync(source.path, scratchPath);
  const scratch = new DatabaseSync(scratchPath);
  try {
    return await fn(scratch);
  } finally {
    scratch.close();
    unlinkSync(scratchPath);
  }
}

/** Jalankan perintah tulis statement demi statement, lewat guard bab yang sama dengan browser. */
function tryApplyWriteSql(
  db: DatabaseSync,
  sql: string,
  ctx: CompileCtx,
): { ok: true } | { ok: false; reason: string } {
  for (const span of splitStatements(sql)) {
    const statement = span.text.trim();
    const guard = checkQueryGuard(statement, DEFAULT_QUERY_LIMITS, {
      allowWrite: ctx.sandbox?.allow ?? [],
    });
    if (!guard.ok)
      return { ok: false, reason: `ditolak guard: ${guard.rejection.message}` };
    try {
      db.exec(statement);
    } catch (e) {
      return { ok: false, reason: e instanceof Error ? e.message : String(e) };
    }
  }
  return { ok: true };
}

function applyWriteSqlStrict(
  db: DatabaseSync,
  sql: string,
  ctx: CompileCtx,
  label: string,
): void {
  const result = tryApplyWriteSql(db, sql, ctx);
  if (!result.ok)
    fail(`${label} gagal dijalankan (${result.reason}): ${sql.trim()}`);
}

/** Validator `tableState` versi SUMBER (query pemeriksa belum disamarkan). */
function findTableStateSource(
  v: Validator,
): Extract<Validator, { type: "tableState" }> | undefined {
  if (v.type === "tableState") return v;
  if (v.type === "all" || v.type === "any") {
    for (const sub of v.of) {
      const found = findTableStateSource(sub);
      if (found) return found;
    }
  }
  return undefined;
}

async function stateFingerprint(
  db: DatabaseSync,
  check: string,
  salt: string,
  stepId: string,
  options: NormalizeOptions,
): Promise<{ fingerprint: string; rows: number }> {
  const { columns, rows } = runQuery(db, check);
  return {
    fingerprint: await fingerprintOf(
      salt,
      stepId,
      canonicalResult(columns, rows, options),
    ),
    rows: rows.length,
  };
}

// ─────────────────────────── kompilasi validator/step ───────────────────────────

function findPrimarySolutionSql(v: Validator): string | undefined {
  switch (v.type) {
    case "resultEquals":
    case "keyColumn":
    case "singleValue":
      return v.solution;
    case "all":
    case "any":
      for (const sub of v.of) {
        const found = findPrimarySolutionSql(sub);
        if (found) return found;
      }
      return undefined;
    default:
      return undefined;
  }
}

function findPrimaryOptions(v: Validator): NormalizeOptions {
  switch (v.type) {
    case "resultEquals":
      return { ...DEFAULT_NORMALIZE_OPTIONS, ...v.options };
    case "keyColumn":
      return { ...DEFAULT_NORMALIZE_OPTIONS, ...v.options };
    case "singleValue":
      return {
        ...DEFAULT_NORMALIZE_OPTIONS,
        rowOrder: "exact",
        columnOrder: "exact",
        decimals: v.decimals ?? DEFAULT_NORMALIZE_OPTIONS.decimals,
      };
    case "all":
    case "any":
      for (const sub of v.of) {
        const found = findPrimarySolutionSql(sub);
        if (found) return findPrimaryOptions(sub);
      }
      return DEFAULT_NORMALIZE_OPTIONS;
    default:
      return DEFAULT_NORMALIZE_OPTIONS;
  }
}

async function compileValidator(
  dbx: BuildDb,
  stepId: string,
  salt: string,
  validator: Validator,
  ctx: CompileCtx,
): Promise<CompiledValidator> {
  const db = dbx.db;
  switch (validator.type) {
    case "resultEquals": {
      const options = { ...DEFAULT_NORMALIZE_OPTIONS, ...validator.options };
      const { columns, rows } = runQuery(db, validator.solution);
      const canonical = canonicalResult(columns, rows, options);
      const fingerprint = await fingerprintOf(salt, stepId, canonical);
      let unorderedFingerprint: string | undefined;
      if (options.rowOrder === "exact") {
        const unordered = canonicalResult(columns, rows, {
          ...options,
          rowOrder: "any",
        });
        unorderedFingerprint = await fingerprintOf(salt, stepId, unordered);
      }
      return {
        type: "resultEquals",
        fingerprint,
        unorderedFingerprint,
        options,
      };
    }
    case "keyColumn": {
      const columnOptions = {
        caseSensitive: DEFAULT_NORMALIZE_OPTIONS.caseSensitive,
        trimText: DEFAULT_NORMALIZE_OPTIONS.trimText,
        decimals: DEFAULT_NORMALIZE_OPTIONS.decimals,
        ...validator.options,
      };
      const compare = validator.compare ?? "set";
      const ignoreNulls = validator.ignoreNulls ?? true;
      const { columns, rows } = runQuery(db, validator.solution);
      const colIndex = columns.indexOf(validator.column);
      if (colIndex === -1) {
        fail(
          `Kolom '${validator.column}' tidak ada di hasil query solusi step '${stepId}' (keyColumn)`,
        );
      }
      const values = rows.map((r) => r[colIndex] ?? null);
      const canonical = canonicalColumn(
        values,
        columnOptions,
        compare,
        ignoreNulls,
      );
      const fingerprint = await fingerprintOf(salt, stepId, canonical);
      return {
        type: "keyColumn",
        fingerprint,
        compare,
        ignoreNulls,
        options: columnOptions,
      };
    }
    case "singleValue": {
      // Gula sintaks (§4.3): dikompilasi menjadi resultEquals 1 baris x 1 kolom.
      const options: NormalizeOptions = {
        ...DEFAULT_NORMALIZE_OPTIONS,
        rowOrder: "exact",
        columnOrder: "exact",
        decimals: validator.decimals ?? DEFAULT_NORMALIZE_OPTIONS.decimals,
      };
      const { columns, rows } = runQuery(db, validator.solution);
      if (rows.length !== 1 || columns.length !== 1) {
        fail(
          `Validator singleValue step '${stepId}' harus 1 baris x 1 kolom (dapat ${rows.length}x${columns.length})`,
        );
      }
      const canonical = canonicalResult(columns, rows, options);
      const fingerprint = await fingerprintOf(salt, stepId, canonical);
      return { type: "resultEquals", fingerprint, options };
    }
    case "queryUses":
      return {
        type: "queryUses",
        require: validator.require ?? [],
        forbid: validator.forbid ?? [],
        requireTables: validator.requireTables ?? [],
        severity: validator.severity,
        message: validator.message,
      };
    case "tableState": {
      if (!ctx.sandbox)
        fail(
          `Validator tableState di step '${stepId}' hanya untuk bab ber-sandbox (mode tulis).`,
        );
      const checkGuard = checkQueryGuard(validator.check);
      if (!checkGuard.ok)
        fail(
          `Query pemeriksa tableState step '${stepId}' harus SELECT baca-saja: ${checkGuard.rejection.message}`,
        );
      const options = { ...DEFAULT_NORMALIZE_OPTIONS, ...validator.options };
      const before = await stateFingerprint(
        db,
        validator.check,
        salt,
        stepId,
        options,
      );
      const after = await withScratchCopy(dbx, async (scratch) => {
        applyWriteSqlStrict(
          scratch,
          validator.solution,
          ctx,
          `Solusi tableState step '${stepId}'`,
        );
        return stateFingerprint(
          scratch,
          validator.check,
          salt,
          stepId,
          options,
        );
      });
      if (after.fingerprint === before.fingerprint) {
        fail(
          `Solusi tableState step '${stepId}' tidak mengubah hasil query pemeriksa (langkah akan lolos tanpa dikerjakan).`,
        );
      }
      return {
        type: "tableState",
        check: obfuscateText(validator.check, salt),
        fingerprint: after.fingerprint,
        options,
        expectedRows: after.rows,
      };
    }
    case "all":
      return {
        type: "all",
        of: await Promise.all(
          validator.of.map((v) => compileValidator(dbx, stepId, salt, v, ctx)),
        ),
      };
    case "any":
      return {
        type: "any",
        of: await Promise.all(
          validator.of.map((v) => compileValidator(dbx, stepId, salt, v, ctx)),
        ),
      };
    case "custom":
      return { type: "custom", name: validator.name, params: validator.params };
  }
}

async function compileHint(
  hint: Hint,
  chapterDir: string,
  salt: string,
  scoring: ScoringSpec,
): Promise<CompiledHint> {
  const level = hint.level;
  const defaultOffer = DEFAULT_HINT_OFFER[level];
  const offer = { ...defaultOffer, ...hint.offer };
  const penaltyPct = level === 1 ? 0 : (scoring.hintPenaltyPct[level - 1] ?? 0);
  const bodyText = resolveRichText(hint.body, chapterDir);
  const obfuscated = level === 4;
  return {
    level,
    kind: hint.kind,
    penaltyPct,
    offer,
    body: obfuscated ? obfuscateText(bodyText, salt) : bodyText,
    insertSql: hint.insertSql
      ? obfuscated
        ? obfuscateText(hint.insertSql, salt)
        : hint.insertSql
      : undefined,
    focus: hint.focus,
    obfuscated,
  };
}

async function compileStep(
  dbx: BuildDb,
  chapterDir: string,
  salt: string,
  scoring: ScoringSpec,
  step: Step,
  points: number,
  ctx: CompileCtx,
): Promise<CompiledStep> {
  const db = dbx.db;
  const validator = await compileValidator(
    dbx,
    step.id,
    salt,
    step.validator,
    ctx,
  );

  const primarySql = findPrimarySolutionSql(step.validator);
  const primaryOptions = findPrimaryOptions(step.validator);
  let expectedRows: number | undefined;
  let expectedColumns: number | undefined;
  if (primarySql) {
    const { columns, rows } = runQuery(db, primarySql);
    expectedRows = rows.length;
    expectedColumns = columns.length;
  }

  const mistakes: { fingerprint: string; message: string }[] = [];
  const writeSource = findTableStateSource(step.validator);
  const writeCompiled = findTableState(validator);
  for (const m of step.feedback?.mistakes ?? []) {
    if (writeSource && writeCompiled) {
      // Langkah tulis: jebakan = KONDISI tabel setelah perintah tulis yang keliru
      // diterapkan pada kondisi awal langkah (salinan sekali pakai).
      const state = await withScratchCopy(dbx, async (scratch) => {
        applyWriteSqlStrict(
          scratch,
          m.sql,
          ctx,
          `[${step.id}] feedback.mistakes`,
        );
        return stateFingerprint(
          scratch,
          writeSource.check,
          salt,
          step.id,
          writeCompiled.options,
        );
      });
      if (state.fingerprint === writeCompiled.fingerprint) {
        fail(
          `[${step.id}] feedback.mistakes menghasilkan kondisi yang BENAR: ${m.sql}`,
        );
      }
      mistakes.push({ fingerprint: state.fingerprint, message: m.message });
      continue;
    }
    const { columns, rows } = runQuery(db, m.sql);
    const canonical = canonicalResult(columns, rows, primaryOptions);
    const fingerprint = await fingerprintOf(salt, step.id, canonical);
    mistakes.push({ fingerprint, message: m.message });
  }

  const hints = await Promise.all(
    step.hints.map((h) => compileHint(h, chapterDir, salt, scoring)),
  );
  const evidence = compileEvidence(step, chapterDir, ctx);
  for (const h of step.hints) {
    if (!h.focus) continue;
    const index = h.focus.evidence ?? 0;
    if (!evidence?.[index])
      fail(
        `[${step.id}] petunjuk ${h.level}: focus merujuk gambar bukti #${index} yang tidak ada.`,
      );
    if (h.focus.x + h.focus.w > 100 || h.focus.y + h.focus.h > 100)
      fail(`[${step.id}] petunjuk ${h.level}: area focus keluar dari gambar.`);
  }

  return {
    id: step.id,
    title: step.title,
    story: resolveRichText(step.story, chapterDir),
    objective: step.objective,
    concepts: step.concepts,
    relatedTables: step.relatedTables,
    starterSql: step.starterSql,
    points,
    onComplete: step.onComplete
      ? resolveRichText(step.onComplete, chapterDir)
      : undefined,
    suggestNote: step.suggestNote,
    replaces: step.replaces,
    evidence,
    validator,
    feedback: {
      rowCount: step.feedback?.rowCount ?? "relative",
      expectedRows,
      expectedColumns: step.feedback?.columnCount ? expectedColumns : undefined,
      mistakes,
    },
    hints,
  };
}

// ─────────────────────────── laporan & uji keunikan (tahap 6) ───────────────────────────

/**
 * Potret ilustrasi pelaku tiap slot untuk Animasi Penangkapan. Jenis kelamin
 * & umur dibaca dari `penduduk` (nama jawaban pertama) supaya potret selalu
 * cocok dengan data: nama perempuan -> potret perempuan, dan sebaliknya.
 * `usedLooks` dibagi lintas bab (dibangun menurut `loadPortraitOrder`)
 * sehingga tidak ada dua pelaku berwajah mirip; wajah bab lama tidak berubah
 * saat bab baru ditambah.
 */
function resolveSuspectPortraits(
  db: DatabaseSync,
  source: Chapter,
  usedLooks: PortraitTraits[],
): PortraitTraits[] {
  const settingDate = new Date(`${source.setting.date}T00:00:00Z`);
  const portraits = source.report.suspects.map((slot) => {
    const name = slot.answers[0] as string;
    const rows = db
      .prepare(
        "SELECT DISTINCT jenis_kelamin AS g, tanggal_lahir AS lahir FROM penduduk WHERE nama = ?",
      )
      .all(name) as { g: unknown; lahir: unknown }[];
    if (rows.length !== 1) {
      fail(
        `[${source.id}] Pelaku '${name}' (slot '${slot.id}') harus tepat 1 baris di penduduk untuk potret, ada ${rows.length}.`,
      );
    }
    const { g, lahir } = rows[0] as { g: unknown; lahir: unknown };
    if (g !== "L" && g !== "P")
      fail(
        `[${source.id}] jenis_kelamin '${String(g)}' untuk '${name}' tidak valid.`,
      );
    const birth = new Date(`${String(lahir)}T00:00:00Z`);
    if (Number.isNaN(birth.getTime()))
      fail(
        `[${source.id}] tanggal_lahir '${String(lahir)}' untuk '${name}' tidak valid.`,
      );
    let age = settingDate.getUTCFullYear() - birth.getUTCFullYear();
    const beforeBirthday =
      settingDate.getUTCMonth() < birth.getUTCMonth() ||
      (settingDate.getUTCMonth() === birth.getUTCMonth() &&
        settingDate.getUTCDate() < birth.getUTCDate());
    if (beforeBirthday) age -= 1;
    return assignUniquePortrait(name, g as "L" | "P", age, usedLooks);
  });
  // Slot satu grup boleh tertukar urutannya: potret dipilih per posisi,
  // jadi jenis kelamin anggota grup wajib sama.
  source.report.suspects.forEach((slot, i) => {
    source.report.suspects.forEach((other, j) => {
      if (
        j > i &&
        slot.group &&
        slot.group === other.group &&
        portraits[i]?.gender !== portraits[j]?.gender
      ) {
        fail(
          `[${source.id}] Slot grup '${slot.group}' berisi jenis kelamin berbeda; potret tidak bisa dipilih per posisi.`,
        );
      }
    });
  });
  return portraits;
}

async function compileReport(
  chapterId: string,
  chapterDir: string,
  salt: string,
  report: Chapter["report"],
  portraits: PortraitTraits[],
): Promise<CompiledReport> {
  const suspects = [];
  for (const [i, slot] of report.suspects.entries()) {
    const hashes = await Promise.all(
      slot.answers.map((a) => hashSuspectName(chapterId, normalizeName(a))),
    );
    suspects.push({
      id: slot.id,
      label: slot.label,
      group: slot.group,
      hashes,
      portrait: portraits[i],
    });
  }
  const wrongNotes: Record<string, string> = {};
  for (const note of report.wrongSuspectNotes ?? []) {
    const hash = await hashSuspectName(chapterId, normalizeName(note.name));
    const key = note.slot ? `${note.slot}|${hash}` : hash;
    wrongNotes[key] = note.note;
  }
  return {
    suspects,
    lookup: report.lookup,
    wrongNotes,
    defaultWrongNote: report.defaultWrongNote,
    misplacedNote: report.misplacedNote,
    requireSteps: report.requireSteps,
    requireStepsMessage: report.requireStepsMessage,
    arrest: {
      scene: report.arrest.scene,
      subtitle: report.arrest.subtitle,
      suspectPortrait: report.arrest.suspectPortrait,
      // Epilog menyebut nama pelaku: samarkan seperti petunjuk level 4 (§6.5).
      epilogue: obfuscateText(
        resolveRichText(report.arrest.epilogue, chapterDir),
        salt,
      ),
    },
  };
}

/** Tahap 6 (§4.2): uji keunikan nama pelaku di semua slot laporan. */
function checkSuspectUniqueness(
  db: DatabaseSync,
  chapterId: string,
  source: Chapter,
): void {
  const identityMap = new Map<string, Set<string>>(); // normalizedName -> {kunci identitas}

  for (const src of source.report.identity) {
    for (const field of [src.table, src.key, src.name]) {
      if (!IDENT_RE.test(field))
        fail(`report.identity memuat nama tidak valid: ${field}`);
    }
    const rows = db
      .prepare(
        `SELECT DISTINCT ${src.key} AS k, ${src.name} AS n FROM ${src.table}`,
      )
      .all() as {
      k: unknown;
      n: unknown;
    }[];
    for (const row of rows) {
      const key = String(row.k);
      const norm = normalizeName(String(row.n));
      if (!identityMap.has(norm)) identityMap.set(norm, new Set());
      identityMap.get(norm)?.add(key);
    }
  }

  const slotKeys: { slotId: string; key: string }[] = [];
  const slotAnswerNorms: { slotId: string; norms: string[] }[] = [];

  for (const slot of source.report.suspects) {
    const norms = slot.answers.map(normalizeName);
    slotAnswerNorms.push({ slotId: slot.id, norms });
    const resolvedKeys = new Set<string>();
    for (const norm of norms) {
      const keys = identityMap.get(norm);
      if (!keys || keys.size !== 1) {
        fail(
          `[${chapterId}] Nama jawaban '${norm}' pada slot '${slot.id}' cocok dengan ${keys ? keys.size : 0} kunci identitas (harus tepat 1).`,
        );
      }
      for (const k of keys) resolvedKeys.add(k);
    }
    if (resolvedKeys.size !== 1) {
      fail(
        `[${chapterId}] Alias jawaban pada slot '${slot.id}' merujuk ke orang yang berbeda-beda.`,
      );
    }
    slotKeys.push({ slotId: slot.id, key: [...resolvedKeys][0] as string });
  }

  for (let i = 0; i < slotKeys.length; i++) {
    for (let j = i + 1; j < slotKeys.length; j++) {
      if (slotKeys[i]?.key === slotKeys[j]?.key) {
        fail(
          `[${chapterId}] Slot '${slotKeys[i]?.slotId}' dan '${slotKeys[j]?.slotId}' menunjuk orang yang sama.`,
        );
      }
    }
  }

  for (let i = 0; i < slotAnswerNorms.length; i++) {
    for (let j = i + 1; j < slotAnswerNorms.length; j++) {
      for (const a of slotAnswerNorms[i]?.norms ?? []) {
        if (slotAnswerNorms[j]?.norms.includes(a)) {
          fail(
            `[${chapterId}] Nama jawaban '${a}' ditulis di lebih dari satu slot (${slotAnswerNorms[i]?.slotId}, ${slotAnswerNorms[j]?.slotId}).`,
          );
        }
      }
    }
  }

  const validSlotIds = new Set(source.report.suspects.map((s) => s.id));
  const allAnswerNorms = new Set(slotAnswerNorms.flatMap((s) => s.norms));
  for (const note of source.report.wrongSuspectNotes ?? []) {
    const norm = normalizeName(note.name);
    if (!identityMap.has(norm)) {
      fail(
        `[${chapterId}] Nama '${note.name}' di wrongSuspectNotes tidak ditemukan di data.`,
      );
    }
    if (note.slot !== undefined && !validSlotIds.has(note.slot)) {
      fail(
        `[${chapterId}] wrongSuspectNotes untuk '${note.name}' merujuk slot '${note.slot}' yang tidak ada.`,
      );
    }
    if (note.slot === undefined && allAnswerNorms.has(norm)) {
      fail(
        `[${chapterId}] wrongSuspectNotes untuk '${note.name}' ditulis tanpa 'slot', padahal itu jawaban benar di salah satu slot.`,
      );
    }
  }
}

/** Tahap 6b (§4.2): aturan label konten (B6). */
function checkContentWarningPolicy(
  chapterId: string,
  source: Chapter,
  policy: Policy,
): void {
  if (
    source.violence === "offscreen" &&
    source.order < policy.violenceFromOrder
  ) {
    fail(
      `[${chapterId}] violence='offscreen' hanya diperbolehkan mulai Bab ${policy.violenceFromOrder} (content/policy.yaml).`,
    );
  }
}

// ─────────────────────────── tests.yaml (tahap 5) ───────────────────────────

interface StepTestSpec {
  pass?: string[];
  fail?: string[];
  expectMistake?: { sql: string; mistake: number }[];
  expectOrderOnly?: string[];
}

interface ContentTestsSpec {
  steps?: Record<string, StepTestSpec>;
  report?: { pass?: unknown[]; fail?: unknown[] };
}

function runMetaFor(
  sql: string,
  tablesRead: string[] = [],
  state?: RunMeta["state"],
): RunMeta {
  return { sql, tablesRead, functionsUsed: [], state };
}

/**
 * tests.yaml untuk langkah tulis: tiap entri `pass`/`fail` adalah perintah
 * tulis yang dijalankan pada salinan sekali pakai dari kondisi awal langkah,
 * lalu dinilai dari hasil query pemeriksa. Entri `fail` yang error/ditolak
 * guard dihitung gagal (sama seperti di browser).
 */
async function runWriteStepTests(
  dbx: BuildDb,
  chapterId: string,
  compiledStep: CompiledStep,
  check: string,
  spec: StepTestSpec,
  salt: string,
  ctx: CompileCtx,
): Promise<void> {
  const tableState = findTableState(compiledStep.validator);
  if (!tableState)
    fail(
      `[${chapterId}/${compiledStep.id}] runWriteStepTests tanpa tableState`,
    );
  if (spec.expectOrderOnly?.length) {
    fail(
      `[${chapterId}/${compiledStep.id}] expectOrderOnly tidak berlaku untuk langkah tulis.`,
    );
  }
  const noResult = { ordered: "", perColumn: {} };
  const outcomeFor = (sql: string) =>
    withScratchCopy(dbx, async (scratch) => {
      const applied = tryApplyWriteSql(scratch, sql, ctx);
      if (!applied.ok) return { ok: false as const, reason: applied.reason };
      const state = await stateFingerprint(
        scratch,
        check,
        salt,
        compiledStep.id,
        tableState.options,
      );
      const verdict = evaluateValidator(
        compiledStep.validator,
        noResult,
        runMetaFor(sql, [], state),
      );
      return { ok: true as const, correct: verdict.correct };
    });

  for (const sql of spec.pass ?? []) {
    const outcome = await outcomeFor(sql);
    if (!outcome.ok)
      fail(
        `[${chapterId}/${compiledStep.id}] tests.yaml 'pass' gagal dijalankan (${outcome.reason}): ${sql}`,
      );
    if (!outcome.correct)
      fail(
        `[${chapterId}/${compiledStep.id}] tests.yaml 'pass' seharusnya BENAR tapi ditolak: ${sql}`,
      );
  }
  for (const sql of spec.fail ?? []) {
    const outcome = await outcomeFor(sql);
    if (outcome.ok && outcome.correct) {
      fail(
        `[${chapterId}/${compiledStep.id}] tests.yaml 'fail' seharusnya SALAH tapi diterima: ${sql}`,
      );
    }
  }
  for (const { sql, mistake } of spec.expectMistake ?? []) {
    const expected = compiledStep.feedback.mistakes[mistake];
    if (!expected)
      fail(
        `[${chapterId}/${compiledStep.id}] expectMistake merujuk jebakan #${mistake} yang tidak ada.`,
      );
    const state = await withScratchCopy(dbx, async (scratch) => {
      applyWriteSqlStrict(
        scratch,
        sql,
        ctx,
        `[${chapterId}/${compiledStep.id}] expectMistake`,
      );
      return stateFingerprint(
        scratch,
        check,
        salt,
        compiledStep.id,
        tableState.options,
      );
    });
    if (state.fingerprint !== expected.fingerprint) {
      fail(
        `[${chapterId}/${compiledStep.id}] expectMistake: kondisi tidak cocok dengan jebakan #${mistake}: ${sql}`,
      );
    }
  }
}

/**
 * Petunjuk 4 langkah tulis dipakai browser untuk membangun ulang kondisi bila
 * simpanan pemain hilang (docs/04-season-2.md §7.4), jadi wajib menghasilkan
 * kondisi yang sama persis dengan solusi.
 */
async function verifyHintReplaysSolution(
  dbx: BuildDb,
  chapterId: string,
  step: Step,
  compiledStep: CompiledStep,
  check: string,
  salt: string,
  ctx: CompileCtx,
): Promise<void> {
  const tableState = findTableState(compiledStep.validator);
  const hint4 = step.hints.find((h) => h.level === 4);
  if (!tableState) return;
  if (!hint4?.insertSql) {
    fail(
      `[${chapterId}/${step.id}] Langkah tulis wajib punya insertSql di Petunjuk 4 (dipakai untuk membangun ulang kondisi).`,
    );
  }
  const replay = await withScratchCopy(dbx, async (scratch) => {
    applyWriteSqlStrict(
      scratch,
      hint4.insertSql as string,
      ctx,
      `[${chapterId}/${step.id}] Petunjuk 4`,
    );
    return stateFingerprint(scratch, check, salt, step.id, tableState.options);
  });
  if (replay.fingerprint !== tableState.fingerprint) {
    fail(
      `[${chapterId}/${step.id}] insertSql Petunjuk 4 menghasilkan kondisi yang berbeda dari solusi tableState.`,
    );
  }
}

async function runStepTests(
  db: DatabaseSync,
  chapterId: string,
  compiledStep: CompiledStep,
  spec: StepTestSpec,
  salt: string,
): Promise<void> {
  // Opsi yang sama dengan yang dipakai game saat menghitung fingerprint pemain.
  const options = resolveFingerprintOptions(compiledStep.validator);

  async function fingerprintsFor(sql: string) {
    const { columns, rows } = runQuery(db, sql);
    const ordered = await fingerprintOf(
      salt,
      compiledStep.id,
      canonicalResult(columns, rows, options),
    );
    let unordered: string | undefined;
    if (options.rowOrder === "exact") {
      unordered = await fingerprintOf(
        salt,
        compiledStep.id,
        canonicalResult(columns, rows, { ...options, rowOrder: "any" }),
      );
    }
    const perColumn: Record<string, string> = {};
    for (let j = 0; j < columns.length; j++) {
      const values = rows.map((r) => r[j] ?? null);
      for (const compare of ["set", "multiset"] as const) {
        for (const ignoreNulls of [true, false]) {
          const canon = canonicalColumn(
            values,
            {
              caseSensitive: options.caseSensitive,
              trimText: options.trimText,
              decimals: options.decimals,
            },
            compare,
            ignoreNulls,
          );
          perColumn[
            keyColumnFingerprintKey(columns[j] as string, compare, ignoreNulls)
          ] = await fingerprintOf(salt, compiledStep.id, canon);
        }
      }
    }
    return { ordered, unordered, perColumn, columns, rows };
  }

  for (const sql of spec.pass ?? []) {
    const fp = await fingerprintsFor(sql);
    const verdict = evaluateValidator(
      compiledStep.validator,
      fp,
      runMetaFor(sql),
    );
    if (!verdict.correct) {
      fail(
        `[${chapterId}/${compiledStep.id}] tests.yaml 'pass' seharusnya BENAR tapi ditolak: ${sql}`,
      );
    }
  }

  for (const sql of spec.fail ?? []) {
    const fp = await fingerprintsFor(sql);
    const verdict = evaluateValidator(
      compiledStep.validator,
      fp,
      runMetaFor(sql),
    );
    if (verdict.correct) {
      fail(
        `[${chapterId}/${compiledStep.id}] tests.yaml 'fail' seharusnya SALAH tapi diterima: ${sql}`,
      );
    }
  }

  for (const { sql, mistake } of spec.expectMistake ?? []) {
    const fp = await fingerprintsFor(sql);
    const expected = compiledStep.feedback.mistakes[mistake]?.fingerprint;
    if (fp.ordered !== expected) {
      fail(
        `[${chapterId}/${compiledStep.id}] expectMistake[${mistake}] tidak cocok untuk: ${sql}`,
      );
    }
  }

  for (const sql of spec.expectOrderOnly ?? []) {
    const fp = await fingerprintsFor(sql);
    const verdict = evaluateValidator(
      compiledStep.validator,
      fp,
      runMetaFor(sql),
    );
    if (verdict.correct || !verdict.orderOnlyWrong) {
      fail(
        `[${chapterId}/${compiledStep.id}] expectOrderOnly gagal untuk: ${sql}`,
      );
    }
  }
}

async function runReportTests(
  chapterId: string,
  compiledReport: CompiledReport,
  spec: ContentTestsSpec["report"],
): Promise<void> {
  const toNameArray = (entry: unknown): string[] =>
    Array.isArray(entry) ? (entry as string[]) : [entry as string];

  for (const entry of spec?.pass ?? []) {
    const names = toNameArray(entry);
    const verdict = await verifySuspectsLocal(chapterId, compiledReport, names);
    if (!verdict.correct)
      fail(
        `[${chapterId}] tests.yaml report.pass seharusnya BENAR: ${JSON.stringify(names)}`,
      );
  }
  for (const entry of spec?.fail ?? []) {
    const names = toNameArray(entry);
    const verdict = await verifySuspectsLocal(chapterId, compiledReport, names);
    if (verdict.correct)
      fail(
        `[${chapterId}] tests.yaml report.fail seharusnya SALAH: ${JSON.stringify(names)}`,
      );
    // SuspectVerdict tidak PERNAH punya field jumlah/indeks nama benar — dijamin
    // oleh tipe di src/engine/validation/types.ts, bukan dicek di runtime (B7).
  }
}

// ─────────────────────────── build satu chapter ───────────────────────────

/**
 * Nama folder -> season, nomor bab, dan id yang diharapkan. Season 1 memakai
 * `NN-slug` (id `chNN-slug`, tidak berubah sejak MVP); Season 2 ke atas
 * memakai `sS-NN-slug` (id `sS-chNN-slug`), docs/04-season-2.md §7.1.
 */
function parseChapterFolder(dirName: string): {
  season: number;
  order: number;
  id: string;
} {
  const m = /^(?:s([2-9])-)?(\d{2})-([a-z0-9-]+)$/.exec(dirName);
  if (!m)
    fail(
      `Nama folder harus 'NN-slug' (Season 1) atau 'sS-NN-slug' (Season 2+): ${dirName}`,
    );
  const season = m[1] ? Number(m[1]) : 1;
  const order = Number(m[2]);
  const id = season === 1 ? `ch${dirName}` : `s${season}-ch${m[2]}-${m[3]}`;
  return { season, order, id };
}

async function buildOneChapter(
  dirName: string,
  policy: Policy,
  /** Kunci wajah pelaku yang sudah dipakai bab-bab sebelumnya (lihat resolveSuspectPortraits). */
  usedLooks: PortraitTraits[],
  seasons: ReadonlySet<number>,
): Promise<{
  manifest: ChapterManifest;
  dbBytesGz: Buffer;
  summary: ChapterSummary;
  assets: CompileCtx["assets"];
}> {
  const chapterDir = path.join(CONTENT_DIR, dirName);
  const yamlPath = path.join(chapterDir, "chapter.yaml");
  if (!existsSync(yamlPath)) fail(`chapter.yaml tidak ditemukan di ${dirName}`);

  const rawYaml = readFileSync(yamlPath, "utf-8");
  const parsed = chapterSourceSchema.parse(parseYaml(rawYaml));
  // Zod memvalidasi bentuknya saat runtime; untuk ergonomi TypeScript kita
  // percayakan sisanya ke tipe tulisan tangan di content/types.ts (keduanya
  // sengaja dijaga sinkron).
  const source = parsed as unknown as Chapter;
  // Mode bukti: langkah "kasus" tidak dinilai dari query, hanya dari laporan.
  // Validator penanda ini tidak pernah dievaluasi (store melewati penilaian).
  if (source.mode === "bukti") {
    for (const step of source.steps)
      step.validator = { type: "custom", name: REPORT_ONLY_VALIDATOR };
  }

  const folder = parseChapterFolder(dirName);
  if (source.id !== folder.id) {
    fail(
      `id ('${source.id}') tidak cocok dengan nama folder ('${folder.id}' diharapkan)`,
    );
  }
  const season = source.season ?? 1;
  if (season !== folder.season)
    fail(
      `[${source.id}] season ${season} tidak cocok dengan nama folder (season ${folder.season}).`,
    );
  if (source.order !== folder.order)
    fail(
      `[${source.id}] order ${source.order} tidak cocok dengan nomor folder (${folder.order}).`,
    );
  if (!seasons.has(season))
    fail(
      `[${source.id}] season ${season} belum dideklarasikan di content/seasons.yaml.`,
    );
  if (season === 1 && source.sandbox)
    fail(
      `[${source.id}] Season 1 baca-saja (E3): 'sandbox' tidak boleh dipakai.`,
    );

  const { db, tmpPath } = buildDatabase(chapterDir, source);
  introspectAndValidateTables(db, source);
  checkSuspectUniqueness(db, source.id, source);
  const portraits = resolveSuspectPortraits(db, source, usedLooks);
  checkContentWarningPolicy(source.id, source, policy);

  const salt = await sha256Hex(`${source.id}|${source.version}`);
  const contentHash = (
    await sha256Hex(
      [
        rawYaml,
        readFileSync(path.join(chapterDir, source.database.schema), "utf-8"),
        ...source.database.seed.map((s) =>
          readFileSync(path.join(chapterDir, s), "utf-8"),
        ),
      ].join("\u0000"),
    )
  ).slice(0, 8);

  // Bab mode tulis: jalur kanonik disimulasikan pada SALINAN, sehingga tiap
  // langkah dikompilasi & diuji terhadap kondisi setelah langkah-langkah
  // sebelumnya. `db` (yang byte-nya dikirim ke browser) tetap kondisi awal.
  const ctx: CompileCtx = {
    sandbox: source.sandbox,
    chapterId: source.id,
    assets: [],
  };
  let sim: BuildDb = { db, path: tmpPath };
  if (source.sandbox) {
    const simPath = tmpPath.replace(/\.db$/, "-sim.db");
    copyFileSync(tmpPath, simPath);
    sim = { db: new DatabaseSync(simPath), path: simPath };
  }

  // Tahap 5: tests.yaml (bila ada) dijalankan per langkah, pada kondisi awal langkah itu.
  const testsPath = path.join(chapterDir, "tests.yaml");
  const testsSpec = existsSync(testsPath)
    ? (parseYaml(readFileSync(testsPath, "utf-8")) as ContentTestsSpec)
    : undefined;

  const basePoints = basePointsPerStep(
    source.steps.length,
    DEFAULT_SCORING.maxScore,
  );
  const steps: CompiledStep[] = [];
  for (let i = 0; i < source.steps.length; i++) {
    const step = source.steps[i] as Step;
    const compiled = await compileStep(
      sim,
      chapterDir,
      salt,
      DEFAULT_SCORING,
      step,
      basePoints[i] as number,
      ctx,
    );
    steps.push(compiled);
    const writeSource = findTableStateSource(step.validator);
    const spec = testsSpec?.steps?.[step.id];
    if (writeSource) {
      if (spec)
        await runWriteStepTests(
          sim,
          source.id,
          compiled,
          writeSource.check,
          spec,
          salt,
          ctx,
        );
      await verifyHintReplaysSolution(
        sim,
        source.id,
        step,
        compiled,
        writeSource.check,
        salt,
        ctx,
      );
      // Majukan simulasi ke kondisi setelah langkah ini (jalur kanonik).
      applyWriteSqlStrict(
        sim.db,
        writeSource.solution,
        ctx,
        `[${source.id}/${step.id}] solusi`,
      );
    } else if (spec) {
      await runStepTests(sim.db, source.id, compiled, spec, salt);
    }
  }
  if (sim.db !== db) {
    sim.db.close();
    unlinkSync(sim.path);
  }

  const stepIds = new Set(source.steps.map((s) => s.id));
  for (const required of source.report.requireSteps ?? []) {
    if (!stepIds.has(required))
      fail(
        `[${source.id}] report.requireSteps merujuk step '${required}' yang tidak ada.`,
      );
  }

  const report = await compileReport(
    source.id,
    chapterDir,
    salt,
    source.report,
    portraits,
  );
  if (testsSpec?.report)
    await runReportTests(source.id, report, testsSpec.report);

  // Baca byte SETELAH semua query selesai (db masih terbuka di atas), lalu
  // tutup koneksi dan hapus berkas sementara sebelum lanjut.
  const dbBuffer = readFileSync(tmpPath);
  db.close();
  unlinkSync(tmpPath);

  const rawDbLimit =
    source.order <= 3 ? policy.maxRawDbBytesSmall : policy.maxRawDbBytesLarge;
  if (dbBuffer.byteLength > rawDbLimit) {
    fail(
      `[${source.id}] DB mentah ${dbBuffer.byteLength} byte melebihi batas ${rawDbLimit} byte (content/policy.yaml)`,
    );
  }

  const dbBytesGz = zlib.gzipSync(dbBuffer);
  // sha256 byte mentah (BUKAN sha256Hex, yang mengasumsikan teks UTF-8).
  const dbSha256 = createHash("sha256").update(dbBuffer).digest("hex");

  const manifest: ChapterManifest = {
    formatVersion: source.formatVersion,
    id: source.id,
    slug: source.slug,
    season,
    order: source.order,
    version: source.version,
    locale: source.locale,
    title: source.title,
    tagline: source.tagline,
    synopsis: source.synopsis,
    difficulty: source.difficulty,
    estimatedMinutes: source.estimatedMinutes,
    concepts: source.concepts,
    engine: source.engine,
    sandbox: source.sandbox,
    mode: source.mode ?? "langkah",
    cover: source.cover,
    violence: source.violence,
    contentWarning: source.contentWarning,
    unlock: source.unlock,
    setting: source.setting,
    characters: source.characters,
    display: source.display,
    credits: source.credits,
    build: {
      contentHash,
      builtAt: new Date().toISOString(),
      sqliteVersion: "node:sqlite",
      salt,
    },
    database: {
      url: `/generated/chapters/${source.id}/case.${contentHash}.db.gz`,
      compressed: "gzip",
      bytes: dbBuffer.byteLength,
      sha256: dbSha256,
      tables: source.database.tables,
    },
    briefing: resolveRichText(source.briefing, chapterDir),
    scoring: { ...DEFAULT_SCORING, ...source.scoring },
    steps,
    report,
  };

  const summary: ChapterSummary = {
    id: source.id,
    slug: source.slug,
    season,
    order: source.order,
    version: source.version,
    title: source.title,
    tagline: source.tagline,
    difficulty: source.difficulty,
    estimatedMinutes: source.estimatedMinutes,
    concepts: source.concepts,
    cover: source.cover,
    unlock: source.unlock, // default (bab sebelumnya) diselesaikan di resolveDefaultUnlocks
    contentWarning: source.contentWarning,
    sandbox: source.sandbox,
    mode: source.mode ?? "langkah",
    manifestUrl: `/generated/chapters/${source.id}/manifest.${contentHash}.json`,
  };

  return { manifest, dbBytesGz, summary, assets: ctx.assets };
}

/** Default unlock: bab sebelumnya DI SEASON YANG SAMA; bab pertama tiap season terbuka (E4). */
function resolveDefaultUnlocks(summaries: ChapterSummary[]): void {
  const byKey = new Map(summaries.map((s) => [`${s.season}:${s.order}`, s]));
  for (const s of summaries) {
    if (s.unlock === undefined && s.order > 1) {
      const prev = byKey.get(`${s.season}:${s.order - 1}`);
      if (prev) s.unlock = { afterChapters: [prev.id] };
    }
  }
}

function loadSeasons(): SeasonSummary[] {
  if (!existsSync(SEASONS_PATH)) fail("content/seasons.yaml tidak ditemukan.");
  const seasons = seasonsSourceSchema.parse(
    parseYaml(readFileSync(SEASONS_PATH, "utf-8")),
  ) as SeasonSummary[];
  const numbers = seasons.map((s) => s.season);
  if (new Set(numbers).size !== numbers.length)
    fail("content/seasons.yaml memuat nomor season ganda.");
  return [...seasons].sort((a, b) => a.season - b.season);
}

/**
 * Urutan bab saat wajah pelaku dibagikan: bab yang sudah tercatat di
 * portrait-order.yaml selalu di depan, bab baru di belakang. Urutan folder
 * saja tidak cukup, karena bab baru di level Mudah (s7) terletak sebelum bab
 * lama di level Sedang (s8) dan akan merebut wajah yang sudah terbit.
 */
function loadPortraitOrder(dirs: string[]): { order: string[]; hasNew: boolean } {
  const known = existsSync(PORTRAIT_ORDER_PATH)
    ? (parseYaml(readFileSync(PORTRAIT_ORDER_PATH, "utf-8")) as string[])
    : [];
  const added = dirs.filter((d) => !known.includes(d));
  return {
    order: [...known.filter((d) => dirs.includes(d)), ...added],
    hasNew: added.length > 0,
  };
}

function writePortraitOrder(order: string[]): void {
  writeFileSync(
    PORTRAIT_ORDER_PATH,
    [
      "# Urutan bab saat wajah pelaku dibagikan, ditulis otomatis oleh content:build.",
      "# Bab baru ditambahkan di akhir. Jangan menghapus atau menukar baris: wajah",
      "# pelaku di bab yang sudah terbit akan ikut berubah.",
      ...order.map((d) => `- ${d}`),
      "",
    ].join("\n"),
  );
}

// ─────────────────────────── main ───────────────────────────

async function main(): Promise<void> {
  if (!existsSync(CONTENT_DIR)) {
    console.log("content:build — content/chapters/ belum ada, dilewati.");
    return;
  }
  const policy = loadPolicy();
  const seasons = loadSeasons();
  const seasonNumbers = new Set(seasons.map((s) => s.season));
  const dirs = readdirSync(CONTENT_DIR, { withFileTypes: true })
    .filter((d) => d.isDirectory() && d.name !== "_template")
    .map((d) => d.name)
    .sort();

  if (dirs.length === 0) {
    console.log(
      "content:build — tidak ada chapter di content/chapters/, menulis index.json kosong.",
    );
    if (!CHECK_ONLY) {
      mkdirSync(OUT_DIR, { recursive: true });
      writeFileSync(
        path.join(OUT_DIR, "index.json"),
        JSON.stringify([], null, 2),
      );
    }
    return;
  }

  type Built = Awaited<ReturnType<typeof buildOneChapter>>;
  const portraits = loadPortraitOrder(dirs);
  const results = new Map<string, Built>();
  const usedLooks: PortraitTraits[] = [];
  for (const dir of portraits.order) {
    console.log(`content:build — membangun ${dir}...`);
    const result = await buildOneChapter(dir, policy, usedLooks, seasonNumbers);
    results.set(dir, result);
    console.log(
      `content:build — ${result.manifest.id} OK (${result.manifest.steps.length} step)`,
    );
  }

  // Katalog tetap mengikuti urutan folder, bukan urutan pembagian wajah.
  const built = dirs.map((dir) => results.get(dir) as Built);
  const summaries = built.map((b) => b.summary);
  resolveDefaultUnlocks(summaries);

  if (CHECK_ONLY) {
    console.log(
      `content:verify — ${built.length} chapter lolos semua pemeriksaan.`,
    );
    return;
  }

  rmSync(OUT_DIR, { recursive: true, force: true });
  mkdirSync(OUT_DIR, { recursive: true });

  for (const { manifest, dbBytesGz, assets } of built) {
    const chapterOutDir = path.join(OUT_DIR, manifest.id);
    mkdirSync(chapterOutDir, { recursive: true });
    writeFileSync(
      path.join(chapterOutDir, `manifest.${manifest.build.contentHash}.json`),
      JSON.stringify(manifest, null, 2),
    );
    writeFileSync(
      path.join(chapterOutDir, `case.${manifest.build.contentHash}.db.gz`),
      dbBytesGz,
    );
    for (const asset of assets) {
      const dest = path.join(chapterOutDir, asset.name);
      mkdirSync(path.dirname(dest), { recursive: true });
      copyFileSync(asset.from, dest);
    }
  }
  writeFileSync(
    path.join(OUT_DIR, "index.json"),
    JSON.stringify(summaries, null, 2),
  );
  writeFileSync(
    path.join(OUT_DIR, "seasons.json"),
    JSON.stringify(seasons, null, 2),
  );
  if (portraits.hasNew) writePortraitOrder(portraits.order);

  console.log(
    `content:build — selesai. ${built.length} chapter ditulis ke public/generated/chapters/.`,
  );
}

main().catch((err: unknown) => {
  if (err instanceof ContentBuildError) {
    console.error(`\ncontent:build GAGAL — ${err.message}\n`);
  } else {
    console.error(err);
  }
  process.exit(1);
})
;
