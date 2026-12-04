import { describe, expect, it } from "vitest";
import {
  buildChapterProgress,
  firstSolvedAtOf,
  hintStateFromStepProgress,
  resetForReplay,
  stepScoreInputs,
  type BuildChapterProgressInput,
  type ManifestForSnapshot,
} from "@/engine/progress/snapshot";
import { hasBeenSolved } from "@/engine/progress/chapter-status";
import { DEFAULT_SCORING } from "@/engine/content/types";
import { createEmptyStepProgress } from "@/engine/progress/types";

const manifest: ManifestForSnapshot = {
  id: "ch01-raibnya-batik-tulis-sang-maestro",
  version: "1.0.0",
  steps: [{ id: "step-1" }, { id: "step-2" }],
  scoring: DEFAULT_SCORING,
};

function emptyRuntime() {
  return {
    completed: false,
    runs: 0,
    failedRuns: 0,
    errorRuns: 0,
    hint: { revealed: 0 as const, hintOpenedAt: [], failedSinceLastHint: 0 },
    points: 0,
  };
}

describe("buildChapterProgress", () => {
  it("status 'available' saat belum ada step yang dimulai/selesai", () => {
    const progress = buildChapterProgress({
      manifest,
      steps: {},
      completedStepIds: new Set(),
      activeStepId: "step-1",
      report: { attempts: 0, wrongAttempts: 0, log: [] },
      solved: false,
      startedAt: 1000,
      now: 1000,
    });
    expect(progress.status).toBe("available");
    expect(progress.chapterId).toBe(manifest.id);
    expect(progress.contentVersion).toBe("1.0.0");
    expect(progress.currentStepId).toBe("step-1");
    expect(progress.steps["step-1"]).toEqual(createEmptyStepProgress());
  });

  it("status 'in-progress' begitu satu step punya run, walau belum selesai", () => {
    const progress = buildChapterProgress({
      manifest,
      steps: { "step-1": { ...emptyRuntime(), runs: 1, failedRuns: 1 } },
      completedStepIds: new Set(),
      activeStepId: "step-1",
      report: { attempts: 0, wrongAttempts: 0, log: [] },
      solved: false,
      startedAt: 1000,
      now: 2000,
    });
    expect(progress.status).toBe("in-progress");
    expect(progress.timeSpentMs).toBe(1000);
    expect(progress.runs).toBe(1);
  });

  it("menghitung poin & bintang lewat computeChapterScore yang sama dengan skor live", () => {
    const progress = buildChapterProgress({
      manifest,
      steps: {
        "step-1": { ...emptyRuntime(), completed: true, points: 500 },
        "step-2": { ...emptyRuntime(), completed: true, points: 500 },
      },
      completedStepIds: new Set(["step-1", "step-2"]),
      activeStepId: "step-2",
      report: { attempts: 1, wrongAttempts: 0, log: [] },
      solved: true,
      startedAt: 0,
      now: 5000,
    });
    expect(progress.status).toBe("solved");
    expect(progress.score.current).toBe(1000);
    expect(progress.score.best).toBe(1000);
    expect(progress.score.stars).toBe(3);
    expect(progress.completedAt).toBe(5000);
  });

  it("penalti salah tuduh mengurangi skor tersimpan", () => {
    const progress = buildChapterProgress({
      manifest,
      steps: {
        "step-1": { ...emptyRuntime(), completed: true, points: 500 },
        "step-2": { ...emptyRuntime(), completed: true, points: 500 },
      },
      completedStepIds: new Set(["step-1", "step-2"]),
      activeStepId: "step-2",
      report: { attempts: 2, wrongAttempts: 1, log: [] },
      solved: true,
      startedAt: 0,
      now: 5000,
    });
    // wrongReportPenaltyPct default 10% dari maxScore 1000 = 100
    expect(progress.score.current).toBe(900);
  });

  it("hintsRevealed & hintOpenedAt step dipetakan apa adanya dari HintState runtime", () => {
    const progress = buildChapterProgress({
      manifest,
      steps: {
        "step-1": {
          ...emptyRuntime(),
          hint: { revealed: 2, hintOpenedAt: [100, 200], failedSinceLastHint: 3 },
        },
      },
      completedStepIds: new Set(),
      activeStepId: "step-1",
      report: { attempts: 0, wrongAttempts: 0, log: [] },
      solved: false,
      startedAt: 0,
      now: 0,
    });
    const step1 = progress.steps["step-1"]!;
    expect(step1.hintsRevealed).toBe(2);
    expect(step1.hintOpenedAt).toEqual([100, 200]);
    expect(step1.failedSinceLastHint).toBe(3);
    expect(step1.assisted).toBe(false); // hanya true bila Petunjuk 4 dibuka
  });
});

