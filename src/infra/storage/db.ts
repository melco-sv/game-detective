/**
 * Dexie (IndexedDB) — sumber kebenaran lokal untuk progres, draf editor,
 * Buku Catatan, dan sheet buatan pemain (docs/02-arsitektur.md §9.3, §8.1,
 * ADR-06). Skema `version(1)` sudah beredar di browser pemain (situs live),
 * jadi JANGAN ubah lagi: tabel/indeks baru selalu lewat versi baru di bawah,
 * yang hanya mencantumkan tabel yang berubah. `history`/`outbox`/`runEvents`
 * menyusul saat fitur riwayat query & sinkronisasi (v1) dibangun.
 */
import Dexie, { type Table } from "dexie";
import type { ChapterId, StepId } from "@/engine/content/types";
import type { DetectiveNote } from "@/engine/notes/types";
import type { ChapterProgress } from "@/engine/progress/types";
import type { SandboxRecord } from "@/engine/sandbox/state";
import type { SavedSheet } from "@/engine/sql/saved-sheets";

export interface DraftEntry {
  chapterId: ChapterId;
  stepId: StepId;
  /** Isi tab aktif (draf lama sebelum ada tab hanya punya kolom ini). */
  sql: string;
  /** Semua tab editor step ini (query_1.sql, query_2.sql, …); opsional, tanpa indeks. */
  tabs?: { id: string; name: string; sql: string }[];
  activeTabId?: string;
  updatedAt: number;
}

export interface MetaEntry {
  key: string;
  value: unknown;
}

export class DetektifDB extends Dexie {
  progress!: Table<ChapterProgress, ChapterId>;
  drafts!: Table<DraftEntry, [ChapterId, StepId]>;
  meta!: Table<MetaEntry, string>;
  notes!: Table<DetectiveNote, string>;
  sheets!: Table<SavedSheet, string>;
  sandboxes!: Table<SandboxRecord, ChapterId>;

  constructor() {
    super("detektif-sql");
    this.version(1).stores({
      progress: "chapterId, status, updatedAt",
      drafts: "[chapterId+stepId], chapterId",
      meta: "key",
      notes: "id, chapterId, [chapterId+updatedAt], *tags, pinned, deletedAt",
    });
    // v2: "Simpan sebagai sheet" — hasil query yang disimpan per bab.
    this.version(2).stores({
      sheets: "id, chapterId, [chapterId+name]",
    });
    // v3: Season 2 mode tulis — kondisi database tiap bab ber-sandbox
    // (docs/04-season-2.md §7.4). Satu baris per bab, berisi byte database.
    this.version(3).stores({
      sandboxes: "chapterId",
    });
  }
}

export const db = new DetektifDB();
