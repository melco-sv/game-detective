"use client";

import type { TableMeta } from "@/engine/content/types";
import { MAX_SAVED_SHEETS, type SavedSheet } from "@/engine/sql/saved-sheets";

// Panel Skema/Sheet (docs/03-design.md §3.7): semua sheet terbuka sejak awal (A5).
// Di atasnya "Sheet Buatanmu": hasil query yang disimpan pemain lewat
// "Simpan sebagai Sheet" (src/engine/sql/saved-sheets.ts).

export interface SchemaPanelProps {
  tables: TableMeta[];
  onInsertName: (name: string) => void;
  savedSheets?: SavedSheet[];
  /** Judul step untuk keterangan "dari Langkah ...". */
  stepTitleById?: Record<string, string>;
  onDeleteSheet?: (sheet: SavedSheet) => void;
}

export function SchemaPanel({ tables, onInsertName, savedSheets = [], stepTitleById = {}, onDeleteSheet }: SchemaPanelProps) {
  return (
    <div className="flex h-full flex-col gap-2 overflow-y-auto overscroll-contain p-4">
      <section aria-labelledby="sheet-buatan-heading" className="mb-2">
        <div className="flex items-baseline justify-between gap-2">
          <h2 id="sheet-buatan-heading" className="text-xs font-bold uppercase tracking-wide text-info">
            Sheet Buatanmu
          </h2>
          <span className="font-mono text-[11px] text-text-muted tabular-nums">
            {savedSheets.length}/{MAX_SAVED_SHEETS}
          </span>
        </div>

        {savedSheets.length === 0 ? (
          <p className="mt-1.5 rounded-md border border-dashed border-border-subtle px-3 py-2.5 text-xs text-text-muted">
            Jalankan query, lalu klik <b className="text-info">Simpan sebagai Sheet</b> di panel hasil. Hasilnya bisa
            kamu pakai lagi di sini, mis. <span className="font-mono">SELECT * FROM tersangka_awal</span>.
          </p>
        ) : (
          <div className="mt-1.5 flex flex-col gap-2">
            {savedSheets.map((sheet) => (
              <details key={sheet.id} className="g-banner-in rounded-md border border-info/40 bg-info/5">
                <summary className="flex cursor-pointer select-none items-center gap-2 px-3 py-2">
                  <span className="min-w-0 flex-1 truncate font-mono text-sm text-text-primary">{sheet.name}</span>
                  <span className="shrink-0 font-mono text-[11px] text-text-muted tabular-nums">
                    {sheet.rowCount.toLocaleString("id-ID")} baris
                  </span>
                </summary>
                <div className="border-t border-info/20 px-3 py-2">
                  {stepTitleById[sheet.stepId] ? (
                    <p className="mb-1.5 text-[11px] text-text-muted">Dibuat di: {stepTitleById[sheet.stepId]}</p>
                  ) : null}
                  <ul>
                    {sheet.columns.map((col) => (
                      <li key={col.name} className="flex items-center justify-between py-1 font-mono text-xs">
                        <button
                          type="button"
                          onClick={() => onInsertName(col.name)}
                          className="truncate text-left text-text-primary hover:text-primary"
                          title="Sisipkan ke editor"
                        >
                          {col.name}
                        </button>
                        <span className="ml-2 shrink-0 text-text-muted">{col.declType ?? ""}</span>
                      </li>
                    ))}
                  </ul>
                  <details className="mt-2">
                    <summary className="cursor-pointer text-[11px] font-semibold text-text-secondary hover:text-text-primary">
                      Lihat query asal
                    </summary>
                    <pre className="mt-1.5 max-h-40 overflow-auto whitespace-pre-wrap break-words rounded bg-bg-editor p-2 font-mono text-[11px] text-text-secondary">
                      {sheet.sourceSql.trim()}
                    </pre>
                  </details>
                  <div className="mt-2 flex gap-2">
                    <button
                      type="button"
                      onClick={() => onInsertName(sheet.name)}
                      className="rounded border border-info/50 px-2 py-1 text-[11px] font-semibold text-info hover:bg-info/10"
                    >
                      Sisipkan nama
                    </button>
                    {onDeleteSheet ? (
                      <button
                        type="button"
                        onClick={() => onDeleteSheet(sheet)}
                        className="rounded px-2 py-1 text-[11px] font-semibold text-text-muted hover:bg-danger/10 hover:text-danger"
                      >
                        Hapus
                      </button>
                    ) : null}
                  </div>
                </div>
              </details>
            ))}
          </div>
        )}
      </section>

      <h2 className="text-xs font-bold uppercase tracking-wide text-text-secondary">Skema</h2>
      <p className="text-xs text-text-muted">{tables.length} sheet tersedia untuk bab ini.</p>

      {tables.map((table) => (
        <details key={table.name} className="rounded-md border border-border-subtle bg-surface-2" open>
          <summary className="cursor-pointer select-none px-3 py-2 font-mono text-sm text-text-primary">
            {table.name} <span className="ml-1 text-xs text-text-muted">&mdash; {table.description}</span>
          </summary>
          <ul className="border-t border-border-subtle px-3 py-2">
            {table.columns.map((col) => (
              <li key={col.name} className="flex items-center justify-between py-1 font-mono text-xs">
                <button
                  type="button"
                  onClick={() => onInsertName(col.name)}
                  className="text-text-primary hover:text-primary"
                  title="Sisipkan ke editor"
                >
                  {col.name}
                  {col.key ? <span className="ml-1 text-hint">{col.key}</span> : null}
                </button>
                <span className="text-text-muted">{col.type}</span>
              </li>
            ))}
          </ul>
        </details>
      ))}
    </div>
  );
}
