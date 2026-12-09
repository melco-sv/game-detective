"use client";

import { useState } from "react";
import type { ResultColumn } from "@/engine/sql/types";
import {
  MAX_SHEET_NAME_LENGTH,
  awkwardColumnNames,
  checkSheetName,
  duplicateColumnNames,
  normalizeSheetName,
} from "@/engine/sql/saved-sheets";

// Dialog "Simpan sebagai Sheet": beri nama hasil query supaya bisa dipakai
// lagi seperti sheet biasa (`SELECT * FROM nama`). Yang disimpan adalah
// query-nya, bukan salinan datanya (lihat src/engine/sql/saved-sheets.ts).

export interface SaveSheetDialogProps {
  open: boolean;
  onClose: () => void;
  /** Mengembalikan pesan galat bila gagal disimpan, `undefined` bila berhasil. */
  onSave: (name: string) => Promise<string | undefined>;
  columns: ResultColumn[];
  rowCount: number;
  tableNames: readonly string[];
  existingNames: readonly string[];
  /** Sudah mencapai batas jumlah sheet buatan per bab. */
  limitReached: boolean;
  limit: number;
}

export function SaveSheetDialog(props: SaveSheetDialogProps) {
  if (!props.open) return null;
  return <SaveSheetDialogForm {...props} />;
}

function SaveSheetDialogForm({
  onClose,
  onSave,
  columns,
  rowCount,
  tableNames,
  existingNames,
  limitReached,
  limit,
}: SaveSheetDialogProps) {
  const [name, setName] = useState("");
  const [touched, setTouched] = useState(false);
  const [saveError, setSaveError] = useState<string>();
  const [saving, setSaving] = useState(false);

  const check = checkSheetName(name, { tableNames, existingNames });
  const duplicates = duplicateColumnNames(columns);
  const awkward = awkwardColumnNames(columns);
  const blocked = limitReached || duplicates.length > 0;
  const preview = normalizeSheetName(name) || "nama_sheet";

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setTouched(true);
    if (!check.ok || blocked || saving) return;
    setSaving(true);
    const error = await onSave(check.name);
    setSaving(false);
    if (error) setSaveError(error);
  }

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/70 backdrop-blur-sm" onClick={onClose}>
      <div
        role="dialog"
        aria-modal="true"
        aria-labelledby="save-sheet-heading"
        className="g-banner-in w-full max-w-md rounded-md border border-border-subtle bg-surface-1 p-6 text-text-primary shadow-2xl"
        onClick={(e) => e.stopPropagation()}
      >
        <h2 id="save-sheet-heading" className="font-display text-lg font-bold">
          Simpan sebagai Sheet
        </h2>
        <p className="mt-1 text-sm text-text-secondary">
          Hasil ini ({rowCount.toLocaleString("id-ID")} baris, {columns.length} kolom) akan muncul di panel Skema
          dan bisa kamu pakai di query lain, seperti sheet biasa.
        </p>

        <form onSubmit={handleSubmit} className="mt-4 flex flex-col gap-4">
          <div>
            <label htmlFor="sheet-name" className="block text-xs font-semibold uppercase tracking-wide text-text-secondary">
              Nama sheet
            </label>
            <input
              id="sheet-name"
              type="text"
              value={name}
              onChange={(e) => {
                setName(e.target.value);
                setSaveError(undefined);
              }}
              onBlur={() => setTouched(true)}
              maxLength={MAX_SHEET_NAME_LENGTH + 10}
              placeholder="mis. tersangka_awal"
              autoFocus
              autoComplete="off"
              spellCheck={false}
              disabled={blocked}
              className="mt-1 w-full rounded-md border border-border-subtle bg-surface-2 px-3 py-1.5 font-mono text-sm text-text-primary placeholder:text-text-muted focus:border-primary focus:outline-none disabled:opacity-50"
            />
            {touched && !check.ok && !blocked ? (
              <p className="mt-1.5 text-xs text-danger" role="alert">
                {check.message}
              </p>
            ) : (
              <p className="mt-1.5 font-mono text-xs text-text-muted">
                Pakai nanti: <span className="text-text-secondary">SELECT * FROM {preview};</span>
              </p>
            )}
          </div>

          {limitReached ? (
            <p className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger" role="alert">
              Kamu sudah punya {limit} sheet buatan di bab ini. Hapus salah satu di panel Skema dulu.
            </p>
          ) : duplicates.length > 0 ? (
            <p className="rounded-md border border-danger/40 bg-danger/10 px-3 py-2 text-xs text-danger" role="alert">
              Ada kolom dengan nama sama: <b className="font-mono">{duplicates.join(", ")}</b>. Beri nama berbeda dengan
              AS (mis. <span className="font-mono">p.nama AS nama_pengirim</span>), jalankan lagi, lalu simpan.
            </p>
          ) : awkward.length > 0 ? (
            <p className="rounded-md border border-primary/40 bg-primary/10 px-3 py-2 text-xs text-primary">
              Kolom <b className="font-mono">{awkward.join(", ")}</b> sulit dipakai lagi tanpa tanda kutip. Saran: beri
              nama dengan AS, mis. <span className="font-mono">COUNT(*) AS jumlah</span>.
            </p>
          ) : null}

          {saveError ? (
            <p className="text-xs text-danger" role="alert">
              {saveError}
            </p>
          ) : null}

          <div className="flex justify-end gap-2 pt-1">
            <button
              type="button"
              onClick={onClose}
              className="rounded-md px-4 py-2 text-sm font-semibold text-text-secondary hover:text-text-primary"
            >
              Batal
            </button>
            <button
              type="submit"
              disabled={blocked || saving}
              className="rounded-md bg-primary px-4 py-2 text-sm font-semibold text-on-primary hover:bg-primary-hover disabled:opacity-50"
            >
              {saving ? "Menyimpan…" : "Simpan Sheet"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
