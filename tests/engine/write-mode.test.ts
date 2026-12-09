import { describe, expect, it } from "vitest";
import { diagnoseWrongState } from "@/engine/assistant/diagnosis";
import { translateSqlError } from "@/engine/assistant/error-translator";
import type { CompiledValidator } from "@/engine/content/manifest";
import { DEFAULT_NORMALIZE_OPTIONS } from "@/engine/content/types";
import { detectConcepts } from "@/engine/sql/concepts";
import { checkQueryGuard, sandboxModeLabel } from "@/engine/sql/guard";
import type { RunMeta } from "@/engine/validation/types";
import { evaluateValidator, findTableState } from "@/engine/validation/validators";

/** Mode tulis Season 2 (docs/04-season-2.md §4.1–4.2). */
const WRITE = { allowWrite: ["insert"] as const };

describe("guard mode tulis", () => {
  it("INSERT ditolak di mode baca", () => {
    const r = checkQueryGuard("INSERT INTO aduan VALUES (1)");
    expect(r.ok).toBe(false);
  });

  it("INSERT diterima bila bab mengizinkan insert", () => {
    expect(checkQueryGuard("INSERT INTO aduan VALUES (1)", undefined, WRITE)).toEqual({ ok: true });
    expect(checkQueryGuard("insert into aduan select * from register_loket", undefined, WRITE).ok).toBe(true);
    expect(checkQueryGuard("INSERT OR IGNORE INTO aduan SELECT 1", undefined, WRITE).ok).toBe(true);
    expect(checkQueryGuard("WITH h AS (SELECT 1) INSERT INTO aduan SELECT * FROM h", undefined, WRITE).ok).toBe(true);
  });

  it("perintah tulis lain tetap ditolak meski mode tulis", () => {
    for (const sql of [
      "UPDATE aduan SET status = 'selesai'",
      "DELETE FROM aduan",
      "DROP TABLE aduan",
      "INSERT OR REPLACE INTO aduan VALUES (1)",
      "REPLACE INTO aduan VALUES (1)",
      "INSERT INTO aduan VALUES (1); DELETE FROM aduan",
      "BEGIN; INSERT INTO aduan VALUES (1); COMMIT",
    ]) {
      expect(checkQueryGuard(sql, undefined, WRITE).ok, sql).toBe(false);
    }
  });

  it("pesan penolakan menyebut perintah yang boleh di bab itu", () => {
    const r = checkQueryGuard("UPDATE aduan SET status = 'x'", undefined, WRITE);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.rejection.message).toMatch(/INSERT/);
  });

  it("label mode di Ruang Investigasi", () => {
    expect(sandboxModeLabel(["insert"])).toBe("Mode tulis · SELECT + INSERT");
  });
});

describe("deteksi konsep insert", () => {
  it("INSERT … VALUES hanya insert", () => {
    const c = detectConcepts("INSERT INTO buku_akses (petugas) VALUES ('x')");
    expect(c.has("insert")).toBe(true);
    expect(c.has("insert-select")).toBe(false);
  });

  it("INSERT … SELECT, dengan atau tanpa daftar kolom, OR IGNORE, atau CTE", () => {
    for (const sql of [
      "INSERT INTO aduan (a, b)\nSELECT a, b FROM register_loket",
      "insert into aduan select * from register_loket",
      "INSERT OR IGNORE INTO aduan SELECT * FROM register_loket",
      "INSERT INTO aduan WITH h AS (SELECT 1) SELECT * FROM h",
    ]) {
      const c = detectConcepts(sql);
      expect(c.has("insert-select"), sql).toBe(true);
      expect(c.has("insert"), sql).toBe(true);
    }
  });

  it("subquery di dalam VALUES bukan INSERT … SELECT", () => {
    const c = detectConcepts("INSERT INTO aduan (nik) VALUES ((SELECT nik FROM penduduk WHERE nama = 'x'))");
    expect(c.has("insert-select")).toBe(false);
  });
});

