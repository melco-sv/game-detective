/**
 * Level Sulit belum ditulis (docs/05-level.md); tambahkan modulnya di sini.
 * Bangkitkan bab jalur level: `npm run content:seed:level` (semua) atau
 * `npm run content:seed:level -- mudah --lihat` (satu level + cetak hasil tiap langkah).
 */
import { writeLevel, type LevelDef } from "./lib";
import { mudah } from "./mudah";
import { sedang } from "./sedang";

const LEVELS: Record<string, () => LevelDef> = { mudah, sedang };
const args = process.argv.slice(2);
const chosen = args.filter((a) => a in LEVELS);
for (const name of chosen.length > 0 ? chosen : Object.keys(LEVELS)) {
  writeLevel((LEVELS[name] as () => LevelDef)(), args.includes("--lihat"));
  console.log(`level ${name}: 8 bab ditulis.`);
}
