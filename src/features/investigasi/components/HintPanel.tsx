"use client";

import { useEffect, useState } from "react";
import type { CompiledStep } from "@/engine/content/manifest";
import type { HintLevel, ScoringSpec } from "@/engine/content/types";
import { gateTimeOpensAt, isGateOpen, type HintState } from "@/engine/hints/machine";
import { deobfuscateText } from "@/engine/content/obfuscate";
import { StoryMarkdown } from "@/components/story-markdown";
import { FocusedEvidence } from "./Evidence";

// Sistem Bantuan 4 level (docs/02-arsitektur.md §7; docs/03-design.md §3.6).
// Gerbang vs tawaran: panel ini hanya menampilkan gerbang (kapan BOLEH
// dibuka); tawaran (kapan tombol berdenyut) menyusul di iterasi berikutnya.

export interface HintPanelProps {
  step: CompiledStep | undefined;
  hintState: HintState | undefined;
  salt: string;
  /** Gerbang Petunjuk 3/4 (manifest.scoring.hintGate). */
  hintGate: ScoringSpec["hintGate"];
  /**
   * Step aktif sudah selesai: poinnya terkunci dan store mengabaikan
   * REQUEST/CONFIRM, jadi aksi "Buka Petunjuk" disembunyikan. Petunjuk yang
   * sudah dibuka tetap bisa dibaca.
   */
  stepCompleted?: boolean;
  onRequest: () => void;
  onConfirm: () => void;
  onCancel: () => void;
  onInsertSql: (sql: string) => void;
}

const LEVEL_LABELS = ["Arah", "Sheet & Kolom", "Kerangka", "Query Lengkap"];

/**
 * Jam yang berdetak tiap detik selama `until` ada di masa depan. Mesin
 * petunjuk murni dan tidak menerima TICK berkala, jadi gerbang waktu
 * (2 menit sejak level sebelumnya dibuka) dihitung ulang di sini supaya
 * tombol "Buka Petunjuk" muncul sendiri begitu gerbang terbuka.
 */
function useNow(until: number | undefined): number {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    if (until === undefined) return;
    const id = setInterval(() => {
      const t = Date.now();
      setNow(t);
      if (t >= until) clearInterval(id);
    }, 1000);
    return () => clearInterval(id);
  }, [until]);
  return now;
}

function formatGateWait(seconds: number): string {
  return seconds % 60 === 0 ? `${seconds / 60} menit` : `${seconds} detik`;
}

function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.ceil(ms / 1000));
  const minutes = Math.floor(total / 60);
  const seconds = (total % 60).toString().padStart(2, "0");
  return `${minutes}:${seconds}`;
}