describe("hintStateFromStepProgress", () => {
  it("merekonstruksi field yang dipersist, mereset field sesi (pacer tawaran)", () => {
    const sp = {
      status: "active" as const,
      hintsRevealed: 3 as const,
      hintOpenedAt: [10, 20, 30],
      failedSinceLastHint: 1,
      startedAt: 500,
    };
    const hint = hintStateFromStepProgress(sp, 9999);
    expect(hint.status).toBe("idle");
    expect(hint.revealed).toBe(3);
    expect(hint.hintOpenedAt).toEqual([10, 20, 30]);
    expect(hint.failedSinceLastHint).toBe(1);
    expect(hint.stepStartedAt).toBe(500);
    expect(hint.consecutiveErrors).toBe(0);
    expect(hint.offerCooldownUntil).toBe(0);
  });

  it("status 'done' bila step sudah completed", () => {
    const hint = hintStateFromStepProgress(
      { status: "completed", hintsRevealed: 1, hintOpenedAt: [10], failedSinceLastHint: 0 },
      1000
    );
    expect(hint.status).toBe("done");
    expect(hint.stepStartedAt).toBe(1000); // fallback ke `now` bila startedAt tak ada
  });
});

function solvedInput(overrides: Partial<BuildChapterProgressInput> = {}): BuildChapterProgressInput {
  return {
    manifest,
    steps: {
      "step-1": { ...emptyRuntime(), completed: true, points: 500, completedAt: 100 },
      "step-2": { ...emptyRuntime(), completed: true, points: 500, completedAt: 200 },
    },
    completedStepIds: new Set(["step-1", "step-2"]),
    activeStepId: "step-2",
    report: { attempts: 1, wrongAttempts: 0, log: [], solvedAt: 1000 },
    solved: true,
    startedAt: 0,
    now: 1000,
    ...overrides,
  };
}

describe("buildChapterProgress — skor & waktu beku setelah kasus ditutup (B2, B5)", () => {
  it("timeSpentMs berhenti di solvedAt, tidak bertambah di penyimpanan berikutnya", () => {
    const atSolve = buildChapterProgress(solvedInput());
    expect(atSolve.timeSpentMs).toBe(1000);
    const later = buildChapterProgress(solvedInput({ now: 99_000, previous: atSolve }));
    expect(later.timeSpentMs).toBe(1000);
    // Tanpa `previous` (mis. data lama) tetap dihitung sampai solvedAt, bukan `now`.
    const noPrev = buildChapterProgress(solvedInput({ now: 99_000 }));
    expect(noPrev.timeSpentMs).toBe(1000);
    expect(noPrev.completedAt).toBe(1000);
  });

  it("step yang selesai SETELAH laporan benar tidak menambah skor", () => {
    const input = solvedInput({
      steps: {
        "step-1": { ...emptyRuntime(), completed: true, points: 500, completedAt: 100 },
        "step-2": { ...emptyRuntime(), completed: false },
      },
      completedStepIds: new Set(["step-1"]),
    });
    const atSolve = buildChapterProgress(input);
    expect(atSolve.score.current).toBe(500);

    const lateInput: BuildChapterProgressInput = {
      ...input,
      steps: { ...input.steps, "step-2": { ...emptyRuntime(), completed: true, points: 0, completedAt: 5000 } },
      completedStepIds: new Set(["step-1", "step-2"]),
      now: 5000,
    };
    const afterLateStep = buildChapterProgress({ ...lateInput, previous: atSolve });
    expect(afterLateStep.score.current).toBe(500);
    expect(afterLateStep.score.best).toBe(500);
    // Bahkan tanpa snapshot sebelumnya, step dengan completedAt > solvedAt tidak dihitung.
    expect(buildChapterProgress(lateInput).score.current).toBe(500);
  });

  it("petunjuk yang dibuka setelah kasus ditutup tidak mengubah skor beku", () => {
    const atSolve = buildChapterProgress(solvedInput());
    expect(atSolve.score.current).toBe(1000);
    const later = buildChapterProgress(
      solvedInput({
        steps: {
          "step-1": { ...emptyRuntime(), completed: true, points: 500, completedAt: 100, hint: { revealed: 4, hintOpenedAt: [1, 2, 3, 4], failedSinceLastHint: 0 } },
          "step-2": { ...emptyRuntime(), completed: true, points: 500, completedAt: 200 },
        },
        now: 2000,
        previous: atSolve,
      })
    );
    expect(later.score.current).toBe(1000);
    expect(later.score.stars).toBe(3);
  });

  it("firstSolvedAt diisi saat pertama kali ditutup dan dipertahankan", () => {
    const atSolve = buildChapterProgress(solvedInput());
    expect(atSolve.firstSolvedAt).toBe(1000);
    const unsolved = buildChapterProgress({
      ...solvedInput(),
      solved: false,
      report: { attempts: 0, wrongAttempts: 0, log: [] },
      previous: { ...atSolve, status: "in-progress", report: { solvedAt: undefined } },
    });
    expect(unsolved.firstSolvedAt).toBe(1000);
    expect(unsolved.completedAt).toBeUndefined();
  });
});

