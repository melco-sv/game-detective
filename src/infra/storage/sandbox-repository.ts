/**
 * Simpanan kondisi database bab mode tulis (Season 2) di Dexie, satu baris
 * per bab (docs/04-season-2.md §7.4). Kegagalan menyimpan tidak fatal: saat
 * bab dibuka lagi, kondisi dibangun ulang dari database awal + progres.
 */
import type { ChapterId } from "@/engine/content/types";
import type { SandboxRecord } from "@/engine/sandbox/state";
import { db } from "./db";

export const sandboxRepository = {
  async get(chapterId: ChapterId): Promise<SandboxRecord | undefined> {
    return db.sandboxes.get(chapterId);
  },

  async put(record: SandboxRecord): Promise<void> {
    await db.sandboxes.put(record);
  },

  /** "Ulangi Bab": database bab kembali ke kondisi awal. */
  async clearForChapter(chapterId: ChapterId): Promise<void> {
    await db.sandboxes.delete(chapterId);
  },
};
