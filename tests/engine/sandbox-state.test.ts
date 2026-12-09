import { describe, expect, it } from "vitest";
import type { ChapterManifest, CompiledStep } from "@/engine/content/manifest";
import { obfuscateText } from "@/engine/content/obfuscate";
import {
  completedWriteStepIds,
  isSandboxRecordUsable,
  isWriteStep,
  replayStatements,
  sameBytes,
  type SandboxRecord,
} from "@/engine/sandbox/state";

const SALT = "garam-uji";

function readStep(id: string): CompiledStep {
  return {
    id,
    validator: { type: "keyColumn", column: "x", compare: "set", fingerprint: "f" },
    hints: [],
  } as unknown as CompiledStep;
}

function writeStep(id: string, hint4?: string): CompiledStep {
  return {
    id,
    validator: {
      type: "all",
      of: [
        { type: "tableState", check: "c", fingerprint: "f", options: {}, expectedRows: 1 },
        { type: "queryUses", require: ["insert-select"], forbid: [], requireTables: [], severity: "block", message: "m" },
      ],
    },
    hints: hint4 === undefined ? [] : [{ level: 4, kind: "solution", body: "", insertSql: obfuscateText(hint4, SALT) }],
  } as unknown as CompiledStep;
}

const steps = [
  writeStep("tulis-1", "INSERT INTO a VALUES (1);"),
  readStep("baca-2"),
  writeStep("tulis-3", "INSERT INTO a VALUES (2);\nINSERT INTO a SELECT 3;"),
];
const manifest = {
  id: "s2-ch01-uji",
  steps,
  database: { sha256: "sha-awal" },
  build: { salt: SALT },
} as unknown as ChapterManifest;

function record(overrides: Partial<SandboxRecord> = {}): SandboxRecord {
  return {
    chapterId: "s2-ch01-uji",
    dbSha256: "sha-awal",
    completedWriteStepIds: ["tulis-1"],
    bytes: new Uint8Array([1, 2, 3]),
    checkpoint: new Uint8Array([1, 2]),
    updatedAt: 0,
    ...overrides,
  };
}

describe("langkah tulis", () => {
  it("dikenali dari tableState, termasuk di dalam 'all'", () => {
    expect(steps.map(isWriteStep)).toEqual([true, false, true]);
  });

  it("completedWriteStepIds hanya langkah tulis yang selesai, urut bab", () => {
    expect(completedWriteStepIds(steps, new Set(["tulis-3", "baca-2", "tulis-1"]))).toEqual(["tulis-1", "tulis-3"]);
  });
});

describe("isSandboxRecordUsable", () => {
  const done = new Set(["tulis-1", "baca-2"]);

  it("simpanan cocok dipakai", () => {
    expect(isSandboxRecordUsable(record(), manifest, done)).toBe(true);
  });

  it("ditolak bila tidak ada, bab lain, atau database awal berubah", () => {
    expect(isSandboxRecordUsable(undefined, manifest, done)).toBe(false);
    expect(isSandboxRecordUsable(record({ chapterId: "lain" }), manifest, done)).toBe(false);
    expect(isSandboxRecordUsable(record({ dbSha256: "sha-baru" }), manifest, done)).toBe(false);
  });

  it("ditolak bila isinya kosong", () => {
    expect(isSandboxRecordUsable(record({ bytes: new Uint8Array() }), manifest, done)).toBe(false);
    expect(isSandboxRecordUsable(record({ checkpoint: new Uint8Array() }), manifest, done)).toBe(false);
  });

  it("ditolak bila langkah tulis yang selesai tidak sama dengan progres", () => {
    expect(isSandboxRecordUsable(record(), manifest, new Set(["tulis-1", "tulis-3"]))).toBe(false);
    expect(isSandboxRecordUsable(record({ completedWriteStepIds: [] }), manifest, done)).toBe(false);
  });
});

describe("replayStatements", () => {
  it("memutar ulang Petunjuk 4 langkah tulis yang selesai, per statement", () => {
    expect(replayStatements(manifest, new Set(["tulis-1", "baca-2", "tulis-3"]))).toEqual([
      "INSERT INTO a VALUES (1)",
      "INSERT INTO a VALUES (2)",
      "INSERT INTO a SELECT 3",
    ]);
    expect(replayStatements(manifest, new Set(["baca-2"]))).toEqual([]);
  });

  it("gagal keras bila langkah tulis tidak punya Petunjuk 4", () => {
    const broken = { ...manifest, steps: [writeStep("tanpa-petunjuk")] } as unknown as ChapterManifest;
    expect(() => replayStatements(broken, new Set(["tanpa-petunjuk"]))).toThrow(/Petunjuk 4/);
  });
});

describe("sameBytes", () => {
  it("membandingkan isi, bukan referensi", () => {
    expect(sameBytes(new Uint8Array([1, 2]), new Uint8Array([1, 2]))).toBe(true);
    expect(sameBytes(new Uint8Array([1, 2]), new Uint8Array([1, 3]))).toBe(false);
    expect(sameBytes(new Uint8Array([1]), new Uint8Array([1, 2]))).toBe(false);
    expect(sameBytes(undefined, new Uint8Array([1]))).toBe(false);
  });
});
