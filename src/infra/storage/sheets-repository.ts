/** Penyimpanan "Sheet buatanmu" per bab di Dexie (lihat src/engine/sql/saved-sheets.ts). */
import type { ChapterId } from "@/engine/content/types";
import type { SavedSheet } from "@/engine/sql/saved-sheets";
import { db } from "./db";

export const sheetsRepository = {
  /** Urut dari yang paling lama dibuat, supaya posisi di panel Skema stabil. */
  async list(chapterId: ChapterId): Promise<SavedSheet[]> {
    const sheets = await db.sheets.where("chapterId").equals(chapterId).toArray();
    return sheets.sort((a, b) => a.createdAt - b.createdAt);
  },

  async put(sheet: SavedSheet): Promise<void> {
    await db.sheets.put(sheet);
  },

  async delete(id: string): Promise<void> {
    await db.sheets.delete(id);
  },

  /** "Ulangi Bab": mulai lagi tanpa sheet buatan dari permainan sebelumnya. */
  async clearForChapter(chapterId: ChapterId): Promise<void> {
    await db.sheets.where("chapterId").equals(chapterId).delete();
  },
};
