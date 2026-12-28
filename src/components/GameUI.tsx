import { Football } from "@/components/Football";
import type { Contribution } from "@/game/engine";

/** Seat rows, back of the stand first: [height of the curve, seat size]. */
const ROWS = Array.from({ length: 12 }, (_, i) => [560 + i * 24 + i * i * 1.1, 4 + i * 0.55] as const);

/**
 * The page behind every screen but home: the ground at night, seen from the opposite stand.
 * It holds no grass or markings, so the team sheet is the only pitch on screen.
 */
export function StadiumBackdrop({ lamps = true }: { lamps?: boolean }) {
  return (
    <div aria-hidden="true" className="stadium-night fixed inset-0 overflow-hidden">
      <svg viewBox="0 0 1200 900" preserveAspectRatio="xMidYMin slice" className="h-full w-full">
        <defs>
          <linearGradient id="beam" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#fff6dc" stopOpacity="0.17" />
            <stop offset="1" stopColor="#fff6dc" stopOpacity="0" />
          </linearGradient>
          <filter id="haze" x="-30%" y="-10%" width="160%" height="120%">
            <feGaussianBlur stdDeviation="22" />
          </filter>
        </defs>
        {/* Rows of seats: dashes along each curve, nearer rows larger. */}
        <g fill="none" stroke="var(--seat)" strokeLinecap="round">
          {ROWS.map(([y, seat]) => (
            <path
              key={y}
              d={`M-200 ${y + 90}Q600 ${y - 40} 1400 ${y + 90}`}
              strokeWidth={seat}
              strokeDasharray={`${seat * 0.7} ${seat * 2.1}`}
            />
          ))}
        </g>
        {lamps && [1, -1].map((side) => (
          <g key={side} transform={side === 1 ? undefined : "matrix(-1 0 0 1 1200 0)"}>
            <path d="M95 96 245 72 470 820H-40Z" fill="url(#beam)" filter="url(#haze)" />
            <path d="M170 124V590" stroke="var(--pylon)" strokeWidth="9" />
            <path d="M84 60 252 34V104L84 130Z" fill="var(--pylon)" />
            {[0, 1, 2].map((row) =>
              [0, 1, 2, 3, 4].map((col) => (
                <circle
                  key={`${row}-${col}`}
                  cx={104 + col * 32}
                  cy={74 + row * 20 - col * 5}
                  r="7"
                  fill="#fff6dc"
                  fillOpacity="0.85"
                />
              )),
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}

export function Shell({
  children,
  ucl = false,
  wide = false,
}: {
  children: React.ReactNode;
  ucl?: boolean;
  /** Match screens: room for the live pitch. */
  wide?: boolean;
}) {
  return (
    <main className={`relative min-h-screen ${ucl ? "theme-ucl" : "theme-night"}`}>
      <StadiumBackdrop />
      <div className={`relative z-10 mx-auto ${wide ? "max-w-3xl py-6" : "max-w-md py-10"} px-5`}>{children}</div>
    </main>
  );
}

export function Rating({ value }: { value: number }) {
  return (
    <span
      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-md font-display text-xl font-extrabold tabular-nums text-primary-foreground ${
        value >= 90 ? "bg-gold" : "bg-foreground"
      }`}
    >
      {value}
    </span>
  );
}

export function Stat({ label, value }: { label: string; value: number }) {
  return (
    <div className="glass-card rounded-lg px-4 py-3 text-center">
      <p className="text-xs uppercase tracking-[0.04em] text-muted-foreground">{label}</p>
      <p className="text-gradient-gold font-display text-5xl font-bold">{value}</p>
    </div>
  );
}

export function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-8">
      <h2 className="mb-3 text-xs uppercase tracking-[0.04em] text-gold-soft">{title}</h2>
      {children}
    </section>
  );
}

export function ScorerList({
  title,
  lines,
}: {
  title: string;
  lines: { name: string; minutes: number[] }[];
}) {
  return (
    <div>
      <p className="mb-2 text-xs uppercase tracking-[0.04em] text-muted-foreground">{title}</p>
      {lines.length === 0 ? (
        <p className="text-[12px] text-foreground/50">No goals</p>
      ) : (
        <div className="space-y-1.5">
          {lines.map((l) => (
            <div key={l.name} className="flex gap-2 text-[13px] text-foreground/85">
              <Football size={16} className="mt-0.5" />
              <span className="min-w-0 flex-1 truncate">{l.name}</span>
              <span className="font-display text-gold">
                {l.minutes.map((m) => `${m}'`).join(" ")}
              </span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}

export function badgeFor(c: Contribution | undefined, isMotm: boolean) {
  if (!c) return isMotm ? "⭐" : "";
  let out = "⚽".repeat(Math.min(c.goals, 4));
  out += "👟".repeat(Math.min(c.assists, 3));
  if (c.red && c.yellow > 0) out += "🟨🟥";
  else if (c.red) out += "🟥";
  else if (c.yellow > 0) out += "🟨";
  if (c.saves >= 3) out += "🧤";
  if (isMotm) out += "⭐";
  return out;
}