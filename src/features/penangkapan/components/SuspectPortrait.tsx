import type { PortraitTraits } from "@/engine/portrait/traits";

// Potret ilustrasi pelaku gaya foto tahanan (latar ukur tinggi badan).
// Digambar penuh dengan SVG dari `PortraitTraits` (lihat
// src/engine/portrait/traits.ts); tidak ada foto orang sungguhan.

const W = 120;
const H = 140;
const CX = 60;
const CY = 62;

function shade(hex: string, factor: number): string {
  const n = Number.parseInt(hex.slice(1), 16);
  const ch = (shift: number) => {
    const v = (n >> shift) & 0xff;
    const out = factor < 1 ? v * factor : v + (255 - v) * (factor - 1);
    return Math.max(0, Math.min(255, Math.round(out)))
      .toString(16)
      .padStart(2, "0");
  };
  return `#${ch(16)}${ch(8)}${ch(0)}`;
}

function hairColorOf(t: PortraitTraits): string {
  if (t.gray === 2) return "#a29d97";
  // Mulai beruban: abu-abu gelap, bukan putih.
  if (t.gray === 1) return shade(t.hairColor, 1.28);
  return t.hairColor;
}

interface Geo {
  L: number;
  R: number;
  T: number;
  B: number;
  rx: number;
  ry: number;
}

/** Rambut yang berada DI BELAKANG kepala & bahu (rambut panjang, sanggul, kuncir). */
function HairBack({ t, g, color }: { t: PortraitTraits; g: Geo; color: string }) {
  const { L, R, T } = g;
  switch (t.hair) {
    case "panjang":
      return (
        <path
          d={`M${L - 4} ${CY - 4} Q${L - 6} ${T - 5} ${CX} ${T - 6} Q${R + 6} ${T - 5} ${R + 4} ${CY - 4} L${R + 8} ${CY + 48} Q${CX} ${CY + 54} ${L - 8} ${CY + 48} Z`}
          fill={color}
        />
      );
    case "ikal-panjang":
      return (
        <g fill={color}>
          <path
            d={`M${L - 5} ${CY - 4} Q${L - 7} ${T - 6} ${CX} ${T - 7} Q${R + 7} ${T - 6} ${R + 5} ${CY - 4} L${R + 8} ${CY + 44} Q${CX} ${CY + 50} ${L - 8} ${CY + 44} Z`}
          />
          {[0, 1, 2, 3, 4].map((i) => (
            <g key={i}>
              <circle cx={L - 7 + (i % 2) * 2} cy={CY + i * 10} r={6} />
              <circle cx={R + 7 - (i % 2) * 2} cy={CY + i * 10} r={6} />
            </g>
          ))}
        </g>
      );
    case "bob":
      return (
        <path
          d={`M${L - 4} ${CY - 4} Q${L - 6} ${T - 5} ${CX} ${T - 6} Q${R + 6} ${T - 5} ${R + 4} ${CY - 4} L${R + 5} ${CY + 22} Q${R} ${CY + 26} ${R - 3} ${CY + 20} L${L + 3} ${CY + 20} Q${L} ${CY + 26} ${L - 5} ${CY + 22} Z`}
          fill={color}
        />
      );
    case "kuncir":
      return (
        <g fill={color}>
          <path
            d={`M${R - 4} ${T + 8} Q${R + 16} ${T + 10} ${R + 10} ${CY + 30} Q${R + 6} ${CY + 42} ${R + 2} ${CY + 30} Q${R + 8} ${T + 22} ${R - 6} ${T + 16} Z`}
          />
          <circle cx={R - 1} cy={T + 11} r={3} fill={shade(color, 0.6)} />
        </g>
      );
    case "sanggul":
      return <circle cx={CX} cy={T - 5} r={12} fill={color} />;
    case "gondrong":
      return (
        <path
          d={`M${L - 4} ${CY} Q${L - 6} ${T - 4} ${CX} ${T - 5} Q${R + 6} ${T - 4} ${R + 4} ${CY} L${R + 5} ${CY + 24} Q${R - 1} ${CY + 28} ${R - 3} ${CY + 18} L${L + 3} ${CY + 18} Q${L + 1} ${CY + 28} ${L - 5} ${CY + 24} Z`}
          fill={color}
        />
      );
    default:
      return null;
  }
}

