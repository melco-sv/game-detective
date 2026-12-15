"use client";

/**
 * investigationStore (Zustand) — chapter aktif, step aktif, teks editor per
 * step, hasil terakhir, status run (docs/02-arsitektur.md §2.5). Progres
 * (poin, petunjuk dibuka, laporan salah) dipersist ke Dexie (IndexedDB)
 * lewat `progressRepository` supaya "tahan reload" (§9.3); hasil query
 * (`lastColumns`/`lastRows`/dst.) sengaja TIDAK dipersist (§9.3, hasil besar
 * tidak disimpan). Draf editor per step dipersist terpisah dengan debounce
 * 500 ms lewat `putDraft`.
 */
import { create } from "zustand";
import { ulid } from "ulidx";
import type { ChapterManifest, CompiledStep } from "@/engine/content/manifest";
import type { Cell, ResultColumn, RunOutcome, WriteSummary } from "@/engine/sql/types";
import type { RunMeta } from "@/engine/validation/types";
import { evaluateValidator, findTableState } from "@/engine/validation/validators";
import { diagnoseWrongResult, diagnoseWrongState } from "@/engine/assistant/diagnosis";
import { translateSqlError } from "@/engine/assistant/error-translator";
import { createInitialHintState, hintReducer, type HintEvent, type HintState } from "@/engine/hints/machine";
import { onWrongReport } from "@/engine/report/policy";
import { verifySuspectsLocal } from "@/engine/validation/suspect";
import { computeChapterScore, computeStepPoints, type ChapterScoreResult } from "@/engine/scoring/score";
import { buildChapterProgress, hintStateFromStepProgress, stepScoreInputs } from "@/engine/progress/snapshot";
import { defaultActiveStepId, isStepSelectable } from "@/engine/progress/step-navigation";
import type { ChapterProgress, ReportLogEntry } from "@/engine/progress/types";
import { progressRepository } from "@/infra/storage/progress-repository";
import { listDraftsForChapter, putDraft } from "@/infra/storage/drafts";
import {
  activeTab,
  addTab as addEditorTab,
  closeTab as closeEditorTab,
  restoreTabs,
  selectTab as selectEditorTab,
  setActiveTabSql,
  type EditorTab,
  type EditorTabsState,
} from "./editor-tabs";

export type { EditorTab } from "./editor-tabs";

export interface RunFeedback {
  /** `info`: netral, tidak dihitung salah (mis. SELECT di langkah tulis, docs/04-season-2.md §4.2). */
  kind: "error" | "wrong" | "correct" | "info";
  message: string;
  raw?: string;
}

/** Hasil run terakhir sebuah tab editor (tidak dipersist, §9.3). */
export interface TabResult {
  /** SQL dari run terakhir yang selesai (dipakai "Simpan ke Catatan", karena editor bisa berisi banyak query). */
  lastSql?: string;
  feedback?: RunFeedback;
  lastColumns?: ResultColumn[];
  lastRows?: Cell[][];
  lastTotalRows?: number;
  lastTruncated?: boolean;
  lastDurationMs?: number;
  /** Akibat perintah tulis run terakhir (mode tulis). */
  lastWrite?: WriteSummary;
}

const TAB_RESULT_KEYS = [
  "lastSql",
  "feedback",
  "lastColumns",
  "lastRows",
  "lastTotalRows",
  "lastTruncated",
  "lastDurationMs",
  "lastWrite",
] as const satisfies readonly (keyof TabResult)[];

function pickTabResult(source: TabResult): TabResult {
  return Object.fromEntries(TAB_RESULT_KEYS.map((k) => [k, source[k]])) as TabResult;
}

/** Field hasil di level step = hasil tab aktif; `undefined` mengosongkan semuanya. */
function tabResultFields(result: TabResult | undefined): TabResult {
  return Object.fromEntries(TAB_RESULT_KEYS.map((k) => [k, result?.[k]])) as TabResult;
}

/**
 * Field `lastSql`/`feedback`/`last*` di level step selalu mencerminkan hasil
 * tab editor yang AKTIF; hasil semua tab disimpan di `resultsByTab`.
 */
