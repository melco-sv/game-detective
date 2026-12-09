"use client";

import { useRef, useState } from "react";

// Pembatas yang bisa digeser di antara kartu editor dan kartu hasil query.
// Geser dengan mouse/sentuh, atau fokus lalu pakai panah atas/bawah
// (Shift = langkah besar, Home/End = paling kecil/besar). Klik dua kali
// mengembalikan ukuran bawaan.

export interface PanelResizerProps {
  /** Tinggi editor saat ini (px). */
  value: number;
  min: number;
  /** Tinggi maksimum dihitung saat digeser, karena bergantung pada tinggi layar. */
  getMax: () => number;
  onChange: (height: number) => void;
  onReset: () => void;
}

const STEP = 20;
const BIG_STEP = 80;

export function PanelResizer({ value, min, getMax, onChange, onReset }: PanelResizerProps) {
  const drag = useRef<{ startY: number; startValue: number; max: number } | null>(null);
  const [dragging, setDragging] = useState(false);

  const clamp = (h: number, max = getMax()) => Math.round(Math.min(Math.max(h, min), Math.max(min, max)));

  function handlePointerDown(e: React.PointerEvent<HTMLDivElement>) {
    if (e.button !== 0) return;
    e.preventDefault();
    e.currentTarget.setPointerCapture(e.pointerId);
    drag.current = { startY: e.clientY, startValue: value, max: getMax() };
    setDragging(true);
  }

  function handlePointerMove(e: React.PointerEvent<HTMLDivElement>) {
    const d = drag.current;
    if (!d) return;
    onChange(clamp(d.startValue + (e.clientY - d.startY), d.max));
  }

  function endDrag(e: React.PointerEvent<HTMLDivElement>) {
    if (!drag.current) return;
    drag.current = null;
    setDragging(false);
    if (e.currentTarget.hasPointerCapture(e.pointerId)) e.currentTarget.releasePointerCapture(e.pointerId);
  }

  function handleKeyDown(e: React.KeyboardEvent<HTMLDivElement>) {
    const step = e.shiftKey ? BIG_STEP : STEP;
    let next: number | undefined;
    if (e.key === "ArrowUp") next = value - step;
    else if (e.key === "ArrowDown") next = value + step;
    else if (e.key === "Home") next = min;
    else if (e.key === "End") next = getMax();
    else if (e.key === "Enter") {
      e.preventDefault();
      onReset();
      return;
    }
    if (next === undefined) return;
    e.preventDefault();
    onChange(clamp(next));
  }

  return (
    <div
      role="separator"
      aria-orientation="horizontal"
      aria-label="Ubah tinggi editor dan hasil query"
      aria-valuenow={value}
      aria-valuemin={min}
      tabIndex={0}
      title="Geser untuk mengubah tinggi editor dan hasil · klik dua kali untuk ukuran awal"
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      onDoubleClick={onReset}
      onKeyDown={handleKeyDown}
      className="group relative -my-2 flex h-4 shrink-0 cursor-row-resize touch-none select-none items-center justify-center rounded focus-visible:outline-none"
    >
      <span
        aria-hidden="true"
        className={`absolute inset-x-6 top-1/2 h-px -translate-y-1/2 transition-colors ${
          dragging ? "bg-primary shadow-[0_0_10px_var(--primary)]" : "bg-transparent group-hover:bg-border-strong group-focus-visible:bg-primary"
        }`}
      />
      <span
        aria-hidden="true"
        className={`relative flex h-2.5 items-center gap-1 rounded-full border px-2.5 transition-colors ${
          dragging
            ? "border-primary bg-primary/20"
            : "border-border-subtle bg-surface-2 group-hover:border-border-strong group-focus-visible:border-primary"
        }`}
      >
        {[0, 1, 2].map((i) => (
          <i key={i} className={`h-1 w-1 rounded-full ${dragging ? "bg-primary" : "bg-text-muted group-hover:bg-text-secondary"}`} />
        ))}
      </span>
    </div>
  );
}