/** Rambut di depan / di atas kepala. */
function HairFront({ t, g, color }: { t: PortraitTraits; g: Geo; color: string }) {
  const { L, R, T, rx } = g;
  const sleek = `M${L} ${CY - 2} Q${L - 2} ${T - 4} ${CX} ${T - 5} Q${R + 2} ${T - 4} ${R} ${CY - 2} Q${R - 2} ${T + 6} ${CX} ${T + 4} Q${L + 2} ${T + 6} ${L} ${CY - 2} Z`;
  switch (t.hair) {
    case "cepak":
      return (
        <path
          d={`M${L} ${CY - 6} Q${L} ${T - 3} ${CX} ${T - 4} Q${R} ${T - 3} ${R} ${CY - 6} Q${R - 3} ${T + 9} ${CX} ${T + 8} Q${L + 3} ${T + 9} ${L} ${CY - 6} Z`}
          fill={color}
        />
      );
    case "belah-samping":
      return (
        <g>
          <path
            d={`M${L - 1} ${CY} Q${L - 3} ${T - 5} ${CX} ${T - 6} Q${R + 3} ${T - 5} ${R + 1} ${CY - 2} Q${R - 1} ${T + 12} ${CX + 8} ${T + 8} Q${CX - 4} ${T + 17} ${L + 4} ${T + 15} Q${L + 1} ${CY - 10} ${L - 1} ${CY} Z`}
            fill={color}
          />
          <path d={`M${CX - 7} ${T - 4} Q${CX - 9} ${T + 2} ${CX - 8} ${T + 9}`} stroke={shade(color, 1.5)} strokeWidth={1} fill="none" />
        </g>
      );
    case "jabrik": {
      const spikes: string[] = [];
      const n = 7;
      for (let i = 0; i < n; i++) {
        const x0 = L + 1 + (i * (2 * rx - 2)) / n;
        const x1 = L + 1 + ((i + 0.5) * (2 * rx - 2)) / n;
        spikes.push(`L${x0.toFixed(1)} ${T + 3}`, `L${x1.toFixed(1)} ${T - 9 + (i % 2) * 3}`);
      }
      return (
        <path
          d={`M${L} ${CY - 6} L${L + 1} ${T + 6} ${spikes.join(" ")} L${R - 1} ${T + 3} L${R} ${CY - 6} Q${R - 3} ${T + 10} ${CX} ${T + 9} Q${L + 3} ${T + 10} ${L} ${CY - 6} Z`}
          fill={color}
        />
      );
    }
    case "ikal": {
      const circles = [];
      for (let i = 0; i <= 8; i++) {
        const a = Math.PI * (1.05 + (0.9 * i) / 8);
        circles.push(
          <circle key={i} cx={CX + (rx + 1) * Math.cos(a)} cy={CY - 6 + (g.ry - 2) * Math.sin(a)} r={7} />
        );
      }
      return (
        <g fill={color}>
          <path d={`M${L} ${CY - 6} Q${L} ${T - 2} ${CX} ${T - 3} Q${R} ${T - 2} ${R} ${CY - 6} Q${R - 3} ${T + 10} ${CX} ${T + 9} Q${L + 3} ${T + 10} ${L} ${CY - 6} Z`} />
          {circles}
        </g>
      );
    }
    case "klimis":
      return (
        <g>
          <path d={sleek} fill={color} />
          <path d={`M${CX - 12} ${T + 2} Q${CX} ${T - 4} ${CX + 12} ${T + 1}`} stroke={shade(color, 1.8)} strokeWidth={1} fill="none" opacity={0.6} />
        </g>
      );
    case "gondrong":
      return (
        <path
          d={`M${L} ${CY + 4} Q${L - 1} ${T} ${CX} ${T - 3} Q${R + 1} ${T} ${R} ${CY + 4} Q${R - 4} ${T + 12} ${CX + 2} ${T + 8} L${CX} ${T + 4} L${CX - 2} ${T + 8} Q${L + 4} ${T + 12} ${L} ${CY + 4} Z`}
          fill={color}
        />
      );
    case "botak-tepi":
      return (
        <g fill={color}>
          <path d={`M${L - 1} ${CY + 4} Q${L - 2} ${CY - 14} ${L + 5} ${CY - 20} L${L + 6} ${CY - 9} Q${L + 2} ${CY - 5} ${L + 2} ${CY + 4} Z`} />
          <path d={`M${R + 1} ${CY + 4} Q${R + 2} ${CY - 14} ${R - 5} ${CY - 20} L${R - 6} ${CY - 9} Q${R - 2} ${CY - 5} ${R - 2} ${CY + 4} Z`} />
        </g>
      );
    case "panjang":
    case "ikal-panjang":
      return (
        <g fill={color}>
          <path
            d={`M${L} ${CY - 2} Q${L - 1} ${T - 3} ${CX} ${T - 4} Q${R + 1} ${T - 3} ${R} ${CY - 2} Q${R - 2} ${T + 10} ${CX + 6} ${T + 6} Q${CX - 6} ${T + 16} ${L + 3} ${T + 18} Q${L + 1} ${CY - 8} ${L} ${CY - 2} Z`}
          />
          <path d={`M${L - 1} ${CY - 6} Q${L - 6} ${CY + 20} ${L - 3} ${CY + 46} L${L + 4} ${CY + 46} Q${L + 1} ${CY + 20} ${L + 3} ${CY} Z`} />
          <path d={`M${R + 1} ${CY - 6} Q${R + 6} ${CY + 20} ${R + 3} ${CY + 46} L${R - 4} ${CY + 46} Q${R - 1} ${CY + 20} ${R - 3} ${CY} Z`} />
        </g>
      );
    case "bob":
      return (
        <path
          d={`M${L} ${CY - 2} Q${L - 1} ${T - 3} ${CX} ${T - 4} Q${R + 1} ${T - 3} ${R} ${CY - 2} L${R - 1} ${T + 14} Q${CX} ${T + 11} ${L + 1} ${T + 14} Z`}
          fill={color}
        />
      );
    case "kuncir":
    case "sanggul":
      return (
        <g>
          <path d={sleek} fill={color} />
          <path d={`M${CX} ${T - 4} L${CX} ${T + 4}`} stroke={shade(color, 1.6)} strokeWidth={1} />
        </g>
      );
    default:
      return null;
  }
}

