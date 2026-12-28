import { useEffect, useState } from "react";
import type { AuctionHalftimeMood } from "@/game/auction/simConstants";

const MOODS: { id: AuctionHalftimeMood; label: string; hint: string }[] = [
  { id: "attack", label: "Attack", hint: "More chances both ends" },
  { id: "balanced", label: "Balanced", hint: "No change" },
  { id: "defend", label: "Defend", hint: "Fewer chances both ends" },
];

export function AuctionHalftimePicker({
  secondsLeft,
  mine,
  opp,
  locked,
  canPick,
  onPick,
}: {
  secondsLeft: number;
  mine: AuctionHalftimeMood | null;
  opp: AuctionHalftimeMood | null;
  locked: boolean;
  canPick: boolean;
  onPick: (m: AuctionHalftimeMood) => void | Promise<void>;
}) {
  const [busy, setBusy] = useState<AuctionHalftimeMood | null>(null);
  const [err, setErr] = useState<string | null>(null);

  useEffect(() => {
    if (mine) setBusy(null);
  }, [mine]);

  useEffect(() => {
    if (busy === null) return;
    const t = setTimeout(() => setBusy(null), 4000);
    return () => clearTimeout(t);
  }, [busy]);

  const pick = (m: AuctionHalftimeMood) => {
    if (mine || locked || !canPick) return;
    setErr(null);
    setBusy(m);
    void Promise.resolve(onPick(m)).catch(() => {
      setErr("Could not save your choice. Try again.");
      setBusy(null);
    });
  };

  return (
    <div className="glass-card mx-auto mt-4 max-w-md rounded-lg border border-gold/30 p-4 text-center">
      <p className="text-xs uppercase tracking-[0.08em] text-gold">Half-time</p>
      <p className="mt-1 font-display text-2xl font-bold tabular-nums text-foreground">
        {locked ? "Back under way" : `${Math.max(0, secondsLeft)}s`}
      </p>
      <p className="mt-2 text-[13px] text-muted-foreground">
        {locked
          ? opp !== null
            ? `Opponent chose ${opp}.`
            : "Choices locked."
          : canPick
            ? "Pick your approach for the second half."
            : "Waiting for the players in this match…"}
      </p>
      {err && <p className="mt-2 text-[12px] text-destructive">{err}</p>}
      {canPick && !locked && (
        <div className="mt-4 grid grid-cols-3 gap-2">
          {MOODS.map((m) => (
            <button
              key={m.id}
              type="button"
              disabled={Boolean(mine) || busy !== null}
              onClick={() => pick(m.id)}
              className={`rounded-md border px-2 py-3 text-left transition ${
                mine === m.id
                  ? "border-gold bg-gold/15 text-foreground"
                  : "border-border/70 bg-panel/80 text-foreground hover:border-gold/50"
              }`}
            >
              <span className="block text-sm font-semibold">{m.label}</span>
              <span className="mt-0.5 block text-[11px] text-muted-foreground">{m.hint}</span>
            </button>
          ))}
        </div>
      )}
      {mine && !locked && (
        <p className="mt-3 text-sm text-muted-foreground">
          You chose <span className="font-semibold text-foreground">{mine}</span>. Waiting for your
          opponent…
        </p>
      )}
    </div>
  );
}