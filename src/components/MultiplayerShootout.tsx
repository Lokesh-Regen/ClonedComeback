import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import type { Squad } from "@/game/engine";
import { PLAYER_BY_ID } from "@/game/versus";
import { UCL_PLAYER_BY_ID } from "@/game/ucl/adapter";
import {
  defaultPenaltyOrder,
  other,
  tally,
  winnerOf,
  type Dir,
  type Kick,
  type ShootoutView,
} from "@/game/shootout";
import { PenaltyKickTrack } from "@/components/PenaltyKickTrack";
import {
  shootoutChooseServer,
  shootoutStateServer,
  shootoutTakersServer,
} from "@/lib/shootout.functions";
import { InteractiveGoal } from "@/components/InteractiveGoal";
import { Shell } from "@/components/GameUI";
import { Button } from "@/components/ui/button";
import { Rating } from "@/components/GameUI";
import { useAiShootoutHost } from "@/hooks/useAiShootoutHost";
import type { Room } from "@/lib/multiplayer";

type Props = {
  room: Room;
  roomId: string;
  generation: number;
  device: string;
  me: "host" | "guest";
  myName: string;
  oppName: string;
  mySquad: Squad;
  oppSquad: Squad;
  ucl?: boolean;
  onComplete: (winner: "host" | "guest", kicks: Kick[]) => void;
};

function player(id: string) {
  return PLAYER_BY_ID[id] ?? UCL_PLAYER_BY_ID[id];
}

