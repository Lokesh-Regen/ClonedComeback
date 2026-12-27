import type { Kick, ShootSide } from "@/game/shootout";

function Ball({ goal }: { goal: boolean }) {
  return (
    <span
      title={goal ? "Scored" : "Missed"}
      className={`inline-block h-3.5 w-3.5 shrink-0 rounded-full ring-1 ring-white/20 ${goal ? "bg-emerald-500" : "bg-red-500"}`}
    />
  );
}

export function PenaltyKickTrack({
  kicks,
  mySide,
  myName,
  oppName,
  compact = false,
}: {
  kicks: Kick[];
  mySide: ShootSide;
  myName: string;
  oppName: string;
  compact?: boolean;
}) {
  const oppSide: ShootSide = mySide === "host" ? "guest" : "host";
  const mine = kicks.filter((k) => k.side === mySide);
  const theirs = kicks.filter((k) => k.side === oppSide);

  const row = (label: string, list: Kick[]) => (
    <div className={compact ? "space-y-1" : "space-y-1.5"}>
      <div className="flex items-center justify-between gap-2">
        <span className="truncate text-[10px] uppercase tracking-[0.2em] text-muted-foreground">{label}</span>
        <span className="shrink-0 font-display text-sm tabular-nums text-gold">
          {list.filter((k) => k.goal).length}
        </span>
      </div>
      <div className="flex min-h-[14px] flex-wrap gap-1">
        {list.length === 0 ? (
          <span className="text-[10px] text-muted-foreground/50">—</span>
        ) : (
          list.map((k) => <Ball key={k.index} goal={k.goal} />)
        )}
      </div>
    </div>
  );

  return (
    <div className={`grid grid-cols-2 gap-3 ${compact ? "" : "rounded-lg border border-border/50 bg-background/30 p-3"}`}>
      {row(myName, mine)}
      {row(oppName, theirs)}
    </div>
  );
}