"use client";

import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import type { CompiledEvidence } from "@/engine/content/manifest";
import type { EvidenceFocus } from "@/engine/content/types";

// Bukti bergambar (Season 2): Daftar Bukti, sorotan pada petunjuk
// bergambar, dan tampilan besar (lightbox) dengan navigasi antar foto.

/** Navigasi antar foto di tampilan besar (Daftar Bukti). */
export interface LightboxNav {
  index: number;
  total: number;
  onMove: (delta: -1 | 1) => void;
}

/** Gambar bukti dengan rasio tetap dan sorotan opsional (persen). */
export function EvidenceFigure({
  evidence,
  focus,
  className = "",
  style,
}: {
  evidence: CompiledEvidence;
  focus?: EvidenceFocus;
  className?: string;
  style?: React.CSSProperties;
}) {
  return (
    <span
      className={`relative block overflow-hidden rounded-md ${className}`}
      style={{ aspectRatio: `${evidence.width} / ${evidence.height}`, ...style }}
    >
      {/* Gambar statis dari public/generated: next/image tidak berguna di ekspor statis. */}
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img src={evidence.url} alt={evidence.alt} width={evidence.width} height={evidence.height} className="block h-full w-full" draggable={false} />
      {focus ? (
        <span
          aria-hidden="true"
          className="pointer-events-none absolute rounded-[50%] border-[3px] border-hint shadow-[0_0_0_4px_color-mix(in_srgb,var(--hint)_25%,transparent),0_0_24px_var(--hint)] motion-safe:animate-pulse"
          style={{ left: `${focus.x}%`, top: `${focus.y}%`, width: `${focus.w}%`, height: `${focus.h}%` }}
        />
      ) : null}
    </span>
  );
}

/**
 * Tampilan besar satu gambar bukti. Esc atau klik latar untuk menutup.
 * Dirender lewat portal ke <body>: kartu tugas memakai animasi transform,
 * yang membuat `position: fixed` di dalamnya terkurung di kartu itu.
 */
export function EvidenceLightbox({
  evidence,
  focus,
  onClose,
  nav,
}: {
  evidence: CompiledEvidence;
  focus?: EvidenceFocus;
  onClose: () => void;
  nav?: LightboxNav;
}) {
  const closeRef = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    closeRef.current?.focus();
  }, []);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") onClose();
      else if (nav && e.key === "ArrowLeft") nav.onMove(-1);
      else if (nav && e.key === "ArrowRight") nav.onMove(1);
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onClose, nav]);
  const navButton = "grid h-11 w-11 shrink-0 place-items-center rounded-full border border-border-strong bg-surface-2/80 text-xl text-text-primary hover:bg-surface-3";

  return createPortal(
    <div
      role="dialog"
      aria-modal="true"
      aria-label={evidence.caption ?? "Gambar bukti"}
      className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 p-6 backdrop-blur-sm"
      onClick={onClose}
    >
      <div className="flex items-center gap-4" onClick={(e) => e.stopPropagation()}>
        {nav ? (
          <button type="button" className={navButton} onClick={() => nav.onMove(-1)} aria-label="Foto sebelumnya">
            &#8249;
          </button>
        ) : null}
        <figure key={evidence.url} className="g-pop flex flex-col items-center gap-3">
          <EvidenceFigure
            evidence={evidence}
            focus={focus}
            className="shadow-[0_30px_80px_rgba(0,0,0,.7)]"
            // Sebesar mungkin tanpa melewati 80% tinggi layar atau ~84% lebar layar (maks 900px).
            style={{ width: `min(${nav ? "80vw" : "92vw"}, 900px, calc(80vh * ${evidence.width} / ${evidence.height}))` }}
          />
          <figcaption className="flex items-center gap-4 text-sm text-text-secondary">
            {nav ? <span className="font-mono text-xs tabular-nums text-text-muted">{nav.index + 1}/{nav.total}</span> : null}
            {evidence.caption ? <span>{evidence.caption}</span> : null}
            <button
              ref={closeRef}
              type="button"
              onClick={onClose}
              className="rounded border border-border-strong px-3 py-1 text-xs text-text-primary hover:bg-surface-3"
            >
              Tutup (Esc)
            </button>
          </figcaption>
        </figure>
        {nav ? (
          <button type="button" className={navButton} onClick={() => nav.onMove(1)} aria-label="Foto berikutnya">
            &#8250;
          </button>
        ) : null}
      </div>
    </div>,
    document.body
  );
}

/** Deretan gambar bukti yang bisa diperbesar. */
export function EvidenceGallery({ items }: { items: CompiledEvidence[] }) {
  const [open, setOpen] = useState<number | null>(null);
  const openItem = open !== null ? items[open] : undefined;
  return (
    <>
      <div className={`grid gap-2 ${items.length > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
        {items.map((ev, i) => (
          <button
            key={ev.url}
            type="button"
            onClick={() => setOpen(i)}
            className="group text-left"
            title="Perbesar"
          >
            <EvidenceFigure evidence={ev} className="ring-1 ring-paper-line transition-transform group-hover:-translate-y-0.5 group-hover:ring-2 group-hover:ring-primary" />
            {ev.caption ? <span className="mt-1 block text-[11px] leading-tight text-paper-muted">{ev.caption}</span> : null}
          </button>
        ))}
      </div>
      {openItem ? <EvidenceLightbox evidence={openItem} onClose={() => setOpen(null)} /> : null}
    </>
  );
}

/** Petunjuk bergambar: gambar bukti dengan bagian penting dilingkari. */
export function FocusedEvidence({ evidence, focus }: { evidence: CompiledEvidence; focus: EvidenceFocus }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="mt-2 block w-full max-w-[260px] text-left" title="Perbesar">
        <EvidenceFigure evidence={evidence} focus={focus} className="ring-1 ring-hint/40 hover:ring-2 hover:ring-hint" />
        <span className="mt-1 block text-[11px] text-text-muted">Perhatikan bagian yang dilingkari · klik untuk memperbesar</span>
      </button>
      {open ? <EvidenceLightbox evidence={evidence} focus={focus} onClose={() => setOpen(false)} /> : null}
    </>
  );
}
