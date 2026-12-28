import { useEffect, useState } from "react";
import type { AuctionHalftimeMood } from "@/game/auction/simConstants";

type MoodButton = {
  id: AuctionHalftimeMood;
  label: string;
  hint: string;
  /** Layout slot on the pitch: our end, centre, or their end. */
  slot: "defend" | "balanced" | "attack";
};

const MOODS: MoodButton[] = [
  { id: "defend", label: "Defend", hint: "Fewer chances", slot: "defend" },
  { id: "balanced", label: "Balanced", hint: "No change", slot: "balanced" },
  { id: "attack", label: "Attack", hint: "More chances", slot: "attack" },
];

/** Half-time tactics overlay on the live pitch (you play left → right). */
export function AuctionHalftimePicker({
  secondsLeft,
  locked,
  canPick,
  onPick,
  visible,
}: {
  secondsLeft: number;
  /** Set when you have picked — overlay stays hidden. */
  mine: AuctionHalftimeMood | null;
  opp: AuctionHalftimeMood | null;
  locked: boolean;
  canPick: boolean;
  onPick: (m: AuctionHalftimeMood) => void | Promise<void>;
  visible: boolean;
}) {
  const [busy, setBusy] = useState<AuctionHalftimeMood | null>(null);

  useEffect(() => {
    if (busy === null) return;
    const t = setTimeout(() => setBusy(null), 2500);
    return () => clearTimeout(t);
  }, [busy]);

  if (!visible || !canPick || locked) return null;

  const pick = (m: AuctionHalftimeMood) => {
    if (busy !== null) return;
    setBusy(m);
    void Promise.resolve(onPick(m)).finally(() => setBusy(null));
  };

  const bySlot = (slot: MoodButton["slot"]) => MOODS.find((m) => m.slot === slot)!;

  const btn = (m: MoodButton) => (
    <button
      key={m.id}
      type="button"
      disabled={busy !== null}
      onClick={() => pick(m.id)}
      className="flex min-h-[5.5rem] flex-1 flex-col items-center justify-center rounded-lg border border-white/25 bg-black/40 px-2 py-3 text-center text-white shadow-lg transition hover:border-gold/70 hover:bg-black/55 disabled:opacity-60"
    >
      <span className="font-display text-base font-bold tracking-wide sm:text-lg">{m.label}</span>
      <span className="mt-1 text-[10px] uppercase tracking-wider text-white/70 sm:text-[11px]">
        {m.hint}
      </span>
    </button>
  );

  return (
    <div
      className="absolute inset-0 z-20 flex flex-col items-stretch justify-center bg-gradient-to-b from-black/45 via-black/35 to-black/50 px-[5%] py-[8%]"
      role="dialog"
      aria-label="Half-time tactics"
    >
      <p className="pointer-events-none text-center font-display text-sm font-semibold uppercase tracking-[0.2em] text-gold sm:text-base">
        Half-time · {Math.max(0, secondsLeft)}s
      </p>
      <p className="pointer-events-none mt-1 text-center text-[11px] text-white/80 sm:text-xs">
        Pick your approach for the second half
      </p>
      <div className="mt-4 flex w-full items-stretch gap-2 sm:mt-5 sm:gap-3">
        <div className="flex flex-[1.1] flex-col items-center gap-1">
          <span className="text-[9px] font-semibold uppercase tracking-wider text-white/55 sm:text-[10px]">
            ← Your goal
          </span>
          {btn(bySlot("defend"))}
        </div>
        <div className="flex flex-1 flex-col items-center gap-1">
          <span className="text-[9px] font-semibold uppercase tracking-wider text-white/45 sm:text-[10px]">
            Hold shape
          </span>
          {btn(bySlot("balanced"))}
        </div>
        <div className="flex flex-[1.1] flex-col items-center gap-1">
          <span className="text-[9px] font-semibold uppercase tracking-wider text-white/55 sm:text-[10px]">
            Their goal →
          </span>
          {btn(bySlot("attack"))}
        </div>
      </div>
    </div>
  );
}