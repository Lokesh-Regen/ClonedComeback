import { useEffect, useRef, useState } from "react";
import { Badge, Frame, Sheet, TacticsBoard, clockText, ratingTone, surname, traitText, useCountdown } from "@/components/rewind/bits";
import { MATCH_BY_ID, MATCHES, shortName } from "@/game/rewind/matches";
import { TACTICS_MS, type RewindView } from "@/game/rewind/room";
import { arrange, realSetup, sameTactics } from "@/game/rewind/tactics";
import type { Setup, Side, Tactics } from "@/game/rewind/types";
import type { Send } from "@/lib/rewind";

type Props = { view: RewindView; send: Send; serverNow: () => number; onLeave: () => void };

const foeName = (v: RewindView) => v.names[1 - v.seat] ?? "Your opponent";

/* ---------- lobby ---------- */

export function Lobby({ view, send, onLeave }: Props) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const host = view.seat === 0;
  const full = view.names[1] !== null;
  const link = `${window.location.origin}/rewind?room=${view.code}`;

  const copy = async () => {
    await navigator.clipboard.writeText(link).catch(() => undefined);
    setCopied(true);
  };
  const share = async () => {
    if (!navigator.share) return copy();
    await navigator.share({ title: "Rewind 90", text: `Replay a famous match against me. Room ${view.code}`, url: link }).catch(() => undefined);
  };

  return (
    <Frame>
      <div className="animate-screen">
        <h1 className="font-display text-5xl font-extrabold uppercase leading-none">Rewind 90</h1>
        <p className="mt-6 text-[13px] font-semibold text-muted-foreground">Room code</p>
        <p className="font-display text-6xl font-extrabold leading-none tracking-[0.12em] text-gold">{view.code}</p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button onClick={() => void copy()} className="btn-ghost-gold min-h-12 rounded-md text-sm font-semibold">
            {copied ? "Link copied" : "Copy the link"}
          </button>
          <button onClick={() => void share()} className="btn-ghost-gold min-h-12 rounded-md text-sm font-semibold">
            Share
          </button>
        </div>

        <ul className="mt-8 divide-y divide-border rounded-lg border border-border bg-panel">
          {[0, 1].map((seat) => (
            <li key={seat} className="flex min-h-14 items-center justify-between px-4">
              <span className={`font-display text-2xl font-bold ${view.names[seat] ? "" : "text-muted-foreground"}`}>
                {view.names[seat] ?? "Waiting for player 2"}
              </span>
              {seat === view.seat && <span className="text-[13px] text-muted-foreground">You</span>}
            </li>
          ))}
        </ul>

        {host ? (
          <>
            <label className="mt-6 block text-[13px] font-semibold text-muted-foreground" htmlFor="which">
              Match
            </label>
            <select
              id="which"
              value={view.chosen ?? ""}
              onChange={(e) => void send({ type: "choose", matchId: e.target.value || null }).then(setError)}
              className="mt-1.5 min-h-12 w-full rounded-md border border-input bg-card px-3 text-base text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring"
            >
              <option value="">Surprise us</option>
              {MATCHES.map((m) => (
                <option key={m.id} value={m.id}>
                  {`${m.cup} ${m.round.toLowerCase()}: ${shortName(m.teams[0])} v ${shortName(m.teams[1])}`}
                </option>
              ))}
            </select>
            <button
              disabled={!full || busy}
              onClick={() => {
                setBusy(true);
                void send({ type: "deal" }).then((e) => {
                  setError(e);
                  setBusy(false);
                });
              }}
              className="btn-gold mt-4 min-h-14 w-full rounded-md font-display text-2xl font-extrabold uppercase disabled:opacity-40"
            >
              {full ? "Rewind" : "Waiting for player 2"}
            </button>
          </>
        ) : (
          <p className="mt-6 text-sm text-foreground/90">{view.names[0]} starts the match.</p>
        )}
        {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
        <button onClick={onLeave} className="mt-6 min-h-11 text-sm text-muted-foreground underline underline-offset-4">
          Leave room
        </button>
      </div>
    </Frame>
  );
}

/* ---------- choose a side ---------- */