export function HintPanel({
  step,
  hintState,
  salt,
  hintGate,
  stepCompleted = false,
  onRequest,
  onConfirm,
  onCancel,
  onInsertSql,
}: HintPanelProps) {
  const nextLevel =
    hintState && hintState.revealed < 4 && !stepCompleted ? ((hintState.revealed + 1) as HintLevel) : undefined;
  const opensAt = hintState && nextLevel ? gateTimeOpensAt(hintState, nextLevel, hintGate) : undefined;
  const now = useNow(opensAt);

  if (!step || !hintState) {
    return <div className="p-4 text-sm text-text-muted">Pilih step untuk melihat petunjuk.</div>;
  }

  return (
    <div className="flex h-full flex-col gap-3 overflow-y-auto overscroll-contain p-4">
      <div>
        <h2 className="text-xs font-bold uppercase tracking-wide text-text-secondary">Bantuan</h2>
        <p className="mt-1 text-xs text-text-muted">
          {stepCompleted
            ? "Step ini sudah selesai. Petunjuk yang sudah dibuka tetap bisa dibaca."
            : "Buka petunjuk satu per satu. Potongan dihitung dari poin step ini."}
        </p>
      </div>

      {step.hints.map((hint, idx) => {
        const level = hint.level;
        const revealed = hintState.revealed >= level;
        const isNext = !stepCompleted && hintState.revealed + 1 === level;
        const isNextConfirming = isNext && hintState.status === "confirming";
        // Gerbang dihitung langsung dari state + jam, bukan dari status
        // "locked": status itu bisa tertinggal (TICK tidak dikirim berkala),
        // padahal pemain harus selalu bisa meminta begitu gerbang terbuka.
        const gateOpen = isNext && isGateOpen(hintState, level, now, hintGate);
        const isNextLocked = isNext && !gateOpen;
        const canRequestNow = isNext && !revealed && !isNextConfirming && gateOpen;
        const lockRemainingMs = isNextLocked && opensAt !== undefined ? opensAt - now : undefined;

        const body = hint.obfuscated && revealed ? deobfuscateText(hint.body, salt) : hint.body;
        const insertSql = hint.insertSql
          ? hint.obfuscated && revealed
            ? deobfuscateText(hint.insertSql, salt)
            : hint.insertSql
          : undefined;

        return (
          <div
            key={level}
            className={`rounded-md border p-3 ${
              revealed ? "border-hint/40 bg-hint/10" : "border-border-subtle bg-surface-2"
            }`}
          >
            <div className="flex items-center justify-between">
              <span className="text-sm font-semibold text-text-primary">
                Petunjuk {level} &middot; {LEVEL_LABELS[idx]}
              </span>
              <span className="font-mono text-xs text-hint">
                {hint.penaltyPct === 0 ? "Gratis" : `Dipakai · −${hint.penaltyPct}%`}
              </span>
            </div>

            {revealed ? (
              <div className="mt-2 text-sm text-text-secondary">
                <StoryMarkdown text={body} className="prose prose-sm prose-invert max-w-none" />
                {hint.focus && step?.evidence?.[hint.focus.evidence ?? 0] ? (
                  <FocusedEvidence evidence={step.evidence[hint.focus.evidence ?? 0]!} focus={hint.focus} />
                ) : null}
                {insertSql ? (
                  <button
                    type="button"
                    onClick={() => onInsertSql(insertSql)}
                    className="mt-2 rounded border border-border-strong px-2 py-1 font-mono text-xs text-text-primary hover:bg-surface-3"
                  >
                    Salin ke editor
                  </button>
                ) : null}
              </div>
            ) : isNextConfirming ? (
              <div className="mt-2 text-sm">
                <p className="text-text-secondary">
                  Buka Petunjuk {level}? Poin step ini berkurang {hint.penaltyPct}%.
                </p>
                <div className="mt-2 flex gap-2">
                  <button
                    type="button"
                    onClick={onCancel}
                    className="rounded border border-border-strong px-3 py-1 text-xs text-text-secondary hover:bg-surface-3"
                  >
                    Nanti Saja
                  </button>
                  <button
                    type="button"
                    onClick={onConfirm}
                    className="rounded bg-hint px-3 py-1 text-xs font-semibold text-on-hint hover:opacity-90"
                  >
                    Buka Petunjuk {level}
                  </button>
                </div>
              </div>
            ) : isNextLocked ? (
              <p className="mt-2 text-xs text-text-muted" aria-live="polite">
                {hintState.status === "locked" ? "Belum bisa dibuka. " : ""}
                Terbuka setelah Petunjuk {level - 1} + {hintGate.afterFailedRuns} query gagal atau{" "}
                {formatGateWait(hintGate.orAfterSeconds)}.
                {lockRemainingMs !== undefined ? (
                  <>
                    {" "}
                    Coba {hintGate.afterFailedRuns} query lagi atau tunggu{" "}
                    <span className="font-mono tabular-nums text-hint">{formatCountdown(lockRemainingMs)}</span>.
                  </>
                ) : null}
              </p>
            ) : canRequestNow ? (
              <button
                type="button"
                onClick={onRequest}
                className="mt-2 rounded border border-hint/60 px-3 py-1.5 text-sm font-semibold text-hint hover:bg-hint/10"
              >
                {hint.penaltyPct === 0 ? "Buka Petunjuk (gratis)" : "Buka Petunjuk"}
              </button>
            ) : (
              <p className="mt-2 text-xs text-text-muted">{stepCompleted ? "Tidak dibuka." : "Terkunci."}</p>
            )}
          </div>
        );
      })}
    </div>
  );
}
