"use client";

import type { CompiledStep } from "@/engine/content/manifest";
import type { StepRuntime } from "@/stores/investigation";
import { StoryMarkdown } from "@/components/story-markdown";
import { isStepSelectable } from "@/engine/progress/step-navigation";
import { EvidenceGallery } from "./Evidence";

// Panel Misi (docs/03-design.md §3.5, §4.4), redesign "daftar misi" ala game
// (design/redesign/investigasi.html): arahan Kepala Unit di atas, daftar
// langkah dengan centang/gembok, dan tugas aktif sebagai kertas manila.
// Step bisa dipilih bila sudah selesai atau merupakan step pertama yang belum
// selesai (frontier), terlepas dari step mana yang sedang aktif.

export interface MissionPanelProps {
  steps: CompiledStep[];
  /** Pemberi misi: tokoh pertama di `characters` bab ini. */
  chief?: { name: string; role: string };
  runtimes: Record<string, StepRuntime>;
  completedStepIds: Set<string>;
  activeStepId: string | undefined;
  onSelectStep: (stepId: string) => void;
  /** Step yang BARU saja selesai lewat run terakhir: diberi stempel mini "SELESAI". */
  justCompletedStepId?: string;
}

function formatDuration(ms: number | undefined): string {
  if (!ms) return "";
  const totalSeconds = Math.round(ms / 1000);
  const minutes = Math.floor(totalSeconds / 60);
  const seconds = totalSeconds % 60;
  return `${minutes}:${seconds.toString().padStart(2, "0")}`;
}

function ChiefAvatar() {
  return (
    <div className="relative grid h-[54px] w-[54px] shrink-0 place-items-end overflow-hidden rounded-[10px] border-2 border-primary bg-gradient-to-br from-[#334166] to-[#151c2e]">
      <svg viewBox="0 0 46 46" className="w-[46px]" aria-hidden="true">
        <circle cx="23" cy="17" r="10" fill="#0b0f1a" />
        <path d="M3 46c1-14 9-20 20-20s19 6 20 20z" fill="#0b0f1a" />
        <path d="M13 14c2-8 18-8 20 0-6-3-14-3-20 0z" fill="#f2b84b" />
      </svg>
      <span className="absolute bottom-[3px] right-[3px] h-[9px] w-[9px] rounded-full border-2 border-surface-1 bg-success" />
    </div>
  );
}

