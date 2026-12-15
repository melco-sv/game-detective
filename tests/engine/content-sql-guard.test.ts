import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parse as parseYaml } from "yaml";
import type { SandboxWriteKind } from "@/engine/content/types";
import { checkQueryGuard, type GuardOptions } from "@/engine/sql/guard";

/**
 * Semua SQL yang ditulis penulis konten dan bisa sampai ke editor pemain
 * (solusi validator, query jebakan, `insertSql` petunjuk, dan query di
 * tests.yaml) harus lolos QueryGuard. Build konten memakai node:sqlite
 * tanpa guard, jadi tanpa tes ini sebuah solusi bisa "lulus build" tetapi
 * ditolak guard di browser (mis. REPLACE() sebelum guard diperbaiki).
 *
 * Bab mode tulis (Season 2): SQL milik langkah tulis (validator `tableState`)
 * diperiksa dengan izin tulis bab itu; SQL langkah baca tetap harus lolos
 * guard baca biasa, sama seperti di browser.
 */
const CONTENT_DIR = path.resolve(import.meta.dirname, "..", "..", "content", "chapters");

function collectValidatorSql(v: unknown, out: string[]): void {
  if (!v || typeof v !== "object") return;
  const node = v as { solution?: unknown; of?: unknown[] };
  if (typeof node.solution === "string") out.push(node.solution);
  for (const sub of node.of ?? []) collectValidatorSql(sub, out);
}

function hasTableState(v: unknown): boolean {
  if (!v || typeof v !== "object") return false;
  const node = v as { type?: unknown; of?: unknown[] };
  return node.type === "tableState" || (node.of ?? []).some(hasTableState);
}

interface StepSource {
  id: string;
  validator: unknown;
  feedback?: { mistakes?: { sql: string }[] };
  hints: { insertSql?: string }[];
}

interface CollectedSql {
  label: string;
  sql: string;
  options: GuardOptions;
}

const READ_QUERY = /^\s*(select|with)\b/i;
const WRITE_QUERY = /^\s*(select|with|insert)\b/i;

function collectChapterSql(dir: string): CollectedSql[] {
  const chapter = parseYaml(readFileSync(path.join(dir, "chapter.yaml"), "utf-8")) as {
    steps: StepSource[];
    sandbox?: { allow: SandboxWriteKind[] };
  };
  const writeOptions: GuardOptions = { allowWrite: chapter.sandbox?.allow ?? [] };
  const optionsByStep = new Map<string, GuardOptions>();
  const out: CollectedSql[] = [];
  for (const step of chapter.steps) {
    const isWrite = hasTableState(step.validator);
    const options = isWrite ? writeOptions : {};
    optionsByStep.set(step.id, options);
    const solutions: string[] = [];
    collectValidatorSql(step.validator, solutions);
    for (const sql of solutions) out.push({ label: `${step.id} solusi`, sql, options });
    for (const m of step.feedback?.mistakes ?? []) out.push({ label: `${step.id} jebakan`, sql: m.sql, options });
    // Kerangka boleh berupa potongan yang disambung ke query sebelumnya
    // (mis. "ORDER BY ____"); hanya query utuh yang diperiksa.
    const wholeQuery = isWrite ? WRITE_QUERY : READ_QUERY;
    for (const h of step.hints) {
      if (h.insertSql && wholeQuery.test(h.insertSql)) {
        out.push({ label: `${step.id} petunjuk`, sql: h.insertSql, options });
      }
    }
  }
  const testsPath = path.join(dir, "tests.yaml");
  if (existsSync(testsPath)) {
    const tests = parseYaml(readFileSync(testsPath, "utf-8")) as {
      steps?: Record<string, { pass?: string[]; fail?: string[] }>;
    };
    for (const [stepId, spec] of Object.entries(tests.steps ?? {})) {
      const options = optionsByStep.get(stepId) ?? {};
      for (const sql of [...(spec.pass ?? []), ...(spec.fail ?? [])]) {
        out.push({ label: `${stepId} tests.yaml`, sql, options });
      }
    }
  }
  return out;
}

const chapterDirs = readdirSync(CONTENT_DIR, { withFileTypes: true })
  .filter((d) => d.isDirectory() && d.name !== "_template")
  .map((d) => d.name);

describe("SQL konten lolos QueryGuard", () => {
  it("menemukan minimal satu chapter", () => {
    expect(chapterDirs.length).toBeGreaterThan(0);
  });

  for (const dirName of chapterDirs) {
    it(`semua SQL di ${dirName} diterima guard`, () => {
      const rejected = collectChapterSql(path.join(CONTENT_DIR, dirName))
        .map(({ label, sql, options }) => ({ label, sql, result: checkQueryGuard(sql, undefined, options) }))
        .filter((r) => !r.result.ok)
        .map((r) => `${r.label}: ${r.sql.trim().slice(0, 80)}`);
      expect(rejected).toEqual([]);
    });
  }

  it("izin tulis hanya dipakai di bab ber-sandbox", () => {
    for (const d of chapterDirs) {
      const source = parseYaml(readFileSync(path.join(CONTENT_DIR, d, "chapter.yaml"), "utf-8")) as { sandbox?: unknown };
      const usesWrite = collectChapterSql(path.join(CONTENT_DIR, d)).some((c) => c.options.allowWrite?.length);
      expect(usesWrite, d).toBe(source.sandbox !== undefined);
    }
    // SQL tulis yang sama ditolak guard baca: pemeriksaan di atas tidak lolos "kebetulan".
    expect(checkQueryGuard("INSERT INTO aduan SELECT * FROM register_loket").ok).toBe(false);
  });
});