function Glasses({ kind }: { kind: PortraitTraits["glasses"] }) {
  if (kind === "tanpa") return null;
  const stroke = { stroke: "#1f2630", strokeWidth: 1.6, fill: "rgba(255,255,255,0.12)" };
  return (
    <g>
      {kind === "kotak" ? (
        <>
          <rect x={CX - 16} y={CY - 3} width={13} height={9} rx={2} {...stroke} />
          <rect x={CX + 3} y={CY - 3} width={13} height={9} rx={2} {...stroke} />
        </>
      ) : (
        <>
          <circle cx={CX - 9} cy={CY + 1.5} r={6} {...stroke} />
          <circle cx={CX + 9} cy={CY + 1.5} r={6} {...stroke} />
        </>
      )}
      <path d={`M${CX - 3} ${CY} Q${CX} ${CY - 2} ${CX + 3} ${CY}`} stroke="#1f2630" strokeWidth={1.4} fill="none" />
    </g>
  );
}

export function SuspectPortrait({ traits: t, name, className }: { traits: PortraitTraits; name: string; className?: string }) {
  const rx = t.faceWidth;
  const ry = t.faceHeight;
  const g: Geo = { L: CX - rx, R: CX + rx, T: CY - ry, B: CY + ry, rx, ry };
  const skinShade = shade(t.skin, 0.82);
  const hair = hairColorOf(t);
  const hijab = t.hair === "hijab";
  const shirtLight = shade(t.shirt, 1.35);
  const female = t.gender === "P";

  return (
    <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Potret ilustrasi ${name}`} className={className}>
      {/* Latar foto tahanan dengan garis ukur tinggi badan */}
      <rect width={W} height={H} fill="#cdd4db" />
      {Array.from({ length: 9 }, (_, i) => 14 + i * 14).map((y) => (
        <g key={y}>
          <line x1={0} x2={W} y1={y} y2={y} stroke="#9aa6b2" strokeWidth={0.6} opacity={0.45} />
          <line x1={0} x2={9} y1={y} y2={y} stroke="#6f7c89" strokeWidth={1.2} />
          <line x1={W - 9} x2={W} y1={y} y2={y} stroke="#6f7c89" strokeWidth={1.2} />
        </g>
      ))}

      {!hijab ? <HairBack t={t} g={g} color={hair} /> : null}

      {/* Leher & baju */}
      <rect x={CX - 8} y={g.B - 10} width={16} height={24} fill={skinShade} />
      <path d={`M6 ${H} Q8 112 34 106 Q47 102 ${CX} 103 Q73 102 86 106 Q112 112 114 ${H} Z`} fill={t.shirt} />
      {female ? (
        <path d={`M47 103.5 Q${CX} 118 73 103.5 Z`} fill={skinShade} />
      ) : (
        <>
          <path d={`M50 103 L${CX} 117 L70 103 Z`} fill={skinShade} />
          <path d={`M47 102 L${CX} 117 L52 121 L43 106 Z`} fill={shirtLight} />
          <path d={`M73 102 L${CX} 117 L68 121 L77 106 Z`} fill={shirtLight} />
        </>
      )}

      {hijab ? (
        <path
          d={`M${CX - 36} ${H} Q${CX - 38} ${CY + 34} ${CX - 31} ${CY + 2} Q${CX - 31} ${g.T - 10} ${CX} ${g.T - 12} Q${CX + 31} ${g.T - 10} ${CX + 31} ${CY + 2} Q${CX + 38} ${CY + 34} ${CX + 36} ${H} Z`}
          fill={t.hijabColor}
        />
      ) : null}

      {/* Telinga, kepala */}
      {!hijab ? (
        <>
          <ellipse cx={g.L} cy={CY + 3} rx={4} ry={7} fill={skinShade} />
          <ellipse cx={g.R} cy={CY + 3} rx={4} ry={7} fill={skinShade} />
        </>
      ) : null}
      <ellipse cx={CX} cy={CY + (hijab ? 3 : 0)} rx={hijab ? rx - 3 : rx} ry={hijab ? ry - 2 : ry} fill={t.skin} />
      {hijab ? (
        <ellipse cx={CX} cy={CY + 3} rx={rx - 2} ry={ry - 1} fill="none" stroke={shade(t.hijabColor, 0.75)} strokeWidth={3} />
      ) : null}

      {t.earrings && !hijab ? (
        <>
          <circle cx={g.L - 1} cy={CY + 11} r={1.8} fill="#d9b44a" />
          <circle cx={g.R + 1} cy={CY + 11} r={1.8} fill="#d9b44a" />
        </>
      ) : null}

      {/* Kerut usia */}
      {t.age >= 45 ? (
        <g stroke={skinShade} strokeWidth={1} fill="none" opacity={0.8}>
          <path d={`M${CX - 9} ${CY - 14} Q${CX} ${CY - 16} ${CX + 9} ${CY - 14}`} />
          {t.age >= 50 ? <path d={`M${CX - 7} ${CY - 18} Q${CX} ${CY - 20} ${CX + 7} ${CY - 18}`} /> : null}
          <path d={`M${CX - 8} ${CY + 12} Q${CX - 11} ${CY + 17} ${CX - 9} ${CY + 21}`} />
          <path d={`M${CX + 8} ${CY + 12} Q${CX + 11} ${CY + 17} ${CX + 9} ${CY + 21}`} />
        </g>
      ) : null}

      {/* Jenggot di bawah mulut */}
      {t.facialHair === "brewok-tipis" ? (
        <path
          d={`M${g.L + 1} ${CY + 4} Q${g.L + 3} ${g.B} ${CX} ${g.B + 1} Q${g.R - 3} ${g.B} ${g.R - 1} ${CY + 4} Q${g.R - 5} ${CY + 18} ${CX} ${CY + 24} Q${g.L + 5} ${CY + 18} ${g.L + 1} ${CY + 4} Z`}
          fill={hair}
          opacity={0.35}
        />
      ) : null}
      {t.facialHair === "kumis-jenggot" ? (
        <path
          d={`M${CX - 11} ${CY + 18} Q${CX - 12} ${g.B + 2} ${CX} ${g.B + 4} Q${CX + 12} ${g.B + 2} ${CX + 11} ${CY + 18} Q${CX} ${CY + 25} ${CX - 11} ${CY + 18} Z`}
          fill={hair}
          opacity={0.9}
        />
      ) : null}

      {/* Mata & alis */}
      {[-1, 1].map((side) => (
        <g key={side}>
          <ellipse cx={CX + side * 9} cy={CY + 2} rx={3.4} ry={2.1} fill="#f4eee6" />
          <circle cx={CX + side * 9} cy={CY + 2} r={1.6} fill="#24170f" />
          <path
            d={`M${CX + side * 4} ${CY - 4} L${CX + side * 13} ${CY - 6}`}
            stroke={hijab ? "#2a1d17" : hair}
            strokeWidth={t.browWeight}
            strokeLinecap="round"
          />
          {female ? (
            <path d={`M${CX + side * 12} ${CY + 0.5} l${side * 1.8} -1.4`} stroke="#24170f" strokeWidth={0.9} />
          ) : null}
        </g>
      ))}

      {/* Hidung & mulut */}
      <path
        d={`M${CX} ${CY + 4} Q${CX - 3} ${CY + 12} ${CX - 1.5} ${CY + 14} Q${CX + 1} ${CY + 15} ${CX + 3} ${CY + 13}`}
        stroke={skinShade}
        strokeWidth={1.4}
        fill="none"
      />
      {female ? (
        <path d={`M${CX - 6} ${CY + 20} Q${CX} ${CY + 18} ${CX + 6} ${CY + 20} Q${CX} ${CY + 23} ${CX - 6} ${CY + 20} Z`} fill="#a4505a" />
      ) : (
        <path d={`M${CX - 7} ${CY + 20.5} Q${CX} ${CY + 21.5} ${CX + 7} ${CY + 20.5}`} stroke="#6b3a2e" strokeWidth={1.6} fill="none" strokeLinecap="round" />
      )}
      {t.facialHair === "kumis" || t.facialHair === "kumis-jenggot" ? (
        <path
          d={`M${CX - 10} ${CY + 19} Q${CX - 5} ${CY + 14} ${CX} ${CY + 16.5} Q${CX + 5} ${CY + 14} ${CX + 10} ${CY + 19} Q${CX + 5} ${CY + 17.5} ${CX} ${CY + 18.5} Q${CX - 5} ${CY + 17.5} ${CX - 10} ${CY + 19} Z`}
          fill={hair}
        />
      ) : null}

      {!hijab ? <HairFront t={t} g={g} color={hair} /> : null}
      <Glasses kind={t.glasses} />
    </svg>
  );
}
