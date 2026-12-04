/**
 * Aturan navigasi step di Panel Misi (docs/03-design.md §4.4: "Step terbuka
 * berurutan. Step N+1 terbuka setelah step N selesai"). Fungsi murni.
 *
 * Step bisa dipilih bila SUDAH SELESAI atau merupakan "frontier" (step
 * pertama yang belum selesai) — terlepas dari step mana yang sedang aktif.
 * Dulu kuncinya `!completed && !isActive`, sehingga kembali ke step yang
 * sudah selesai mengunci frontier (soft-lock yang ikut tersimpan).
 */
import type { StepId } from "../content/types";

/** Step pertama yang belum selesai; `undefined` bila semua sudah selesai. */
export function frontierStepId(steps: readonly { id: StepId }[], completed: ReadonlySet<StepId>): StepId | undefined {
  return steps.find((s) => !completed.has(s.id))?.id;
}

export function isStepSelectable(
  steps: readonly { id: StepId }[],
  completed: ReadonlySet<StepId>,
  stepId: StepId
): boolean {
  if (!steps.some((s) => s.id === stepId)) return false;
  return completed.has(stepId) || frontierStepId(steps, completed) === stepId;
}

/**
 * Step yang dibuka saat chapter dimuat/sesudah step selesai: frontier, atau
 * step terakhir bila semua sudah selesai.
 */
export function defaultActiveStepId(steps: readonly { id: StepId }[], completed: ReadonlySet<StepId>): StepId | undefined {
  return frontierStepId(steps, completed) ?? steps[steps.length - 1]?.id;
}
