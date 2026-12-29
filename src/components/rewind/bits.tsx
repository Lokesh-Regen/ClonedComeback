import { useEffect, useState, type ReactNode } from "react";
import { Crest } from "@/components/Crest";
import { Flag } from "@/components/Flag";
import { StadiumBackdrop } from "@/components/GameUI";
import { inkOn } from "@/components/rewind/scene";
import { auctionCardSurname } from "@/game/auction/cardLayout";
import { MATCHES } from "@/game/rewind/matches";
import { ATTACKS, DEFENCES, MOODS, SHAPES, SHAPE_NAMES, misfit } from "@/game/rewind/tactics";
import type { Suit } from "@/game/rewind/suit";
import type { RPlayer, RTeam, Shape, Tactics } from "@/game/rewind/types";

const DOUBLE =
  /(Mac Allister|Rui Costa|Kolo Muani|van der \S+|van Persie|dos Santos|Lo Celso|Ter Stegen)$/i;
const labels = new Map<RPlayer, string>();
for (const { squad } of MATCHES.flatMap((m) => m.teams)) {
  const plain = squad.map((p) => DOUBLE.exec(p.name)?.[1] ?? auctionCardSurname(p.name));
  // Argentina have three players called Martínez: those get an initial, or their first name.
  const short = squad.map((p, i) =>
    plain.filter((n) => n === plain[i]).length > 1 && p.name !== plain[i]
      ? `${p.name[0]}. ${plain[i]}`
      : plain[i]!,
  );
  squad.forEach((p, i) =>
    labels.set(
      p,
      short.filter((n) => n === short[i]).length > 1 ? p.name.split(" ")[0]! : short[i]!,
    ),
  );
}
export const surname = (p: RPlayer) => p.label ?? labels.get(p) ?? p.name;

/** The page around every Rewind 90 screen. */
export function Frame({
  children,
  size = "md",
}: {
  children: ReactNode;
  size?: "md" | "lg" | "xl" | "full";
}) {
  const width = {
    md: "max-w-md py-10",
    lg: "max-w-4xl py-6",
    xl: "max-w-6xl py-4",
    full: "max-w-[92rem] py-4",
  }[size];
  return (
    <main className="theme-night relative min-h-screen">
      <StadiumBackdrop lamps={size === "md"} />
      <div className={`relative z-10 mx-auto px-4 sm:px-5 ${width}`}>{children}</div>
    </main>
  );
}

/** Leagues have no crest here: a shield with their letters. */
function LeagueMark({
  mark,
  name,
  kit,
  size,
}: {
  mark: string;
  name: string;
  kit: readonly [string, string];
  size: number;
}) {
  return (
    <svg
      viewBox="0 0 24 24"
      width={size}
      height={size}
      role="img"
      aria-label={name}
      className="shrink-0"
    >
      <path
        d="M12 1 21.5 3.2V12.4C21.5 17.6 17.4 21 12 23.2 6.6 21 2.5 17.6 2.5 12.4V3.2Z"
        fill={kit[0]}
        stroke={kit[1]}
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <text
        x="12"
        y="15.4"
        textAnchor="middle"
        fill={kit[1]}
        fontSize="10.5"
        fontWeight="800"
        className="font-display"
      >
        {mark}
      </text>
    </svg>
  );
}

export function Badge({
  team,
  size = 48,
}: {
  team: Pick<RTeam, "name" | "crest" | "mark" | "kit">;
  size?: number;
}) {
  if (team.mark) return <LeagueMark mark={team.mark} name={team.name} kit={team.kit} size={size} />;
  return team.crest ? (
    <Crest src={`/assets/clubs/${team.crest}.svg`} alt="" size={size} glow />
  ) : (
    <Flag nation={team.name} size={size} />
  );
}

/** Seconds left on the server's clock. */
export function useCountdown(until: number | null, serverNow: () => number) {
  const read = () => (until === null ? null : Math.max(0, Math.ceil((until - serverNow()) / 1000)));
  const [left, setLeft] = useState(read);
  useEffect(() => {
    setLeft(read());
    const timer = setInterval(() => setLeft(read()), 250);
    return () => clearInterval(timer);
  }, [until]);
  return left;
}

