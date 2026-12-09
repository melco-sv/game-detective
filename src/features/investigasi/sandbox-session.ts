/**
 * Sesi mode tulis di Ruang Investigasi (Season 2, docs/04-season-2.md §4.1,
 * §7.4): menghubungkan engine (Worker) dengan simpanan kondisi database di
 * IndexedDB. Menyimpan otomatis setelah perintah tulis, memajukan titik awal
 * langkah (checkpoint) saat langkah selesai, dan "Kembalikan ke awal langkah".
 */
import type { ChapterManifest, CompiledValidator } from "@/engine/content/manifest";
import { deobfuscateText } from "@/engine/content/obfuscate";
import type { StepId } from "@/engine/content/types";
import {
  completedWriteStepIds,
  isSandboxRecordUsable,
  replayStatements,
  sameBytes,
  type SandboxRecord,
} from "@/engine/sandbox/state";
import type { RunMeta } from "@/engine/validation/types";
import type { SqlEngineClient } from "@/infra/sql/engine-client";
import { sandboxRepository } from "@/infra/storage/sandbox-repository";

type TableStateValidator = Extract<CompiledValidator, { type: "tableState" }>;

/** Simpanan yang masih berlaku untuk progres saat ini, dibaca SEBELUM engine dibuat. */
export async function loadUsableSandboxRecord(
  manifest: ChapterManifest,
  completed: ReadonlySet<StepId>
): Promise<SandboxRecord | undefined> {
  try {
    const record = await sandboxRepository.get(manifest.id);
    return isSandboxRecordUsable(record, manifest, completed) ? record : undefined;
  } catch {
    return undefined; // IndexedDB tidak tersedia: bangun ulang dari database awal
  }
}

/** Jalankan query pemeriksa `tableState` (disamarkan di manifest) dan kembalikan sidiknya. */
export async function checkTableState(
  client: SqlEngineClient,
  validator: TableStateValidator,
  stepId: StepId,
  salt: string
): Promise<RunMeta["state"]> {
  const outcome = await client.run({
    sql: deobfuscateText(validator.check, salt),
    purpose: "internal",
    fingerprint: { stepId, salt, options: validator.options },
  });
  if (!outcome.ok || !outcome.result.fingerprints) return undefined;
  return { fingerprint: outcome.result.fingerprints.ordered, rows: outcome.result.totalRows };
}

export class SandboxSession {
  private checkpoint: Uint8Array;
  /** Ada perubahan sejak awal langkah (tombol "Kembalikan ke awal langkah" aktif). */
  dirty: boolean;

  private constructor(
    private readonly client: SqlEngineClient,
    private readonly manifest: ChapterManifest,
    checkpoint: Uint8Array,
    dirty: boolean
  ) {
    this.checkpoint = checkpoint;
    this.dirty = dirty;
  }

  /**
   * Dipanggil setelah `client.init()`. `record` = simpanan yang dikirim
   * sebagai `restoreBytes`; bila tidak ada atau gagal dimuat (`restored`
   * false), engine ada di kondisi awal bab dan langkah tulis yang sudah
   * selesai diputar ulang dari query Petunjuk 4.
   */
  static async start(
    client: SqlEngineClient,
    manifest: ChapterManifest,
    record: SandboxRecord | undefined,
    restored: boolean,
    completed: ReadonlySet<StepId>
  ): Promise<SandboxSession> {
    if (record && restored) {
      return new SandboxSession(client, manifest, record.checkpoint, !sameBytes(record.bytes, record.checkpoint));
    }
    for (const sql of replayStatements(manifest, completed)) {
      const outcome = await client.run({ sql, purpose: "internal" });
      if (!outcome.ok) throw new Error(`Database bab gagal disiapkan ulang: ${outcome.error.rawMessage}`);
    }
    const current = client.snapshot();
    if (!current) throw new Error("Database bab gagal disiapkan (mode tulis tidak aktif).");
    const session = new SandboxSession(client, manifest, current, false);
    await session.persist(completed);
    return session;
  }

  /** Setelah perintah tulis tersimpan di engine (langkah belum selesai). */
  async afterWrite(completed: ReadonlySet<StepId>): Promise<void> {
    this.dirty = !sameBytes(this.client.snapshot(), this.checkpoint);
    await this.persist(completed);
  }

  /** Langkah baru selesai: kondisi sekarang menjadi titik awal langkah berikutnya. */
  async afterStepCompleted(completed: ReadonlySet<StepId>): Promise<void> {
    const current = this.client.snapshot();
    if (current) this.checkpoint = current;
    this.dirty = false;
    await this.persist(completed);
  }

  /** "Kembalikan ke awal langkah": buang semua perubahan sejak langkah sebelumnya selesai. */
  async restoreCheckpoint(completed: ReadonlySet<StepId>): Promise<void> {
    await this.client.loadBytes(this.checkpoint);
    this.dirty = false;
    await this.persist(completed);
  }

  private async persist(completed: ReadonlySet<StepId>): Promise<void> {
    const bytes = this.client.snapshot();
    if (!bytes) return;
    try {
      await sandboxRepository.put({
        chapterId: this.manifest.id,
        dbSha256: this.manifest.database.sha256,
        completedWriteStepIds: completedWriteStepIds(this.manifest.steps, completed),
        bytes,
        checkpoint: this.checkpoint,
        updatedAt: Date.now(),
      });
    } catch {
      // Gagal menyimpan tidak fatal: saat bab dibuka lagi kondisinya dibangun ulang.
    }
  }
}
