"use client";

import type { Cell, ResultColumn, WriteSummary } from "@/engine/sql/types";
import type { RunFeedback } from "@/stores/investigation";

// Tabel Hasil + Asisten Otomatis (docs/03-design.md §3.4, §3.10, §5.3). Header
// kolom TIDAK di-uppercase dan nama kolom persis seperti di DB (§2.2) —
// supaya pemain bisa menyalinnya langsung ke WHERE/ORDER BY. Baris hasil
// masuk bertahap (stagger 15 ms, maksimal 12 baris pertama).

export interface ResultsPanelProps {
  running: boolean;
  columns?: ResultColumn[];
  rows?: Cell[][];
  totalRows?: number;
  truncated?: boolean;
  durationMs?: number;
  feedback?: RunFeedback;
  /** Akibat perintah tulis run terakhir (mode tulis, Season 2). */
  write?: WriteSummary;
  onSaveNote?: () => void;
  /** "Simpan sebagai sheet": pakai hasil ini lagi di query lain lewat panel Skema. */
  onSaveSheet?: () => void;
}

function formatCell(value: Cell): { text: string; isNull: boolean } {
  if (value === null || value === undefined) return { text: "NULL", isNull: true };
  if (value instanceof Uint8Array) return { text: `[BLOB ${value.byteLength} byte]`, isNull: false };
  return { text: String(value), isNull: false };
}

function isNumeric(value: Cell): boolean {
  return typeof value === "number" || typeof value === "bigint";
}

const FEEDBACK_STYLE: Record<RunFeedback["kind"], { box: string; icon: string; label: string }> = {
  error: { box: "border-danger/40 bg-danger/10 text-danger", icon: "!", label: "Asisten: " },
  wrong: { box: "border-primary/40 bg-primary/10 text-primary", icon: "⌕", label: "Asisten: " },
  correct: { box: "border-success/40 bg-success/10 text-success", icon: "✓", label: "" },
  info: { box: "border-info/40 bg-info/10 text-info", icon: "i", label: "Asisten: " },
};

/** "7 baris ditambahkan ke aduan" (Season 2 Bab 1 baru mengizinkan INSERT). */
function writeSummaryText(write: WriteSummary): string {
  if (write.changes === 0) return "Tidak ada baris yang ditambahkan";
  const count = `${write.changes.toLocaleString("id-ID")} baris`;
  const tables = write.tables.join(", ");
  return tables ? `${count} ditambahkan ke ${tables}` : `${count} ditambahkan`;
}

