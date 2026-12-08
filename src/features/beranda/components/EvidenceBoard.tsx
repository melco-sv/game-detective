import type { CSSProperties } from "react";

// Papan bukti dekoratif di hero beranda (design/redesign/beranda.html).
// Murni hiasan: aria-hidden, dan nama di "hasil query" sengaja fiktif
// (tidak ada di database Bab 1) supaya tidak membocorkan jawaban kasus.

const delay = (s: number): CSSProperties => ({ animationDelay: `${s}s` });

function typeLine(chars: number, s: number): CSSProperties {
  return { "--n": chars, "--w": `${chars + 1}ch`, animationDelay: `${s}s` } as CSSProperties;
}

function Silhouette() {
  return (
    <svg viewBox="0 0 84 96" className="h-24 w-20">
      <circle cx="42" cy="34" r="18" fill="#0b0f1a" />
      <path d="M8 96c2-26 16-38 34-38s32 12 34 38z" fill="#0b0f1a" />
    </svg>
  );
}

function Polaroid({ label, className, style, children }: { label: string; className: string; style: CSSProperties; children?: React.ReactNode }) {
  return (
    <div className={`g-drop-soft absolute z-[2] w-[132px] rounded-[2px] bg-[#f4efe6] p-[9px] pb-[26px] shadow-[0_14px_30px_rgba(0,0,0,.6)] ${className}`} style={style}>
      <span className="g-pin left-[58px] -top-1.5 z-[3]" />
      <div className="relative grid h-[118px] place-items-end overflow-hidden bg-gradient-to-b from-[#2b3550] to-surface-1">
        <span className="absolute right-2.5 top-2 font-display text-3xl font-black text-primary">?</span>
        <Silhouette />
      </div>
      <p className="absolute inset-x-0 bottom-1.5 text-center font-mono text-[10px] font-semibold text-[#3a3020]">{label}</p>
      {children}
    </div>
  );
}

