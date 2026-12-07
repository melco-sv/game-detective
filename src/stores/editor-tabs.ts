/**
 * Tab editor per step (query_1.sql, query_2.sql, …). Fungsi murni tanpa
 * efek samping supaya mudah diuji; store Zustand yang memanggilnya dan
 * menyimpan hasilnya sebagai draf.
 */

export interface EditorTab {
  id: string;
  name: string;
  sql: string;
}

export interface EditorTabsState {
  tabs: EditorTab[];
  activeTabId: string;
}

export const MAX_EDITOR_TABS = 8;

const TAB_NAME = /^query_(\d+)\.sql$/;

/** Nama tab baru: nomor terbesar yang ada + 1 (tab yang ditutup tidak dipakai ulang di tengah). */
export function nextTabName(tabs: readonly EditorTab[]): string {
  let max = 0;
  for (const t of tabs) {
    const n = Number(TAB_NAME.exec(t.name)?.[1] ?? 0);
    if (n > max) max = n;
  }
  return `query_${max + 1}.sql`;
}

export function createTabs(sql: string, id: string): EditorTabsState {
  return { tabs: [{ id, name: "query_1.sql", sql }], activeTabId: id };
}

export function activeTab(state: EditorTabsState): EditorTab {
  return state.tabs.find((t) => t.id === state.activeTabId) ?? state.tabs[0]!;
}

/** Tambah tab kosong di ujung kanan lalu jadikan aktif. Tidak berubah bila batas tercapai. */
export function addTab(state: EditorTabsState, id: string): EditorTabsState {
  if (state.tabs.length >= MAX_EDITOR_TABS) return state;
  const tab: EditorTab = { id, name: nextTabName(state.tabs), sql: "" };
  return { tabs: [...state.tabs, tab], activeTabId: id };
}

/**
 * Tutup tab. Tab terakhir tidak bisa ditutup (editor tidak boleh kosong tab).
 * Bila yang ditutup tab aktif, pindah ke tetangga kanan, atau kiri bila tidak ada.
 */
export function closeTab(state: EditorTabsState, tabId: string): EditorTabsState {
  const index = state.tabs.findIndex((t) => t.id === tabId);
  if (index < 0 || state.tabs.length <= 1) return state;
  const tabs = state.tabs.filter((t) => t.id !== tabId);
  if (state.activeTabId !== tabId) return { tabs, activeTabId: state.activeTabId };
  const neighbor = tabs[index] ?? tabs[index - 1]!;
  return { tabs, activeTabId: neighbor.id };
}

export function selectTab(state: EditorTabsState, tabId: string): EditorTabsState {
  if (!state.tabs.some((t) => t.id === tabId)) return state;
  return { tabs: state.tabs, activeTabId: tabId };
}

export function setActiveTabSql(state: EditorTabsState, sql: string): EditorTabsState {
  const id = activeTab(state).id;
  return { tabs: state.tabs.map((t) => (t.id === id ? { ...t, sql } : t)), activeTabId: id };
}

/**
 * Pulihkan tab dari draf tersimpan. Draf lama (sebelum ada tab) hanya punya
 * `sql`, dan data IndexedDB bisa rusak, jadi semua bentuk divalidasi dan
 * jatuh ke satu tab berisi `fallbackSql` bila tidak layak.
 */
export function restoreTabs(
  raw: { tabs?: unknown; activeTabId?: unknown } | undefined,
  fallbackSql: string,
  newId: () => string
): EditorTabsState {
  const tabs = Array.isArray(raw?.tabs)
    ? (raw.tabs as unknown[])
        .filter(
          (t): t is EditorTab =>
            typeof t === "object" &&
            t !== null &&
            typeof (t as EditorTab).id === "string" &&
            typeof (t as EditorTab).name === "string" &&
            typeof (t as EditorTab).sql === "string"
        )
        .slice(0, MAX_EDITOR_TABS)
        .map((t) => ({ id: t.id, name: t.name, sql: t.sql }))
    : [];
  if (tabs.length === 0) return createTabs(fallbackSql, newId());
  const activeTabId =
    typeof raw?.activeTabId === "string" && tabs.some((t) => t.id === raw.activeTabId)
      ? raw.activeTabId
      : tabs[0]!.id;
  return { tabs, activeTabId };
}
