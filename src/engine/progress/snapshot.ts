/**
 * Pemetaan dua arah antara state sesi (Zustand, src/stores/investigation.ts)
 * dan `ChapterProgress` tersimpan (docs/02-arsitektur.md §9.1, §9.3). Fungsi
 * murni: modul ini tidak menyentuh Dexie sama sekali — pemanggil (store)
 * yang menulis/membaca lewat `ProgressRepository` (src/infra/storage).
 *
 * Aturan skor & waktu (B2, B5, §9.2):
 * - Skor dibekukan begitu laporan benar: step yang selesai SETELAH laporan
 *   benar tidak menambah poin, dan snapshot berikutnya untuk run yang sama
 *   memakai ulang skor/bintang/waktu dari snapshot sebelumnya (`previous`).
 * - `timeSpentMs` berhenti di `report.solvedAt`.
 * - `score.best`/`bestStars` = maksimum dari run yang SELESAI saja (skor run
 *   yang belum ditutup masih bisa turun karena salah tuduh, jadi tidak boleh
 *   menjadi "terbaik"). Main ulang (`resetForReplay`) mempertahankan best
 *   dan `firstSolvedAt` supaya bab berikutnya tetap terbuka.
 */
import type { ChapterId, ScoringSpec, StepId } from "../content/types";
import type { HintState } from "../hints/machine";
import { computeChapterScore, type StepScoreInput } from "../scoring/score";
import { hasBeenSolved } from "./chapter-status";
import { createEmptyStepProgress, type ChapterProgress, type ChapterStatus, type ReportLogEntry, type StepProgress } from "./types";

export interface ManifestForSnapshot {
  id: ChapterId;
  version: string;
  steps: { id: StepId }[];
  scoring: Pick<ScoringSpec, "maxScore" | "hintPenaltyPct" | "wrongReportPenaltyPct" | "starsThresholdPct">;
}

export interface StepRuntimeSnapshotInput {
  completed: boolean;
  runs: number;
  failedRuns: number;
  errorRuns: number;
  hint: Pick<HintState, "revealed" | "hintOpenedAt" | "failedSinceLastHint">;
  points: number;
  solvedSql?: string;
  startedAt?: number;
  completedAt?: number;
}

export interface ReportRuntimeSnapshotInput {
  attempts: number;
  wrongAttempts: number;
  cooldownUntil?: number;
  log: ReportLogEntry[];
  solvedAt?: number;
}

export interface BuildChapterProgressInput {
  manifest: ManifestForSnapshot;
  steps: Record<StepId, StepRuntimeSnapshotInput>;
  completedStepIds: ReadonlySet<StepId>;
  activeStepId: StepId | undefined;
  report: ReportRuntimeSnapshotInput;
  solved: boolean;
  startedAt: number;
  now: number;
  /** Snapshot tersimpan sebelumnya untuk chapter ini (untuk membekukan skor/waktu & menjaga best). */
  previous?: PreviousProgressForSnapshot;
}

export type PreviousProgressForSnapshot = Pick<
  ChapterProgress,
  "chapterId" | "status" | "score" | "timeSpentMs" | "completedAt" | "firstSolvedAt"
> & { report: Pick<ChapterProgress["report"], "solvedAt"> };

/**
 * Input `computeChapterScore`: step dihitung selesai hanya bila selesai
 * SEBELUM (atau tepat saat) laporan benar `solvedAt` (B2). Tanpa `solvedAt`
 * (belum ditutup) semua step selesai dihitung.
 */
export function stepScoreInputs(
  manifestSteps: readonly { id: StepId }[],
  steps: Readonly<Record<StepId, Pick<StepRuntimeSnapshotInput, "hint" | "completedAt"> | undefined>>,
  completedStepIds: ReadonlySet<StepId>,
  solvedAt: number | undefined
): StepScoreInput[] {
  return manifestSteps.map((s) => {
    const runtime = steps[s.id];
    const completedAt = runtime?.completedAt;
    const countedBeforeSolve = solvedAt === undefined || completedAt === undefined || completedAt <= solvedAt;
    return {
      completed: completedStepIds.has(s.id) && countedBeforeSolve,
      hintsRevealed: runtime?.hint.revealed ?? 0,
    };
  });
}

/** Kapan bab ini pertama kali ditutup (kompatibel dengan data lama tanpa `firstSolvedAt`). */
export function firstSolvedAtOf(
  p: Pick<ChapterProgress, "status" | "firstSolvedAt" | "completedAt"> & { report: Pick<ChapterProgress["report"], "solvedAt"> }
): number | undefined {
  if (p.firstSolvedAt !== undefined) return p.firstSolvedAt;
  if (p.status === "solved") return p.report.solvedAt ?? p.completedAt;
  return undefined;
}

function chapterStatusFor(solved: boolean, anyStarted: boolean): ChapterStatus {
  if (solved) return "solved";
  return anyStarted ? "in-progress" : "available";
}

