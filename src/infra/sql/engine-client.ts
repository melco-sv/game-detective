/**
 * Klien Worker SQL di main thread: Comlink + watchdog (docs/02-arsitektur.md
 * §5.2 lapisan 6). Bila Worker tidak merespons dalam `watchdogMs`, Worker
 * di-terminate dan dibuat ulang, lalu DB dimuat ulang dari byte yang sama.
 *
 * Worker dimuat dari path string literal ke berkas PRA-BUNDEL
 * (public/workers/sqlite.worker.js, dihasilkan `npm run worker:build` via
 * esbuild — lihat scripts/build-worker.ts), BUKAN
 * `new Worker(new URL("./sqlite.worker.ts", import.meta.url))`. Turbopack
 * punya penanganan statis untuk pola itu yang tidak konsisten antara dev
 * server dan `next build`, dan @sqlite.org/sqlite-wasm sendiri punya
 * dead-code path internal yang membuat Turbopack gagal build sama sekali
 * begitu ia mencoba membundel file itu (detail di scripts/build-worker.ts).
 */
import * as Comlink from "comlink";
import type { SandboxSpec } from "@/engine/content/types";
import {
  DEFAULT_QUERY_LIMITS,
  type EngineInitOptions,
  type QueryLimits,
  type RunOutcome,
  type RunRequest,
  type SqlEngine,
} from "@/engine/sql/types";

export interface EngineClientOptions {
  dbUrl: string;
  sha256: string;
  limits?: Partial<QueryLimits>;
  /** Ada = bab mode tulis (docs/04-season-2.md §4.1). */
  sandbox?: SandboxSpec;
  /** Mode tulis: kondisi tersimpan pemain yang dimuat saat init. */
  restoreBytes?: Uint8Array;
  onWatchdogRestart?: () => void;
}

export interface EngineReadyInfo {
  sqliteVersion: string;
  tables: string[];
  /** Mode tulis: true bila `restoreBytes` berhasil dimuat. */
  restored: boolean;
}

export class SqlEngineClient {
  private worker?: Worker;
  private remote?: Comlink.Remote<SqlEngine>;
  private readonly limits: QueryLimits;
  private readonly opts: EngineClientOptions;
  /**
   * Mode tulis: byte kondisi database terkini. Dipakai saat Worker dimulai
   * ulang watchdog (supaya perubahan pemain tidak hilang) dan dibaca halaman
   * untuk disimpan ke IndexedDB lewat `snapshot()`.
   */
  private current?: Uint8Array;

  constructor(opts: EngineClientOptions) {
    this.opts = opts;
    this.limits = { ...DEFAULT_QUERY_LIMITS, ...opts.limits };
    this.current = opts.restoreBytes;
  }

  get writeMode(): boolean {
    return (this.opts.sandbox?.allow.length ?? 0) > 0;
  }

  private initOptions(): EngineInitOptions {
    return {
      dbUrl: this.opts.dbUrl,
      sha256: this.opts.sha256,
      limits: this.limits,
      sandbox: this.opts.sandbox,
      restoreBytes: this.writeMode ? this.current : undefined,
    };
  }

  private spawnWorker(): void {
    this.worker = new Worker("/workers/sqlite.worker.js", { type: "module" });
    this.remote = Comlink.wrap<SqlEngine>(this.worker);
  }

  async init(): Promise<EngineReadyInfo> {
    this.spawnWorker();
    if (!this.remote) throw new Error("Worker gagal dibuat.");
    const info = await this.remote.init(this.initOptions());
    if (this.writeMode && !info.restored) this.current = await this.remote.exportBytes();
    return info;
  }

  private async restart(): Promise<void> {
    this.worker?.terminate();
    this.spawnWorker();
    if (!this.remote) throw new Error("Worker gagal dibuat ulang.");
    const info = await this.remote.init(this.initOptions());
    if (this.writeMode && !info.restored) this.current = await this.remote.exportBytes();
    this.opts.onWatchdogRestart?.();
  }

  async run(req: RunRequest): Promise<RunOutcome> {
    if (!this.remote) throw new Error("SqlEngineClient belum di-init().");
    const remote = this.remote;
    let timedOut = false;
    let timer: ReturnType<typeof setTimeout> | undefined;
    const watchdog = new Promise<RunOutcome>((resolve) => {
      timer = setTimeout(() => {
        timedOut = true;
        resolve({
          ok: false,
          error: { code: "ENGINE_CRASH", rawMessage: "Mesin query dimulai ulang (tidak merespons)." },
        });
      }, this.limits.watchdogMs);
    });
    let result: RunOutcome;
    try {
      result = await Promise.race([remote.run(req), watchdog]);
    } finally {
      // Run selesai (sukses atau gagal) sebelum watchdog: jangan biarkan
      // timer tetap hidup sampai `watchdogMs` habis.
      clearTimeout(timer);
    }
    if (timedOut) {
      await this.restart();
    } else if (result.ok && result.result.write && result.result.write.changes > 0) {
      this.current = await remote.exportBytes();
    }
    return result;
  }

  /** Mode tulis: byte kondisi database terkini (selalu terisi setelah init). */
  snapshot(): Uint8Array | undefined {
    return this.current;
  }

  /** Mode tulis: ganti isi database (mis. "Kembalikan ke awal langkah"). */
  async loadBytes(bytes: Uint8Array): Promise<void> {
    if (!this.remote) throw new Error("SqlEngineClient belum di-init().");
    await this.remote.loadBytes(bytes); // structured clone: salinan, `bytes` tetap utuh di sini
    this.current = bytes;
  }

  /** Kembali ke kondisi awal bab (byte asli). */
  async reset(): Promise<void> {
    await this.remote?.reset();
    if (this.writeMode && this.remote) this.current = await this.remote.exportBytes();
  }

  dispose(): void {
    this.remote?.dispose();
    this.worker?.terminate();
  }
}
