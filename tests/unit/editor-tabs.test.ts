import { describe, expect, it } from "vitest";
import {
  MAX_EDITOR_TABS,
  activeTab,
  addTab,
  closeTab,
  createTabs,
  nextTabName,
  restoreTabs,
  selectTab,
  setActiveTabSql,
} from "@/stores/editor-tabs";
import { appendStatement } from "@/features/investigasi/editor-statement";
import { statementAtCursor } from "@/engine/sql/statement-at-cursor";

let n = 0;
const id = () => `t${++n}`;

describe("editor-tabs", () => {
  it("tab baru diberi nomor berikutnya dan langsung aktif", () => {
    let s = createTabs("SELECT 1", "a");
    s = addTab(s, "b");
    expect(s.tabs.map((t) => t.name)).toEqual(["query_1.sql", "query_2.sql"]);
    expect(s.activeTabId).toBe("b");
    expect(activeTab(s).sql).toBe("");
  });

  it("nomor tab tidak bertabrakan setelah tab di tengah ditutup", () => {
    let s = addTab(addTab(createTabs("", "a"), "b"), "c");
    s = closeTab(s, "b");
    expect(nextTabName(s.tabs)).toBe("query_4.sql");
  });

  it("batas jumlah tab", () => {
    let s = createTabs("", "x0");
    for (let i = 1; i < MAX_EDITOR_TABS + 3; i++) s = addTab(s, `x${i}`);
    expect(s.tabs).toHaveLength(MAX_EDITOR_TABS);
  });

  it("menutup tab aktif pindah ke tetangga; tab terakhir tidak bisa ditutup", () => {
    let s = addTab(addTab(createTabs("", "a"), "b"), "c");
    s = selectTab(s, "b");
    s = closeTab(s, "b");
    expect(s.activeTabId).toBe("c");
    s = closeTab(s, "c");
    expect(s.activeTabId).toBe("a");
    expect(closeTab(s, "a")).toBe(s);
  });

  it("menulis SQL hanya ke tab aktif", () => {
    let s = addTab(createTabs("SELECT 1", "a"), "b");
    s = setActiveTabSql(s, "SELECT 2");
    expect(s.tabs.map((t) => t.sql)).toEqual(["SELECT 1", "SELECT 2"]);
  });

  it("memulihkan draf lama (tanpa tab) dan draf rusak jadi satu tab", () => {
    expect(restoreTabs(undefined, "SELECT lama", id).tabs).toEqual([
      expect.objectContaining({ name: "query_1.sql", sql: "SELECT lama" }),
    ]);
    const broken = restoreTabs({ tabs: [{ id: 1 }, null], activeTabId: 5 }, "SELECT x", id);
    expect(broken.tabs).toHaveLength(1);
    expect(activeTab(broken).sql).toBe("SELECT x");
  });

  it("memulihkan tab tersimpan beserta tab aktifnya", () => {
    const raw = {
      tabs: [
        { id: "a", name: "query_1.sql", sql: "SELECT 1" },
        { id: "b", name: "query_2.sql", sql: "SELECT 2" },
      ],
      activeTabId: "b",
    };
    const s = restoreTabs(raw, "abaikan", id);
    expect(s.tabs).toHaveLength(2);
    expect(activeTab(s).sql).toBe("SELECT 2");
    expect(restoreTabs({ ...raw, activeTabId: "hilang" }, "", id).activeTabId).toBe("a");
  });
});

describe("appendStatement", () => {
  it("editor kosong: isi langsung diganti", () => {
    expect(appendStatement("  \n", "SELECT 1")).toEqual({ text: "SELECT 1", cursor: 8 });
  });

  it("menambah ';' pada query lama yang belum ditutup", () => {
    const { text, cursor } = appendStatement("SELECT 1", "SELECT 2");
    expect(text).toBe("SELECT 1;\n\nSELECT 2");
    expect(statementAtCursor(text, cursor)).toBe("SELECT 2");
  });

  it("tidak menggandakan ';' dan mengabaikan ';' di komentar/string", () => {
    expect(appendStatement("SELECT 1;\n", "SELECT 2").text).toBe("SELECT 1;\n\nSELECT 2");
    expect(appendStatement("SELECT 1; -- catatan", "SELECT 2").text).toBe("SELECT 1; -- catatan\n\nSELECT 2");
    expect(appendStatement("SELECT ';'", "SELECT 2").text).toBe("SELECT ';';\n\nSELECT 2");
  });
});
