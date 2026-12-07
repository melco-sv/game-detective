"use client";

import { use, useCallback, useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { useLiveQuery } from "dexie-react-hooks";
import type { ReactCodeMirrorRef } from "@uiw/react-codemirror";
import type { ChapterManifest } from "@/engine/content/manifest";
import { staticContentSource } from "@/infra/content/static-content-source";
import { SqlEngineClient, type EngineReadyInfo } from "@/infra/sql/engine-client";
import { resolveFingerprintOptions } from "@/engine/validation/validators";
import { createNote } from "@/engine/notes/factory";
import { buildResultSnapshot } from "@/engine/notes/snapshot";
import { notesRepository } from "@/infra/storage/notes-repository";
import { useInvestigationStore } from "@/stores/investigation";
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
import { BukuSakuPanel } from "@/features/buku-saku/components/BukuSakuPanel";
import { NotesDrawer } from "@/features/buku-catatan/components/NotesDrawer";
import { SaveNoteDialog } from "@/features/buku-catatan/components/SaveNoteDialog";

type RightTab = "skema" | "bantuan" | "buku-saku";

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
  const [suggestedStepId, setSuggestedStepId] = useState<string>();

  const engineRef = useRef<SqlEngineClient>(undefined);
  const editorRef = useRef<ReactCodeMirrorRef>(null);
  // Fokus ke editor baru setelah pemain sendiri menambah/berpindah tab (bukan saat halaman dimuat).
  const [editorFocusRequested, setEditorFocusRequested] = useState(false);

  const noteCount = useLiveQuery(
    () => (manifest ? notesRepository.list(manifest.id).then((n) => n.length) : 0),
    [manifest?.id],
    0
  );

  const loadChapter = useInvestigationStore((s) => s.loadChapter);
  const activeStepId = useInvestigationStore((s) => s.activeStepId);
  const completedStepIds = useInvestigationStore((s) => s.completedStepIds);
  const steps = useInvestigationStore((s) => s.steps);
  const solved = useInvestigationStore((s) => s.solved);
  const startedAt = useInvestigationStore((s) => s.startedAt);
  const setActiveStep = useInvestigationStore((s) => s.setActiveStep);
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
    const client = new SqlEngineClient({ dbUrl: manifest.database.url, sha256: manifest.database.sha256 });
    engineRef.current = client;
    client
      .init()
      .then((info) => {
        if (!cancelled) setEngineInfo(info);
      })
      .catch((err: unknown) => {
        if (!cancelled) setEngineError(err instanceof Error ? err.message : String(err));
      });
    return () => {
      cancelled = true;
      client.dispose();
      if (engineRef.current === client) engineRef.current = undefined;
    };
  }, [manifest, engineAttempt]);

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
    const fingerprint = {
      stepId: activeStep.id,
      salt: manifest.build.salt,
      options: resolveFingerprintOptions(activeStep.validator),
    };
    engineRef.current
      .run({ sql, purpose: "player", fingerprint })
      .then((outcome) => {
        applyRunOutcome(activeStep.id, outcome, sql);
        // Tawarkan simpan-ke-catatan hanya persis saat step INI baru saja
        // selesai lewat run ini (§8.3 "tawaran"), bukan tiap render/hidrasi
        // progres lama.
        if (!wasCompleted && useInvestigationStore.getState().steps[activeStep.id]?.completed) {
          setSuggestedStepId(activeStep.id);
        }
      })
      .catch((err: unknown) => {
        applyRunOutcome(
          activeStep.id,
          {
            ok: false,
            error: { code: "ENGINE_CRASH", rawMessage: err instanceof Error ? err.message : String(err) },
          },
          sql
        );
      });
  }, [manifest, activeStep, activeRuntime, beginRun, applyRunOutcome]);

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

  return (
    <div className="flex h-screen flex-col bg-bg-base">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-border-subtle px-4">
        <div className="flex items-center gap-4">
          <Link href="/kasus" className="text-sm text-text-secondary hover:text-text-primary">
            &larr; Papan Kasus
          </Link>
          <span className="font-display text-lg font-bold text-text-primary">
            Bab {manifest.order} &middot; {manifest.title}
          </span>
          <span className="rounded-full bg-surface-2 px-3 py-1 font-mono text-xs text-text-secondary">
            Step {completedStepIds.size + (completedStepIds.has(activeStep.id) ? 0 : 1)}/{manifest.steps.length}
          </span>
          <span className="font-mono text-xs tabular-nums text-text-muted">{timer}</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => setNotesDrawerOpen(true)}
            className="rounded-md border border-border-strong px-3 py-2 text-sm font-semibold text-text-secondary hover:bg-surface-2 hover:text-text-primary"
          >
            Buku Catatan{noteCount > 0 ? ` (${noteCount})` : ""}
          </button>
          <button
            type="button"
            onClick={() => setReportOpen(true)}
            className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover"
          >
            Ajukan Laporan
          </button>
        </div>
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
        <div className="border-b border-border-subtle bg-surface-1 px-4 py-2 text-sm text-text-secondary">
          Menyiapkan mesin database kasus…
        </div>
      ) : null}

      <div className="grid flex-1 grid-cols-[320px_1fr_320px] overflow-hidden">
        <aside className="overflow-hidden border-r border-border-subtle">
          <MissionPanel
            steps={manifest.steps}
            runtimes={steps}
            completedStepIds={completedStepIds}
            activeStepId={activeStepId}
            onSelectStep={setActiveStep}
          />
        </aside>

        <main className="flex flex-col gap-2 overflow-hidden p-3">
          <div className="flex items-center justify-between gap-3">
            <div role="tablist" aria-label="Tab editor" className="flex min-w-0 items-center gap-1 overflow-x-auto [scrollbar-width:none]">
              {activeRuntime.tabs.map((tab) => {
                const isActive = tab.id === activeRuntime.activeTabId;
                return (
                  <div
                    key={tab.id}
                    className={`flex shrink-0 items-center rounded font-mono text-xs ${
                      isActive
                        ? "bg-surface-2 text-text-primary ring-1 ring-primary/50"
                        : "text-text-muted hover:bg-surface-2 hover:text-text-secondary"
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
                      className={`py-1 ${activeRuntime.tabs.length > 1 ? "pl-3 pr-1" : "px-3"}`}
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
                className="shrink-0 rounded px-2 py-1 font-mono text-sm leading-none text-text-muted hover:bg-surface-2 hover:text-text-primary disabled:opacity-40 disabled:hover:bg-transparent"
              >
                +
              </button>
            </div>
            <button
              type="button"
              onClick={runFromEditor}
              disabled={!engineInfo || activeRuntime.running}
              className="flex shrink-0 items-center gap-2 rounded-md bg-primary px-4 py-1.5 text-sm font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-50"
            >
              {activeRuntime.running ? "Menjalankan…" : "Jalankan Query"}
              <kbd className="rounded bg-on-primary/10 px-1.5 py-0.5 font-mono text-[10px]">Ctrl ↵</kbd>
            </button>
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
          />

          <div className="border-b border-border-subtle py-1 font-mono text-xs text-text-muted">
            {engineInfo ? `SQLite ${engineInfo.sqliteVersion} · Mode baca saja · Ctrl+Enter: jalankan query di kursor` : "…"}
          </div>

          <div className="flex-1 overflow-hidden">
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
              feedback={activeRuntime.feedback}
              onSaveNote={() => setSaveNoteOpen(true)}
            />
          </div>
        </main>

        <aside className="flex flex-col overflow-hidden border-l border-border-subtle">
          <div className="flex border-b border-border-subtle">
            {(["skema", "bantuan", "buku-saku"] as const).map((tab) => (
              <button
                key={tab}
                type="button"
                onClick={() => setRightTab(tab)}
                className={`flex-1 px-3 py-2 text-xs font-semibold uppercase tracking-wide ${
                  rightTab === tab ? "border-b-2 border-primary text-primary" : "text-text-muted hover:text-text-secondary"
                }`}
              >
                {tab === "skema" ? "Skema" : tab === "bantuan" ? "Bantuan" : "Buku Saku"}
              </button>
            ))}
          </div>
          <div className="flex-1 overflow-hidden">
            {rightTab === "skema" ? (
              <SchemaPanel
                tables={manifest.database.tables}
                onInsertName={insertNameToEditor}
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
        <div className="fixed bottom-4 right-4 rounded-md border border-success/40 bg-surface-2 px-4 py-3 text-sm text-success shadow-lg">
          Kasus ditutup!{" "}
          <Link href={`/kasus/${slug}/ringkasan`} className="underline">
            Lihat ringkasan
          </Link>
        </div>
      ) : null}

      {suggestedStepId && !saveNoteOpen ? (
        <div className="fixed bottom-4 left-4 flex items-center gap-3 rounded-md border border-primary/40 bg-surface-2 px-4 py-3 text-sm text-text-primary shadow-lg">
          <span>Step selesai! Simpan hasil ini ke catatan?</span>
          <button type="button" onClick={() => setSaveNoteOpen(true)} className="font-semibold text-primary hover:underline">
            Simpan
          </button>
          <button type="button" onClick={() => setSuggestedStepId(undefined)} className="text-text-muted hover:text-text-secondary">
            Nanti
          </button>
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

      <NotesDrawer
        open={notesDrawerOpen}
        onClose={() => setNotesDrawerOpen(false)}
        chapterId={manifest.id}
        chapterOrder={manifest.order}
        stepTitleById={Object.fromEntries(manifest.steps.map((s) => [s.id, s.title]))}
        onCopyToEditor={addStatementToEditor}
        onRerun={(sql) => {
          addStatementToEditor(sql);
          handleRun(sql.trim());
        }}
      />
    </div>
  );
}