/** Runtime -> tersimpan. Dipanggil setelah setiap aksi yang berdampak skor/penalti (§9.3). */
export function buildChapterProgress(input: BuildChapterProgressInput): ChapterProgress {
  const { manifest, steps, completedStepIds, activeStepId, report, solved, startedAt, now } = input;

  const stepEntries: Record<StepId, StepProgress> = {};
  let totalRuns = 0;
  for (const step of manifest.steps) {
    const runtime = steps[step.id];
    if (!runtime) {
      stepEntries[step.id] = createEmptyStepProgress();
      continue;
    }
    totalRuns += runtime.runs;
    stepEntries[step.id] = {
      status: runtime.completed ? "completed" : "active",
      runs: runtime.runs,
      failedRuns: runtime.failedRuns,
      errorRuns: runtime.errorRuns,
      hintsRevealed: runtime.hint.revealed,
      hintOpenedAt: runtime.hint.hintOpenedAt,
      failedSinceLastHint: runtime.hint.failedSinceLastHint,
      assisted: runtime.hint.revealed >= 4,
      points: runtime.points,
      solvedSql: runtime.solvedSql,
      startedAt: runtime.startedAt,
      completedAt: runtime.completedAt,
    };
  }

  const prev = input.previous && input.previous.chapterId === manifest.id ? input.previous : undefined;
  const solvedAt = solved ? (report.solvedAt ?? now) : undefined;

  // Run yang sama sudah tersimpan sebagai "solved" -> skor, bintang & waktu beku (B2).
  const frozen =
    solved && prev?.status === "solved" && prev.report.solvedAt !== undefined && prev.report.solvedAt === report.solvedAt
      ? prev
      : undefined;

  let current: number;
  let stars: ChapterProgress["score"]["stars"];
  let timeSpentMs: number;
  let completedAt: number | undefined;
  if (frozen) {
    current = frozen.score.current;
    stars = frozen.score.stars;
    timeSpentMs = frozen.timeSpentMs;
    completedAt = frozen.completedAt ?? solvedAt;
  } else {
    const scoreResult = computeChapterScore(
      stepScoreInputs(manifest.steps, steps, completedStepIds, solvedAt),
      report.wrongAttempts,
      solved,
      manifest.scoring
    );
    current = scoreResult.score;
    stars = scoreResult.stars;
    timeSpentMs = Math.max(0, (solvedAt ?? now) - startedAt);
    completedAt = solvedAt;
  }

  const prevSolved = prev !== undefined && hasBeenSolved(prev);
  let best = prevSolved ? prev.score.best : 0;
  let bestStars: ChapterProgress["score"]["stars"] = prevSolved ? (prev.score.bestStars ?? prev.score.stars) : 0;
  if (solved && (!prevSolved || current > best)) {
    best = current;
    bestStars = stars;
  }

  const firstSolvedAt = (prev ? firstSolvedAtOf(prev) : undefined) ?? solvedAt;
  const anyStarted = completedStepIds.size > 0 || totalRuns > 0;

  return {
    chapterId: manifest.id,
    contentVersion: manifest.version,
    status: chapterStatusFor(solved, anyStarted),
    currentStepId: activeStepId ?? null,
    steps: stepEntries,
    report: {
      attempts: report.attempts,
      wrongAttempts: report.wrongAttempts,
      cooldownUntil: report.cooldownUntil,
      log: report.log,
      solvedAt: report.solvedAt,
    },
    score: {
      current,
      best,
      max: manifest.scoring.maxScore,
      stars,
      bestStars,
    },
    timeSpentMs,
    runs: totalRuns,
    startedAt,
    completedAt,
    firstSolvedAt,
    updatedAt: now,
  };
}

/**
 * "Ulangi Bab" (§9.2 replay): mulai run baru — step, petunjuk, laporan, skor
 * berjalan, waktu & jumlah run di-reset — tetapi `firstSolvedAt` dan skor
 * terbaik dipertahankan, sehingga bab berikutnya tetap terbuka (B4) dan Papan
 * Kasus tetap menampilkan skor terbaik. Draf editor dihapus terpisah oleh
 * pemanggil (`clearDraftsForChapter`).
 */
export function resetForReplay(progress: ChapterProgress, now: number): ChapterProgress {
  const solvedBefore = hasBeenSolved(progress);
  return {
    chapterId: progress.chapterId,
    contentVersion: progress.contentVersion,
    status: "available",
    currentStepId: null,
    steps: {},
    report: { attempts: 0, wrongAttempts: 0, log: [] },
    score: {
      current: 0,
      best: solvedBefore ? progress.score.best : 0,
      bestStars: solvedBefore ? (progress.score.bestStars ?? progress.score.stars) : 0,
      max: progress.score.max,
      stars: 0,
    },
    timeSpentMs: 0,
    runs: 0,
    firstSolvedAt: firstSolvedAtOf(progress),
    updatedAt: now,
  };
}

/** Tersimpan -> HintState runtime. Field yang tidak dipersist (pacer tawaran) direset ke default aman. */
export function hintStateFromStepProgress(sp: Pick<StepProgress, "status" | "hintsRevealed" | "hintOpenedAt" | "failedSinceLastHint" | "startedAt">, now: number): HintState {
  return {
    status: sp.status === "completed" ? "done" : "idle",
    revealed: sp.hintsRevealed,
    hintOpenedAt: sp.hintOpenedAt,
    failedSinceLastHint: sp.failedSinceLastHint,
    consecutiveErrors: 0,
    stepStartedAt: sp.startedAt ?? now,
    lastActivityAt: now,
    offerCooldownUntil: 0,
  };
}
