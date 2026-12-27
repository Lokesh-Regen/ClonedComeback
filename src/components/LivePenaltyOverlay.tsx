import { useCallback, useEffect, useState } from "react";
import type { Squad } from "@/game/engine";
import type { Player } from "@/game/data";
import type { Dir } from "@/game/shootout";
import { InteractiveGoal } from "@/components/InteractiveGoal";
import {
  livePenaltyChooseServer,
  livePenaltyEnsureServer,
  livePenaltyStateServer,
} from "@/lib/livePenalty.functions";

type LiveView = {
  attack: "host" | "guest";
  defend: "host" | "guest";
  takerId: string | null;
  myChoice: Dir | null;
  oppLocked: boolean;
  resolved: "goal" | "save" | null;
  shot: Dir | null;
  save: Dir | null;
  oppOnline: boolean;
};

export function LivePenaltyOverlay({
  roomId,
  generation,
  device,
  me,
  eventIndex,
  minute,
  attackSide,
  suggestedTaker,
  mySquad,
  oppName,
  players,
  onResolved,
}: {
  roomId: string;
  generation: number;
  device: string;
  me: "host" | "guest";
  eventIndex: number;
  minute: number;
  attackSide: "host" | "guest";
  suggestedTaker?: string;
  mySquad: Squad;
  oppName: string;
  players: Player[];
  onResolved: (outcome: "goal" | "save", takerId: string | null) => void;
}) {
  const [view, setView] = useState<LiveView | null>(null);
  const [taker, setTaker] = useState<string | null>(suggestedTaker ?? null);
  const [busy, setBusy] = useState(false);

  const refresh = useCallback(async () => {
    try {
      await livePenaltyEnsureServer({
        data: {
          room: roomId,
          device,
          generation,
          eventIndex,
          minute,
          attackSide,
          suggestedTaker,
        },
      });
      const res = await livePenaltyStateServer({ data: { room: roomId, device, generation, eventIndex } });
      if (res.status === "ok") {
        setView(res);
        if (res.takerId) setTaker(res.takerId);
        if (res.resolved) onResolved(res.resolved, res.takerId);
      }
    } catch {
      /* retry on poll */
    }
  }, [roomId, device, generation, eventIndex, minute, attackSide, suggestedTaker, onResolved]);

  useEffect(() => {
    void refresh();
    const t = setInterval(() => void refresh(), 1000);
    return () => clearInterval(t);
  }, [refresh]);

  const role =
    view && me === view.attack ? ("shot" as const) : view && me === view.defend ? ("save" as const) : null;

  const pick = async (dir: Dir) => {
    if (!view || busy) return;
    if (me === view.attack && !taker) return;
    setBusy(true);
    try {
      const res = await livePenaltyChooseServer({
        data: {
          room: roomId,
          device,
          generation,
          eventIndex,
          dir,
          takerId: me === view.attack ? (taker ?? undefined) : undefined,
        },
      });
      if (res.status === "ok") {
        setView(res);
        if (res.resolved) onResolved(res.resolved, res.takerId);
      }
    } finally {
      setBusy(false);
    }
  };

  const attacking = attackSide === me;

  return (
    <div className="animate-fade-fast fixed inset-0 z-50 flex items-end justify-center bg-background/90 p-4 backdrop-blur-sm sm:items-center">
      <div className="glass-card w-full max-w-sm rounded-xl p-5">
        <p className="text-center text-[10px] uppercase tracking-[0.35em] text-gold">
          {minute}' · Penalty
        </p>
        <p className="mt-2 text-center text-sm text-foreground/85">
          {attacking ? "You've won a penalty" : "Your team conceded a penalty"}
        </p>
        {me === attackSide && !view?.myChoice && (
          <div className="mt-3 max-h-32 space-y-1 overflow-y-auto">
            {players.map((p) => (
              <button
                key={p.id}
                type="button"
                onClick={() => setTaker(p.id)}
                className={`w-full rounded-md border px-2 py-1.5 text-left text-sm ${
                  taker === p.id ? "border-gold bg-gold/15" : "border-border/60"
                }`}
              >
                {p.name}
              </button>
            ))}
          </div>
        )}
        {role && (
          <div className="mt-4">
            <InteractiveGoal
              role={role}
              selected={view?.myChoice ?? null}
              locked={Boolean(view?.myChoice)}
              reveal={
                view?.resolved && view.shot && view.save
                  ? { shot: view.shot, save: view.save }
                  : null
              }
              onPick={(d) => void pick(d)}
              disabled={busy || !view?.oppOnline || (me === attackSide && !taker)}
            />
          </div>
        )}
        {view?.myChoice && !view.resolved && (
          <p className="mt-3 text-center text-[11px] uppercase tracking-[0.25em] text-muted-foreground">
            {view.oppLocked ? "Revealing…" : `Waiting for ${oppName}…`}
            {!view.oppOnline && " · paused"}
          </p>
        )}
        {view?.resolved && (
          <p
            className={`mt-4 text-center font-display text-xl font-bold ${view.resolved === "goal" ? "text-emerald-400" : "text-red-400"}`}
          >
            {view.resolved === "goal" ? "GOAL!" : "SAVED!"}
          </p>
        )}
      </div>
    </div>
  );
}
