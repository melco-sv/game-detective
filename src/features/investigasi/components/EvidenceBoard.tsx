"use client";

import { useCallback, useMemo, useState } from "react";
import type { CompiledStep } from "@/engine/content/manifest";
import { StoryMarkdown } from "@/components/story-markdown";
import { EvidenceFigure, EvidenceLightbox, type LightboxNav } from "./Evidence";

// Panel kiri bab mode bukti (Season 2): pengganti Daftar Misi. Tidak ada
// langkah yang terbuka bertahap. Semua foto bukti tersedia sejak awal dan
// pemain menyimpulkan sendiri apa yang harus dicari di database.

export function EvidenceBoard({ kasus, solved }: { kasus: CompiledStep; solved: boolean }) {
  const items = useMemo(() => kasus.evidence ?? [], [kasus.evidence]);
  const [open, setOpen] = useState<number | null>(null);
  const [seen, setSeen] = useState<ReadonlySet<number>>(() => new Set());

  const show = useCallback((i: number) => {
    setOpen(i);
    setSeen((prev) => (prev.has(i) ? prev : new Set(prev).add(i)));
  }, []);
  const close = useCallback(() => setOpen(null), []);
  const nav = useMemo<LightboxNav | undefined>(
    () =>
      open === null
        ? undefined
        : { index: open, total: items.length, onMove: (d) => show((open + d + items.length) % items.length) },
    [open, items.length, show]
  );
  const openItem = open !== null ? items[open] : undefined;

  return (
    <div className="flex h-full flex-col overflow-y-auto overscroll-contain">
      <div className="border-b border-border-subtle bg-gradient-to-b from-primary/[0.07] to-transparent p-3.5">
        <p className="font-display text-[15px] font-bold uppercase tracking-[0.06em] text-primary">
          Bu Laras <small className="ml-1 font-mono text-[10px] tracking-[0.08em] text-text-muted">KEPALA UNIT</small>
        </p>
        <div className="prose prose-sm prose-invert mt-1 max-w-none text-[13px] leading-normal text-text-primary">
          <StoryMarkdown text={kasus.story} />
        </div>
      </div>

      <div className="mx-3 mt-3 rounded-[4px_10px_10px_10px] bg-paper px-3.5 py-3 text-on-paper shadow-[0_0_0_2px_var(--primary)]">
        <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-paper-muted">
          {solved ? "Kasus ditutup" : "Pertanyaan kasus"}
        </p>
        <p className="mt-1 text-[14px] font-bold leading-snug">{kasus.objective}</p>
        <p className="mt-1.5 text-[11.5px] leading-snug text-paper-muted">
          Jawab lewat <b>Ajukan Laporan</b> setelah buktimu cukup.
        </p>
      </div>

      <div className="flex items-baseline justify-between px-3.5 pb-2 pt-4">
        <h2 className="font-display text-base font-extrabold uppercase tracking-[0.14em] text-text-secondary">Daftar Bukti</h2>
        <span className="font-mono text-[11px] text-text-muted tabular-nums">
          {seen.size}/{items.length} dilihat
        </span>
      </div>

      <ul className="flex flex-col gap-2 px-3 pb-4">
        {items.map((ev, i) => (
          <li key={ev.url}>
            <button
              type="button"
              onClick={() => show(i)}
              className="group flex w-full items-center gap-3 rounded-lg bg-surface-2 p-2 text-left ring-1 ring-border-subtle transition-[box-shadow,transform] hover:-translate-y-0.5 hover:ring-2 hover:ring-primary"
              title="Perbesar"
            >
              {/* Bingkai thumbnail tetap; foto tegak/lebar dimuat utuh di dalamnya. */}
              <span className="grid h-[104px] w-[104px] shrink-0 place-items-center rounded bg-surface-3/60 p-1">
                <EvidenceFigure
                  evidence={ev}
                  className="rounded-sm"
                  style={ev.width >= ev.height ? { width: "100%" } : { height: "96px" }}
                />
              </span>
              <span className="min-w-0 flex-1">
                <span className="font-mono text-[10px] font-bold text-primary tabular-nums">
                  BUKTI #{i + 1}
                  {seen.has(i) ? <span className="ml-1.5 font-normal text-text-muted">· dilihat</span> : null}
                </span>
                <span className="mt-0.5 block text-[13px] font-semibold leading-tight text-text-primary">{ev.caption ?? "Bukti"}</span>
                {ev.note ? <span className="mt-1 block text-[11.5px] leading-snug text-text-muted">{ev.note}</span> : null}
              </span>
            </button>
          </li>
        ))}
      </ul>

      {openItem ? <EvidenceLightbox evidence={openItem} onClose={close} nav={nav} /> : null}
    </div>
  );
}