export const clockText = (s: number) => `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`;

function Segments<T extends string | number>({
  title,
  value,
  options,
  onPick,
  disabled,
  suit,
}: {
  title: string;
  value: T;
  options: { value: T; label: string }[];
  onPick: (v: T) => void;
  disabled?: boolean;
  /** How well each choice suits these players. */
  suit?: Partial<Record<T, number>>;
}) {
  return (
    <div role="group" aria-label={title}>
      <p className="mb-1.5 text-[13px] font-semibold text-muted-foreground">{title}</p>
      <div
        className={`grid gap-1 rounded-lg border border-border bg-background/50 p-1 ${options.length === 4 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3"}`}
      >
        {options.map((o) => (
          <button
            key={o.value}
            type="button"
            aria-pressed={o.value === value}
            disabled={disabled}
            onClick={() => onPick(o.value)}
            className={`min-h-11 rounded-md px-1 text-[13px] font-bold leading-tight transition-[background-color,color,scale] duration-150 active:scale-[0.97] disabled:opacity-60 ${
              o.value === value
                ? "bg-gold text-primary-foreground"
                : "text-foreground/85 hover:bg-secondary"
            }`}
          >
            {o.label}
            {suit?.[o.value] !== undefined && (
              <span
                className={`mt-0.5 block font-display text-lg font-extrabold leading-none tabular-nums ${
                  o.value === value
                    ? ""
                    : suit[o.value]! >= 84
                      ? "text-[#7be39f]"
                      : suit[o.value]! < 74
                        ? "text-[#ff9a8f]"
                        : "text-foreground"
                }`}
              >
                {suit[o.value]}
              </span>
            )}
          </button>
        ))}
      </div>
    </div>
  );
}

const pairs = <K extends string>(o: Record<K, { label: string }>) =>
  (Object.keys(o) as K[]).map((value) => ({ value, label: o[value].label }));

/** Formation, with the ball, without the ball, and how brave. */
export function TacticsBoard({
  value,
  onChange,
  disabled,
  hints = true,
  suit,
}: {
  value: Tactics;
  onChange: (t: Tactics) => void;
  disabled?: boolean;
  hints?: boolean;
  suit?: Suit;
}) {
  const hint = (text: string) =>
    hints ? <p className="mt-1.5 text-[13px] leading-snug text-muted-foreground">{text}</p> : null;
  return (
    <div className="space-y-4">
      <div role="group" aria-label="Formation">
        <p className="mb-1.5 text-[13px] font-semibold text-muted-foreground">Formation</p>
        <div className="grid grid-cols-5 gap-1 rounded-lg border border-border bg-background/50 p-1">
          {SHAPE_NAMES.map((shape) => (
            <button
              key={shape}
              type="button"
              aria-pressed={shape === value.shape}
              disabled={disabled}
              onClick={() => onChange({ ...value, shape })}
              className={`min-h-11 rounded-md font-display text-lg font-bold tabular-nums transition-[background-color,color,scale] duration-150 active:scale-[0.97] disabled:opacity-60 ${
                shape === value.shape
                  ? "bg-gold text-primary-foreground"
                  : "text-foreground/85 hover:bg-secondary"
              }`}
            >
              {shape}
            </button>
          ))}
        </div>
      </div>
      <div>
        <Segments
          title="With the ball"
          value={value.attack}
          suit={suit}
          options={pairs(ATTACKS)}
          disabled={disabled}
          onPick={(attack) => onChange({ ...value, attack })}
        />
        {hint(ATTACKS[value.attack].hint)}
      </div>
      <div>
        <Segments
          title="Without the ball"
          value={value.defence}
          suit={suit}
          options={pairs(DEFENCES)}
          disabled={disabled}
          onPick={(defence) => onChange({ ...value, defence })}
        />
        {hint(DEFENCES[value.defence].hint)}
      </div>
      <div>
        <Segments
          title="Mood"
          value={value.mood}
          options={([0, 1, 2] as const).map((v) => ({ value: v, label: MOODS[v].label }))}
          disabled={disabled}
          onPick={(mood) => onChange({ ...value, mood })}
        />
        {hint(MOODS[value.mood].hint)}
      </div>
    </div>
  );
}