describe("buildChapterProgress — score.best", () => {
  it("run yang belum ditutup tidak menjadi 'best'", () => {
    const progress = buildChapterProgress({
      ...solvedInput(),
      solved: false,
      report: { attempts: 0, wrongAttempts: 0, log: [] },
    });
    expect(progress.score.current).toBe(1000);
    expect(progress.score.best).toBe(0);
  });

  it("best = maksimum run yang selesai; replay dengan skor lebih rendah tidak menurunkan best", () => {
    const firstRun = buildChapterProgress(solvedInput());
    expect(firstRun.score.best).toBe(1000);
    const replay = resetForReplay(firstRun, 2000);

    const replayInProgress = buildChapterProgress({
      ...solvedInput({ startedAt: 2000, now: 3000 }),
      solved: false,
      report: { attempts: 0, wrongAttempts: 0, log: [] },
      previous: replay,
    });
    expect(replayInProgress.score.best).toBe(1000);
    expect(replayInProgress.score.bestStars).toBe(3);

    const replaySolved = buildChapterProgress(
      solvedInput({
        report: { attempts: 3, wrongAttempts: 2, log: [], solvedAt: 4000 },
        startedAt: 2000,
        now: 4000,
        previous: replayInProgress,
      })
    );
    expect(replaySolved.score.current).toBe(800);
    expect(replaySolved.score.best).toBe(1000);
    expect(replaySolved.score.bestStars).toBe(3);
    expect(replaySolved.score.stars).toBe(2);
    expect(replaySolved.timeSpentMs).toBe(2000);
    expect(replaySolved.firstSolvedAt).toBe(1000);
  });

  it("replay dengan skor lebih tinggi menaikkan best", () => {
    const firstRun = buildChapterProgress(solvedInput({ report: { attempts: 2, wrongAttempts: 1, log: [], solvedAt: 1000 } }));
    expect(firstRun.score.best).toBe(900);
    const replaySolved = buildChapterProgress(
      solvedInput({ report: { attempts: 1, wrongAttempts: 0, log: [], solvedAt: 5000 }, startedAt: 4000, now: 5000, previous: resetForReplay(firstRun, 4000) })
    );
    expect(replaySolved.score.best).toBe(1000);
    expect(replaySolved.score.bestStars).toBe(3);
  });
});

describe("resetForReplay", () => {
  it("mereset run berjalan tetapi mempertahankan firstSolvedAt & skor terbaik", () => {
    const solved = buildChapterProgress(solvedInput({ report: { attempts: 2, wrongAttempts: 1, log: [], solvedAt: 1000 } }));
    const reset = resetForReplay(solved, 7000);
    expect(reset.status).toBe("available");
    expect(reset.steps).toEqual({});
    expect(reset.currentStepId).toBeNull();
    expect(reset.report).toEqual({ attempts: 0, wrongAttempts: 0, log: [] });
    expect(reset.score).toEqual({ current: 0, best: 900, bestStars: 3, max: 1000, stars: 0 });
    expect(reset.timeSpentMs).toBe(0);
    expect(reset.runs).toBe(0);
    expect(reset.startedAt).toBeUndefined();
    expect(reset.firstSolvedAt).toBe(1000);
    expect(reset.updatedAt).toBe(7000);
    // Bab tetap terhitung "pernah ditutup" -> bab berikutnya tetap terbuka.
    expect(hasBeenSolved(reset)).toBe(true);
  });

  it("data lama tanpa firstSolvedAt: diambil dari report.solvedAt", () => {
    const legacy = { ...buildChapterProgress(solvedInput()), firstSolvedAt: undefined };
    expect(firstSolvedAtOf(legacy)).toBe(1000);
    expect(resetForReplay(legacy, 2000).firstSolvedAt).toBe(1000);
  });
});

describe("stepScoreInputs", () => {
  it("hanya menghitung step yang selesai sebelum/tepat saat solvedAt", () => {
    const steps = {
      "step-1": { ...emptyRuntime(), completedAt: 100 },
      "step-2": { ...emptyRuntime(), completedAt: 300 },
    };
    const done = new Set(["step-1", "step-2"]);
    expect(stepScoreInputs(manifest.steps, steps, done, 200).map((s) => s.completed)).toEqual([true, false]);
    expect(stepScoreInputs(manifest.steps, steps, done, undefined).map((s) => s.completed)).toEqual([true, true]);
  });
});
