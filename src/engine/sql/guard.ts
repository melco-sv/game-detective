/**
 * QueryGuard — lapisan pertahanan 1 dari 6 (docs/02-arsitektur.md §5.2).
 * Pemeriksaan teks di main thread, murni untuk UX (pesan ramah, cepat,
 * sebelum query dikirim ke Worker). Keamanan sesungguhnya ada di authorizer
 * SQLite (lapisan 2), karena `WITH x AS (...) DELETE ...` valid secara
 * sintaks SQLite meski lolos guard ini.
 */
import type { SandboxWriteKind } from "../content/types";
import { DEFAULT_QUERY_LIMITS, type QueryLimits } from "./types";
import { firstKeyword, maskCommentsAndStrings, splitStatements } from "./tokenizer";

// §5.2: kata terlarang di luar string ditolak lebih awal dengan pesan ramah.
export const FORBIDDEN_KEYWORDS = [
  "INSERT",
  "UPDATE",
  "DELETE",
  "REPLACE",
  "DROP",
  "CREATE",
  "ALTER",
  "ATTACH",
  "DETACH",
  "PRAGMA",
  "VACUUM",
  "REINDEX",
  "ANALYZE",
  "BEGIN",
  "COMMIT",
  "ROLLBACK",
  "SAVEPOINT",
  "RELEASE",
  "EXPLAIN",
] as const;

/**
 * Kata terlarang yang JUGA nama fungsi skalar SQLite yang sah dan read-only:
 * `REPLACE(teks, cari, ganti)`. Kata ini hanya ditolak bila BUKAN pemanggilan
 * fungsi, yaitu token berikutnya bukan `(` (mis. `REPLACE INTO ...`).
 * `INSERT OR REPLACE` tetap tertolak lewat kata `INSERT`. Komentar di antara
 * nama fungsi dan kurung sudah menjadi spasi oleh `maskCommentsAndStrings`.
 */
const KEYWORDS_ALLOWED_AS_FUNCTION: ReadonlySet<string> = new Set(["REPLACE"]);

function containsForbiddenKeyword(masked: string, keyword: string): boolean {
  const pattern = new RegExp(`\\b${keyword}\\b`, "gi");
  if (!KEYWORDS_ALLOWED_AS_FUNCTION.has(keyword)) return pattern.test(masked);
  for (const match of masked.matchAll(pattern)) {
    const rest = masked.slice(match.index + match[0].length);
    if (!/^\s*\(/.test(rest)) return true;
  }
  return false;
}

// §5.2: kata pertama harus SELECT, WITH, atau VALUES.
export const ALLOWED_FIRST_KEYWORDS = ["SELECT", "WITH", "VALUES"] as const;

/**
 * Mode tulis (Season 2, docs/04-season-2.md §7.3): tiap jenis izin membuka
 * kata pertama dan kata kunci tertentu. Authorizer di Worker membuka aksi
 * SQLite yang sepadan; guard ini hanya lapisan UX dengan pesan ramah.
 */
const WRITE_KINDS: Record<SandboxWriteKind, { first: readonly string[]; unlock: readonly string[]; label: string }> = {
  insert: { first: ["INSERT"], unlock: ["INSERT"], label: "menambah baris (INSERT)" },
};

export interface GuardOptions {
  /** Diisi untuk bab ber-`sandbox`; kosong/tidak ada = baca-saja (Season 1). */
  allowWrite?: readonly SandboxWriteKind[];
}

/** Badge mode bab di Ruang Investigasi, mis. "Mode tulis · SELECT + INSERT". */
export function sandboxModeLabel(allow: readonly SandboxWriteKind[]): string {
  const commands = [...new Set(allow.flatMap((k) => WRITE_KINDS[k].first))];
  return `Mode tulis · SELECT + ${commands.join(" + ")}`;
}

function joinLabels(labels: string[]): string {
  if (labels.length <= 1) return labels[0] ?? "";
  return `${labels.slice(0, -1).join(", ")} dan ${labels[labels.length - 1]}`;
}

export type GuardErrorCode =
  | "EMPTY"
  | "TOO_LONG"
  | "MULTIPLE_STATEMENTS"
  | "NOT_READ_ONLY_START"
  | "FORBIDDEN_KEYWORD";

export interface GuardRejection {
  code: GuardErrorCode;
  message: string; // Bahasa Indonesia, ramah (P6)
  keyword?: string;
}

export type GuardResult = { ok: true } | { ok: false; rejection: GuardRejection };

function reject(code: GuardErrorCode, message: string, keyword?: string): GuardResult {
  return { ok: false, rejection: { code, message, keyword } };
}

export function checkQueryGuard(
  sql: string,
  limits: Pick<QueryLimits, "maxSqlLength"> = DEFAULT_QUERY_LIMITS,
  options: GuardOptions = {}
): GuardResult {
  const writeKinds = [...new Set(options.allowWrite ?? [])].map((k) => WRITE_KINDS[k]);
  const allowedFirst = new Set<string>([...ALLOWED_FIRST_KEYWORDS, ...writeKinds.flatMap((k) => k.first)]);
  const unlocked = new Set(writeKinds.flatMap((k) => k.unlock));
  const writeLabels = joinLabels(writeKinds.map((k) => k.label));

  const trimmed = sql.trim();
  if (trimmed.length === 0) {
    return reject("EMPTY", "Tulis query dulu, lalu tekan Ctrl + Enter.");
  }
  if (sql.length > limits.maxSqlLength) {
    return reject(
      "TOO_LONG",
      `Query-mu terlalu panjang (maks ${limits.maxSqlLength.toLocaleString("id-ID")} karakter).`
    );
  }

  const statements = splitStatements(trimmed);
  if (statements.length > 1) {
    return reject(
      "MULTIPLE_STATEMENTS",
      "Jalankan satu query saja setiap kali. Letakkan kursor di query yang ingin dijalankan."
    );
  }

  const masked = maskCommentsAndStrings(trimmed);
  const first = firstKeyword(masked);
  if (!allowedFirst.has(first)) {
    return reject(
      "NOT_READ_ONLY_START",
      writeKinds.length === 0
        ? "Detektif hanya boleh membaca barang bukti. Mulai query dengan SELECT atau WITH."
        : `Di bab ini kamu boleh membaca data (SELECT) dan ${writeLabels}. Mulai dengan SELECT, WITH, atau ${writeKinds
            .flatMap((k) => k.first)
            .join(", ")}.`
    );
  }

  for (const keyword of FORBIDDEN_KEYWORDS) {
    if (unlocked.has(keyword)) continue;
    if (containsForbiddenKeyword(masked, keyword)) {
      return reject(
        "FORBIDDEN_KEYWORD",
        writeKinds.length === 0
          ? `Kata "${keyword}" tidak diizinkan di sini. Detektif hanya boleh membaca data dengan SELECT.`
          : `Kata "${keyword}" belum bisa dipakai di bab ini. Kamu baru boleh membaca data (SELECT) dan ${writeLabels}.`,
        keyword
      );
    }
  }

  return { ok: true };
}