/** The team sheet: tap one player, then another, to swap them. */
export function Sheet({
  team,
  shape,
  xi,
  selected,
  onTap,
}: {
  team: RTeam;
  shape: Shape;
  xi: number[];
  selected: number | null;
  onTap?: (id: number) => void;
}) {
  return (
    <div
      className="relative mx-auto aspect-[4/5] w-full max-w-md overflow-hidden rounded-xl border border-border"
      style={{ background: "repeating-linear-gradient(#26844a 0 9.09%, #227a43 9.09% 18.18%)" }}
    >
      <svg
        viewBox="0 0 80 100"
        preserveAspectRatio="none"
        className="absolute inset-0 h-full w-full"
        aria-hidden="true"
      >
        <g fill="none" stroke="#fbfaf4" strokeOpacity="0.45" strokeWidth="0.4">
          <path d="M2 2H78V98H2ZM20 98V84H60V98M31 98V93H49V98M20 2V12H60V2" />
          <path d="M2 42H78" />
          <circle cx="40" cy="42" r="9" />
        </g>
      </svg>
      {SHAPES[shape].map((slot, i) => {
        const p = team.squad[xi[i]!];
        if (!p) return null;
        const odd = misfit(slot.role, p) > 3;
        const on = selected === p.id;
        return (
          <button
            key={i}
            type="button"
            disabled={!onTap}
            onClick={() => onTap?.(p.id)}
            aria-label={`${p.name}, ${slot.role}, rated ${p.rating}${odd ? ", out of position" : ""}`}
            aria-pressed={on}
            className="absolute flex w-[19%] -translate-x-1/2 translate-y-1/2 flex-col items-center transition-[left,bottom] duration-300 ease-[var(--ease-out)] motion-reduce:transition-none"
            style={{ left: `${10 + slot.y * 0.8}%`, bottom: `${6 + slot.x * 1.02}%` }}
          >
            <span
              className={`flex h-9 w-9 items-center justify-center rounded-full border-2 font-display text-lg font-extrabold tabular-nums transition-[scale,box-shadow] duration-150 sm:h-10 sm:w-10 ${on ? "scale-110 shadow-[0_0_0_4px_var(--gold)]" : ""}`}
              style={{
                background: slot.role === "GK" ? "#10161b" : team.kit[0],
                color: slot.role === "GK" ? "#fbfaf4" : inkOn(team.kit[0]),
                borderColor: slot.role === "GK" ? team.kit[0] : team.kit[1],
              }}
            >
              {p.no}
            </span>
            <span className="mt-0.5 w-max max-w-[5.25rem] truncate rounded bg-[#0a1610]/85 px-1 text-[12px] font-semibold leading-[1.35] text-[#fbfaf4]">
              {surname(p)}
            </span>
            <span
              className={`mt-px rounded px-1 text-[12px] font-bold leading-tight tabular-nums ${odd ? "bg-[#ffd23f] text-[#14251c]" : "text-[#fbfaf4]"}`}
            >
              {odd ? `${slot.role}? ` : ""}
              {p.rating}
            </span>
          </button>
        );
      })}
    </div>
  );
}

const TRAITS: Record<string, string> = {
  p: "Pace",
  c: "Creator",
  f: "Finisher",
  h: "Aerial",
  d: "Ball-winner",
  b: "Dribbler",
  k: "Set pieces",
  e: "Engine",
};
export const traitText = (p: RPlayer) =>
  [...p.traits]
    .slice(0, 2)
    .map((t) => TRAITS[t])
    .join(", ");

export const ratingTone = (r: number) =>
  r >= 90 ? "text-gold" : r >= 76 ? "text-foreground" : "text-destructive";
