import { describe, expect, it } from "vitest";
import { diagnoseWrongResult } from "@/engine/assistant/diagnosis";
import type { CompiledStep } from "@/engine/content/manifest";

const step = {
  id: "contoh",
  relatedTables: ["t"],
  feedback: {
    rowCount: "relative",
    expectedRows: 2,
    mistakes: [{ fingerprint: "fp-jebakan", message: "Pesan jebakan." }],
  },
} as unknown as CompiledStep;

const meta = { sql: "SELECT * FROM t", tablesRead: ["t"], functionsUsed: [] };

describe("diagnoseWrongResult", () => {
  it("menampilkan pesan blokir queryUses bila hasilnya sudah cocok", () => {
    const message = diagnoseWrongResult({
      step,
      fp: { ordered: "fp-benar", perColumn: {} },
      columnCount: 1,
      rowCount: 2,
      meta,
      blockedReason: "Hasilnya sudah benar, tapi langkah ini melatih LIKE.",
    });
    expect(message).toBe("Hasilnya sudah benar, tapi langkah ini melatih LIKE.");
  });

  it("tanpa blockedReason tetap memakai jebakan lalu jumlah baris", () => {
    expect(
      diagnoseWrongResult({ step, fp: { ordered: "fp-jebakan", perColumn: {} }, columnCount: 1, rowCount: 5, meta })
    ).toBe("Pesan jebakan.");
    expect(
      diagnoseWrongResult({ step, fp: { ordered: "fp-lain", perColumn: {} }, columnCount: 1, rowCount: 9, meta })
    ).toContain("target jauh lebih sedikit");
  });
});