describe("validator tableState", () => {
  const tableState: CompiledValidator = {
    type: "tableState",
    check: "obfuscated",
    fingerprint: "fp-benar",
    options: DEFAULT_NORMALIZE_OPTIONS,
    expectedRows: 8,
  };
  const noResult = { ordered: "", perColumn: {} };
  const meta = (state?: RunMeta["state"], sql = "INSERT INTO aduan SELECT 1"): RunMeta => ({
    sql,
    tablesRead: [],
    functionsUsed: [],
    state,
  });

  it("benar bila fingerprint kondisi tabel cocok", () => {
    expect(evaluateValidator(tableState, noResult, meta({ fingerprint: "fp-benar", rows: 8 })).correct).toBe(true);
  });

  it("salah bila kondisi berbeda atau belum diperiksa", () => {
    expect(evaluateValidator(tableState, noResult, meta({ fingerprint: "fp-lain", rows: 8 })).correct).toBe(false);
    expect(evaluateValidator(tableState, noResult, meta(undefined)).correct).toBe(false);
  });

  it("digabung queryUses: kondisi benar tapi tanpa INSERT … SELECT diblokir", () => {
    const all: CompiledValidator = {
      type: "all",
      of: [
        tableState,
        {
          type: "queryUses",
          require: ["insert-select"],
          forbid: [],
          requireTables: [],
          severity: "block",
          message: "Pakai INSERT … SELECT.",
        },
      ],
    };
    const state = { fingerprint: "fp-benar", rows: 8 };
    expect(evaluateValidator(all, noResult, meta(state, "INSERT INTO aduan SELECT * FROM r")).correct).toBe(true);
    const typed = evaluateValidator(all, noResult, meta(state, "INSERT INTO aduan VALUES (1), (2)"));
    expect(typed.correct).toBe(false);
    expect(typed.blockedReason).toBe("Pakai INSERT … SELECT.");
  });

  it("findTableState menemukan tableState di dalam all/any", () => {
    expect(findTableState(tableState)).toBe(tableState);
    expect(findTableState({ type: "any", of: [{ type: "all", of: [tableState] }] })).toBe(tableState);
    expect(findTableState({ type: "singleValue", fingerprint: "x" } as unknown as CompiledValidator)).toBeUndefined();
  });
});

describe("diagnoseWrongState", () => {
  it("alasan blokir dan jebakan didahulukan", () => {
    expect(diagnoseWrongState({ rows: 1, expectedRows: 8, blockedReason: "blokir", mistake: "jebakan" })).toBe("blokir");
    expect(diagnoseWrongState({ rows: 1, expectedRows: 8, mistake: "jebakan" })).toBe("jebakan");
  });

  it("membedakan baris berlebih, kurang, dan nilai yang salah", () => {
    expect(diagnoseWrongState({ table: "aduan", rows: 9, expectedRows: 8 })).toMatch(/berlebih/);
    expect(diagnoseWrongState({ table: "aduan", rows: 7, expectedRows: 8 })).toMatch(/belum ditambahkan/);
    expect(diagnoseWrongState({ table: "aduan", rows: 8, expectedRows: 8 })).toMatch(/nilai yang belum sesuai/);
    expect(diagnoseWrongState({ table: "aduan", rows: 9, expectedRows: 8 })).toContain("`aduan`");
  });
});

describe("pesan galat constraint (mode tulis)", () => {
  const ctx = { tables: ["aduan", "penduduk"], columns: ["nomor_tanda_terima", "kategori", "isi", "nik_pelapor"] };

  it("CHECK mengingatkan huruf besar-kecil, dan bahwa tidak ada yang tersimpan", () => {
    const r = translateSqlError("CHECK constraint failed: kategori IN ('jalan', 'bangunan')", ctx);
    expect(r.message).toMatch(/'Bangunan' tidak sama dengan 'bangunan'/);
    expect(r.message).toMatch(/tidak ada baris yang ditambahkan/);
  });

  it("UNIQUE / PRIMARY KEY, NOT NULL, dan FOREIGN KEY", () => {
    expect(translateSqlError("UNIQUE constraint failed: aduan.nomor_tanda_terima", ctx).message).toMatch(/harus unik/);
    expect(translateSqlError("NOT NULL constraint failed: aduan.isi", ctx).message).toMatch(/wajib diisi/);
    expect(translateSqlError("FOREIGN KEY constraint failed", ctx).message).toMatch(/FOREIGN KEY/);
  });

  it("jumlah nilai tidak sama dengan jumlah kolom", () => {
    expect(translateSqlError("table aduan has 8 columns but 7 values were supplied", ctx).message).toMatch(/8/);
    expect(translateSqlError("3 values for 2 columns", ctx).message).toMatch(/3/);
  });

  it("nama kolom salah ketik diberi saran", () => {
    const r = translateSqlError("table aduan has no column named kategory", ctx);
    expect(r.message).toMatch(/kategori/);
  });
});
