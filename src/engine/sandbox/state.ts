/**
 * Kondisi database bab mode tulis (Season 2, docs/04-season-2.md §7.4).
 * Murni (tanpa IndexedDB/Worker) supaya mudah diuji: memutuskan apakah
 * simpanan pemain masih berlaku, dan menyusun perintah untuk membangun ulang
 * kondisi dari database awal bila tidak.
 */
import type { ChapterManifest, CompiledStep } from "../content/manifest";
import { deobfuscateText } from "../content/obfuscate";
import type { ChapterId, StepId } from "../content/types";
import { splitStatements } from "../sql/tokenizer";
import { findTableState } from "../validation/validators";

/** Simpanan kondisi database satu bab di perangkat pemain (Dexie `sandboxes`). */
export interface SandboxRecord {
  chapterId: ChapterId;
  /** sha256 database AWAL bab. Berbeda = konten bab sudah diperbarui, simpanan tidak berlaku. */
  dbSha256: string;
  /** Langkah tulis yang sudah selesai saat simpanan ini dibuat, urut langkah. */
  completedWriteStepIds: StepId[];
  /** Kondisi database terkini (termasuk percobaan di langkah yang sedang dikerjakan). */
  bytes: Uint8Array;
  /** Kondisi di awal langkah yang sedang dikerjakan ("Kembalikan ke awal langkah"). */
  checkpoint: Uint8Array;
  updatedAt: number;
}

/** Langkah tulis = langkah yang validatornya memuat `tableState`. */
export function isWriteStep(step: CompiledStep): boolean {
  return findTableState(step.validator) !== undefined;
}

/** Langkah tulis yang sudah selesai, urut seperti di bab. */
export function completedWriteStepIds(steps: readonly CompiledStep[], completed: ReadonlySet<StepId>): StepId[] {
  return steps.filter((s) => completed.has(s.id) && isWriteStep(s)).map((s) => s.id);
}

/** Simpanan boleh dipakai bila dibuat dari database awal yang sama dan langkah tulis selesainya sama. */
export function isSandboxRecordUsable(
  record: SandboxRecord | undefined,
  manifest: Pick<ChapterManifest, "id" | "steps" | "database">,
  completed: ReadonlySet<StepId>
): record is SandboxRecord {
  if (!record || record.chapterId !== manifest.id) return false;
  if (record.dbSha256 !== manifest.database.sha256) return false;
  if (!(record.bytes instanceof Uint8Array) || record.bytes.byteLength === 0) return false;
  if (!(record.checkpoint instanceof Uint8Array) || record.checkpoint.byteLength === 0) return false;
  const expected = completedWriteStepIds(manifest.steps, completed);
  const saved = record.completedWriteStepIds;
  return saved.length === expected.length && saved.every((id, i) => id === expected[i]);
}

/**
 * Perintah untuk membangun ulang kondisi dari database awal: query Petunjuk 4
 * tiap langkah tulis yang sudah selesai, urut langkah, dipecah per statement.
 * Build menjamin Petunjuk 4 menghasilkan kondisi yang sama dengan solusi.
 */
export function replayStatements(
  manifest: Pick<ChapterManifest, "steps" | "build">,
  completed: ReadonlySet<StepId>
): string[] {
  const statements: string[] = [];
  for (const step of manifest.steps) {
    if (!completed.has(step.id) || !isWriteStep(step)) continue;
    const hint4 = step.hints.find((h) => h.level === 4);
    if (!hint4?.insertSql) throw new Error(`Langkah tulis '${step.id}' tidak punya query Petunjuk 4.`);
    const sql = deobfuscateText(hint4.insertSql, manifest.build.salt);
    statements.push(...splitStatements(sql).map((s) => s.text.trim()));
  }
  return statements;
}

/** Dua salinan database sama persis (untuk tahu apakah ada perubahan sejak awal langkah). */
export function sameBytes(a: Uint8Array | undefined, b: Uint8Array | undefined): boolean {
  if (!a || !b || a.byteLength !== b.byteLength) return false;
  for (let i = 0; i < a.byteLength; i++) if (a[i] !== b[i]) return false;
  return true;
}