export function ResultsPanel({
  running,
  columns,
  rows,
  totalRows,
  truncated,
  durationMs,
  feedback,
  write,
  onSaveNote,
  onSaveSheet,
}: ResultsPanelProps) {
  const fb = feedback ? FEEDBACK_STYLE[feedback.kind] : undefined;
  // INSERT tanpa RETURNING tidak punya kolom hasil: tampilkan ringkasan perubahan, bukan tabel kosong.
  const hasTable = Boolean(columns && rows && columns.length > 0);
  return (
    <div className="flex h-full flex-col overflow-hidden rounded-xl border border-border-subtle bg-surface-1">
      <div className="flex items-center justify-between gap-3 border-b border-border-subtle px-4 py-2.5">
        <span className="font-mono text-xs text-text-muted">
          {running ? (
            <span className="text-primary">Menjalankan query…</span>
          ) : write && !hasTable ? (
            <>
              <b className="font-semibold text-info">✎ {writeSummaryText(write)}</b>
              {" · "}
              {((durationMs ?? 0) / 1000).toFixed(2)} dtk
            </>
          ) : columns ? (
            <>
              <b className="font-semibold text-text-primary tabular-nums">{totalRows?.toLocaleString("id-ID")} baris</b>
              {" · "}
              {((durationMs ?? 0) / 1000).toFixed(2)} dtk
            </>
          ) : (
            "Hasil query akan muncul di sini. Tekan Jalankan atau Ctrl + Enter."
          )}
        </span>
        {hasTable && !running ? (
          <div className="flex shrink-0 items-center gap-2">
            {onSaveSheet ? (
              <button
                type="button"
                onClick={onSaveSheet}
                className="flex items-center gap-1.5 rounded-md border border-info/60 bg-info/10 px-2.5 py-1 text-xs font-bold text-info transition-colors hover:bg-info/20"
                title="Simpan hasil ini sebagai sheet yang bisa dipakai di query lain"
              >
                <span aria-hidden="true">▦</span> Simpan sebagai Sheet
              </button>
            ) : null}
            {onSaveNote ? (
              <button
                type="button"
                onClick={onSaveNote}
                className="flex items-center gap-1.5 rounded-md border border-primary/60 bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary transition-colors hover:bg-primary/20"
                title="Simpan ke catatan (Ctrl/Cmd+S)"
              >
                <span aria-hidden="true">✎</span> Simpan ke Catatan
              </button>
            ) : null}
          </div>
        ) : null}
      </div>

      {truncated ? (
        <div className="border-b border-border-subtle bg-primary/10 px-4 py-1.5 text-xs text-primary">
          Menampilkan {columns ? rows?.length : 0} dari {totalRows?.toLocaleString("id-ID")} baris. Tambahkan LIMIT
          atau filter WHERE.
        </div>
      ) : null}

      <div className="flex-1 overflow-auto">
        {write && !hasTable && !running ? (
          <div className="flex h-full flex-col items-center justify-center gap-1.5 px-6 text-center">
            <p className="font-mono text-sm text-text-primary">{writeSummaryText(write)}.</p>
            <p className="text-xs text-text-muted">
              Perubahan tersimpan di database bab ini. Jalankan SELECT untuk melihat isi tabelnya.
            </p>
          </div>
        ) : columns && rows && hasTable ? (
          <table className="w-full border-collapse text-left font-mono text-[13px]">
            <thead className="sticky top-0 z-[1] bg-surface-2 text-text-muted">
              <tr>
                <th className="w-11 border-b border-border-subtle px-4 py-2 text-right font-semibold">#</th>
                {columns.map((c) => (
                  <th key={c.name} className="border-b border-border-subtle px-4 py-2 font-semibold text-text-secondary">
                    {c.name}
                  </th>
                ))}
              </tr>
            </thead>
            {/* key per run: animasi masuk baris diputar ulang tiap hasil baru. */}
            <tbody key={`${durationMs}:${totalRows}`}>
              {rows.map((row, i) => (
                <tr
                  key={i}
                  className={`border-b border-border-subtle/50 transition-colors hover:bg-surface-2 ${i < 12 ? "g-row-in" : ""}`}
                  style={i < 12 ? { animationDelay: `${i * 15}ms` } : undefined}
                >
                  <td className="px-4 py-1.5 text-right text-text-muted tabular-nums">{i + 1}</td>
                  {row.map((cell, j) => {
                    const { text, isNull } = formatCell(cell);
                    return (
                      <td
                        key={j}
                        className={`px-4 py-1.5 ${isNumeric(cell) ? "text-right tabular-nums" : ""} ${
                          isNull ? "italic text-text-muted" : "text-text-primary"
                        }`}
                      >
                        {text}
                      </td>
                    );
                  })}
                </tr>
              ))}
            </tbody>
          </table>
        ) : null}
      </div>

      {feedback && fb ? (
        <div
          key={`${feedback.kind}:${feedback.message}`}
          className={`g-banner-in m-3 mt-0 flex items-start gap-2.5 rounded-lg border px-3.5 py-2.5 text-sm ${fb.box}`}
          role={feedback.kind === "error" ? "alert" : "status"}
        >
          <span
            aria-hidden="true"
            className="grid h-6 w-6 shrink-0 place-items-center rounded-md bg-current/15 font-mono text-xs font-bold"
          >
            {fb.icon}
          </span>
          <div className="min-w-0">
            <span className="font-semibold">{fb.label}</span>
            {feedback.message}
            {feedback.kind === "error" ? (
              <p className="mt-1 text-xs text-text-muted">Query gagal tidak mengurangi skor.</p>
            ) : null}
            {feedback.raw ? <p className="mt-1 break-words font-mono text-xs text-text-muted">Detail teknis: {feedback.raw}</p> : null}
          </div>
        </div>
      ) : null}
    </div>
  );
}