export function PickTeam({ view, send, serverNow, onLeave }: Props) {
  const match = MATCH_BY_ID.get(view.matchId!)!;
  const left = useCountdown(view.deadline, serverNow);
  const [error, setError] = useState<string>();
  return (
    <Frame size="lg">
      <div key={match.id} className="animate-screen">
        <div className="flex items-start justify-between gap-4">
          <div>
            <p className="text-sm font-semibold text-gold">
              {match.cup} {match.round.toLowerCase()}
            </p>
            <h1 className="mt-1 font-display text-5xl font-extrabold uppercase leading-[0.9] sm:text-7xl">
              {shortName(match.teams[0])} <span className="text-muted-foreground">v</span> {shortName(match.teams[1])}
            </h1>
          </div>
          <span className="shrink-0 font-display text-4xl font-bold tabular-nums" aria-label={`${left ?? 0} seconds left`}>
            {left ?? ""}
          </span>
        </div>
        <p className="mt-3 text-sm text-muted-foreground">
          {match.date}, {match.place}
        </p>
        <p className="mt-2 max-w-[60ch] text-base leading-relaxed text-foreground/95">{match.story}</p>

        <h2 className="mt-8 font-display text-3xl font-bold">Who do you want to be?</h2>
        <div className="mt-3 grid gap-3 sm:grid-cols-2">
          {match.teams.map((team, i) => {
            const mine = view.myPick === i;
            return (
              <button
                key={team.name}
                type="button"
                aria-pressed={mine}
                onClick={() => void send({ type: "pick", side: i as Side }).then(setError)}
                className={`flex min-h-32 flex-col justify-between rounded-xl border-2 bg-panel p-5 text-left transition-[border-color,scale] duration-150 active:scale-[0.98] ${
                  mine ? "border-gold" : "border-border hover:border-foreground/50"
                }`}
              >
                <span className="flex items-center gap-4">
                  <Badge team={team} size={56} />
                  <span>
                    <span className="block font-display text-4xl font-extrabold leading-none">{team.name}</span>
                    <span className="mt-1 block text-[13px] text-muted-foreground">
                      {team.boss}, {team.shape}
                    </span>
                  </span>
                </span>
                <span className="mt-4 block truncate text-[13px] text-foreground/85">
                  {[...team.squad.slice(0, 11)].sort((a, b) => b.rating - a.rating).slice(0, 3).map((p) => `${surname(p)} ${p.rating}`).join(", ")}
                </span>
              </button>
            );
          })}
        </div>
        <p className="mt-4 min-h-6 text-sm text-foreground/90" aria-live="polite">
          {view.myPick !== null
            ? view.theyPicked ? "" : `Waiting for ${foeName(view)}. You can still change your mind.`
            : view.theyPicked ? `${foeName(view)} has picked. If you want the same team, a coin decides.` : "If you both want the same team, a coin decides."}
        </p>
        {error && <p role="alert" className="mt-1 text-sm text-destructive">{error}</p>}

        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-2">
          <button
            type="button"
            disabled={view.other.me}
            onClick={() => void send({ type: "other" }).then(setError)}
            className="btn-ghost-gold min-h-11 rounded-md px-4 text-sm font-semibold disabled:opacity-60"
          >
            {view.other.me ? `Waiting for ${foeName(view)} to agree` : view.other.them ? `${foeName(view)} wants a different match. Agree?` : "Ask for a different match"}
          </button>
          <button onClick={onLeave} className="min-h-11 text-sm text-muted-foreground underline underline-offset-4">
            Leave room
          </button>
        </div>
      </div>
    </Frame>
  );
}

/* ---------- the coin ---------- */

export function CoinToss({ view }: { view: RewindView }) {
  const match = MATCH_BY_ID.get(view.matchId!)!;
  const mine = match.teams[view.side!];
  const other = match.teams[1 - view.side!]!;
  return (
    <Frame>
      <div className="flex min-h-[70vh] flex-col items-center justify-center text-center">
        <div className="toss-coin" aria-hidden="true">
          <span><Badge team={mine} size={84} /></span>
          <span><Badge team={other} size={84} /></span>
        </div>
        <p className="toss-text mt-10 text-base text-foreground/90">You both wanted the same team, so the coin decided.</p>
        <h1 className="toss-text mt-1 font-display text-6xl font-extrabold uppercase leading-none" role="status">
          You are {shortName(mine)}
        </h1>
      </div>
    </Frame>
  );
}

/* ---------- tactics ---------- */

