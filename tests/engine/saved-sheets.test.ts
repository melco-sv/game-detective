import { DatabaseSync } from "node:sqlite";
import { describe, expect, it } from "vitest";
import {
  awkwardColumnNames,
  checkSheetName,
  duplicateColumnNames,
  expandSavedSheets,
  referencedSheets,
  type SavedSheet,
} from "@/engine/sql/saved-sheets";
import { checkQueryGuard } from "@/engine/sql/guard";
import { detectConcepts } from "@/engine/sql/concepts";

function sheet(name: string, sql: string, extra: Partial<SavedSheet> = {}): SavedSheet {
  return {
    id: `id-${name}`,
    chapterId: "ch-test",
    name,
    sql,
    sourceSql: sql,
    columns: [],
    rowCount: 0,
    stepId: "s1",
    createdAt: 0,
    ...extra,
  };
}

/** DB kecil untuk memastikan SQL hasil perluasan benar-benar valid di SQLite. */
function makeDb(): DatabaseSync {
  const db = new DatabaseSync(":memory:");
  db.exec(`
    CREATE TABLE penduduk (nik TEXT PRIMARY KEY, nama TEXT, kota TEXT);
    INSERT INTO penduduk VALUES ('1','Anjani','Wiralaga'),('2','Bayu','Wiralaga'),('3','Citra','Niagaraya');
    CREATE TABLE transfer (id INTEGER PRIMARY KEY, dari TEXT, ke TEXT, jumlah INTEGER);
    INSERT INTO transfer VALUES (1,'1','2',100),(2,'2','3',250),(3,'1','3',50);
  `);
  return db;
}

function rows(db: DatabaseSync, sql: string): unknown[] {
  return db.prepare(sql).all().map((r) => ({ ...r }));
}

describe("checkSheetName", () => {
  const ctx = { tableNames: ["penduduk", "transfer"], existingNames: ["tersangka_awal"] };

  it("menerima nama valid dan menormalkan spasi/huruf besar", () => {
    expect(checkSheetName("  Tersangka Kuat ", ctx)).toEqual({ ok: true, name: "tersangka_kuat" });
    expect(checkSheetName("warga-wiralaga2", ctx)).toEqual({ ok: true, name: "warga_wiralaga2" });
  });

  it.each([
    ["", "Beri nama"],
    ["2026_data", "jangan diawali angka"],
    ["tersangka!", "huruf, angka, dan garis bawah"],
    ["select", "kata kunci SQL"],
    ["sqlite_temp", "dipakai sistem"],
    ["Penduduk", "sheet asli"],
    ["tersangka_awal", "sudah punya"],
    ["a".repeat(41), "terlalu panjang"],
  ])("menolak %j", (input, fragment) => {
    const result = checkSheetName(input, ctx);
    expect(result.ok).toBe(false);
    if (!result.ok) expect(result.message).toContain(fragment);
  });
});

describe("kolom hasil", () => {
  it("mendeteksi nama kolom ganda dan nama yang butuh kutip", () => {
    const cols = [
      { name: "nama", declType: "TEXT" },
      { name: "NAMA", declType: "TEXT" },
      { name: "COUNT(*)", declType: null },
      { name: "total", declType: null },
    ];
    expect(duplicateColumnNames(cols)).toEqual(["nama"]);
    expect(awkwardColumnNames(cols)).toEqual(["COUNT(*)"]);
  });
});

describe("referencedSheets", () => {
  const sheets = [sheet("tersangka", "SELECT 1"), sheet("rekening_beku", "SELECT 2")];

  it("hanya mengambil sheet yang dirujuk, tanpa peduli huruf besar", () => {
    expect(referencedSheets("SELECT * FROM TERSANGKA", sheets).map((s) => s.name)).toEqual(["tersangka"]);
  });

  it("mengabaikan nama di dalam string dan komentar", () => {
    expect(referencedSheets("SELECT 'tersangka' -- rekening_beku\nFROM penduduk", sheets)).toEqual([]);
  });

  it("tidak mencocokkan sebagian kata", () => {
    expect(referencedSheets("SELECT * FROM tersangka_lain", sheets)).toEqual([]);
  });

  it("CTE milik pemain dengan nama sama menang atas sheet buatan", () => {
    const sql = "WITH tersangka AS (SELECT * FROM penduduk) SELECT * FROM tersangka";
    expect(referencedSheets(sql, sheets)).toEqual([]);
    const withCols = "WITH tersangka(n) AS (SELECT nama FROM penduduk) SELECT * FROM tersangka";
    expect(referencedSheets(withCols, sheets)).toEqual([]);
  });
});

