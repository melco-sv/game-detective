"use client";

import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import { ulid } from "ulidx";
import type { ReactCodeMirrorRef } from "@uiw/react-codemirror";
import type { ChapterManifest } from "@/engine/content/manifest";
import { staticContentSource } from "@/infra/content/static-content-source";
import { SqlEngineClient, type EngineReadyInfo } from "@/infra/sql/engine-client";
import { findTableState, resolveFingerprintOptions } from "@/engine/validation/validators";
import { isWriteStep } from "@/engine/sandbox/state";
import { createNote } from "@/engine/notes/factory";
import { buildResultSnapshot } from "@/engine/notes/snapshot";
import { notesRepository } from "@/infra/storage/notes-repository";
import { sheetsRepository } from "@/infra/storage/sheets-repository";
import { checkQueryGuard } from "@/engine/sql/guard";
import { DEFAULT_QUERY_LIMITS, type RunOutcome } from "@/engine/sql/types";
import {
  MAX_EXPANDED_SQL_LENGTH,
  MAX_SAVED_SHEETS,
  expandSavedSheets,
  type SavedSheet,
} from "@/engine/sql/saved-sheets";
import { useInvestigationStore, type RunContext } from "@/stores/investigation";
import { MAX_EDITOR_TABS } from "@/stores/editor-tabs";
import { SqlEditor } from "@/features/investigasi/components/SqlEditor";
import {
  appendStatement,
  insertAtCursor,
  replaceDoc,
  statementFromView,
} from "@/features/investigasi/editor-statement";
import { ResultsPanel } from "@/features/investigasi/components/ResultsPanel";
import { MissionPanel } from "@/features/investigasi/components/MissionPanel";
import { SchemaPanel } from "@/features/investigasi/components/SchemaPanel";
import { HintPanel } from "@/features/investigasi/components/HintPanel";
import { ReportModal } from "@/features/investigasi/components/ReportModal";
import { EvidenceBoard } from "@/features/investigasi/components/EvidenceBoard";
import { BukuSakuPanel } from "@/features/buku-saku/components/BukuSakuPanel";
import { NotesDrawer } from "@/features/buku-catatan/components/NotesDrawer";
import { SaveNoteDialog } from "@/features/buku-catatan/components/SaveNoteDialog";
import { SaveSheetDialog } from "@/features/investigasi/components/SaveSheetDialog";
import { PanelResizer } from "@/features/investigasi/components/PanelResizer";
import {
  SandboxSession,
  checkTableState,
  loadUsableSandboxRecord,
} from "@/features/investigasi/sandbox-session";
import { sandboxModeLabel } from "@/engine/sql/guard";
import { boardHref, chapterBadge, chapterLabel } from "@/engine/content/season";

type RightTab = "skema" | "bantuan" | "buku-saku";

/** Tinggi area ketik editor (px): bawaan, batas, dan kunci penyimpanannya. */
const EDITOR_HEIGHT_DEFAULT = 240;
const EDITOR_HEIGHT_MIN = 96;
/** Tinggi minimum kartu hasil saat editor diperbesar. */
const RESULTS_HEIGHT_MIN = 140;
const EDITOR_HEIGHT_KEY = "detektif-sql:tinggi-editor";

/**
 * Ukuran pilihan pemain disimpan di localStorage (preferensi tampilan,
 * bukan progres). Aman dibaca di inisialisasi state: saat prerender halaman
 * ini hanya menampilkan layar "Memuat berkas kasus…", editor baru dirender
 * di browser setelah manifest dimuat.
 */
function readEditorHeight(): number {
  if (typeof window === "undefined") return EDITOR_HEIGHT_DEFAULT;
  try {
    const saved = Number(window.localStorage.getItem(EDITOR_HEIGHT_KEY));
    return Number.isFinite(saved) && saved >= EDITOR_HEIGHT_MIN ? saved : EDITOR_HEIGHT_DEFAULT;
  } catch {
    return EDITOR_HEIGHT_DEFAULT;
  }
}

function writeEditorHeight(height: number): void {
  try {
    if (height === EDITOR_HEIGHT_DEFAULT) window.localStorage.removeItem(EDITOR_HEIGHT_KEY);
    else window.localStorage.setItem(EDITOR_HEIGHT_KEY, String(height));
  } catch {
    // Mode privat/penyimpanan penuh: ukuran tetap berlaku sampai halaman ditutup.
  }
}

