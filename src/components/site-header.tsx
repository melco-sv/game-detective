import Link from "next/link";
import { BrandLogo } from "@/components/brand-logo";
import { SolvedCounter } from "@/features/papan-kasus/components/SolvedCounter";

// Navigasi situs (beranda, papan kasus, buku catatan, briefing). Ruang
// Investigasi punya HUD sendiri.

const LINKS = [
  { href: "/#cara-main", label: "Cara Main" },
  { href: "/kasus", label: "Papan Kasus" },
  { href: "/catatan", label: "Buku Catatan" },
  { href: "/#tentang", label: "Tentang" },
] as const;

export function SiteHeader({ totalChapters, active }: { totalChapters: number; active?: "/kasus" | "/catatan" }) {
  return (
    <header className="relative z-10">
      <nav className="mx-auto flex max-w-[1440px] items-center justify-between gap-6 px-6 py-4 md:px-12">
        <Link href="/" className="flex items-center gap-3">
          <BrandLogo className="h-9 w-9" />
          <span>
            <b className="block font-display text-2xl font-extrabold uppercase leading-none tracking-[0.06em] text-text-primary">
              Detektif SQL
            </b>
            <small className="block font-mono text-[10px] tracking-[0.12em] text-text-muted">DIVISI INVESTIGASI DATA</small>
          </span>
        </Link>
        <div className="hidden items-center gap-7 text-sm font-semibold text-text-secondary lg:flex">
          {LINKS.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              aria-current={active === l.href ? "page" : undefined}
              className="group relative py-1 transition-colors hover:text-text-primary aria-[current=page]:text-primary"
            >
              {l.label}
              <span className="absolute inset-x-0 -bottom-0.5 h-0.5 origin-left scale-x-0 bg-primary transition-transform duration-300 group-hover:scale-x-100 group-aria-[current=page]:scale-x-100" />
            </Link>
          ))}
        </div>
        <div className="flex items-center gap-3">
          <SolvedCounter total={totalChapters} />
          <Link
            href="/kasus"
            className="inline-flex items-center gap-2 rounded-lg bg-primary px-4 py-2 text-sm font-bold text-on-primary transition-[transform,background-color] hover:-translate-y-0.5 hover:bg-primary-hover"
          >
            <span aria-hidden="true">▶</span> Main
          </Link>
        </div>
      </nav>
    </header>
  );
}