export function MultiplayerShootout({
  room,
  roomId,
  generation,
  device,
  me,
  myName,
  oppName,
  mySquad,
  oppSquad,
  ucl = false,
  onComplete,
}: Props) {
  useAiShootoutHost({ room, hostDevice: device, guestSquad: oppSquad });
  const [view, setView] = useState<ShootoutView | null>(null);
  const [oppOnline, setOppOnline] = useState(true);
  const [order, setOrder] = useState<string[]>(() => defaultPenaltyOrder(mySquad));
  const [drag, setDrag] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [reveal, setReveal] = useState<Kick | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const completed = useRef(false);
  /** Only announce a kick once — never re-show the previous GOAL/SAVE on the next lock. */
  const seenKicks = useRef(0);
  const primed = useRef(false);
  const revealTimer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const announceKick = useCallback((kick: Kick) => {
    if (kick.index < seenKicks.current) return;
    seenKicks.current = kick.index + 1;
    setReveal(kick);
    if (revealTimer.current) clearTimeout(revealTimer.current);
    revealTimer.current = setTimeout(() => {
      setReveal((cur) => (cur?.index === kick.index ? null : cur));
      revealTimer.current = null;
    }, 2600);
  }, []);

  const applyView = useCallback(
    (next: ShootoutView, online: boolean) => {
      setOppOnline(online);
      if (!primed.current) {
        primed.current = true;
        seenKicks.current = next.kicks.length;
        setView(next);
        return;
      }
      setView(next);
      const last = next.kicks[next.kicks.length - 1];
      if (last && last.index >= seenKicks.current) announceKick(last);
      if (next.winner && winnerOf(next.kicks) !== next.winner) {
        setErr("Scoreline out of sync. Waiting for the server.");
      }
    },
    [announceKick],
  );

  const poll = useCallback(async () => {
    try {
      const res = await shootoutStateServer({ data: { room: roomId, device, generation } });
      if (res.status === "ok") applyView(res.view, res.oppOnline);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Shootout unavailable.");
    }
  }, [roomId, device, generation, applyView]);

  useEffect(() => {
    void poll();
    const t = setInterval(() => void poll(), 1200);
    return () => {
      clearInterval(t);
      if (revealTimer.current) clearTimeout(revealTimer.current);
    };
  }, [poll]);

  const confirmOrder = async () => {
    setBusy(true);
    setErr(null);
    try {
      const res = await shootoutTakersServer({ data: { room: roomId, device, generation, takers: order } });
      if (res.status === "ok") applyView(res.view, res.oppOnline);
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not lock order.");
    }
    setBusy(false);
  };

  const pickDir = async (dir: Dir) => {
    if (!view || busy || reveal) return;
    setBusy(true);
    setErr(null);
    try {
      const res = await shootoutChooseServer({
        data: { room: roomId, device, generation, kick: view.nextIndex, dir },
      });
      if (res.status === "ok") {
        applyView(res.view, res.oppOnline);
        if ("rejected" in res && res.rejected) setErr(String(res.rejected));
      }
    } catch (e) {
      setErr(e instanceof Error ? e.message : "Could not lock choice.");
    }
    setBusy(false);
  };

  const role = useMemo(() => {
    if (!view?.takers) return null;
    const kicker = view.kicker;
    if (me === kicker) return "shot" as const;
    if (me === other(kicker)) return "save" as const;
    return null;
  }, [view, me]);

  const penScores = useMemo(() => {
    if (!view?.kicks.length) return { my: 0, opp: 0, host: 0, guest: 0 };
    const t = tally(view.kicks);
    return {
      my: me === "host" ? t.host : t.guest,
      opp: me === "host" ? t.guest : t.host,
      host: t.host,
      guest: t.guest,
    };
  }, [view?.kicks, me]);

  const move = (from: number, to: number) => {
    setOrder((o) => {
      const next = o.slice();
      const [item] = next.splice(from, 1);
      next.splice(to, 0, item!);
      return next;
    });
  };

  if (!view) {
    return (
      <Shell ucl={ucl}>
        <p className="text-center text-sm text-muted-foreground">Loading shootout…</p>
      </Shell>
    );
  }

  if (!view.myTakers) {
    return (
      <Shell ucl={ucl}>
        <div className="animate-screen">
          <h1 className="text-gradient-gold text-center font-display text-4xl font-bold">Penalty order</h1>
          <p className="mt-2 text-center text-xs text-muted-foreground">
            Drag to reorder all 11 takers. {oppOnline ? `${oppName} is here.` : `Waiting for ${oppName}…`}
          </p>
          <p className="mt-1 text-center text-[13px] text-muted-foreground">Use the arrows. Drag works on a larger screen.</p>
          <ul className="mt-3 max-h-[52vh] space-y-1.5 overflow-y-auto pb-24">
            {order.map((id, i) => {
              const p = player(id);
              if (!p) return null;
              return (
                <li
                  key={id}
                  draggable
                  onDragStart={() => setDrag(i)}
                  onDragOver={(e) => e.preventDefault()}
                  onDrop={() => {
                    if (drag !== null) move(drag, i);
                    setDrag(null);
                  }}
                  className="flex items-center gap-2 rounded-lg border border-border/60 bg-panel px-2 py-2"
                >
                  <span className="w-5 text-center text-xs text-gold">{i + 1}</span>
                  <span className="min-w-0 flex-1 truncate text-sm">{p.name}</span>
                  <Rating value={p.ovr} />
                  <button
                    type="button"
                    aria-label="Move up"
                    disabled={i === 0}
                    onClick={() => move(i, i - 1)}
                    className="min-h-11 min-w-11 rounded-md border border-border text-lg disabled:opacity-30"
                  >
                    ↑
                  </button>
                  <button
                    type="button"
                    aria-label="Move down"
                    disabled={i === order.length - 1}
                    onClick={() => move(i, i + 1)}
                    className="min-h-11 min-w-11 rounded-md border border-border text-lg disabled:opacity-30"
                  >
                    ↓
                  </button>
                </li>
              );
            })}
          </ul>
          <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border/70 bg-background/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
            <div className="mx-auto flex max-w-lg gap-2">
              <Button
                type="button"
                variant="outline"
                className="min-h-12 flex-1 text-xs uppercase"
                onClick={() => setOrder(defaultPenaltyOrder(mySquad))}
              >
                Reset
              </Button>
              <Button
                type="button"
                className="btn-gold min-h-12 flex-[2] text-sm uppercase"
                disabled={busy || order.length !== 11}
                onClick={() => void confirmOrder()}
              >
                Confirm order
              </Button>
            </div>
          </div>
          {err && <p className="mt-2 text-center text-[13px] text-destructive">{err}</p>}
        </div>
      </Shell>
    );
  }

  if (!view.takers) {
    return (
      <Shell ucl={ucl}>
        <p className="text-center text-sm text-gold">Order locked — waiting for {oppName}…</p>
        {!oppOnline && (
          <p className="mt-2 text-center text-[13px] text-muted-foreground">Opponent offline — shootout paused.</p>
        )}
      </Shell>
    );
  }

  if (view.winner) {
    const won = view.winner === me;
    return (
      <Shell ucl={ucl}>
        <div className="animate-screen pb-24 text-center">
          <p className="text-xs uppercase tracking-[0.04em] text-muted-foreground">
            {won ? `${myName} wins` : `${oppName} wins`}
          </p>
          <h1 className="text-gradient-gold mt-3 font-display text-5xl font-black sm:text-4xl">
            {won ? "Nerves Of Steel" : "Agony From The Spot"}
          </h1>
          <p className="mt-3 text-xs uppercase tracking-[0.04em] text-muted-foreground">Penalties</p>
          <p className="mt-1 font-display text-5xl font-bold tabular-nums">
            {penScores.my}–{penScores.opp}
          </p>
          <div className="mt-5 text-left">
            <PenaltyKickTrack kicks={view.kicks} mySide={me} myName={myName} oppName={oppName} />
          </div>
        </div>
        <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border/70 bg-background/95 p-3 pb-[max(0.75rem,env(safe-area-inset-bottom))]">
          <button
            type="button"
            className="btn-gold mx-auto block min-h-12 w-full max-w-lg rounded-md font-display text-lg font-bold uppercase"
            onClick={() => {
              if (completed.current || !view.winner) return;
              completed.current = true;
              onComplete(view.winner, view.kicks);
            }}
          >
            See full result
          </button>
        </div>
      </Shell>
    );
  }

  const kicksTaken = view.kicks.length;
  const slot = Math.floor(kicksTaken / 2);
  const currentTakerId =
    view.kicker === me
      ? view.takers[me][slot % view.takers[me].length]
      : view.takers[view.kicker][slot % view.takers[view.kicker].length];
  const currentTaker = currentTakerId ? player(currentTakerId) : null;

  return (
    <Shell ucl={ucl}>
      <div className="animate-screen">
        <div className="glass-card rounded-xl px-4 py-3 text-center">
          <p className="text-xs uppercase tracking-[0.04em] text-muted-foreground">Shootout</p>
          <p className="text-gradient-gold font-display text-5xl font-bold tabular-nums">
            {penScores.my} – {penScores.opp}
          </p>
          <p className="text-xs uppercase tracking-[0.04em] text-muted-foreground">
            {myName} vs {oppName}
            {!oppOnline && " · paused"}
          </p>
        </div>

        <p className="mt-3 text-center text-sm text-foreground/90">
          {view.kicker === me
            ? `${currentTaker?.name ?? "Your taker"} · vs ${oppSquad.GK?.name ?? "keeper"}`
            : `${currentTaker?.name ?? oppName} · ${mySquad.GK?.name ?? "Your keeper"}`}
        </p>

        <div className="mt-4">
          <PenaltyKickTrack kicks={view.kicks} mySide={me} myName={myName} oppName={oppName} compact />
        </div>

        {role && (
          <div className="mt-6">
            <InteractiveGoal
              role={role}
              selected={view.myChoice}
              locked={Boolean(view.myChoice)}
              reveal={reveal ? { shot: reveal.shot, save: reveal.save } : null}
              onPick={(d) => void pickDir(d)}
              disabled={busy || Boolean(view.myChoice) || !oppOnline}
            />
            {view.myChoice && !reveal && (
              <p className="mt-3 text-center text-[13px] uppercase tracking-[0.04em] text-gold">
                {view.oppLocked ? "Revealing…" : `Waiting for ${oppName}…`}
              </p>
            )}
            {reveal && (
              <p
                className={`mt-3 text-center font-display text-4xl font-bold ${reveal.goal ? "text-emerald-400" : "text-red-400"}`}
              >
                {reveal.goal ? "GOAL" : "SAVED"}
              </p>
            )}
          </div>
        )}

        {!role && view.myChoice === null && (
          <p className="mt-8 text-center text-sm text-muted-foreground">Watching this kick…</p>
        )}

        {err && <p className="mt-2 text-center text-[13px] text-destructive">{err}</p>}
      </div>
    </Shell>
  );
}