export interface StepRuntime extends TabResult {
  /** Isi tab editor yang aktif (cermin dari `tabs`, dipakai sebagai default "jalankan"). */
  sql: string;
  /** Tab editor step ini: query_1.sql, query_2.sql, … (minimal satu). */
  tabs: EditorTab[];
  activeTabId: string;
  /** Hasil run terakhir per tab (id tab → hasil). */
  resultsByTab: Record<string, TabResult>;
  /** Tab tempat run yang sedang berlangsung dimulai; hasilnya masuk ke tab ini. */
  runningTabId?: string;
  runs: number;
  failedRuns: number;
  errorRuns: number;
  completed: boolean;
  hintsRevealed: 0 | 1 | 2 | 3 | 4;
  hint: HintState;
  points: number;
  running: boolean;
  /** SQL yang BENAR-BENAR dijalankan oleh run yang sedang berlangsung (ditangkap di `beginRun`). */
  runningSql?: string;
  solvedSql?: string;
  startedAt?: number;
  completedAt?: number;
}

export interface ReportRuntimeState {
  attempts: number;
  wrongAttempts: number;
  cooldownUntil?: number;
  lastAlert?: { level: 1 | 2 | 3; note?: string };
  log: ReportLogEntry[];
  solvedAt?: number;
}

/** Info tambahan sebuah run yang memakai sheet buatan pemain. */
export interface RunContext {
  /** Teks untuk deteksi konsep `queryUses` (query pemain + isi sheet buatan yang dipakai). */
  analysisSql?: string;
  /** Nama & kolom sheet buatan, supaya saran nama di pesan error ikut menyebutnya. */
  extraTables?: readonly string[];
  extraColumns?: readonly string[];
  /**
   * Langkah tulis: sidik query pemeriksa `tableState` setelah perintah tulis
   * pemain tersimpan (dihitung halaman lewat engine, docs/04-season-2.md §4.2).
   */
  state?: RunMeta["state"];
}

/** Hasil `submitReport`. `blocked`: ditolak sebelum dinilai (syarat belum lengkap, E7), tidak dihitung percobaan. */
export interface ReportSubmitResult {
  correct: boolean;
  note?: string;
  blocked?: boolean;
}

interface InvestigationState {
  manifest?: ChapterManifest;
  activeStepId?: string;
  completedStepIds: Set<string>;
  steps: Record<string, StepRuntime>;
  report: ReportRuntimeState;
  solved: boolean;
  finalScore?: ChapterScoreResult;
  /** Epoch ms saat chapter ini PERTAMA kali dimulai (tahan reload; §9.1 ChapterProgress.startedAt). */
  startedAt?: number;
}

interface InvestigationActions {
  loadChapter: (manifest: ChapterManifest) => Promise<void>;
  setActiveStep: (stepId: string) => void;
  /** Ubah isi tab editor yang AKTIF di step ini. */
  setSql: (stepId: string, sql: string) => void;
  addTab: (stepId: string) => void;
  closeTab: (stepId: string, tabId: string) => void;
  selectTab: (stepId: string, tabId: string) => void;
  /** `sql`: teks yang benar-benar dikirim ke engine (default: isi editor saat ini). */
  beginRun: (stepId: string, sql?: string) => void;
  /**
   * `executedSql`: teks yang dijalankan pemain; default yang ditangkap
   * `beginRun`, bukan isi editor saat hasil tiba. `context` diisi bila query
   * memakai sheet buatan (lihat src/engine/sql/saved-sheets.ts).
   */
  applyRunOutcome: (stepId: string, outcome: RunOutcome, executedSql?: string, context?: RunContext) => void;
  dispatchHint: (stepId: string, event: HintEvent) => void;
  /** Pesan netral dari sistem untuk tab aktif step ini (mis. "database dikembalikan ke awal langkah"). */
  showNotice: (stepId: string, message: string) => void;
  submitReport: (names: string[]) => Promise<ReportSubmitResult>;
}

type InvestigationStore = InvestigationState & InvestigationActions;