export function EvidenceBoard({ fileNo, title, tagline }: { fileNo: string; title: string; tagline: string }) {
  return (
    <div className="g-fade-in relative hidden h-[660px] lg:block" style={delay(0.4)} aria-hidden="true">
      <div className="g-cork absolute inset-[10px_0_30px_20px] rounded-2xl" />

      <div
        className="g-folder g-slide-in absolute left-10 top-11 h-60 w-[340px] -rotate-5 p-6 shadow-[0_18px_40px_rgba(0,0,0,.55)] before:-top-[22px] before:h-6 before:w-[150px]"
        style={delay(0.6)}
      >
        <span className="g-pin left-[48%] -top-1.5" />
        <div className="font-mono text-[11px] tracking-[0.08em] text-paper-muted">BERKAS No. {fileNo}</div>
        <h3 className="mt-2 max-w-[280px] font-display text-[30px] font-extrabold uppercase leading-none">{title}</h3>
        <p className="mt-2.5 max-w-[250px] text-[13px] text-paper-muted">{tagline}</p>
        <div className="mt-4 grid gap-[7px]">
          <i className="block h-1.5 w-4/5 rounded bg-paper-line" />
          <i className="block h-1.5 w-2/3 rounded bg-paper-line" />
          <i className="block h-1.5 w-3/4 rounded bg-paper-line" />
        </div>
        <span className="absolute bottom-5 left-[22px] -rotate-[14deg]">
          <span className="g-stamp g-stamp-in border-4 text-[28px] text-stamp-red mix-blend-multiply" style={delay(1.6)}>
            Rahasia
          </span>
        </span>
      </div>

      <Polaroid label="SAKSI · PENJAGA" className="left-10 top-[318px] rotate-4" style={delay(1.2)} />
      <Polaroid label="W. SETIADI · 21:37" className="left-[180px] top-[448px] -rotate-6" style={delay(1.35)}>
        <span className="absolute -left-1.5 top-12 -rotate-[18deg]">
          <span className="g-stamp g-stamp-in text-xl text-stamp-red" style={delay(5)}>
            Tersangka
          </span>
        </span>
      </Polaroid>
      <div
        className="g-drop-soft absolute left-[430px] top-[512px] z-[2] w-[150px] rotate-3 bg-[var(--note-yellow)] p-3 font-mono text-[11px] leading-normal text-[#3b2f0b] shadow-[0_10px_20px_rgba(0,0,0,.5)]"
        style={delay(1.5)}
      >
        <span className="g-pin left-[66px] -top-1.5" />
        Pintu samping.
        <br />
        Jam CCTV mati?!
        <br />→ cek NIK-nya
      </div>

      <div
        className="g-rise absolute -right-1.5 top-[140px] z-[4] w-[430px] overflow-hidden rounded-xl border border-border-strong bg-bg-editor/95 shadow-[0_30px_70px_rgba(0,0,0,.7),0_0_0_1px_rgba(242,184,75,.15),0_0_60px_rgba(242,184,75,.10)]"
        style={delay(0.9)}
      >
        <div className="flex items-center gap-[7px] border-b border-border-subtle bg-surface-1 px-3.5 py-2.5 font-mono text-[11px] text-text-muted">
          <i className="h-2.5 w-2.5 rounded-full bg-danger" />
          <i className="h-2.5 w-2.5 rounded-full bg-primary" />
          <i className="h-2.5 w-2.5 rounded-full bg-success" />
          <span className="ml-2">contoh.sql · buku_tamu</span>
        </div>
        <div className="min-h-[110px] px-[18px] py-4 font-mono text-[12.5px] leading-[1.75]">
          <span className="g-type" style={typeLine(30, 1.8)}>
            <span className="text-sql-keyword">SELECT</span> nama, nik, jam_keluar
          </span>
          <span className="g-type" style={typeLine(15, 2.4)}>
            <span className="text-sql-keyword">FROM</span> buku_tamu
          </span>
          <span className="g-type" style={typeLine(25, 2.8)}>
            <span className="text-sql-keyword">WHERE</span> pintu <span className="text-sql-operator">=</span>{" "}
            <span className="text-sql-string">&apos;samping&apos;</span>
          </span>
          <span className="g-type" style={typeLine(44, 3.3)}>
            {"  "}
            <span className="text-sql-keyword">AND</span> jam_keluar <span className="text-sql-keyword">BETWEEN</span>{" "}
            <span className="text-sql-string">&apos;21:00&apos;</span> <span className="text-sql-keyword">AND</span>{" "}
            <span className="text-sql-string">&apos;21:40&apos;</span>
            <span className="g-blink ml-0.5 inline-block h-4 w-2 bg-primary align-[-3px]" />
          </span>
        </div>
        <div className="relative border-t border-border-subtle font-mono text-[12.5px]">
          <div className="g-scan" style={delay(4.4)} />
          <div className="flex justify-between bg-surface-1 px-[18px] py-2 text-[11px] text-text-muted">
            <span>
              <b className="text-success">●</b> 3 baris ditemukan
            </span>
            <span>0,02 dtk</span>
          </div>
          <table className="w-full border-collapse">
            <thead>
              <tr className="text-left text-[10.5px] tracking-[0.1em] text-text-muted">
                <th className="px-[18px] py-[7px] font-semibold">NAMA</th>
                <th className="px-[18px] py-[7px] font-semibold">NIK</th>
                <th className="px-[18px] py-[7px] font-semibold">JAM_KELUAR</th>
              </tr>
            </thead>
            <tbody className="text-text-secondary">
              <tr className="g-row-in border-t border-border-subtle/60" style={delay(4.4)}>
                <td className="px-[18px] py-2">Rina Kusuma</td>
                <td className="px-[18px] py-2">3271…0412</td>
                <td className="px-[18px] py-2">21:08</td>
              </tr>
              <tr className="g-row-in border-t border-border-subtle/60" style={delay(4.5)}>
                <td className="px-[18px] py-2">Agus Pranoto</td>
                <td className="px-[18px] py-2">3271…1190</td>
                <td className="px-[18px] py-2">21:22</td>
              </tr>
              <tr className="g-row-in border-t border-border-subtle/60 bg-danger/12 text-text-primary" style={delay(4.6)}>
                <td className="px-[18px] py-2 font-semibold text-danger shadow-[inset_3px_0_var(--danger)]">Wawan Setiadi</td>
                <td className="px-[18px] py-2">3271…7731</td>
                <td className="px-[18px] py-2">21:37</td>
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      <svg className="pointer-events-none absolute inset-0 z-[3] h-full w-full overflow-visible" viewBox="0 0 640 640" preserveAspectRatio="none">
        {[
          { d: "M106 312 C 140 420, 200 380, 244 440", at: 2 },
          { d: "M244 440 C 320 560, 420 420, 486 500", at: 2.4 },
        ].map((p) => (
          <path
            key={p.d}
            d={p.d}
            className="g-draw"
            fill="none"
            stroke="var(--string-red)"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeDasharray="600"
            strokeDashoffset="600"
            style={{ ...delay(p.at), filter: "drop-shadow(0 2px 2px rgba(0,0,0,.6))" }}
          />
        ))}
      </svg>
    </div>
  );
}
