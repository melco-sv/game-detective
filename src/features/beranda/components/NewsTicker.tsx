// Ticker "KABAR WIRALAGA" di atas beranda: tagline bab ditulis seperti
// berita kota. Daftar diulang dua kali supaya marquee -50% mulus.
export function NewsTicker({ items }: { items: string[] }) {
  const loop = [...items, ...items];
  return (
    <div className="relative z-20 flex h-[30px] items-center overflow-hidden bg-primary font-mono text-xs font-semibold tracking-[0.04em] text-on-primary">
      <div className="relative z-10 flex h-full flex-none items-center gap-2 bg-on-primary px-3.5 font-display text-sm tracking-[0.14em] text-primary">
        <i className="g-blink h-2 w-2 rounded-full bg-danger" aria-hidden="true" />
        KABAR WIRALAGA
      </div>
      <div className="g-marquee flex gap-12 whitespace-nowrap pl-10" aria-hidden="true">
        {loop.map((t, i) => (
          <span key={i} className="before:mr-3 before:opacity-50 before:content-['◆']">
            {t}
          </span>
        ))}
      </div>
      <span className="sr-only">{items.join(". ")}</span>
    </div>
  );
}
