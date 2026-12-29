import { useEffect, useMemo, useRef, useState } from "react";
import type { Props } from "@/components/bestxi/Draft";
import {
  Badge,
  Frame,
  Sheet,
  TacticsBoard,
  clockText,
  surname,
  useCountdown,
} from "@/components/rewind/bits";
import { onField } from "@/game/bestxi/match";
import { suitOf } from "@/game/rewind/suit";
import { arrange } from "@/game/rewind/tactics";
import type { RMatch, Setup, Tactics } from "@/game/rewind/types";

/** The team talk: a shape and a plan that suit these eleven. The other player sees nothing. */
export function Plan({ view, match, send, serverNow, onLeave }: Props & { match: RMatch }) {
  const team = match.teams[view.seat];
  const foe = view.names[1 - view.seat] ?? "Your opponent";
  const [setup, setSetup] = useState<Setup>(view.setup!);
  const [picked, setPicked] = useState<number | null>(null);
  const [ready, setReady] = useState(view.ready.me);
  const [error, setError] = useState<string>();
  const left = useCountdown(view.deadline, serverNow);
  const suit = useMemo(() => suitOf(onField(team.squad, setup.shape, setup.xi)), [team, setup]);

  // Save quietly, so the plan counts even if the clock runs out before "Ready".
  const saved = useRef(JSON.stringify(setup));
  useEffect(() => {
    const now = JSON.stringify(setup);
    if (ready || now === saved.current) return;
    const timer = setTimeout(() => {
      saved.current = now;
      void send({ type: "setup", setup, ready: false }).then(setError);
    }, 350);
    return () => clearTimeout(timer);
  }, [setup, ready, send]);

  const change = (t: Tactics) =>
    setSetup((s) => ({
      ...t,
      xi:
        t.shape === s.shape
          ? s.xi
          : arrange(
              t.shape,
              s.xi.map((id) => team.squad[id]!),
            ),
    }));
  const tap = (id: number) => {
    if (picked === null) return setPicked(id);
    setPicked(null);
    const keeper = (n: number) => team.squad[n]!.pos[0] === "GK";
    if (picked === id || keeper(picked) || keeper(id)) return;
    setSetup({ ...setup, xi: setup.xi.map((n) => (n === id ? picked : n === picked ? id : n)) });
  };
  const lock = async (next: boolean) => {
    setReady(next);
    setPicked(null);
    saved.current = JSON.stringify(setup);
    const e = await send({ type: "setup", setup, ready: next });
    setError(e);
    if (e) setReady(!next);
  };

  return (
    <Frame size="xl">
      <div className="animate-screen pb-28 lg:pb-6">
        <header className="flex items-center gap-4">
          <Badge team={team} size={52} />
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-4xl font-extrabold uppercase leading-none sm:text-5xl">
              {team.name}
            </h1>
            <p className="mt-1 text-[13px] text-muted-foreground">
              Pick a plan that suits your players. {foe} cannot see it.
            </p>
          </div>
          <span
            className={`font-display text-4xl font-bold tabular-nums ${left !== null && left <= 15 ? "text-destructive" : ""}`}
            aria-label={`${left ?? 0} seconds until kick-off`}
          >
            {left === null ? "" : clockText(left)}
          </span>
        </header>
        <div className="mt-5 grid gap-6 lg:grid-cols-2">
          <div>
            <Sheet
              team={team}
              shape={setup.shape}
              xi={setup.xi}
              selected={picked}
              onTap={ready ? undefined : tap}
            />
            <p
              className="mt-2 min-h-5 text-center text-[13px] text-muted-foreground"
              aria-live="polite"
            >
              {picked === null
                ? "Tap two players to swap them."
                : `Now tap who swaps with ${surname(team.squad[picked]!)}.`}
            </p>
          </div>
          <div>
            <p className="mb-4 max-w-[52ch] text-base leading-relaxed">
              The number under each plan is how well it suits your players in these positions. 80 is
              ordinary, 90 is made for them.
            </p>
            <TacticsBoard value={setup} onChange={change} disabled={ready} suit={suit} />
            {error && (
              <p role="alert" className="mt-3 text-sm text-destructive">
                {error}
              </p>
            )}
          </div>
        </div>
      </div>
      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 lg:static lg:mt-2 lg:border-0 lg:bg-transparent lg:px-0">
        <div className="mx-auto flex max-w-6xl items-center gap-4">
          <p
            className="min-w-0 flex-1 text-[13px] leading-snug text-foreground/90"
            aria-live="polite"
          >
            {view.ready.them
              ? `${foe} is ready.`
              : view.away
                ? `${foe} seems to be away.`
                : `${foe} is planning in secret.`}
          </p>
          <button
            onClick={onLeave}
            className="hidden min-h-11 text-sm text-muted-foreground underline underline-offset-4 lg:block"
          >
            Leave room
          </button>
          {ready ? (
            <button
              onClick={() => void lock(false)}
              className="btn-ghost-gold min-h-12 rounded-md px-6 text-base font-semibold"
            >
              Change my plan
            </button>
          ) : (
            <button
              onClick={() => void lock(true)}
              className="btn-gold min-h-12 rounded-md px-10 font-display text-2xl font-extrabold uppercase"
            >
              Ready
            </button>
          )}
        </div>
      </div>
    </Frame>
  );
}