export function MissionPanel({
  steps,
  chief,
  runtimes,
  completedStepIds,
  activeStepId,
  onSelectStep,
  justCompletedStepId,
}: MissionPanelProps) {
  const activeStep = steps.find((s) => s.id === activeStepId);
  const doneCount = completedStepIds.size;

  return (
    <div className="flex h-full flex-col overflow-y-auto overscroll-contain">
      {activeStep ? (
        <div
          key={activeStep.id}
          className="flex gap-3 border-b border-border-subtle bg-gradient-to-b from-primary/[0.07] to-transparent p-3.5"
        >
          <ChiefAvatar />
          <div className="min-w-0">
            <p className="font-display text-[15px] font-bold uppercase tracking-[0.06em] text-primary">
              {chief ? chief.name.split(" ").slice(0, 2).join(" ") : "Bu Laras"}{" "}
              <small className="ml-1 font-mono text-[10px] uppercase tracking-[0.08em] text-text-muted">
                {chief ? chief.role.split(",")[0] : "Kepala Unit"}
              </small>
            </p>
            <div className="g-fade-up prose prose-sm prose-invert mt-1 max-w-none text-[13px] leading-normal text-text-primary">
              <StoryMarkdown text={activeStep.story} />
            </div>
          </div>
        </div>
      ) : null}

      <div className="flex items-baseline justify-between px-3.5 pb-2 pt-3.5">
        <h2 className="font-display text-base font-extrabold uppercase tracking-[0.14em] text-text-secondary">Daftar Misi</h2>
        <span className="font-mono text-[11px] text-success tabular-nums">
          {doneCount}/{steps.length} selesai
        </span>
      </div>
      <div
        className="mx-3.5 h-1.5 overflow-hidden rounded-full bg-surface-3"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={steps.length}
        aria-valuenow={doneCount}
        aria-label="Progres misi"
      >
        <div
          className="h-full rounded-full bg-gradient-to-r from-success to-primary transition-[width] duration-500 ease-[var(--ease-emphasized)]"
          style={{ width: `${(doneCount / steps.length) * 100}%` }}
        />
      </div>

      <ul className="flex flex-col gap-2 px-2.5 py-3">
        {steps.map((step, i) => {
          const completed = completedStepIds.has(step.id);
          const isActive = step.id === activeStepId;
          const locked = !isStepSelectable(steps, completedStepIds, step.id);
          const runtime = runtimes[step.id];

          if (isActive) {
            return (
              <li key={step.id} className="relative mt-5">
                <span className="absolute -top-[17px] left-0 rounded-t bg-primary px-2.5 py-0.5 font-display text-[11px] font-extrabold tracking-[0.14em] text-on-primary">
                  {completed ? "DIBUKA ULANG" : "TUGAS AKTIF"}
                </span>
                <div className="g-pop rounded-[4px_10px_10px_10px] bg-paper text-on-paper shadow-[0_0_0_2px_var(--primary),0_0_24px_color-mix(in_srgb,var(--primary)_30%,transparent)]">
                  <div className="flex items-center gap-2.5 px-3.5 pt-3">
                    <span className="grid h-[26px] w-[26px] shrink-0 place-items-center rounded-full bg-on-paper font-display text-[15px] font-black text-primary">
                      {completed ? "✓" : i + 1}
                    </span>
                    <h3 className="font-display text-[22px] font-extrabold uppercase leading-none">{step.title}</h3>
                  </div>
                  <p className="mx-3.5 mt-2.5 rounded-md border-[1.5px] border-dashed border-paper-line px-3 py-2.5 text-[13px] font-semibold leading-normal">
                    {step.objective}
                  </p>
                  {step.evidence ? (
                    <div className="mx-3.5 mt-2.5">
                      <p className="mb-1.5 font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-paper-muted">
                        Bukti &middot; klik untuk memperbesar
                      </p>
                      <EvidenceGallery items={step.evidence} />
                    </div>
                  ) : null}
                  <div className="flex flex-wrap gap-1.5 px-3.5 pb-3.5 pt-2.5">
                    {step.concepts.map((c) => (
                      <span key={c} className="rounded bg-on-paper px-2 py-0.5 font-mono text-[11px] uppercase text-paper">
                        {c}
                      </span>
                    ))}
                  </div>
                </div>
              </li>
            );
          }

          return (
            <li key={step.id}>
              <button
                type="button"
                disabled={locked}
                onClick={() => onSelectStep(step.id)}
                className={`relative flex w-full items-center gap-2.5 rounded-[9px] border px-3 py-2.5 text-left text-[13.5px] transition-colors ${
                  completed
                    ? "border-border-subtle text-text-muted hover:bg-surface-2"
                    : locked
                      ? "cursor-not-allowed border-dashed border-border-subtle text-text-muted opacity-60"
                      : "border-primary/60 text-text-primary hover:bg-surface-2"
                }`}
              >
                <span
                  className={`grid h-6 w-6 shrink-0 place-items-center rounded-full text-xs font-bold ${
                    completed ? "border border-success/50 bg-success/15 text-success" : "bg-surface-2"
                  }`}
                  aria-hidden="true"
                >
                  {completed ? "✓" : locked ? "🔒" : i + 1}
                </span>
                <span className={`min-w-0 flex-1 truncate ${completed ? "line-through decoration-text-muted/50" : ""}`}>
                  {step.title}
                </span>
                {completed ? <span className="sr-only">Selesai</span> : null}
                {locked ? <span className="sr-only">Terkunci</span> : null}
                {completed && runtime && step.id !== justCompletedStepId ? (
                  <span className="shrink-0 font-mono text-[11px] text-text-muted tabular-nums">
                    {formatDuration(runtime.lastDurationMs) ? `${formatDuration(runtime.lastDurationMs)} · ` : ""}
                    {runtime.points} poin
                  </span>
                ) : null}
                {step.id === justCompletedStepId ? (
                  <span className="pointer-events-none absolute right-2.5 top-1/2 -translate-y-1/2 -rotate-10" aria-hidden="true">
                    <span className="g-stamp g-stamp-in rounded border-2 bg-surface-1 px-1.5 py-0 text-[13px] text-success" style={{ animationDelay: "0.2s" }}>
                      Selesai
                    </span>
                  </span>
                ) : null}
              </button>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