function firstIncompleteStepId(steps: CompiledStep[], completed: Set<string>): string | undefined {
  return defaultActiveStepId(steps, completed);
}

/** Event yang bisa MEMBUKA petunjuk (dan menambah penalti). */
const HINT_OPENING_EVENTS: ReadonlySet<HintEvent["type"]> = new Set(["REQUEST", "CONFIRM"]);

/** Timer debounce draf per (chapterId, stepId) — modul-scope, sengaja tidak masuk state Zustand. */
const draftDebounce = new Map<string, ReturnType<typeof setTimeout>>();
const DRAFT_DEBOUNCE_MS = 500;

export const useInvestigationStore = create<InvestigationStore>()((set, get) => {
  /**
   * Snapshot terakhir yang ditulis/dibaca untuk chapter aktif. Diteruskan ke
   * `buildChapterProgress` sebagai `previous` supaya skor/waktu beku setelah
   * kasus ditutup dan `score.best`/`firstSolvedAt` tidak hilang.
   */
  let lastSaved: ChapterProgress | undefined;

  /**
   * Simpan draf editor (semua tab) dengan debounce. Isi dibaca dari state
   * saat timer berbunyi, jadi ketikan cepat + ganti tab tetap tersimpan utuh.
   */
  function scheduleDraftSave(stepId: string) {
    const manifest = get().manifest;
    if (!manifest) return;
    const key = `${manifest.id}:${stepId}`;
    const existing = draftDebounce.get(key);
    if (existing) clearTimeout(existing);
    draftDebounce.set(
      key,
      setTimeout(() => {
        draftDebounce.delete(key);
        const state = get();
        const runtime = state.steps[stepId];
        if (state.manifest?.id !== manifest.id || !runtime) return;
        void putDraft(manifest.id, stepId, runtime.sql, { tabs: runtime.tabs, activeTabId: runtime.activeTabId });
      }, DRAFT_DEBOUNCE_MS)
    );
  }

  /**
   * Simpan runtime step hasil sebuah run. Hasilnya dicatat untuk tab tempat
   * run dimulai; bila pemain sudah pindah tab selama run berjalan, field
   * hasil di level step tetap menampilkan hasil tab yang sedang dibuka.
   */
  function commitRun(stepId: string, next: StepRuntime, extra?: Partial<InvestigationState>) {
    const targetTabId = next.runningTabId ?? next.activeTabId;
    const resultsByTab = { ...next.resultsByTab, [targetTabId]: pickTabResult(next) };
    const visible = targetTabId === next.activeTabId ? {} : tabResultFields(resultsByTab[next.activeTabId]);
    set((s) => ({
      ...extra,
      steps: { ...s.steps, [stepId]: { ...next, ...visible, resultsByTab, runningTabId: undefined } },
    }));
  }

  /** Terapkan perubahan tab ke runtime step, jaga `sql` tetap = isi tab aktif, lalu jadwalkan simpan draf. */
  function updateTabs(stepId: string, change: (tabs: EditorTabsState) => EditorTabsState) {
    const runtime = get().steps[stepId];
    if (!runtime) return;
    const next = change({ tabs: runtime.tabs, activeTabId: runtime.activeTabId });
    if (next.tabs === runtime.tabs && next.activeTabId === runtime.activeTabId) return;
    const resultsByTab = Object.fromEntries(
      Object.entries(runtime.resultsByTab).filter(([id]) => next.tabs.some((t) => t.id === id))
    );
    const results = next.activeTabId === runtime.activeTabId ? {} : tabResultFields(resultsByTab[next.activeTabId]);
    set((state) => ({
      steps: {
        ...state.steps,
        [stepId]: {
          ...state.steps[stepId]!,
          ...results,
          resultsByTab,
          tabs: next.tabs,
          activeTabId: next.activeTabId,
          sql: activeTab(next).sql,
        },
      },
    }));
    scheduleDraftSave(stepId);
  }

  /** Bangun ChapterProgress dari state TERKINI dan tulis ke Dexie (fire-and-forget, lihat catatan §9.3 di header modul). */
  function persistProgress(overrides?: { report?: ReportRuntimeState; solved?: boolean }) {
    const state = get();
    if (!state.manifest || state.startedAt === undefined) return;
    const report = overrides?.report ?? state.report;
    const solved = overrides?.solved ?? state.solved;
    const progress = buildChapterProgress({
      manifest: state.manifest,
      steps: state.steps,
      completedStepIds: state.completedStepIds,
      activeStepId: state.activeStepId,
      report,
      solved,
      startedAt: state.startedAt,
      now: Date.now(),
      previous: lastSaved?.chapterId === state.manifest.id ? lastSaved : undefined,
    });
    lastSaved = progress;
    void progressRepository.put(progress);
  }

  return {
    manifest: undefined,
    activeStepId: undefined,
    completedStepIds: new Set(),
    steps: {},
    report: { attempts: 0, wrongAttempts: 0, log: [] },
    solved: false,
    finalScore: undefined,
    startedAt: undefined,

    async loadChapter(manifest) {
      const now = Date.now();
      const [persisted, drafts] = await Promise.all([
        progressRepository.get(manifest.id),
        listDraftsForChapter(manifest.id),
      ]);
      const draftByStep = new Map(drafts.map((d) => [d.stepId, d]));
      lastSaved = persisted;

      const steps: Record<string, StepRuntime> = {};
      const completedStepIds = new Set<string>();
      for (const step of manifest.steps) {
        const sp = persisted?.steps[step.id];
        const draft = draftByStep.get(step.id);
        const editor = restoreTabs(draft, draft?.sql ?? sp?.solvedSql ?? step.starterSql ?? "", ulid);
        const editorFields = {
          sql: activeTab(editor).sql,
          tabs: editor.tabs,
          activeTabId: editor.activeTabId,
          resultsByTab: {},
        };
        if (sp) {
          if (sp.status === "completed") completedStepIds.add(step.id);
          steps[step.id] = {
            ...editorFields,
            runs: sp.runs,
            failedRuns: sp.failedRuns,
            errorRuns: sp.errorRuns,
            completed: sp.status === "completed",
            hintsRevealed: sp.hintsRevealed,
            hint: hintStateFromStepProgress(sp, now),
            points: sp.points,
            running: false,
            solvedSql: sp.solvedSql,
            startedAt: sp.startedAt,
            completedAt: sp.completedAt,
          };
        } else {
          steps[step.id] = {
            ...editorFields,
            runs: 0,
            failedRuns: 0,
            errorRuns: 0,
            completed: false,
            hintsRevealed: 0,
            hint: createInitialHintState(now),
            points: 0,
            running: false,
          };
        }
      }

      const solved = persisted?.status === "solved";
      const report: ReportRuntimeState = persisted
        ? {
            attempts: persisted.report.attempts,
            wrongAttempts: persisted.report.wrongAttempts,
            cooldownUntil: persisted.report.cooldownUntil,
            log: persisted.report.log,
            solvedAt: persisted.report.solvedAt,
          }
        : { attempts: 0, wrongAttempts: 0, log: [] };

      const persistedStepId = persisted?.currentStepId;
      const activeStepId =
        persistedStepId && isStepSelectable(manifest.steps, completedStepIds, persistedStepId)
          ? persistedStepId
          : firstIncompleteStepId(manifest.steps, completedStepIds);

      let finalScore: ChapterScoreResult | undefined;
      if (solved && persisted) {
        const computed = computeChapterScore(
          stepScoreInputs(manifest.steps, steps, completedStepIds, report.solvedAt),
          report.wrongAttempts,
          true,
          manifest.scoring
        );
        // Skor tersimpan adalah angka resmi yang sudah dibekukan saat kasus ditutup (B2).
        finalScore = { ...computed, score: persisted.score.current, stars: persisted.score.stars };
      }

      set({
        manifest,
        steps,
        completedStepIds,
        activeStepId,
        report,
        solved,
        startedAt: persisted?.startedAt ?? now,
        finalScore,
      });
    },

    setActiveStep(stepId) {
      const { manifest, completedStepIds } = get();
      // Hanya step selesai atau frontier yang bisa dipilih; tidak pernah mengunci frontier.
      if (manifest && !isStepSelectable(manifest.steps, completedStepIds, stepId)) return;
      set({ activeStepId: stepId });
      persistProgress();
    },

    setSql(stepId, sql) {
      updateTabs(stepId, (tabs) => setActiveTabSql(tabs, sql));
    },

    addTab(stepId) {
      updateTabs(stepId, (tabs) => addEditorTab(tabs, ulid()));
    },

    closeTab(stepId, tabId) {
      updateTabs(stepId, (tabs) => closeEditorTab(tabs, tabId));
    },

    selectTab(stepId, tabId) {
      updateTabs(stepId, (tabs) => selectEditorTab(tabs, tabId));
    },

    beginRun(stepId, sql) {
      set((state) => {
        const runtime = state.steps[stepId];
        if (!runtime) return {};
        return {
          steps: {
            ...state.steps,
            [stepId]: {
              ...runtime,
              running: true,
              runningSql: sql ?? runtime.sql,
              runningTabId: runtime.activeTabId,
              startedAt: runtime.startedAt ?? Date.now(),
            },
          },
        };
      });
    },

    applyRunOutcome(stepId, outcome, executedSql, context) {
      const state = get();
      const manifest = state.manifest;
      const step = manifest?.steps.find((s) => s.id === stepId);
      const current = state.steps[stepId];
      if (!manifest || !step || !current) return;
      // Nilai hasil terhadap query yang DIJALANKAN, bukan isi editor saat hasil tiba.
      const sql = executedSql ?? current.runningSql ?? current.sql;
      const runtime: StepRuntime = { ...current, runningSql: undefined };
      const analysisSql = context?.analysisSql ?? sql;

      if (!outcome.ok) {
        // Pesan QueryGuard sudah ditulis untuk pemain: tampilkan apa adanya,
        // jangan dibungkus "SQLite berkata: …" seperti galat SQLite mentah.
        const translated =
          outcome.error.code === "GUARD_REJECTED"
            ? { message: outcome.error.rawMessage, raw: undefined }
            : translateSqlError(outcome.error.rawMessage, {
                tables: [...manifest.database.tables.map((t) => t.name), ...(context?.extraTables ?? [])],
                columns: [
                  ...manifest.database.tables.flatMap((t) => t.columns.map((c) => c.name)),
                  ...(context?.extraColumns ?? []),
                ],
              });
        const hint = hintReducer(runtime.hint, { type: "RUN_ERROR", at: Date.now() }, step.hints, manifest.scoring);
        commitRun(stepId, {
          ...runtime,
          running: false,
          lastSql: sql,
          runs: runtime.runs + 1,
          errorRuns: runtime.errorRuns + 1,
          hint,
          feedback: { kind: "error", message: translated.message, raw: translated.raw },
          lastColumns: undefined,
          lastRows: undefined,
          lastTotalRows: undefined,
          lastTruncated: undefined,
          lastDurationMs: undefined,
          lastWrite: undefined,
        });
        persistProgress();
        return;
      }

      const result = outcome.result;
      const resultFields = {
        lastColumns: result.columns,
        lastRows: result.rows,
        lastTotalRows: result.totalRows,
        lastTruncated: result.truncated,
        lastDurationMs: result.durationMs,
        lastWrite: result.write,
      };
      const tableState = findTableState(step.validator);

      // Mode bukti: pemain menyelidiki bebas, tidak ada jawaban per query.
      // Hasil hanya ditampilkan; kasus dinilai lewat laporan.
      if (manifest.mode === "bukti") {
        commitRun(stepId, { ...runtime, running: false, lastSql: sql, runs: runtime.runs + 1, feedback: undefined, ...resultFields });
        persistProgress();
        return;
      }

      // Mode tulis (docs/04-season-2.md §4.2): langkah tulis dinilai dari isi
      // database setelah perintah tulis, jadi SELECT di langkah tulis netral
      // (tidak dihitung salah). Perintah tulis di langkah baca tidak dinilai
      // (halaman sudah mencegahnya; ini hanya jaring pengaman).
      if ((tableState && !result.write) || (!tableState && result.write)) {
        const message = result.write
          ? "Perubahan data tersimpan."
          : runtime.completed
            ? "Langkah ini sudah selesai dan perubahan datanya sudah tersimpan. Di sini kamu cukup membaca data."
            : "Hasilnya tampil di bawah. Langkah ini selesai setelah perubahan data yang diminta tersimpan.";
        commitRun(stepId, {
          ...runtime,
          running: false,
          lastSql: sql,
          runs: runtime.runs + 1,
          feedback: { kind: "info", message },
          ...resultFields,
        });
        persistProgress();
        return;
      }

      const meta: RunMeta = {
        sql: analysisSql,
        tablesRead: result.tablesRead,
        functionsUsed: result.functionsUsed,
        state: context?.state,
      };
      const verdict = result.fingerprints || tableState
        ? evaluateValidator(step.validator, result.fingerprints ?? { ordered: "", perColumn: {} }, meta)
        : { correct: false };

      if (verdict.correct) {
        const hint = hintReducer(runtime.hint, { type: "RUN_CORRECT" }, step.hints, manifest.scoring);
        const alreadyCompleted = runtime.completed;
        const completedStepIds = new Set(state.completedStepIds);
        completedStepIds.add(stepId);
        const nextActive = alreadyCompleted ? state.activeStepId : firstIncompleteStepId(manifest.steps, completedStepIds);
        // Poin step dikunci saat PERTAMA selesai. Step yang baru selesai setelah
        // kasus ditutup tidak memberi poin (B2: skor beku setelah laporan benar).
        const earnedPoints = alreadyCompleted
          ? runtime.points
          : state.solved
            ? 0
            : computeStepPoints(step.points, hint.revealed, true, manifest.scoring);
        commitRun(
          stepId,
          {
            ...runtime,
            running: false,
            lastSql: sql,
            runs: runtime.runs + 1,
            completed: true,
            hintsRevealed: hint.revealed,
            points: earnedPoints,
            hint,
            feedback: { kind: "correct", message: step.onComplete ?? "Step selesai." },
            ...resultFields,
            solvedSql: alreadyCompleted ? (runtime.solvedSql ?? sql) : sql,
            completedAt: alreadyCompleted ? (runtime.completedAt ?? Date.now()) : Date.now(),
          },
          { completedStepIds, activeStepId: nextActive }
        );
        persistProgress();
        return;
      }

      const message =
        tableState && result.write
          ? result.write.changes === 0 && !verdict.blockedReason
            ? "Perintahnya berjalan, tapi tidak ada baris yang ditambahkan. Periksa lagi sumber datanya atau syarat WHERE-nya."
            : diagnoseWrongState({
                table: result.write.tables[0] ?? step.relatedTables[0],
                rows: context?.state?.rows ?? 0,
                expectedRows: tableState.expectedRows,
                blockedReason: verdict.blockedReason,
                mistake: step.feedback.mistakes.find((m) => m.fingerprint === context?.state?.fingerprint)?.message,
              })
          : diagnoseWrongResult({
              step,
              fp: result.fingerprints ?? { ordered: "", perColumn: {} },
              columnCount: result.columns.length,
              rowCount: result.totalRows,
              meta,
              orderOnlyWrong: verdict.orderOnlyWrong,
              blockedReason: verdict.blockedReason,
            });
      const hint = hintReducer(runtime.hint, { type: "RUN_WRONG", at: Date.now() }, step.hints, manifest.scoring);
      commitRun(stepId, {
        ...runtime,
        running: false,
        lastSql: sql,
        runs: runtime.runs + 1,
        failedRuns: runtime.failedRuns + 1,
        hint,
        feedback: { kind: "wrong", message },
        ...resultFields,
      });
      persistProgress();
    },

    showNotice(stepId, message) {
      const runtime = get().steps[stepId];
      if (!runtime) return;
      commitRun(stepId, {
        ...runtime,
        feedback: { kind: "info", message },
        lastColumns: undefined,
        lastRows: undefined,
        lastTotalRows: undefined,
        lastTruncated: undefined,
        lastDurationMs: undefined,
        lastWrite: undefined,
      });
    },

    dispatchHint(stepId, event) {
      const state = get();
      const manifest = state.manifest;
      const step = manifest?.steps.find((s) => s.id === stepId);
      const runtime = state.steps[stepId];
      if (!manifest || !step || !runtime) return;
      // Step yang sudah selesai poinnya sudah dikunci: petunjuk baru tidak
      // boleh dibuka (dan tidak boleh menambah penalti) — B1/B2.
      if (runtime.completed && HINT_OPENING_EVENTS.has(event.type)) return;
      const hint = hintReducer(runtime.hint, event, step.hints, manifest.scoring);
      set((s) => ({
        steps: { ...s.steps, [stepId]: { ...runtime, hint, hintsRevealed: hint.revealed } },
      }));
      // Penalti bantuan tahan reload (§9.3): tulis segera, tidak menunggu aksi lain.
      persistProgress();
    },

    async submitReport(names) {
      const state = get();
      const manifest = state.manifest;
      if (!manifest) throw new Error("Manifest belum dimuat.");
      // Kasus sudah ditutup: laporan lagi tidak boleh mengubah solvedAt/skor beku (B2).
      if (state.solved) return { correct: true };

      // Season 2 (E7): korban dipulihkan dulu. Ditolak SEBELUM dinilai, jadi
      // tidak dihitung percobaan maupun salah tuduh.
      const missing = (manifest.report.requireSteps ?? []).filter((id) => !state.completedStepIds.has(id));
      if (missing.length > 0) {
        return {
          correct: false,
          blocked: true,
          note: manifest.report.requireStepsMessage ?? "Selesaikan dulu langkah-langkah pemulihan data.",
        };
      }

      const verdict = await verifySuspectsLocal(manifest.id, manifest.report, names);
      const now = Date.now();
      const logEntry: ReportLogEntry = { id: ulid(), names, at: now, correct: verdict.correct };

      if (verdict.correct) {
        // Mode bukti: laporan benar = kasus selesai. Poinnya dipotong sesuai
        // bantuan yang sudah dibuka, sama seperti langkah biasa.
        if (manifest.mode === "bukti") {
          const steps = { ...state.steps };
          const completedStepIds = new Set(state.completedStepIds);
          for (const s of manifest.steps) {
            const rt = steps[s.id];
            if (!rt || rt.completed) continue;
            const points = computeStepPoints(s.points, rt.hint.revealed, true, manifest.scoring);
            steps[s.id] = { ...rt, completed: true, hintsRevealed: rt.hint.revealed, points, completedAt: now };
            completedStepIds.add(s.id);
          }
          set({ steps, completedStepIds });
        }
        const fresh = get();
        const stepInputs = stepScoreInputs(manifest.steps, fresh.steps, fresh.completedStepIds, now);
        const score = computeChapterScore(stepInputs, state.report.wrongAttempts, true, manifest.scoring);
        const nextReport: ReportRuntimeState = {
          ...state.report,
          attempts: state.report.attempts + 1,
          log: [...state.report.log, logEntry],
          solvedAt: now,
        };
        // Tulis SEBELUM UI menampilkan "kasus ditutup" (§9.3).
        persistProgress({ report: nextReport, solved: true });
        set({ report: nextReport, solved: true, finalScore: score });
        return { correct: true };
      }

      const outcome = onWrongReport(state.report, now, manifest.scoring);
      const note = outcome.showEvaluativeNote ? verdict.wrongNote : undefined;
      const nextReport: ReportRuntimeState = {
        attempts: state.report.attempts + 1,
        wrongAttempts: outcome.wrongAttempts,
        cooldownUntil: outcome.cooldownUntil,
        lastAlert: { level: outcome.alertLevel, note },
        log: [...state.report.log, logEntry],
        solvedAt: state.report.solvedAt,
      };
      // Tulis SEBELUM UI menampilkan hasil (§9.3): jeda/penalti tidak bisa
      // dihindari dengan reload tepat setelah salah tuduh.
      persistProgress({ report: nextReport });
      set({ report: nextReport });
      return { correct: false, note };
    },
  };
});
