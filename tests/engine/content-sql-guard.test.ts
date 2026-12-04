import { existsSync, readdirSync, readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parse as parseYaml } from "yaml";
import { checkQueryGuard } from "@/engine/sql/guard";

/**
 * Semua SQL yang ditulis penulis konten dan bisa sampai ke editor pemain
 * (solusi validator, query jebakan, `insertSql` petunjuk, dan query di
 * tests.yaml) harus lolos QueryGuard. Build konten memakai node:sqlite
 * tanpa guard, jadi tanpa tes ini sebuah solusi bisa "lulus build" tetapi
 * ditolak guard di browser (mis. REPLACE() sebelum guard diperbaiki).
 */
const CONTENT_DIR = path.resolve(import.meta.dirname, "..", "..", "content", "chapters");

function collectValidatorSql(v: unknown, out: string[]): void {
  if (!v || typeof v !== "object") return;
  const node = v as { solution?: unknown; of?: unknown[] };
  if (typeof node.solution === "string") out.push(node.solution);
  for (const sub of node.of ?? []) collectValidatorSql(sub, out);
}

interface StepSource {
  id: string;
  validator: unknown;
  feedback?: { mistakes?: { sql: string }[] };
  hints: { insertSql?: string }[];
}

function collectChapterSql(dir: string): { label: string; sql: string }[] {
  const chapter = parseYaml(readFileSync(path.join(dir, "chapter.yaml"), "utf-8")) as { steps: StepSource[] };
  const out: { label: string; sql: string }[] = [];
  for (const step of chapter.steps) {
    const solutions: string[] = [];
    collectValidatorSql(step.validator, solutions);
    for (const sql of solutions) out.push({ label: `${step.id} solusi`, sql });
    for (const m of step.feedback?.mistakes ?? []) out.push({ label: `${step.id} jebakan`, sql: m.sql });
    // Kerangka boleh berupa potongan yang disambung ke query sebelumnya
    // (mis. "ORDER BY ____"); hanya query utuh yang diperiksa.
    for (const h of step.hints) {
      if (h.insertSql && /^\s*(select|with)\b/i.test(h.insertSql)) {
        out.push({ label: `${step.id} petunjuk`, sql: h.insertSql });
      }
    }
  }
  const testsPath = path.join(dir, "tests.yaml");
  if (existsSync(testsPath)) {
    const tests = parseYaml(readFileSync(testsPath, "utf-8")) as {
      steps?: Record<string, { pass?: string[]; fail?: string[] }>;
    };
    for (const [stepId, spec] of Object.entries(tests.steps ?? {})) {
      for (const sql of [...(spec.pass ?? []), ...(spec.fail ?? [])]) out.push({ label: `${stepId} tests.yaml`, sql });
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
        .map(({ label, sql }) => ({ label, sql, result: checkQueryGuard(sql) }))
        .filter((r) => !r.result.ok)
        .map((r) => `${r.label}: ${r.sql.trim().slice(0, 80)}`);
      expect(rejected).toEqual([]);
    });
  }
});
