/**
 * Skema manifest terkompilasi — yang dikirim ke browser setelah
 * `pnpm content:build` (docs/02-arsitektur.md §4.4). Query kunci, teks
 * jawaban, dan `tests.yaml` TIDAK pernah muncul di sini: hanya fingerprint
 * dan hash bergaram (§4.2, §6.5).
 */
import type { PortraitTraits } from "../portrait/traits";
import type {
  Chapter,
  ChapterId,
  ChapterMode,
  ContentWarning,
  Difficulty,
  EvidenceFocus,
  Hint,
  HintLevel,
  HintOfferTrigger,
  NormalizeOptions,
  SandboxSpec,
  ScoringSpec,
  SqlConcept,
  Step,
  StepId,
  Validator,
} from "./types";

export interface ChapterSummary {
  // isi generated/chapters/index.json
  id: ChapterId;
  slug: string;
  /** Selalu terisi (default 1). */
  season: number;
  order: number; // nomor bab di dalam season
  version: string;
  title: string;
  tagline: string;
  difficulty: Difficulty;
  estimatedMinutes: number;
  concepts: SqlConcept[];
  cover?: string;
  unlock?: { afterChapters?: ChapterId[] };
  contentWarning?: ContentWarning; // badge "Tema Dewasa" di kartu kasus tanpa memuat manifest (B6)
  /** Ada = bab mode tulis (badge "Mode tulis" di Papan Kasus). */
  sandbox?: SandboxSpec;
  /** Selalu terisi. 'bukti' = investigasi bebas dari foto (Daftar Bukti). */
  mode: ChapterMode;
  manifestUrl: string;
}

/** Isi generated/chapters/seasons.json (dari content/seasons.yaml). */
export interface SeasonSummary {
  season: number;
  title: string;
  tagline: string;
  /** Label singkat, mis. "Mode baca" / "Mode tulis". */
  mode: string;
  /** Jumlah bab yang direncanakan (untuk "Bab berikutnya segera hadir"). */
  plannedChapters?: number;
  /** Kotak "Yang baru di Season N" di briefing Bab 1 season itu. */
  whatsNew?: SeasonNewsItem[];
}

export interface SeasonNewsItem {
  /** Satu emoji/simbol pendek. */
  icon: string;
  title: string;
  /** Markdown satu paragraf (boleh **tebal** dan `kode`). */
  body: string;
}

// ChapterManifest mewarisi `violence` & `contentWarning` dari Chapter -> badge yang sama di Briefing.
export interface ChapterManifest
  extends Omit<Chapter, "database" | "steps" | "report" | "briefing" | "scoring" | "season" | "mode"> {
  /** Selalu terisi (default 1). */
  season: number;
  /** Selalu terisi (default 'langkah'). */
  mode: ChapterMode;
  build: { contentHash: string; builtAt: string; sqliteVersion: string; salt: string };
  database: {
    url: string;
    compressed: "gzip" | null;
    bytes: number;
    sha256: string;
    tables: Chapter["database"]["tables"];
  };
  briefing: string;
  scoring: ScoringSpec; // default + override sudah digabung
  steps: CompiledStep[]; // poin per step sudah dihitung (1000 dibagi rata)
  report: CompiledReport;
}

/** Gambar bukti siap tampil: URL berkas di public/generated (nama memuat hash isi). */
export interface CompiledEvidence {
  url: string;
  alt: string;
  caption?: string;
  /** Keterangan singkat di bawah foto di Daftar Bukti. */
  note?: string;
  /** Dari viewBox SVG, untuk rasio tampilan (tanpa lompatan tata letak). */
  width: number;
  height: number;
}

export interface CompiledStep
  extends Omit<Step, "validator" | "feedback" | "hints" | "story" | "onComplete" | "evidence"> {
  evidence?: CompiledEvidence[];
  points: number; // hasil pembagian rata, jumlah seluruh step = maxScore
  story: string;
  onComplete?: string;
  validator: CompiledValidator;
  feedback: {
    rowCount: "none" | "relative" | "exact";
    expectedRows?: number; // untuk diagnosis relatif/eksak
    expectedColumns?: number;
    mistakes: { fingerprint: string; message: string }[];
  };
  hints: CompiledHint[];
}

export type CompiledValidator =
  | {
      type: "resultEquals";
      fingerprint: string;
      unorderedFingerprint?: string;
      options: NormalizeOptions;
    }
  | {
      type: "keyColumn";
      fingerprint: string;
      compare: "set" | "multiset";
      ignoreNulls: boolean;
      options: Pick<NormalizeOptions, "caseSensitive" | "trimText" | "decimals">;
    }
  | {
      type: "queryUses";
      require: SqlConcept[];
      forbid: SqlConcept[];
      requireTables: string[];
      severity: "block" | "suggest";
      message: string;
    }
  | {
      type: "tableState";
      /** Query pemeriksa, disamarkan dengan salt bab (deobfuscateText) seperti Petunjuk 4. */
      check: string;
      fingerprint: string; // sidik hasil `check` pada kondisi yang benar
      options: NormalizeOptions;
      expectedRows: number; // jumlah baris `check` pada kondisi yang benar (diagnosis)
    }
  | { type: "all" | "any"; of: CompiledValidator[] }
  | { type: "custom"; name: string; params?: Record<string, unknown> };
// unorderedFingerprint: hanya untuk rowOrder 'exact' -> "Barisnya sudah benar, urutannya belum."

export interface CompiledHint {
  level: HintLevel;
  kind: Hint["kind"];
  penaltyPct: number; // kumulatif: 0, 10, 30, 60
  offer: HintOfferTrigger;
  body: string; // level 4: disamarkan (lihat §6.5)
  insertSql?: string; // level 4: disamarkan
  /** Sorotan pada gambar bukti (petunjuk bergambar); tidak disamarkan. */
  focus?: EvidenceFocus;
  obfuscated: boolean;
}

export interface CompiledReport {
  suspects: {
    id: string;
    label: string;
    group?: string;
    hashes: string[];
    /**
     * Potret ilustrasi di Animasi Penangkapan: jenis kelamin & umur pelaku
     * slot ini, dibaca dari `penduduk` saat build (bukan ditulis tangan).
     */
    portrait?: PortraitTraits;
  }[];
  lookup?: { table: string; column: string };
  /** Kunci: hash nama tertuduh, atau `${slotId}|${hash}` untuk catatan khusus slot. */
  wrongNotes: Record<string, string /* petunjuk evaluatif */>;
  defaultWrongNote: string;
  misplacedNote?: string; // ada bila > 1 slot
  /** Langkah yang wajib selesai sebelum laporan diterima (E7). */
  requireSteps?: StepId[];
  requireStepsMessage?: string;
  /** `epilogue` selalu disamarkan dengan salt bab (deobfuscateText) karena menyebut nama pelaku (§6.5). */
  arrest: { scene: string; subtitle?: string; suspectPortrait?: string; epilogue: string };
}
// Sengaja TIDAK ada field jumlah-benar atau mode umpan balik parsial (B7).

// Dipakai internal saat build untuk mengaitkan validator sumber -> compiled (bukan bagian kontrak publik).
export type { Validator, StepId };
