"use client";

import { useEffect, useRef, type ElementType, type ReactNode } from "react";

// Membungkus seksi yang muncul (fade + naik) saat masuk viewport. Kelas
// `.g-reveal` di globals.css; di bawah prefers-reduced-motion konten langsung
// tampil. Tanpa JS (atau sebelum hidrasi) konten tetap terbaca: elemen baru
// disembunyikan setelah terpasang, dan hanya bila masih di bawah layar.
export function Reveal({
  as: Tag = "section",
  className = "",
  children,
  id,
}: {
  as?: ElementType;
  className?: string;
  children: ReactNode;
  id?: string;
}) {
  const ref = useRef<HTMLElement>(null);

  useEffect(() => {
    const el = ref.current;
    if (!el || typeof IntersectionObserver === "undefined") return;
    if (el.getBoundingClientRect().top < window.innerHeight) return;
    el.classList.add("g-reveal");
    el.dataset.shown = "false";
    const io = new IntersectionObserver(
      (entries) => {
        if (entries.some((e) => e.isIntersecting)) {
          el.dataset.shown = "true";
          io.disconnect();
        }
      },
      { threshold: 0.12 }
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  return (
    <Tag ref={ref} id={id} className={className}>
      {children}
    </Tag>
  );
}
