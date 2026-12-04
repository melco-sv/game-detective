import { describe, expect, it } from "vitest";
import { defaultActiveStepId, frontierStepId, isStepSelectable } from "@/engine/progress/step-navigation";

const steps = [{ id: "s1" }, { id: "s2" }, { id: "s3" }, { id: "s4" }];

describe("frontierStepId / defaultActiveStepId", () => {
  it("frontier = step pertama yang belum selesai", () => {
    expect(frontierStepId(steps, new Set())).toBe("s1");
    expect(frontierStepId(steps, new Set(["s1", "s2"]))).toBe("s3");
    expect(frontierStepId(steps, new Set(["s1", "s3"]))).toBe("s2");
  });

  it("semua selesai: tidak ada frontier; default ke step terakhir", () => {
    const all = new Set(steps.map((s) => s.id));
    expect(frontierStepId(steps, all)).toBeUndefined();
    expect(defaultActiveStepId(steps, all)).toBe("s4");
    expect(defaultActiveStepId([], new Set())).toBeUndefined();
  });
});

describe("isStepSelectable (aturan kunci Panel Misi)", () => {
  it("step selesai dan frontier bisa dipilih; step sesudah frontier terkunci", () => {
    const done = new Set(["s1", "s2"]);
    expect(isStepSelectable(steps, done, "s1")).toBe(true);
    expect(isStepSelectable(steps, done, "s2")).toBe(true);
    expect(isStepSelectable(steps, done, "s3")).toBe(true);
    expect(isStepSelectable(steps, done, "s4")).toBe(false);
  });

  it("regresi soft-lock: kembali ke step selesai tidak mengunci frontier", () => {
    // Aturan lama `!completed && !isActive` mengunci s3 begitu step aktif = s1.
    // Aturan baru tidak bergantung pada step aktif sama sekali.
    const done = new Set(["s1", "s2"]);
    expect(isStepSelectable(steps, done, "s3")).toBe(true);
  });

  it("step tak dikenal tidak bisa dipilih", () => {
    expect(isStepSelectable(steps, new Set(), "x")).toBe(false);
  });
});
