import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";
import { parse as parseYaml } from "yaml";
import { chapterSourceSchema } from "@/engine/content/schema.zod";

// Bab mode bukti (Season 2): satu kasus, foto bukti wajib, tanpa validator.
const S2CH01 = path.resolve(import.meta.dirname, "..", "..", "content", "chapters", "s2-03-berkas-yang-tak-pernah-tercatat", "chapter.yaml");
const source = () => parseYaml(readFileSync(S2CH01, "utf-8")) as Record<string, unknown> & { steps: Record<string, unknown>[] };

function issues(raw: unknown): string[] {
  const r = chapterSourceSchema.safeParse(raw);
  return r.success ? [] : r.error.issues.map((i) => i.message);
}

describe("skema bab mode bukti", () => {
  it("Bab 1 Season 2 lolos skema dan hanya membaca data", () => {
    const raw = source();
    expect(issues(raw)).toEqual([]);
    expect(raw.mode).toBe("bukti");
    expect(raw.sandbox).toBeUndefined();
  });

  it("menolak lebih dari satu langkah", () => {
    const raw = source();
    raw.steps = [raw.steps[0] as Record<string, unknown>, { ...raw.steps[0], id: "kedua" }];
    expect(issues(raw)).toContain("Bab mode 'bukti' berisi tepat SATU langkah (kasus).");
  });

  it("menolak validator dan langkah tanpa foto", () => {
    const raw = source();
    const step = { ...raw.steps[0], validator: { type: "singleValue", solution: "SELECT 1" } } as Record<string, unknown>;
    delete step.evidence;
    raw.steps = [step];
    const found = issues(raw);
    expect(found).toContain("Langkah bab mode 'bukti' tidak punya validator: kasus dinilai dari laporan.");
    expect(found).toContain("Langkah bab mode 'bukti' wajib punya foto bukti (evidence).");
  });

  it("menolak mode tulis", () => {
    const raw = { ...source(), sandbox: { allow: ["insert"] } };
    expect(issues(raw)).toContain("Bab mode 'bukti' hanya membaca data: 'sandbox' tidak boleh dipakai.");
  });

  it("bab biasa tetap wajib punya validator", () => {
    const raw = source();
    delete raw.mode;
    expect(issues(raw)).toContain("validator wajib diisi.");
  });
});
