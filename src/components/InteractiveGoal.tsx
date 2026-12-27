import type { Dir } from "@/game/shootout";

const zones: { dir: Dir; label: string }[] = [
  { dir: "L", label: "Left" },
  { dir: "C", label: "Centre" },
  { dir: "R", label: "Right" },
];

/** Ball end position inside the goal, in viewBox units, from the kick spot. */
function ballDelta(dir: Dir) {
  if (dir === "L") return { x: -92, y: -118 };
  if (dir === "R") return { x: 92, y: -118 };
  return { x: 0, y: -128 };
}

export function InteractiveGoal({
  role,
  selected,
  locked,
  reveal,
  onPick,
  disabled,
}: {
  role: "shot" | "save";
  selected: Dir | null;
  locked: boolean;
  reveal?: { shot: Dir; save: Dir } | null;
  onPick?: (d: Dir) => void;
  disabled?: boolean;
}) {
  const show = reveal ?? null;
  const scored = show ? show.shot !== show.save : null;
  const ball = show ? ballDelta(show.shot) : { x: 0, y: 0 };
  const dive = show?.save ?? null;

  return (
    <div className="relative mx-auto w-full max-w-md select-none">
      <style>{`
        @keyframes pen-bob { 0%,100% { transform: translateY(0); } 50% { transform: translateY(-3px); } }
        @keyframes pen-ready { 0%,100% { transform: translateY(0); } 50% { transform: translateY(2px); } }
        @keyframes pen-kick {
          0% { transform: rotate(18deg); }
          45% { transform: rotate(-62deg); }
          100% { transform: rotate(-48deg); }
        }
        @keyframes pen-plant { 0% { transform: rotate(0deg); } 40% { transform: rotate(8deg); } 100% { transform: rotate(4deg); } }
        @keyframes pen-dive-L { to { transform: translate(-78px, 10px) rotate(-32deg); } }
        @keyframes pen-dive-R { to { transform: translate(78px, 10px) rotate(32deg); } }
        @keyframes pen-dive-C { to { transform: translate(0, -6px) scale(1.04); } }
      `}</style>
      <p className="mb-2 text-center text-[11px] uppercase tracking-[0.28em] text-muted-foreground">
        {role === "shot" ? "You shoot" : "You save"}
      </p>

      <svg viewBox="0 0 320 230" className="w-full overflow-visible" role="img" aria-label="Penalty">
        <defs>
          <linearGradient id="pen-grass" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#1f6b3a" />
            <stop offset="100%" stopColor="#134028" />
          </linearGradient>
          <linearGradient id="pen-net" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#dbe7f5" stopOpacity="0.35" />
            <stop offset="100%" stopColor="#8aa0b8" stopOpacity="0.2" />
          </linearGradient>
        </defs>

        <rect x="0" y="118" width="320" height="112" fill="url(#pen-grass)" rx="8" />
        <path d="M118 230 L148 150 L172 150 L202 230" fill="none" stroke="#f4f1e4" strokeOpacity="0.35" strokeWidth="2" />

        {/* Goal */}
        <rect x="48" y="18" width="224" height="108" fill="url(#pen-net)" stroke="#f7f3e8" strokeWidth="4" />
        <line x1="48" y1="18" x2="272" y2="18" stroke="#f4e4a8" strokeWidth="6" />
        {[88, 128, 168, 208, 248].map((x) => (
          <line key={x} x1={x} y1="18" x2={x} y2="126" stroke="#fff" strokeOpacity="0.18" />
        ))}
        {[46, 74, 102].map((y) => (
          <line key={y} x1="48" y1={y} x2="272" y2={y} stroke="#fff" strokeOpacity="0.14" />
        ))}

        {/* Keeper — original silhouette, dives on reveal */}
        <g
          style={{
            transformOrigin: "160px 108px",
            animation: dive
              ? `pen-dive-${dive} 0.55s cubic-bezier(.2,.7,.2,1) forwards`
              : "pen-ready 1.6s ease-in-out infinite",
          }}
        >
          <ellipse cx="160" cy="118" rx="28" ry="6" fill="#000" opacity="0.25" />
          <path
            d="M160 52
               c-10 0-16 8-16 16
               c-22 6-34 18-36 28
               c8 6 16 4 20-2
               l8 16
               c-16 8-22 22-18 34
               h16 l6-20 h20 l6 20 h16
               c4-12-2-26-18-34
               l8-16
               c4 6 12 8 20 2
               c-2-10-14-22-36-28
               c0-8-6-16-16-16z"
            fill="#0e1a2b"
          />
          <path d="M128 96 h-10 l-6 8 h12z M192 96 h10 l6 8 h-12z" fill="#f4e4a8" />
        </g>

        {/* Ball */}
        <g
          style={{
            transformOrigin: "168px 176px",
            transform: show ? `translate(${ball.x}px, ${ball.y}px)` : undefined,
            transition: show ? "transform 0.55s cubic-bezier(.25,.8,.2,1)" : undefined,
          }}
        >
          <circle cx="168" cy="176" r="8" fill={scored === null ? "#f8fafc" : scored ? "#22c55e" : "#ef4444"} stroke="#111" strokeWidth="1" />
          <path d="M168 169 v14 M161 176 h14" stroke="#111" strokeOpacity="0.35" strokeWidth="1" />
        </g>

        {/* Taker — original silhouette, kicking leg swings on reveal */}
        <g style={{ animation: show ? undefined : "pen-bob 1.4s ease-in-out infinite", transformOrigin: "150px 200px" }}>
          <ellipse cx="150" cy="214" rx="26" ry="5" fill="#000" opacity="0.28" />
          <g style={{ transformOrigin: "146px 188px", animation: show ? "pen-plant 0.45s ease-out forwards" : undefined }}>
            <path d="M138 188 L128 214 L142 214 L150 190 Z" fill="#111827" />
          </g>
          <path d="M142 150 h22 c8 10 8 22 2 34 h-18 c-6-10-8-22-6-34z" fill="#111827" />
          <circle cx="154" cy="140" r="11" fill="#111827" />
          <path d="M150 158 L132 176" stroke="#111827" strokeWidth="7" strokeLinecap="round" />
          <g style={{ transformOrigin: "156px 162px", animation: show ? "pen-kick 0.5s ease-out forwards" : undefined }}>
            <path d="M156 162 L188 150 L196 162 L168 176 Z" fill="#111827" />
          </g>
        </g>
      </svg>

      <div className="mt-2 grid grid-cols-3 gap-2">
        {zones.map((z) => {
          const active = selected === z.dir;
          const hit = show && (role === "shot" ? show.shot === z.dir : show.save === z.dir);
          return (
            <button
              key={z.dir}
              type="button"
              disabled={disabled || locked || !onPick}
              onClick={() => onPick?.(z.dir)}
              className={`min-h-14 rounded-lg border text-sm font-bold uppercase tracking-wide active:scale-[0.98] ${
                hit
                  ? scored
                    ? "border-emerald-400 bg-emerald-500/20 text-emerald-300"
                    : "border-red-400 bg-red-500/20 text-red-300"
                  : active
                    ? "border-gold bg-gold/20 text-gold"
                    : "border-border/80 bg-background/70 text-foreground"
              }`}
            >
              {locked && active ? "Locked" : z.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}