describe("expandSavedSheets", () => {
  const warga = sheet("warga_wiralaga", "SELECT nik, nama FROM penduduk WHERE kota = 'Wiralaga'");

  it("tidak mengubah query yang tidak memakai sheet buatan", () => {
    const sql = "SELECT * FROM penduduk";
    expect(expandSavedSheets(sql, [warga])).toEqual({ sql, used: [], analysisSql: sql });
  });

  it("menyisipkan CTE dan hasilnya benar di SQLite", () => {
    const db = makeDb();
    const { sql, used } = expandSavedSheets("SELECT nama FROM warga_wiralaga ORDER BY nama;", [warga]);
    expect(used.map((u) => u.name)).toEqual(["warga_wiralaga"]);
    expect(sql.startsWith("WITH warga_wiralaga AS (")).toBe(true);
    expect(checkQueryGuard(sql, { maxSqlLength: 20_000 }).ok).toBe(true);
    expect(rows(db, sql)).toEqual([{ nama: "Anjani" }, { nama: "Bayu" }]);
  });

  it("menggabungkan dengan WITH milik pemain", () => {
    const db = makeDb();
    const sql = `WITH keluar AS (SELECT dari, SUM(jumlah) AS total FROM transfer GROUP BY dari)
      SELECT w.nama, k.total FROM warga_wiralaga w JOIN keluar k ON k.dari = w.nik`;
    const expanded = expandSavedSheets(sql, [warga]);
    expect(expanded.sql.match(/\bWITH\b/gi)?.length).toBe(1);
    expect(rows(db, expanded.sql)).toEqual([
      { nama: "Anjani", total: 150 },
      { nama: "Bayu", total: 250 },
    ]);
  });

  it("mempertahankan WITH RECURSIVE dan komentar pembuka", () => {
    const db = makeDb();
    const sql = `-- hitung 1..3
      WITH RECURSIVE n(x) AS (SELECT 1 UNION ALL SELECT x + 1 FROM n WHERE x < 3)
      SELECT COUNT(*) AS c FROM n, warga_wiralaga`;
    const expanded = expandSavedSheets(sql, [warga]);
    expect(expanded.sql.startsWith("WITH RECURSIVE warga_wiralaga AS (")).toBe(true);
    expect(rows(db, expanded.sql)).toEqual([{ c: 6 }]);
  });

  it("isi sheet boleh punya WITH sendiri dan diakhiri komentar baris", () => {
    const db = makeDb();
    const nested = sheet(
      "penerima_besar",
      "WITH t AS (SELECT ke, jumlah FROM transfer) SELECT ke FROM t WHERE jumlah >= 100 -- catatan"
    );
    const { sql } = expandSavedSheets("SELECT COUNT(*) AS c FROM penerima_besar", [nested]);
    expect(rows(db, sql)).toEqual([{ c: 2 }]);
  });

  it("sheet yang dibuat dari sheet lain tetap jalan setelah sheet asalnya dihapus", () => {
    const db = makeDb();
    // Saat disimpan, isi sheet sudah diperluas (lihat handleSaveSheet).
    const turunan = sheet("warga_pengirim", expandSavedSheets(
      "SELECT DISTINCT w.nama FROM warga_wiralaga w JOIN transfer t ON t.dari = w.nik",
      [warga]
    ).sql);
    const { sql } = expandSavedSheets("SELECT nama FROM warga_pengirim ORDER BY nama", [turunan]);
    expect(rows(db, sql)).toEqual([{ nama: "Anjani" }, { nama: "Bayu" }]);
  });

  it("analysisSql memuat isi sheet tapi tidak pembungkus CTE buatan sistem", () => {
    const joinSheet = sheet("kiriman", "SELECT p.nama FROM penduduk p JOIN transfer t ON t.dari = p.nik");
    const expanded = expandSavedSheets("SELECT * FROM kiriman", [joinSheet]);
    const concepts = detectConcepts(expanded.analysisSql);
    expect(concepts.has("join")).toBe(true);
    expect(concepts.has("cte")).toBe(false);
    expect(concepts.has("subquery")).toBe(false);
    // Sebaliknya SQL yang dikirim ke mesin memang ber-WITH.
    expect(detectConcepts(expanded.sql).has("cte")).toBe(true);
  });
});
