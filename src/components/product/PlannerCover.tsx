// Generated cover art used when a listing has no uploaded cover image
// (and for every sample listing in demo mode). Deterministic per seed.
import { memo } from "react";

const PALETTES = [
  { bg: "#F4E9DD", page: "#FFFDF9", ink: "#3B2F2A", tabs: ["#D9784F", "#E9A86B", "#9DB59E", "#7F9BB3", "#C6A0B9"] },
  { bg: "#E3ECE4", page: "#FBFDFB", ink: "#24372C", tabs: ["#5E7A6B", "#8FAE91", "#C9D8B6", "#E7C58A", "#D59A7E"] },
  { bg: "#F7E1DA", page: "#FFFBF8", ink: "#4A2A26", tabs: ["#E38B78", "#F2B8A2", "#F6D7A8", "#A9C3B0", "#B9A7D6"] },
  { bg: "#E4E6F2", page: "#FCFCFF", ink: "#26294A", tabs: ["#6C74C4", "#9BA4E0", "#E3B5D6", "#F2C9A0", "#93C8C0"] },
  { bg: "#2A2522", page: "#F6EFE6", ink: "#2A2522", tabs: ["#C9A35A", "#E2C893", "#B07D62", "#7C8E77", "#D8C7B5"] },
  { bg: "#FDF0C9", page: "#FFFEF7", ink: "#3D3418", tabs: ["#F29F58", "#F7C548", "#7CC6A4", "#6FA8DC", "#E58FB3"] },
];

function hash(s: string) {
  let h = 2166136261;
  for (let i = 0; i < s.length; i++) h = Math.imul(h ^ s.charCodeAt(i), 16777619);
  return h >>> 0;
}

export const PlannerCover = memo(function PlannerCover({ seed, title, year, category, className }: {
  seed: string; title: string; year?: number | null; category?: string; className?: string;
}) {
  const h = hash(seed);
  const p = PALETTES[h % PALETTES.length];
  const landscape = /landscape/i.test(title);
  const sticker = category === "stickers";
  const words = title.replace(/—.*$/, "").replace(/\d{4}(–\d{4})?/, "").trim().split(/\s+/).slice(0, 4);
  const line1 = words.slice(0, 2).join(" ");
  const line2 = words.slice(2).join(" ");
  const id = `c${h}`;

  return (
    <svg viewBox="0 0 400 400" className={className} role="img" aria-label={`${title} cover`} preserveAspectRatio="xMidYMid slice">
      <defs>
        <linearGradient id={`${id}g`} x1="0" y1="0" x2="1" y2="1">
          <stop offset="0.35" stopColor={p.tabs[(h >> 3) % 5]} stopOpacity="0" />
          <stop offset="1" stopColor={p.tabs[(h >> 3) % 5]} stopOpacity="0.45" />
        </linearGradient>
        <filter id={`${id}s`} x="-20%" y="-20%" width="140%" height="140%">
          <feDropShadow dx="0" dy="10" stdDeviation="12" floodOpacity="0.18" />
        </filter>
      </defs>
      <rect width="400" height="400" fill={p.bg} />
      <rect width="400" height="400" fill={`url(#${id}g)`} />
      {/* soft shapes */}
      <circle cx={60 + (h % 80)} cy={70 + ((h >> 4) % 60)} r="70" fill={p.tabs[2]} opacity="0.25" />
      <circle cx={330 - ((h >> 6) % 60)} cy={330 - ((h >> 8) % 60)} r="90" fill={p.tabs[0]} opacity="0.18" />

      {sticker ? (
        <g filter={`url(#${id}s)`}>
          {[0, 1, 2, 3, 4, 5, 6, 7, 8].map((i) => {
            const x = 70 + (i % 3) * 95, y = 70 + Math.floor(i / 3) * 95;
            const c = p.tabs[(i + h) % 5];
            return i % 3 === 0 ? (
              <rect key={i} x={x} y={y} width="70" height="70" rx="18" fill={c} stroke="#fff" strokeWidth="6" transform={`rotate(${(i * 7) % 15 - 7} ${x + 35} ${y + 35})`} />
            ) : i % 3 === 1 ? (
              <circle key={i} cx={x + 35} cy={y + 35} r="34" fill={c} stroke="#fff" strokeWidth="6" />
            ) : (
              <rect key={i} x={x - 4} y={y + 22} width="80" height="26" rx="4" fill={c} opacity="0.9" stroke="#fff" strokeWidth="5" transform={`rotate(${-12 + (i % 4) * 6} ${x + 35} ${y + 35})`} />
            );
          })}
        </g>
      ) : (
        <g filter={`url(#${id}s)`} transform={landscape ? "translate(40 80)" : "translate(85 40)"}>
          {/* tablet */}
          <rect width={landscape ? 320 : 230} height={landscape ? 240 : 320} rx="22" fill="#1f1d1c" />
          <rect x="10" y="10" width={landscape ? 300 : 210} height={landscape ? 220 : 300} rx="12" fill={p.page} />
          {/* side tabs */}
          {p.tabs.concat(p.tabs.slice(0, 3)).map((c, i) => (
            <rect key={i} x={landscape ? 286 : 196} y={22 + i * (landscape ? 25 : 35)} width="20" height={landscape ? 20 : 28} rx="4" fill={c} />
          ))}
          {/* header band */}
          <rect x="22" y="24" width={landscape ? 256 : 166} height={landscape ? 70 : 92} rx="10" fill={p.tabs[h % 5]} opacity="0.9" />
          <text x="34" y={landscape ? 54 : 58} fontFamily="Fraunces, Georgia, serif" fontSize={landscape ? 22 : 20} fontWeight="600" fill={p.ink}>{line1}</text>
          {line2 && <text x="34" y={landscape ? 80 : 84} fontFamily="Fraunces, Georgia, serif" fontSize={landscape ? 16 : 15} fill={p.ink} opacity="0.85">{line2}</text>}
          {year && <text x="34" y={landscape ? 120 : 140} fontFamily="DM Sans, sans-serif" fontSize="30" fontWeight="700" fill={p.ink}>{year}</text>}
          {/* page lines / calendar grid */}
          {Array.from({ length: landscape ? 4 : 6 }).map((_, r) =>
            Array.from({ length: 7 }).map((__, c) => (
              <rect key={`${r}-${c}`} x={22 + c * (landscape ? 37 : 24)} y={(landscape ? 132 : 160) + r * (landscape ? 22 : 22)}
                width={landscape ? 31 : 19} height="15" rx="3" fill={p.ink} opacity={(r * 7 + c + h) % 9 === 0 ? 0.35 : 0.08} />
            )),
          )}
        </g>
      )}
    </svg>
  );
});