function useElapsedTimer(startedAt: number | undefined): string {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (!startedAt) return;
    const id = setInterval(() => setNow(Date.now()), 1000);
    return () => clearInterval(id);
  }, [startedAt]);
  if (!startedAt) return "00:00";
  // `now` di-set saat mount, SEBELUM `startedAt` (dari Dexie, async) tersedia
  // — tanpa Math.max, tick pertama bisa negatif ("-1:-1") sampai interval
  // pertama jalan sedetik kemudian.
  const totalSeconds = Math.max(0, Math.floor((now - startedAt) / 1000));
  const minutes = Math.floor(totalSeconds / 60)
    .toString()
    .padStart(2, "0");
  const seconds = (totalSeconds % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

export default function RuangInvestigasiPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = use(params);
  const router = useRouter();

  const [manifest, setManifest] = useState<ChapterManifest>();
  const [loadError, setLoadError] = useState<string>();
  const [engineInfo, setEngineInfo] = useState<EngineReadyInfo>();
  const [engineError, setEngineError] = useState<string>();
  const [rightTab, setRightTab] = useState<RightTab>("skema");
  const [reportOpen, setReportOpen] = useState(false);
  const [notesDrawerOpen, setNotesDrawerOpen] = useState(false);
  const [saveNoteOpen, setSaveNoteOpen] = useState(false);
  const [saveSheetOpen, setSaveSheetOpen] = useState(false);
  const [suggestedStepId, setSuggestedStepId] = useState<string>();

  const engineRef = useRef<SqlEngineClient>(undefined);
  /** Mode tulis (Season 2): sesi simpanan database; tidak ada di bab baca-saja. */
  const sandboxRef = useRef<SandboxSession>(undefined);
  const [sandboxDirty, setSandboxDirty] = useState(false);
  /** Konfirmasi dua langkah tombol "Kembalikan ke awal langkah" (tanpa dialog browser). */
  // Konfirmasi "Kembalikan ke awal langkah" terikat ke langkahnya: pindah
  // langkah otomatis membatalkan konfirmasi yang belum dijawab.
  const [confirmRestoreFor, setConfirmRestoreFor] = useState<string | null>(null);
  const [editorHeight, setEditorHeightState] = useState(readEditorHeight);
  const resultsAreaRef = useRef<HTMLDivElement>(null);
  const mainColumnRef = useRef<HTMLElement>(null);
  const setEditorHeight = useCallback((height: number) => {
    setEditorHeightState(height);
    writeEditorHeight(height);
  }, []);
  /** Editor boleh membesar selama kartu hasil masih menyisakan RESULTS_HEIGHT_MIN. */
  const editorMaxHeight = useCallback(
    () => editorHeight + (resultsAreaRef.current?.clientHeight ?? 0) - RESULTS_HEIGHT_MIN,
    [editorHeight]
  );
  const editorRef = useRef<ReactCodeMirrorRef>(null);
  // Fokus ke editor baru setelah pemain sendiri menambah/berpindah tab (bukan saat halaman dimuat).
  const [editorFocusRequested, setEditorFocusRequested] = useState(false);

  const noteCount = useLiveQuery(
    () => (manifest ? notesRepository.list(manifest.id).then((n) => n.length) : 0),
    [manifest?.id],
    0
  );

  const savedSheets = useLiveQuery(
    () => (manifest ? sheetsRepository.list(manifest.id) : Promise.resolve<SavedSheet[]>([])),
    [manifest?.id],
    [] as SavedSheet[]
  );
  const sheetSchema = useMemo(
    () => Object.fromEntries(savedSheets.map((s) => [s.name, s.columns.map((c) => c.name)])),
    [savedSheets]
  );

  const loadChapter = useInvestigationStore((s) => s.loadChapter);
  const activeStepId = useInvestigationStore((s) => s.activeStepId);
  const completedStepIds = useInvestigationStore((s) => s.completedStepIds);
  const steps = useInvestigationStore((s) => s.steps);
  const solved = useInvestigationStore((s) => s.solved);
  const startedAt = useInvestigationStore((s) => s.startedAt);
  const setActiveStep = useInvestigationStore((s) => s.setActiveStep);
  const showNotice = useInvestigationStore((s) => s.showNotice);
  const setSql = useInvestigationStore((s) => s.setSql);
  const addTab = useInvestigationStore((s) => s.addTab);
  const closeTab = useInvestigationStore((s) => s.closeTab);
  const selectTab = useInvestigationStore((s) => s.selectTab);
  const beginRun = useInvestigationStore((s) => s.beginRun);
  const applyRunOutcome = useInvestigationStore((s) => s.applyRunOutcome);
  const dispatchHint = useInvestigationStore((s) => s.dispatchHint);

  // Muat manifest + progres, lalu (efek kedua) mulai Worker & DB
  // (docs/03-design.md §4.3: "Worker & DB mulai dimuat di sini" — untuk MVP
  // dimulai di Ruang Investigasi, bukan Briefing, supaya Briefing tetap
  // Server Component murni). Dua efek terpisah supaya jenis kegagalan jelas:
  // gagal memuat berkas kasus -> layar error penuh (`loadError`); gagal
  // memuat mesin setelah berkas kasus siap -> banner di ruangan (`engineError`).
  const [loadAttempt, setLoadAttempt] = useState(0);
  const [engineAttempt, setEngineAttempt] = useState(0);

  useEffect(() => {
    let cancelled = false;
    staticContentSource
      .getManifestBySlug(slug)
      .then(async (m) => {
        if (cancelled) return;
        await loadChapter(m);
        if (!cancelled) setManifest(m);
      })
      .catch((err: unknown) => {
        if (!cancelled) setLoadError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      cancelled = true;
    };
  }, [slug, loadAttempt, loadChapter]);

  useEffect(() => {
    if (!manifest) return;
    let cancelled = false;
    let client: SqlEngineClient | undefined;
    (async () => {
      // Mode tulis: progres sudah dimuat (manifest baru di-set setelah
      // loadChapter), jadi simpanan database bisa dicocokkan dengannya.
      const completed = useInvestigationStore.getState().completedStepIds;
      const record = manifest.sandbox ? await loadUsableSandboxRecord(manifest, completed) : undefined;
      if (cancelled) return;
      client = new SqlEngineClient({
        dbUrl: manifest.database.url,
        sha256: manifest.database.sha256,
        // Query pemain sendiri tetap dibatasi maxSqlLength bawaan (dicek di
        // handleRun); ruang tambahan untuk isi sheet buatan yang disisipkan.
        limits: { maxSqlLength: MAX_EXPANDED_SQL_LENGTH },
        sandbox: manifest.sandbox,
        restoreBytes: record?.bytes,
      });
      engineRef.current = client;
      const info = await client.init();
      if (cancelled) return;
      if (manifest.sandbox) {
        const session = await SandboxSession.start(client, manifest, record, info.restored, completed);
        if (cancelled) return;
        sandboxRef.current = session;
        setSandboxDirty(session.dirty);
      }
      setEngineInfo(info);
    })().catch((err: unknown) => {
      if (!cancelled) setEngineError(err instanceof Error ? err.message : String(err));
    });
    return () => {
      cancelled = true;
      client?.dispose();
      if (engineRef.current === client) engineRef.current = undefined;
      sandboxRef.current = undefined;
    };
  }, [manifest, engineAttempt]);

  // Jendela mengecil (atau tinggi tersimpan terlalu besar untuk layar ini):
  // kecilkan editor supaya kartu hasil tidak terjepit habis. Sengaja hanya
  // saat dimuat & resize jendela, bukan saat banner "Bukti Ditemukan!"
  // muncul sesaat. Tidak disimpan sebagai pilihan pemain.
  const hasRoom = Boolean(manifest);
  useEffect(() => {
    if (!hasRoom) return;
    let frame = 0;
    function fitToWindow() {
      cancelAnimationFrame(frame);
      frame = requestAnimationFrame(() => {
        const main = mainColumnRef.current;
        const area = resultsAreaRef.current;
        if (!main || !area) return;
        // Kartu hasil boleh menyusut sampai 0 (min-h-0); bila kolom tengah
        // sampai meluap, kekurangannya terlihat dari scrollHeight. Keduanya
        // dihitung sekaligus supaya cukup satu kali ukur.
        // Target dihitung dari tinggi editor yang SEDANG tampil (bukan state),
        // supaya beberapa panggilan sebelum React menggambar ulang tetap
        // menghasilkan angka yang sama, tidak mengurangi berkali-kali.
        const shown = editorRef.current?.view?.dom.offsetHeight;
        if (!shown) return;
        const overflow = Math.max(0, main.scrollHeight - main.clientHeight);
        const shortBy = RESULTS_HEIGHT_MIN - area.clientHeight + overflow;
        if (shortBy > 0) setEditorHeightState(Math.max(EDITOR_HEIGHT_MIN, shown - shortBy));
      });
    }
    fitToWindow();
    window.addEventListener("resize", fitToWindow);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", fitToWindow);
    };
  }, [hasRoom]);

  function retryLoad() {
    setLoadError(undefined);
    setLoadAttempt((n) => n + 1);
  }

  function retryEngine() {
    setEngineError(undefined);
    setEngineInfo(undefined);
    setEngineAttempt((n) => n + 1);
  }

  // Buku Saku menyorot topik BAB yang sedang dimainkan (docs/03-design.md
  // §3.16), jadi konsep seluruh step bab dipakai — cukup dibuang duplikatnya.
  const chapterConcepts = useMemo(
    () => (manifest ? [...new Set(manifest.steps.flatMap((s) => s.concepts))] : []),
    [manifest]
  );

  const activeStep = manifest?.steps.find((s) => s.id === activeStepId);
  const activeRuntime = activeStepId ? steps[activeStepId] : undefined;
  /** Langkah tulis yang sedang dikerjakan: satu-satunya tempat perintah tulis boleh dijalankan. */
  const writeStepActive = Boolean(manifest?.sandbox && activeStep && isWriteStep(activeStep) && !activeRuntime?.completed);

  const timer = useElapsedTimer(startedAt);

  // Step sumber untuk dialog Simpan ke Catatan: biasanya sama dengan step
  // aktif, TAPI begitu step selesai lewat tawaran otomatis, `activeStepId`
  // sudah berpindah ke step berikutnya (§9 "maju ke step belum selesai
  // berikutnya") — hasil yang ditawarkan harus tetap diambil dari step yang
  // BARU SAJA selesai (`suggestedStepId`), bukan step aktif yang baru.
  const noteStepId = suggestedStepId ?? activeStep?.id;
  const noteStep = manifest?.steps.find((s) => s.id === noteStepId);
  const noteRuntime = noteStepId ? steps[noteStepId] : undefined;

  // Ctrl/Cmd+K membuka Buku Saku SQL (§3.16); Ctrl/Cmd+S menyimpan hasil
  // aktif ke catatan (§8.3), hanya bila ada hasil untuk disimpan. Ctrl+S
  // SELALU dicegah agar dialog "Save page" browser tidak pernah muncul.
  useEffect(() => {
    function onKey(e: KeyboardEvent) {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "k") {
        e.preventDefault();
        setRightTab("buku-saku");
      }
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
        e.preventDefault();
        if (activeRuntime?.lastColumns && activeRuntime.lastRows) setSaveNoteOpen(true);
      }
    }
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [activeRuntime?.lastColumns, activeRuntime?.lastRows]);

  const handleRun = useCallback((sqlOverride?: string) => {
    if (!manifest || !activeStep || !activeRuntime || !engineRef.current) return;
    const sql = sqlOverride ?? activeRuntime.sql;
    const wasCompleted = activeRuntime.completed;
    beginRun(activeStep.id, sql);

    // Sheet buatan disisipkan sebagai CTE (src/engine/sql/saved-sheets.ts).
    // Batas & pesan guard berlaku untuk teks yang diketik pemain; versi yang
    // sudah diperluas diperiksa lagi oleh guard di Worker dengan batas lebih longgar.
    const expanded = expandSavedSheets(sql, savedSheets);
    const context = {
      analysisSql: expanded.analysisSql,
      extraTables: savedSheets.map((s) => s.name),
      extraColumns: savedSheets.flatMap((s) => s.columns.map((c) => c.name)),
    };
    const rejectEarly = (rawMessage: string): void => {
      const outcome: RunOutcome = { ok: false, error: { code: "GUARD_REJECTED", rawMessage } };
      // Asinkron seperti run sungguhan, supaya status "menjalankan" sempat tampil konsisten.
      queueMicrotask(() => applyRunOutcome(activeStep.id, outcome, sql, context));
    };
    const guard = checkQueryGuard(sql, DEFAULT_QUERY_LIMITS);
    const tableState = findTableState(activeStep.validator);
    const canWrite = Boolean(manifest.sandbox && tableState && !wasCompleted);
    if (!guard.ok) {
      // Bab mode tulis: perintah tulis hanya di langkah tulis yang sedang
      // dikerjakan, supaya data untuk langkah baca tidak ikut berubah.
      const writeGuard = manifest.sandbox
        ? checkQueryGuard(sql, DEFAULT_QUERY_LIMITS, { allowWrite: manifest.sandbox.allow })
        : guard;
      if (!writeGuard.ok) return rejectEarly(writeGuard.rejection.message);
      if (!canWrite) {
        return rejectEarly(
          tableState
            ? "Langkah ini sudah selesai dan perubahan datanya sudah tersimpan. Di sini kamu cukup membaca data (SELECT)."
            : "Langkah ini cukup membaca data (SELECT). Perintah tulis dipakai di langkah yang meminta perubahan data."
        );
      }
    }
    if (expanded.sql.length > MAX_EXPANDED_SQL_LENGTH) {
      return rejectEarly(
        `Query ini bersama sheet buatan yang dipakainya (${expanded.used.map((u) => u.name).join(", ")}) terlalu panjang. Pakai lebih sedikit sheet buatan sekaligus.`
      );
    }

    const fingerprint = {
      stepId: activeStep.id,
      salt: manifest.build.salt,
      options: resolveFingerprintOptions(activeStep.validator),
    };
    const client = engineRef.current;
    client
      .run({ sql: expanded.sql, purpose: "player", fingerprint })
      .then(async (outcome) => {
        // Langkah tulis dinilai dari isi database SETELAH perintah tulis
        // (docs/04-season-2.md §4.2): jalankan query pemeriksa dulu.
        const write = outcome.ok ? outcome.result.write : undefined;
        let runContext: RunContext = context;
        if (write && tableState && canWrite) {
          runContext = {
            ...context,
            state: await checkTableState(client, tableState, activeStep.id, manifest.build.salt),
          };
        }
        applyRunOutcome(activeStep.id, outcome, sql, runContext);
        // Tawarkan simpan-ke-catatan hanya persis saat step INI baru saja
        // selesai lewat run ini (§8.3 "tawaran"), bukan tiap render/hidrasi
        // progres lama.
        const justCompleted = !wasCompleted && useInvestigationStore.getState().steps[activeStep.id]?.completed;
        if (justCompleted) setSuggestedStepId(activeStep.id);

        const session = sandboxRef.current;
        if (session) {
          const completed = useInvestigationStore.getState().completedStepIds;
          if (justCompleted) await session.afterStepCompleted(completed);
          else if (write && write.changes > 0) await session.afterWrite(completed);
          setSandboxDirty(session.dirty);
        }
      })
      .catch((err: unknown) => {
        applyRunOutcome(
          activeStep.id,
          {
            ok: false,
            error: { code: "ENGINE_CRASH", rawMessage: err instanceof Error ? err.message : String(err) },
          },
          sql,
          context
        );
      });
  }, [manifest, activeStep, activeRuntime, beginRun, applyRunOutcome, savedSheets]);

  async function handleRestoreCheckpoint() {
    const session = sandboxRef.current;
    if (!session || !activeStep) return;
    setConfirmRestoreFor(null);
    try {
      await session.restoreCheckpoint(useInvestigationStore.getState().completedStepIds);
      setSandboxDirty(false);
      showNotice(
        activeStep.id,
        "Database dikembalikan ke kondisi di awal langkah ini. Semua perubahan dari percobaan sebelumnya sudah dibatalkan."
      );
    } catch (err) {
      showNotice(activeStep.id, `Database gagal dikembalikan: ${err instanceof Error ? err.message : String(err)}`);
    }
  }

  /** Query yang dijalankan tombol "Jalankan": seleksi, atau query di posisi kursor. */
  function runFromEditor() {
    const view = editorRef.current?.view;
    handleRun(view ? statementFromView(view) : undefined);
  }

  /**
   * Taruh SQL dari panel (petunjuk, Buku Saku, catatan) sebagai query BARU di
   * akhir tab aktif, bukan menimpa query yang sudah ditulis pemain.
   */
  function addStatementToEditor(sql: string) {
    if (!activeStep || !activeRuntime) return;
    const view = editorRef.current?.view;
    const { text, cursor } = appendStatement(view ? view.state.doc.toString() : activeRuntime.sql, sql);
    if (view) replaceDoc(view, text, cursor);
    else setSql(activeStep.id, text);
  }

  function insertNameToEditor(name: string) {
    if (!activeStep || !activeRuntime) return;
    const view = editorRef.current?.view;
    if (view) insertAtCursor(view, name);
    else setSql(activeStep.id, activeRuntime.sql + (activeRuntime.sql.endsWith(" ") || activeRuntime.sql === "" ? "" : " ") + name);
  }

  function handleCloseTab(tabId: string) {
    if (!activeStep || !activeRuntime) return;
    const tab = activeRuntime.tabs.find((t) => t.id === tabId);
    if (tab && tab.sql.trim() !== "" && !window.confirm(`Tutup ${tab.name}? Isinya akan hilang.`)) return;
    setEditorFocusRequested(true);
    closeTab(activeStep.id, tabId);
  }

  /** Simpan hasil run terakhir tab aktif sebagai sheet buatan. Mengembalikan pesan galat bila gagal. */
  async function handleSaveSheet(name: string): Promise<string | undefined> {
    if (!manifest || !activeStep || !activeRuntime?.lastSql || !activeRuntime.lastColumns) {
      return "Jalankan query dulu sebelum menyimpannya sebagai sheet.";
    }
    if (savedSheets.length >= MAX_SAVED_SHEETS) {
      return `Maksimal ${MAX_SAVED_SHEETS} sheet buatan per bab. Hapus salah satu dulu.`;
    }
    // Isi sheet dibuat berdiri sendiri: sheet lain yang dipakainya ikut diperluas.
    const body = expandSavedSheets(activeRuntime.lastSql, savedSheets).sql.trim().replace(/;+\s*$/, "");
    if (body.length > MAX_EXPANDED_SQL_LENGTH) {
      return "Query ini terlalu panjang untuk disimpan sebagai sheet.";
    }
    const sheet: SavedSheet = {
      id: ulid(),
      chapterId: manifest.id,
      name,
      sql: body,
      sourceSql: activeRuntime.lastSql,
      columns: activeRuntime.lastColumns,
      rowCount: activeRuntime.lastTotalRows ?? activeRuntime.lastRows?.length ?? 0,
      stepId: activeStep.id,
      createdAt: Date.now(),
    };
    try {
      await sheetsRepository.put(sheet);
    } catch (err) {
      return `Gagal menyimpan sheet: ${err instanceof Error ? err.message : String(err)}`;
    }
    setSaveSheetOpen(false);
    setRightTab("skema");
    return undefined;
  }

  function handleDeleteSheet(sheet: SavedSheet) {
    if (!window.confirm(`Hapus sheet "${sheet.name}"? Query yang memakainya tidak akan bisa dijalankan lagi.`)) return;
    void sheetsRepository.delete(sheet.id);
  }

  function handleSaveNote(input: { title: string; body: string; tags: string[] }) {
    if (!manifest || !noteStep || !noteRuntime) return;
    const now = Date.now();
    const snapshot =
      noteRuntime.lastColumns && noteRuntime.lastRows
        ? buildResultSnapshot(
            noteRuntime.lastColumns,
            noteRuntime.lastRows,
            noteRuntime.lastTotalRows ?? noteRuntime.lastRows.length,
            noteRuntime.lastTruncated ?? false,
            now
          )
        : null;
    const note = createNote({
      chapterId: manifest.id,
      stepId: noteStep.id,
      title: input.title,
      body: input.body,
      sql: noteRuntime.lastSql ?? noteRuntime.sql,
      snapshot,
      tags: input.tags,
      source: suggestedStepId ? "suggested" : "manual",
      contentVersion: manifest.version,
      now,
    });
    void notesRepository.put(note);
    setSaveNoteOpen(false);
    setSuggestedStepId(undefined);
  }

  if (loadError) {
    return (
      <div
        className="flex min-h-screen flex-col items-center justify-center gap-4 bg-bg-base p-8 text-center"
        role="alert"
      >
        <p className="font-semibold text-text-primary">Berkas kasus gagal dimuat.</p>
        <p className="max-w-xl font-mono text-xs text-danger">{loadError}</p>
        <div className="flex gap-2">
          <Link
            href="/kasus"
            className="rounded-md border border-border-strong px-4 py-2 text-sm font-semibold text-text-secondary hover:bg-surface-2 hover:text-text-primary"
          >
            &larr; Papan Kasus
          </Link>
          <button
            type="button"
            onClick={retryLoad}
            className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover"
          >
            Coba Lagi
          </button>
        </div>
      </div>
    );
  }

  if (!manifest || !activeStep || !activeRuntime) {
    return (
      <div className="flex min-h-screen items-center justify-center bg-bg-base text-text-secondary">
        Memuat berkas kasus…
      </div>
    );
  }

  const stepTitleById = Object.fromEntries(manifest.steps.map((s) => [s.id, s.title]));
  const totalPoints = manifest.steps.reduce((sum, s) => sum + (steps[s.id]?.completed ? (steps[s.id]?.points ?? 0) : 0), 0);
  const rightTabs = ["skema", "bantuan", "buku-saku"] as const;
  const rightTabIndex = rightTabs.indexOf(rightTab);
  const celebrated = suggestedStepId && !saveNoteOpen ? manifest.steps.find((s) => s.id === suggestedStepId) : undefined;
  // Langkah tulis tidak menghasilkan tabel hasil untuk dicatat; rayakan sebagai data tersimpan.
  const celebratedWrite = celebrated ? isWriteStep(celebrated) : false;
  const celebratedPoints = celebrated ? (steps[celebrated.id]?.points ?? 0) : 0;
  const hintOffered = activeRuntime.hint.status === "offering";

  return (
    <div
      className="flex h-screen flex-col bg-[radial-gradient(ellipse_50%_40%_at_50%_0,color-mix(in_srgb,var(--primary)_7%,transparent),transparent_70%)] bg-bg-base"
    >
      <header className="relative flex h-[60px] shrink-0 items-center gap-4 border-b border-border-subtle bg-bg-base/90 px-4 after:absolute after:inset-x-0 after:-bottom-px after:h-px after:bg-gradient-to-r after:from-transparent after:via-primary/50 after:to-transparent">
        <Link
          href={boardHref(manifest)}
          className="shrink-0 rounded-lg border border-border-subtle px-2.5 py-1.5 text-[13px] text-text-secondary transition-colors hover:border-border-strong hover:text-text-primary"
        >
          &#9666; Papan Kasus
        </Link>
        {/* Lencana langsung di header (bukan di pembungkus min-w-0) supaya tidak
            tertimpa deretan langkah saat layar sempit; judul yang mengalah. */}
        <span className="shrink-0 whitespace-nowrap rounded-[4px_4px_4px_0] bg-primary px-2 pb-0.5 pt-1 font-display text-[15px] font-black tracking-[0.1em] text-on-primary">
          {chapterBadge(manifest)}
        </span>
        <h1 className="-ml-1 min-w-0 truncate font-display text-[22px] font-extrabold uppercase tracking-[0.03em] text-text-primary">
          {manifest.title}
        </h1>
        {manifest.mode === "bukti" ? (
          <span className="shrink-0 rounded-md border border-border-subtle px-2 py-1 font-mono text-[11px] uppercase tracking-[0.08em] text-text-muted">
            Investigasi bebas · {activeStep.evidence?.length ?? 0} bukti
          </span>
        ) : (
        <div
          className="flex shrink-0 items-center gap-1.5"
          role="img"
          aria-label={`Langkah ${completedStepIds.size + (completedStepIds.has(activeStep.id) ? 0 : 1)} dari ${manifest.steps.length}`}
        >
          {manifest.steps.map((s) => (
            <i
              key={s.id}
              className={`h-2 w-4 -skew-x-[20deg] rounded-[2px] transition-colors duration-300 xl:w-6 ${
                s.id === activeStep.id
                  ? "g-glow-pulse bg-primary shadow-[0_0_12px_var(--primary)]"
                  : completedStepIds.has(s.id)
                    ? "bg-success"
                    : "bg-surface-3"
              }`}
            />
          ))}
          <span className="ml-1.5 hidden font-mono text-[11px] text-text-muted tabular-nums xl:inline">
            LANGKAH {completedStepIds.size + (completedStepIds.has(activeStep.id) ? 0 : 1)}/{manifest.steps.length}
          </span>
        </div>
        )}
        <div className="flex-1" />
        <span className="flex shrink-0 items-center gap-2 rounded-lg border border-border-subtle bg-surface-1 px-2.5 py-1.5 font-mono text-[13px] text-text-secondary">
          <span aria-hidden="true">&#9201;</span>
          <b className="font-semibold text-text-primary tabular-nums">{timer}</b>
        </span>
        <span className="relative flex shrink-0 items-center gap-2 rounded-lg border border-border-subtle bg-surface-1 px-2.5 py-1.5 font-mono text-[13px] text-text-secondary">
          POIN <b className="font-semibold text-text-primary tabular-nums">{totalPoints}</b>
          {celebrated && celebratedPoints > 0 ? (
            <span
              key={celebrated.id}
              className="g-fly-up pointer-events-none absolute -right-1 -top-1 font-display text-lg font-extrabold text-success"
              aria-hidden="true"
            >
              +{celebratedPoints}
            </span>
          ) : null}
        </span>
        <button
          type="button"
          onClick={() => setNotesDrawerOpen(true)}
          className="flex shrink-0 items-center gap-2 rounded-lg border-[1.5px] border-border-strong px-3 py-2 text-[13px] font-bold text-text-primary transition-colors hover:border-primary hover:bg-surface-2"
        >
          Buku Catatan
          {noteCount > 0 ? (
            <span
              key={noteCount}
              className="g-bump grid h-5 min-w-5 place-items-center rounded-full bg-primary px-1 font-mono text-[11px] text-on-primary tabular-nums"
            >
              {noteCount}
            </span>
          ) : null}
        </button>
        <button
          type="button"
          onClick={() => setReportOpen(true)}
          className="shrink-0 rounded-lg bg-primary px-4 py-2 font-display text-[17px] font-extrabold uppercase tracking-[0.08em] text-on-primary shadow-[0_6px_20px_color-mix(in_srgb,var(--primary)_25%,transparent)] transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-primary-hover"
        >
          &#9873; Ajukan Laporan
        </button>
      </header>

      {engineError ? (
        <div
          className="flex items-center justify-between gap-4 border-b border-danger/40 bg-danger/10 px-4 py-2 text-sm text-danger"
          role="alert"
        >
          <span>Mesin database gagal dimuat: {engineError}</span>
          <button
            type="button"
            onClick={retryEngine}
            className="shrink-0 rounded border border-danger/60 px-3 py-1 text-xs font-semibold hover:bg-danger/10"
          >
            Coba Lagi
          </button>
        </div>
      ) : !engineInfo ? (
        <div className="relative overflow-hidden border-b border-border-subtle bg-surface-1 px-4 py-2 text-sm text-text-secondary">
          Menyiapkan mesin database kasus…
          <span className="g-indeterminate absolute inset-x-0 bottom-0 h-0.5" aria-hidden="true" />
        </div>
      ) : null}

      <div className="grid min-h-0 flex-1 grid-cols-[320px_1fr_320px] gap-3 p-3">
        <aside className="overflow-hidden rounded-xl border border-border-subtle bg-surface-1">
          {manifest.mode === "bukti" ? (
            <EvidenceBoard kasus={activeStep} solved={solved} />
          ) : (
            <MissionPanel
              steps={manifest.steps}
              chief={manifest.characters[0]}
              runtimes={steps}
              completedStepIds={completedStepIds}
              activeStepId={activeStepId}
              onSelectStep={setActiveStep}
              justCompletedStepId={suggestedStepId}
            />
          )}
        </aside>

        <main ref={mainColumnRef} className="flex min-w-0 flex-col gap-3 overflow-hidden">
          <section className="shrink-0 overflow-hidden rounded-xl border border-border-subtle bg-bg-editor">
            <div className="flex items-center justify-between gap-3 border-b border-border-subtle bg-surface-2 px-2.5 py-2">
              <div className="flex min-w-0 items-center gap-1">
                <span className="mx-1.5 flex shrink-0 gap-1.5" aria-hidden="true">
                  <i className="h-2.5 w-2.5 rounded-full bg-danger" />
                  <i className="h-2.5 w-2.5 rounded-full bg-primary" />
                  <i className="h-2.5 w-2.5 rounded-full bg-success" />
                </span>
                <div role="tablist" aria-label="Tab editor" className="flex min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none]">
                  {activeRuntime.tabs.map((tab) => {
                    const isActive = tab.id === activeRuntime.activeTabId;
                    return (
                      <div
                        key={tab.id}
                        className={`flex shrink-0 items-center rounded-md font-mono text-xs transition-colors ${
                          isActive
                            ? "bg-bg-editor text-text-primary shadow-[inset_0_-2px_var(--primary)]"
                            : "text-text-muted hover:bg-surface-3 hover:text-text-secondary"
                        }`}
                      >
                        <button
                          type="button"
                          role="tab"
                          aria-selected={isActive}
                          onClick={() => {
                            setEditorFocusRequested(true);
                            selectTab(activeStep.id, tab.id);
                          }}
                          className={`py-1.5 ${activeRuntime.tabs.length > 1 ? "pl-3 pr-1" : "px-3"}`}
                        >
                          {tab.name}
                        </button>
                        {activeRuntime.tabs.length > 1 ? (
                          <button
                            type="button"
                            aria-label={`Tutup ${tab.name}`}
                            title={`Tutup ${tab.name}`}
                            onClick={() => handleCloseTab(tab.id)}
                            className="mr-1 rounded px-1 leading-none text-text-muted hover:bg-surface-3 hover:text-text-primary"
                          >
                            ×
                          </button>
                        ) : null}
                      </div>
                    );
                  })}
                  <button
                    type="button"
                    aria-label="Tambah tab query"
                    title={
                      activeRuntime.tabs.length >= MAX_EDITOR_TABS
                        ? `Maksimal ${MAX_EDITOR_TABS} tab`
                        : "Tambah tab query baru"
                    }
                    onClick={() => {
                      setEditorFocusRequested(true);
                      addTab(activeStep.id);
                    }}
                    disabled={activeRuntime.tabs.length >= MAX_EDITOR_TABS}
                    className="shrink-0 rounded px-2 py-1 font-mono text-sm leading-none text-text-muted hover:bg-surface-3 hover:text-text-primary disabled:opacity-40 disabled:hover:bg-transparent"
                  >
                    +
                  </button>
                </div>
              </div>
              {writeStepActive ? (
                confirmRestoreFor !== null && confirmRestoreFor === activeStepId ? (
                  <div className="flex shrink-0 items-center gap-1.5 text-xs" role="group" aria-label="Konfirmasi kembali ke awal langkah">
                    <span className="text-text-secondary">Buang semua perubahan di langkah ini?</span>
                    <button
                      type="button"
                      onClick={() => void handleRestoreCheckpoint()}
                      className="rounded-md border border-danger/60 bg-danger/10 px-2.5 py-1 font-bold text-danger transition-colors hover:bg-danger/20"
                    >
                      Ya, kembalikan
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmRestoreFor(null)}
                      className="rounded-md px-2 py-1 font-semibold text-text-muted hover:text-text-primary"
                    >
                      Batal
                    </button>
                  </div>
                ) : (
                  <button
                    type="button"
                    onClick={() => setConfirmRestoreFor(activeStepId ?? null)}
                    disabled={!engineInfo || activeRuntime.running || !sandboxDirty}
                    title={
                      sandboxDirty
                        ? "Buang semua perubahan data sejak langkah sebelumnya selesai"
                        : "Belum ada perubahan data di langkah ini"
                    }
                    className="flex shrink-0 items-center gap-1.5 rounded-md border border-border-strong px-2.5 py-1.5 text-xs font-bold text-text-secondary transition-colors hover:border-primary hover:text-text-primary disabled:opacity-40 disabled:hover:border-border-strong disabled:hover:text-text-secondary"
                  >
                    <span aria-hidden="true">&#8634;</span> Kembalikan ke awal langkah
                  </button>
                )
              ) : null}
              <button
                type="button"
                onClick={runFromEditor}
                disabled={!engineInfo || activeRuntime.running}
                className="g-shine flex shrink-0 items-center gap-2.5 rounded-md bg-primary px-3.5 py-1.5 font-display text-[17px] font-extrabold uppercase tracking-[0.08em] text-on-primary transition-[transform,background-color] hover:bg-primary-hover active:scale-[0.97] disabled:opacity-50"
              >
                <span aria-hidden="true">&#9654;</span>
                {activeRuntime.running ? "Menjalankan…" : "Jalankan"}
                <kbd className="rounded border-[1.5px] border-on-primary/35 px-1.5 py-0.5 font-mono text-[10px] font-semibold tracking-normal">
                  Ctrl ↵
                </kbd>
              </button>
            </div>
            <div className="relative h-0.5" aria-hidden="true">
              {activeRuntime.running ? <span className="g-indeterminate absolute inset-0" /> : null}
            </div>

            <SqlEditor
              // Satu instance CodeMirror per tab: riwayat undo & posisi kursor
              // tidak tercampur saat berpindah tab.
              key={`${activeStep.id}:${activeRuntime.activeTabId}`}
              editorRef={editorRef}
              autoFocus={editorFocusRequested}
              value={activeRuntime.sql}
              onChange={(value) => setSql(activeStep.id, value)}
              onRun={handleRun}
              tables={manifest.database.tables}
              extraSchema={sheetSchema}
              height={editorHeight}
            />

            <div className="flex gap-4 border-t border-border-subtle bg-surface-1 px-3.5 py-1.5 font-mono text-[11px] text-text-muted">
              {engineInfo ? (
                <>
                  <span className="text-success">&#9679; SQLite {engineInfo.sqliteVersion}</span>
                  {manifest.sandbox ? (
                    <span className="text-info" title="Perubahan data tersimpan otomatis di perangkat ini">
                      {sandboxModeLabel(manifest.sandbox.allow)} · tersimpan otomatis
                    </span>
                  ) : (
                    <span>Mode baca saja</span>
                  )}
                  <span className="ml-auto">Ctrl+Enter: jalankan query di kursor</span>
                </>
              ) : (
                "…"
              )}
            </div>
          </section>

          <PanelResizer
            value={editorHeight}
            min={EDITOR_HEIGHT_MIN}
            getMax={editorMaxHeight}
            onChange={setEditorHeight}
            onReset={() => setEditorHeight(EDITOR_HEIGHT_DEFAULT)}
          />

          {celebrated ? (
            <div
              key={celebrated.id}
              className="g-banner-in relative flex shrink-0 items-center gap-3.5 overflow-hidden rounded-xl border border-success/40 bg-gradient-to-r from-success/20 to-success/5 px-4 py-3"
              role="status"
            >
              <svg viewBox="0 0 36 36" className="h-9 w-9 shrink-0" aria-hidden="true">
                <circle cx="18" cy="18" r="16" fill="rgba(52,211,158,.15)" stroke="var(--success)" strokeWidth="2" />
                <path
                  d="M11 18.5l5 5 9-10"
                  className="g-draw"
                  fill="none"
                  stroke="var(--success)"
                  strokeWidth="3"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                  strokeDasharray="30"
                  strokeDashoffset="30"
                  style={{ animationDelay: "0.2s", animationDuration: "0.4s" }}
                />
              </svg>
              <div className="min-w-0 flex-1">
                <p className="font-display text-[22px] font-extrabold uppercase leading-none tracking-[0.06em] text-success">
                  {celebratedWrite ? "Data Tersimpan!" : "Bukti Ditemukan!"}
                </p>
                <p className="mt-1 truncate text-[13px] text-text-secondary" title={celebrated.onComplete}>
                  {celebrated.title} selesai{celebrated.onComplete ? ` · ${celebrated.onComplete}` : ""}
                </p>
              </div>
              {celebratedPoints > 0 ? (
                <span
                  className="g-pop shrink-0 font-display text-[34px] font-black text-primary [text-shadow:0_0_18px_color-mix(in_srgb,var(--primary)_50%,transparent)]"
                  style={{ animationDelay: "0.3s" }}
                >
                  +{celebratedPoints}
                </span>
              ) : null}
              {celebratedWrite ? null : (
                <button
                  type="button"
                  onClick={() => setSaveNoteOpen(true)}
                  className="shrink-0 rounded-md border-[1.5px] border-success px-3 py-1.5 text-[13px] font-bold text-success transition-colors hover:bg-success/10"
                >
                  Simpan ke Catatan
                </button>
              )}
              <button
                type="button"
                onClick={() => setSuggestedStepId(undefined)}
                className="shrink-0 rounded-md px-2 py-1.5 text-[13px] font-semibold text-text-muted hover:text-text-primary"
              >
                {celebratedWrite ? "Tutup" : "Nanti"}
              </button>
            </div>
          ) : null}

          <div ref={resultsAreaRef} className="min-h-0 flex-1 overflow-hidden">
            <ResultsPanel
              // Hasil yang tampil milik tab yang sedang dibuka; "menjalankan…"
              // hanya di tab tempat run dimulai.
              key={activeRuntime.activeTabId}
              running={activeRuntime.running && activeRuntime.runningTabId === activeRuntime.activeTabId}
              columns={activeRuntime.lastColumns}
              rows={activeRuntime.lastRows}
              totalRows={activeRuntime.lastTotalRows}
              truncated={activeRuntime.lastTruncated}
              durationMs={activeRuntime.lastDurationMs}
              write={activeRuntime.lastWrite}
              feedback={activeRuntime.feedback}
              onSaveNote={() => setSaveNoteOpen(true)}
              onSaveSheet={() => setSaveSheetOpen(true)}
            />
          </div>
        </main>

        <aside className="flex flex-col overflow-hidden rounded-xl border border-border-subtle bg-surface-1">
          <div className="relative flex border-b border-border-subtle" role="tablist" aria-label="Panel bantu">
            {rightTabs.map((tab) => (
              <button
                key={tab}
                type="button"
                role="tab"
                aria-selected={rightTab === tab}
                onClick={() => setRightTab(tab)}
                className={`flex-1 px-2 py-3 font-display text-[15px] font-extrabold uppercase tracking-[0.1em] transition-colors ${
                  rightTab === tab ? "text-primary" : "text-text-muted hover:text-text-secondary"
                }`}
              >
                {tab === "skema" ? "Skema" : tab === "bantuan" ? "Bantuan" : "Buku Saku"}
                {tab === "bantuan" && hintOffered && rightTab !== "bantuan" ? (
                  <span className="g-pop ml-1.5 inline-block h-[7px] w-[7px] rounded-full bg-hint align-[2px]" aria-label="(ada tawaran bantuan)" />
                ) : null}
              </button>
            ))}
            <span
              className="absolute -bottom-px left-0 h-0.5 w-1/3 bg-primary shadow-[0_0_10px_var(--primary)] transition-transform duration-200 ease-[var(--ease-standard)]"
              style={{ transform: `translateX(${rightTabIndex * 100}%)` }}
              aria-hidden="true"
            />
          </div>
          <div className="flex-1 overflow-hidden">
            {rightTab === "skema" ? (
              <SchemaPanel
                tables={manifest.database.tables}
                onInsertName={insertNameToEditor}
                savedSheets={savedSheets}
                stepTitleById={stepTitleById}
                onDeleteSheet={handleDeleteSheet}
              />
            ) : rightTab === "bantuan" ? (
              <HintPanel
                step={activeStep}
                hintState={activeRuntime.hint}
                salt={manifest.build.salt}
                hintGate={manifest.scoring.hintGate}
                stepCompleted={activeRuntime.completed}
                onRequest={() => dispatchHint(activeStep.id, { type: "REQUEST", now: Date.now() })}
                onConfirm={() => dispatchHint(activeStep.id, { type: "CONFIRM", now: Date.now() })}
                onCancel={() => dispatchHint(activeStep.id, { type: "CANCEL", now: Date.now() })}
                onInsertSql={addStatementToEditor}
              />
            ) : (
              <BukuSakuPanel
                onInsert={addStatementToEditor}
                activeConcepts={chapterConcepts}
              />
            )}
          </div>
        </aside>
      </div>

      <ReportModal
        open={reportOpen}
        onClose={() => setReportOpen(false)}
        manifest={manifest}
        onSolved={() => router.push(`/kasus/${slug}/penangkapan`)}
      />
      {solved && !reportOpen ? (
        <div className="g-banner-in fixed bottom-4 right-4 z-20 flex items-center gap-3 rounded-xl border border-success/40 bg-surface-2 px-4 py-3 text-sm text-success shadow-lg">
          <span className="g-stamp -rotate-6 text-sm text-success">Ditutup</span>
          Kasus ditutup!
          <Link href={`/kasus/${slug}/ringkasan`} className="font-semibold underline underline-offset-2">
            Lihat ringkasan
          </Link>
        </div>
      ) : null}

      <SaveNoteDialog
        open={saveNoteOpen}
        onClose={() => {
          setSaveNoteOpen(false);
          setSuggestedStepId(undefined);
        }}
        onSave={handleSaveNote}
        initialTitle={noteStep?.suggestNote?.title ?? noteStep?.title ?? ""}
        initialTags={noteStep?.suggestNote?.tags ?? []}
      />

      <SaveSheetDialog
        open={saveSheetOpen}
        onClose={() => setSaveSheetOpen(false)}
        onSave={handleSaveSheet}
        columns={activeRuntime.lastColumns ?? []}
        rowCount={activeRuntime.lastTotalRows ?? activeRuntime.lastRows?.length ?? 0}
        tableNames={manifest.database.tables.map((t) => t.name)}
        existingNames={savedSheets.map((s) => s.name)}
        limitReached={savedSheets.length >= MAX_SAVED_SHEETS}
        limit={MAX_SAVED_SHEETS}
      />

      <NotesDrawer
        open={notesDrawerOpen}
        onClose={() => setNotesDrawerOpen(false)}
        chapterId={manifest.id}
        chapterLabel={chapterLabel(manifest)}
        stepTitleById={stepTitleById}
        onCopyToEditor={addStatementToEditor}
        onRerun={(sql) => {
          addStatementToEditor(sql);
          handleRun(sql.trim());
        }}
      />
    </div>
  );
}
