/** Katalog bab hasil `content:build`, dibaca saat build situs statis (hanya Server Component). */
import { readFileSync } from "node:fs";
import path from "node:path";
import type { ChapterSummary, SeasonSummary } from "@/engine/content/manifest";
import { compareChapters } from "@/engine/content/season";

const GENERATED_DIR = path.join(process.cwd(), "public", "generated", "chapters");

function loadJson<T>(file: string, fallback: T): T {
  try {
    return JSON.parse(readFileSync(path.join(GENERATED_DIR, file), "utf-8")) as T;
  } catch {
    return fallback;
  }
}

export function loadChapters(): ChapterSummary[] {
  return loadJson<ChapterSummary[]>("index.json", []).sort(compareChapters);
}

/** Judul & tagline tiap season (content/seasons.yaml, docs/04-season-2.md §7.5). */
export function loadSeasons(): SeasonSummary[] {
  return loadJson<SeasonSummary[]>("seasons.json", []);
}