export function Tactical({ view, send, serverNow, onLeave }: Props) {
  const match = MATCH_BY_ID.get(view.matchId!)!;
  const team = match.teams[view.side!];
  const real = realSetup(team);
  const [setup, setSetup] = useState<Setup>(view.setup ?? real);
  const [picked, setPicked] = useState<number | null>(null);
  const [ready, setReady] = useState(view.ready.me);
  const [error, setError] = useState<string>();
  const left = useCountdown(view.deadline, serverNow);
  const total = TACTICS_MS / 1000;

  // Save the draft quietly, so it counts even if the clock runs out before "Ready".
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

  const change = (t: Tactics) => {
    setSetup((s) => ({
      ...t,
      xi: t.shape === s.shape ? s.xi : arrange(t.shape, s.xi.map((id) => team.squad[id]!)),
    }));
  };
  const tap = (id: number) => {
    if (ready) return;
    if (picked === null) return setPicked(id);
    if (picked === id) return setPicked(null);
    const a = setup.xi.indexOf(picked);
    const b = setup.xi.indexOf(id);
    const goalie = (n: number) => team.squad[n]!.pos[0] === "GK";
    if ((a < 0 && b < 0) || goalie(picked) !== goalie(id)) return setPicked(id);
    const xi = [...setup.xi];
    if (a >= 0) xi[a] = id;
    if (b >= 0) xi[b] = picked;
    setSetup({ ...setup, xi });
    setPicked(null);
  };
  const lock = async (next: boolean) => {
    setReady(next);
    setPicked(null);
    saved.current = JSON.stringify(setup);
    const e = await send({ type: "setup", setup, ready: next });
    setError(e);
    if (e) setReady(!next);
  };

  const bench = team.squad.filter((p) => !setup.xi.includes(p.id));
  const isReal = sameTactics(setup, real) && setup.xi.every((id, i) => id === real.xi[i]);
  const pickedName = picked === null ? null : surname(team.squad[picked]!);

  return (
    <Frame size="xl">
      <div className="animate-screen pb-28 lg:pb-6">
        <header className="flex items-center gap-4">
          <Badge team={team} size={52} />
          <div className="min-w-0 flex-1">
            <h1 className="truncate font-display text-4xl font-extrabold uppercase leading-none sm:text-5xl">{team.name}</h1>
            <p className="mt-1 text-[13px] text-muted-foreground">
              {match.cup} {match.round.toLowerCase()}. Only you can see this screen.
            </p>
          </div>
          <span
            className={`font-display text-4xl font-bold tabular-nums ${left !== null && left <= 15 ? "text-destructive" : ""}`}
            aria-label={`${left ?? 0} seconds until kick-off`}
          >
            {left === null ? "" : clockText(Math.min(left, total))}
          </span>
        </header>

        <div className="mt-5 grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)]">
          <div>
            <Sheet team={team} shape={setup.shape} xi={setup.xi} selected={picked} onTap={ready ? undefined : tap} />
            <p className="mt-2 min-h-5 text-center text-[13px] text-muted-foreground" aria-live="polite">
              {pickedName ? `Now tap who swaps with ${pickedName}.` : "Tap two players to swap them. The number is their form that night."}
            </p>
            <h2 className="mt-3 text-[13px] font-semibold text-muted-foreground">Bench</h2>
            <ul className="mt-1.5 grid grid-cols-2 gap-1.5">
              {bench.map((p) => (
                <li key={p.id}>
                  <button
                    type="button"
                    disabled={ready}
                    aria-pressed={picked === p.id}
                    onClick={() => tap(p.id)}
                    className={`flex min-h-12 w-full items-center gap-2 rounded-md border px-2.5 text-left transition-[border-color,scale] duration-150 active:scale-[0.98] ${
                      picked === p.id ? "border-gold bg-secondary" : "border-border bg-panel"
                    }`}
                  >
                    <span className={`font-display text-xl font-extrabold tabular-nums ${ratingTone(p.rating)}`}>{p.rating}</span>
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-semibold leading-tight">{surname(p)}</span>
                      <span className="block truncate text-[12px] text-muted-foreground">
                        {p.pos[0]}{p.traits ? `, ${traitText(p)}` : ""}
                      </span>
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          <div>
            <p className="text-[13px] font-semibold text-gold">{team.boss}'s plan that night</p>
            <p className="mt-1 text-base leading-relaxed">{team.plan}</p>
            <div className="mt-5">
              <TacticsBoard value={setup} onChange={change} disabled={ready} />
            </div>
            {!isReal && !ready && (
              <button onClick={() => { setSetup(real); setPicked(null); }} className="mt-4 min-h-11 text-sm text-muted-foreground underline underline-offset-4">
                Back to the real team and plan
              </button>
            )}
            {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}
          </div>
        </div>
      </div>

      <div className="fixed inset-x-0 bottom-0 z-20 border-t border-border bg-background/95 px-4 pb-[max(0.75rem,env(safe-area-inset-bottom))] pt-3 lg:static lg:mt-2 lg:border-0 lg:bg-transparent lg:px-0">
        <div className="mx-auto flex max-w-6xl items-center gap-4">
          <p className="min-w-0 flex-1 text-[13px] leading-snug text-foreground/90" aria-live="polite">
            {view.ready.them ? `${foeName(view)} is ready.` : view.away ? `${foeName(view)} seems to be away.` : `${foeName(view)} is planning in secret.`}
          </p>
          <button onClick={onLeave} className="hidden min-h-11 text-sm text-muted-foreground underline underline-offset-4 lg:block">
            Leave room
          </button>
          {ready ? (
            <button onClick={() => void lock(false)} className="btn-ghost-gold min-h-12 rounded-md px-6 text-base font-semibold">
              Change my plan
            </button>
          ) : (
            <button onClick={() => void lock(true)} className="btn-gold min-h-12 rounded-md px-10 font-display text-2xl font-extrabold uppercase">
              Ready
            </button>
          )}
        </div>
      </div>
    </Frame>
  );
}
