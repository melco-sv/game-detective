import { beforeEach, describe, expect, it, vi } from "vitest";
import type { ChapterManifest } from "@/engine/content/manifest";
import { DEFAULT_SCORING } from "@/engine/content/types";
import type { ChapterProgress } from "@/engine/progress/types";
import type { RunOutcome } from "@/engine/sql/types";

// Store Zustand diuji tanpa Dexie/IndexedDB: repositori progres & draf
// diganti in-memory, validator diganti aturan teks sederhana ("BENAR").
const mem = vi.hoisted(() => ({ stored: undefined as ChapterProgress | undefined, validatedSql: [] as string[] }));

vi.mock("@/infra/storage/progress-repository", () => ({
  progressRepository: {
    get: async () => mem.stored,
    put: async (p: ChapterProgress) => {
      mem.stored = p;
    },
  },
}));
vi.mock("@/infra/storage/drafts", () => ({
  listDraftsForChapter: async () => [],
  putDraft: async () => {},
}));
vi.mock("@/engine/validation/validators", () => ({
  evaluateValidator: (_v: unknown, _fp: unknown, meta: { sql: string }) => {
    mem.validatedSql.push(meta.sql);
    return { correct: meta.sql.includes("BENAR") };
  },
}));
vi.mock("@/engine/assistant/diagnosis", () => ({ diagnoseWrongResult: () => "salah" }));
vi.mock("@/engine/validation/suspect", () => ({
  verifySuspectsLocal: async (_id: string, _r: unknown, names: string[]) => ({ correct: names[0] === "Pelaku" }),
}));

const { useInvestigationStore } = await import("@/stores/investigation");

function step(id: string) {
  return { id, title: id, story: "", objective: "", concepts: [], points: 500, hints: [], validator: {}, feedback: {} };
}

const manifest = {
  id: "ch-test",
  version: "1.0.0",
  steps: [step("s1"), step("s2"), step("s3")],
  database: { tables: [] },
  scoring: { ...DEFAULT_SCORING, maxScore: 1500 },
  report: {},
} as unknown as ChapterManifest;

const okOutcome: RunOutcome = {
  ok: true,
  result: {
    columns: [],
    rows: [],
    totalRows: 0,
    truncated: false,
    overValidateCap: false,
    durationMs: 1,
    tablesRead: [],
    functionsUsed: [],
    fingerprints: { ordered: "", perColumn: {} },
  },
};

const store = () => useInvestigationStore.getState();

async function solveStep(stepId: string) {
  store().setSql(stepId, "SELECT 'BENAR'");
  store().beginRun(stepId);
  store().applyRunOutcome(stepId, okOutcome);
}

beforeEach(async () => {
  mem.stored = undefined;
  mem.validatedSql = [];
  await store().loadChapter(manifest);
});

describe("investigationStore — query yang dijalankan (bug 5)", () => {
  it("hasil dinilai terhadap SQL saat run dimulai, bukan isi editor saat hasil tiba", () => {
    store().setSql("s1", "SELECT 'BENAR'");
    store().beginRun("s1");
    store().setSql("s1", "SELECT 'diketik selama run'");
    store().applyRunOutcome("s1", okOutcome);
    expect(mem.validatedSql).toEqual(["SELECT 'BENAR'"]);
    expect(store().steps["s1"]!.completed).toBe(true);
    expect(store().steps["s1"]!.solvedSql).toBe("SELECT 'BENAR'");
    expect(store().steps["s1"]!.sql).toBe("SELECT 'diketik selama run'");
  });

  it("override sql eksplisit di beginRun dipakai (mis. 'Jalankan ulang' dari catatan)", () => {
    store().setSql("s1", "SELECT 'editor'");
    store().beginRun("s1", "SELECT 'BENAR dari catatan'");
    store().applyRunOutcome("s1", okOutcome);
    expect(store().steps["s1"]!.solvedSql).toBe("SELECT 'BENAR dari catatan'");
  });
});

describe("investigationStore — navigasi step (bug 1)", () => {
  it("kembali ke step selesai tidak mengunci frontier", async () => {
    await solveStep("s1");
    expect(store().activeStepId).toBe("s2");
    store().setActiveStep("s1");
    expect(store().activeStepId).toBe("s1");
    store().setActiveStep("s2");
    expect(store().activeStepId).toBe("s2");
    // Step sesudah frontier tetap terkunci.
    store().setActiveStep("s3");
    expect(store().activeStepId).toBe("s2");
  });
});

describe("investigationStore — skor beku (bug 2)", () => {
  it("petunjuk tidak bisa dibuka di step yang sudah selesai", async () => {
    await solveStep("s1");
    store().dispatchHint("s1", { type: "REQUEST", now: 1 });
    store().dispatchHint("s1", { type: "CONFIRM", now: 2 });
    expect(store().steps["s1"]!.hintsRevealed).toBe(0);
    expect(store().steps["s1"]!.points).toBe(500);
  });

  it("step yang selesai setelah kasus ditutup tidak memberi poin; skor & waktu tidak berubah", async () => {
    await solveStep("s1");
    const res = await store().submitReport(["Pelaku"]);
    expect(res.correct).toBe(true);
    const atSolve = mem.stored!;
    expect(atSolve.status).toBe("solved");
    expect(atSolve.score.current).toBe(500);

    await solveStep("s2");
    expect(store().steps["s2"]!.points).toBe(0);
    store().dispatchHint("s3", { type: "REQUEST", now: Date.now() });
    expect(mem.stored!.score.current).toBe(500);
    expect(mem.stored!.score.best).toBe(500);
    expect(mem.stored!.timeSpentMs).toBe(atSolve.timeSpentMs);

    // Laporan kedua setelah ditutup tidak mengubah apa pun.
    await store().submitReport(["Pelaku"]);
    expect(mem.stored!.report.solvedAt).toBe(atSolve.report.solvedAt);
  });

  it("menjalankan ulang step selesai tidak mengubah poin/completedAt-nya", async () => {
    await solveStep("s1");
    const first = store().steps["s1"]!;
    await store().submitReport(["Pelaku"]);
    await solveStep("s1");
    expect(store().steps["s1"]!.points).toBe(first.points);
    expect(store().steps["s1"]!.completedAt).toBe(first.completedAt);
  });
});
