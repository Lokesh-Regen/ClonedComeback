import { useEffect, useMemo, useRef, useState, type CSSProperties } from "react";
import { PORTRAITS } from "@/components/MatchBroadcast";
import { SCENE_RATIO } from "@/components/pitchArt";
import {
  Badge,
  Frame,
  TacticsBoard,
  ratingTone,
  surname,
  traitText,
  useCountdown,
} from "@/components/rewind/bits";
import { createRewindScene, inkOn } from "@/components/rewind/scene";
import { portraitImageStyle } from "@/game/auction/cardLayout";
import { goalCall, saveCall } from "@/game/goalCalls";
import { MAX_SUBS } from "@/game/rewind/engine";
import { beatsOf, nowAt, type Beat, type Break } from "@/game/rewind/film";
import { shortName } from "@/game/rewind/matches";
import type { Action, RewindView } from "@/game/rewind/room";
import type { Suit } from "@/game/rewind/suit";
import { SHAPES, misfit } from "@/game/rewind/tactics";
import type { Pattern, REvent, RMatch, RPlayer, RTeam, Side, Tactics } from "@/game/rewind/types";
import { asset } from "@/lib/asset";
import type { SendOf } from "@/lib/liveRoom";
import type { Film, Send } from "@/lib/rewind";

const BREAKS: Record<Break, string> = {
  kickoff: "Kick-off",
  half: "Half-time",
  extra: "Extra time next",
  "extra-half": "Half-time in extra time",
  shootout: "Penalties next",
};

/** Re-renders only when something on the scoreboard, the call or the feed changes. */
function useMoment(film: { current: Film }, clock: () => number) {
  const read = () => {
    const t = clock();
    const now = nowAt(film.current.ticks, t);
    const call = now.beat && t >= now.beat.hit ? now.beat : null;
    return { ...now, call, feed: feedLength(film.current, t) };
  };
  const [state, setState] = useState(read);
  useEffect(() => {
    const timer = setInterval(() => {
      const next = read();
      setState((s) =>
        s.tick?.i === next.tick?.i &&
        s.call?.key === next.call?.key &&
        s.feed === next.feed &&
        s.pause?.kind === next.pause?.kind &&
        s.pause?.until === next.pause?.until &&
        s.score.join() === next.score.join() &&
        s.pens.join() === next.pens.join()
          ? s
          : next,
      );
    }, 60);
    return () => clearInterval(timer);
  }, [clock]);
  return state;
}

/* ---------- the call over the picture ---------- */

function callText(match: RMatch, { event: e, minute }: Beat) {
  const team = match.teams[e.side];
  const foe = match.teams[1 - e.side]!;
  const who = team.squad[e.who]!.name;
  const keeper = foe.squad.find((p) => p.pos[0] === "GK")!.name;
  switch (e.type) {
    case "goal": {
      const call = goalCall(who);
      const assist = e.other === undefined ? "" : `. Assist: ${team.squad[e.other]!.name}`;
      return {
        title: call.title,
        sub: `${call.special ? who : shortName(team)}, ${minute}'${assist}`,
        face: who,
        tone: team,
      };
    }
    case "kick":
      return e.scored
        ? { title: "Scored!", sub: who, face: who, tone: team }
        : { title: "Missed!", sub: `${who} against ${keeper}`, face: keeper, tone: foe };
    case "save":
      return {
        title: saveCall(keeper),
        sub: `${keeper} denies ${who}, ${minute}'`,
        face: keeper,
        tone: foe,
      };
    case "post":
      return {
        title: "Off the post!",
        sub: `${who} hits the woodwork, ${minute}'`,
        face: who,
        tone: team,
      };
    case "red":
      return { title: "Red card!", sub: `${who} is sent off, ${minute}'`, face: who, tone: null };
    default:
      return {
        title: "Missed chance!",
        sub: `${who} drags it wide, ${minute}'`,
        face: who,
        tone: team,
      };
  }
}

function Call({ beat, match }: { beat: Beat; match: RMatch }) {
  const { title, sub, face, tone } = callText(match, beat);
  const goal = beat.event.type === "goal";
  const portrait =
    PORTRAITS.get(face) ??
    match.teams.flatMap((t) => t.squad).find((p) => p.name === face)?.portrait;
  const siu = goal && face === "Cristiano Ronaldo";
  const size = title.length <= 9 ? 13.5 : title.length <= 15 ? 10.5 : title.length <= 22 ? 8 : 6.6;
  const back = tone ? tone.kit[0] : "#e5302b";
  return (
    <div
      aria-hidden="true"
      className={`moment-call ${goal ? "moment-call-goal" : ""}`}
      style={
        {
          "--tone": back,
          color: tone ? inkOn(back) : "#fff",
          "--call-size": `${goal ? size : Math.min(size, 7.5)}cqw`,
        } as CSSProperties
      }
    >
      {portrait && (
        <span className="moment-face">
          <img src={asset(portrait.src)} alt="" style={portraitImageStyle(portrait.focus)} />
        </span>
      )}
      <span className="moment-words">
        <span className="moment-title">
          {siu
            ? [...title].map((c, i) => (
                <span key={i} className="siu-letter" style={{ animationDelay: `${i * 55}ms` }}>
                  {c}
                </span>
              ))
            : title}
        </span>
        <span className="moment-sub">{sub}</span>
      </span>
    </div>
  );
}

/* ---------- the feed ---------- */

/** What you can read from the stand. It is how you work out the other plan. */
const LOOKS: Record<Pattern, (t: string) => string> = {
  build: (t) => `${t} keep it on the floor. Short, short, short.`,
  break: (t) => `${t} win it and go. Three passes and they are away.`,
  long: (t) => `${t} go long again, straight up to the front.`,
  wing: (t) => `${t} pull the pitch wide and swing one in.`,
  steal: (t) => `${t} hunt in packs and win it high up.`,
};
const LOOK_EVERY = 7;

interface Line {
  key: string;
  at: number;
  minute: number;
  text: string;
  big?: boolean;
  side?: Side;
}

function eventLine(match: RMatch, e: REvent): string {
  const team = match.teams[e.side];
  const who = team.squad[e.who]!.name;
  const other = e.other === undefined ? null : team.squad[e.other]!.name;
  switch (e.type) {
    case "goal":
      return `Goal for ${shortName(team)}! ${who}${e.style === "penalty" ? " from the spot" : e.style === "free-kick" ? " with the free kick" : other ? `, set up by ${surname(team.squad[e.other!]!)}` : ""}.`;
    case "save":
      return `${who} forces a big save.`;
    case "post":
      return `${who} hits the post.`;
    case "wide":
      return `${who} misses a big chance.`;
    case "yellow":
      return `Yellow card for ${who}.`;
    case "red":
      return `${who} is sent off. ${shortName(team)} are a man down.`;
    case "sub":
      return `${shortName(team)}: ${other} on for ${who}.`;
    case "kick":
      return `${who} ${e.scored ? "scores" : "misses"}.`;
  }
}

/** Each line and the moment it may appear. */
function feedLines(film: Film, match: RMatch): Line[] {
  const lines: Line[] = [];
  for (const tick of film.ticks) {
    const beats = beatsOf(tick);
    if (tick.phase === "play" && tick.i % LOOK_EVERY === 3) {
      lines.push({
        key: `${tick.i}l`,
        at: tick.start + 500,
        minute: tick.minute,
        text: LOOKS[tick.pattern](shortName(match.teams[tick.side])),
        side: tick.side,
      });
    }
    tick.events.forEach((e, n) => {
      const beat = beats.find((b) => b.event === e);
      lines.push({
        key: `${tick.i}.${n}`,
        at: beat ? beat.hit : tick.start,
        minute: tick.minute,
        text: eventLine(match, e),
        big: e.type === "goal" || e.type === "red",
        side: e.side,
      });
    });
  }
  return lines;
}
const feedLength = (film: Film, t: number) => {
  let n = 0;
  for (const tick of film.ticks) {
    if (tick.start > t) break;
    if (tick.phase === "play" && tick.i % LOOK_EVERY === 3 && t >= tick.start + 500) n++;
    if (!tick.events.length) continue;
    const beats = beatsOf(tick);
    for (const e of tick.events)
      if (t >= (beats.find((b) => b.event === e)?.hit ?? tick.start)) n++;
  }
  return n;
};

export function Feed({ lines, match }: { lines: Line[]; match: RMatch }) {
  if (!lines.length)
    return (
      <p className="py-4 text-sm text-muted-foreground">The story of the match appears here.</p>
    );
  return (
    <ol className="space-y-1.5" aria-live="polite">
      {[...lines].reverse().map((l) => (
        <li
          key={l.key}
          className="animate-event flex items-baseline gap-3 rounded-md bg-panel px-3 py-2"
        >
          <span className="w-8 shrink-0 font-display text-lg font-bold tabular-nums text-gold">
            {l.minute}'
          </span>
          <span className={`text-sm leading-snug ${l.big ? "font-bold" : "text-foreground/90"}`}>
            {l.text}
          </span>
          {l.side !== undefined && (
            <span
              className="ml-auto h-2.5 w-2.5 shrink-0 self-center rounded-full border border-foreground/40"
              style={{ background: match.teams[l.side].kit[0] }}
            />
          )}
        </li>
      ))}
    </ol>
  );
}

/* ---------- substitutions ---------- */

/** What changing these two is worth right now, by the same rules the match uses. */
const gain = (
  out: RPlayer,
  inn: RPlayer,
  role: (typeof SHAPES)["4-3-3"][number]["role"],
  energy: number,
) =>
  inn.form +
  (inn.form - 79) * 0.5 +
  1.5 -
  misfit(role, inn) -
  (out.form - misfit(role, out) - Math.max(0, 82 - energy) * 0.4);

function Bar({ energy }: { energy: number }) {
  const tone = energy > 72 ? "#5fd38a" : energy > 58 ? "#ffd23f" : "#ff6b5e";
  return (
    <span className="mt-1 block h-1.5 overflow-hidden rounded-full bg-background">
      <span
        className="block h-full origin-left rounded-full transition-transform duration-500 motion-reduce:transition-none"
        style={{ transform: `scaleX(${energy / 100})`, background: tone }}
      />
    </span>
  );
}

function Subs({
  team,
  view,
  send,
  over,
}: {
  team: RTeam;
  view: RewindView;
  send: Send;
  over: boolean;
}) {
  const mine = view.mine!;
  const [out, setOut] = useState<number | null>(null);
  const [inn, setInn] = useState<number | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState<string>();
  const slots = SHAPES[mine.tactics.shape];
  const roleOf = (id: number) => slots[mine.xi.indexOf(id)]!.role;
  const left = MAX_SUBS - mine.subs;
  const bench = team.squad.filter((p) => !mine.used.includes(p.id));
  const onPitch = mine.xi.filter((id) => id >= 0);
  const benchKeeper = bench.some((p) => p.pos[0] === "GK");
  const shut = over || left <= 0 || busy;

  useEffect(() => {
    if (out !== null && !mine.xi.includes(out)) setOut(null);
    if (inn !== null && mine.used.includes(inn)) setInn(null);
  }, [mine.xi, mine.used, out, inn]);

  const swap = async (o: number, i: number) => {
    setOut(null);
    setInn(null);
    setBusy(true);
    setError(await send({ type: "sub", out: o, in: i }));
    setBusy(false);
  };
  const fits = (o: number, i: number) =>
    (team.squad[o]!.pos[0] === "GK") === (team.squad[i]!.pos[0] === "GK");
  const tapOut = (id: number) =>
    inn !== null && fits(id, inn) ? void swap(id, inn) : setOut(out === id ? null : id);
  const tapIn = (id: number) =>
    out !== null && fits(out, id) ? void swap(out, id) : setInn(inn === id ? null : id);

  const ideas = useMemo(() => {
    const all = onPitch
      .flatMap((o) =>
        bench
          .filter((p) => fits(o, p.id))
          .map((p) => ({
            out: o,
            in: p.id,
            gain: gain(team.squad[o]!, p, roleOf(o), mine.energy[o]!),
          })),
      )
      .sort((a, b) => b.gain - a.gain);
    const best: typeof all = [];
    for (const x of all) {
      if (x.gain < 2 || best.length === 2) break;
      if (!best.some((b) => b.out === x.out || b.in === x.in)) best.push(x);
    }
    return best;
  }, [mine.xi.join(), mine.energy.join(), bench.length]);

  const sorted =
    out === null
      ? bench
      : [...bench].sort((a, b) => {
          const worth = (p: RPlayer) => (fits(out, p.id) ? p.form - misfit(roleOf(out), p) : -99);
          return worth(b) - worth(a);
        });
  const pending = mine.pending.filter((c) => c.kind === "sub");

  return (
    <div>
      <div className="flex items-baseline justify-between">
        <p className="text-sm font-semibold">
          {left} {left === 1 ? "change" : "changes"} left
        </p>
        <p className="text-[13px] text-muted-foreground" aria-live="polite">
          {pending.length
            ? `${pending.map((c) => (c.kind === "sub" ? surname(team.squad[c.in]!) : "")).join(", ")} coming on`
            : out !== null
              ? "Now tap who comes on"
              : inn !== null
                ? "Now tap who goes off"
                : "Tap off, then on"}
        </p>
      </div>
      {error && (
        <p role="alert" className="mt-1 text-[13px] text-destructive">
          {error}
        </p>
      )}

      {left > 0 && !over && ideas.length > 0 && (
        <div className="mt-2 grid grid-cols-2 gap-1.5">
          {ideas.map((x) => (
            <button
              key={`${x.out}-${x.in}`}
              type="button"
              disabled={shut}
              onClick={() => void swap(x.out, x.in)}
              className="btn-chalk min-h-14 rounded-md px-2.5 text-left disabled:opacity-50"
              aria-label={`Bring on ${team.squad[x.in]!.name} for ${team.squad[x.out]!.name}`}
            >
              <span className="block truncate text-sm font-bold leading-tight">
                {surname(team.squad[x.in]!)} {team.squad[x.in]!.rating} on
              </span>
              <span className="block truncate text-[13px] leading-tight">
                {surname(team.squad[x.out]!)} off, {mine.energy[x.out]}%
              </span>
            </button>
          ))}
        </div>
      )}

      <div className="mt-2 grid grid-cols-2 gap-1.5">
        <ul className="space-y-1" aria-label="On the pitch">
          {onPitch
            .filter((id) => benchKeeper || team.squad[id]!.pos[0] !== "GK")
            .map((id) => {
              const p = team.squad[id]!;
              return (
                <li key={id}>
                  <button
                    type="button"
                    disabled={shut || (inn !== null && !fits(id, inn))}
                    aria-pressed={out === id}
                    onClick={() => tapOut(id)}
                    className={`block min-h-11 w-full rounded-md border px-2 py-1.5 text-left transition-[border-color,scale] duration-150 active:scale-[0.97] disabled:opacity-50 ${out === id ? "border-gold bg-secondary" : "border-border bg-panel"}`}
                  >
                    <span className="flex items-baseline gap-1.5 text-sm leading-tight">
                      <span className="w-8 shrink-0 text-[12px] text-muted-foreground">
                        {roleOf(id)}
                      </span>
                      <span className="min-w-0 flex-1 truncate font-semibold">{surname(p)}</span>
                      <span
                        className={`font-display text-base font-bold tabular-nums ${ratingTone(p.rating)}`}
                      >
                        {p.rating}
                      </span>
                    </span>
                    <Bar energy={mine.energy[id]!} />
                  </button>
                </li>
              );
            })}
        </ul>
        <ul className="space-y-1" aria-label="Bench">
          {sorted.map((p) => (
            <li key={p.id}>
              <button
                type="button"
                disabled={shut || (out !== null && !fits(out, p.id))}
                aria-pressed={inn === p.id}
                onClick={() => tapIn(p.id)}
                className={`block min-h-11 w-full rounded-md border px-2 py-1.5 text-left transition-[border-color,scale] duration-150 active:scale-[0.97] disabled:opacity-50 ${inn === p.id ? "border-gold bg-secondary" : "border-border bg-panel"}`}
              >
                <span className="flex items-baseline gap-1.5 text-sm leading-tight">
                  <span className="min-w-0 flex-1 truncate font-semibold">{surname(p)}</span>
                  <span
                    className={`font-display text-base font-bold tabular-nums ${ratingTone(p.rating)}`}
                  >
                    {p.rating}
                  </span>
                </span>
                <span className="block truncate text-[12px] leading-tight text-muted-foreground">
                  {p.pos.join("/")}
                  {p.traits ? `, ${traitText(p)}` : ""}
                </span>
              </button>
            </li>
          ))}
          {!bench.length && (
            <li className="text-[13px] text-muted-foreground">The bench is empty.</li>
          )}
        </ul>
      </div>
    </div>
  );
}

/* ---------- the whole screen ---------- */

export function Live({
  match,
  view,
  film,
  send,
  bench,
  serverNow,
  ended,
  onEnd,
  offline,
  suit,
}: {
  match: RMatch;
  view: Pick<RewindView, "seat" | "names" | "away" | "side" | "setup" | "kickoffAt" | "mine">;
  film: { current: Film };
  send: SendOf<Extract<Action, { type: "tactics" }>>;
  /** Sends the substitutions. Leave it out for teams of eleven. */
  bench?: { view: RewindView; send: Send };
  serverNow: () => number;
  /** The server has sent the result. */
  ended: boolean;
  onEnd: () => void;
  offline: boolean;
  /** Best XI: how well each plan suits the men on the pitch. */
  suit?: (t: Tactics, xi: number[]) => Suit;
}) {
  const me = view.side!;
  const foe = (1 - me) as Side;
  const team = match.teams[me];
  const kickoff = view.kickoffAt!;
  const clock = useRef<() => number>(() => 0);
  clock.current = () => serverNow() - kickoff;
  const read = useRef(() => clock.current()).current;
  const now = useMoment(film, read);
  const canvas = useRef<HTMLCanvasElement>(null);
  const [tab, setTab] = useState<"subs" | "plan" | "feed">(bench ? "subs" : "plan");
  const [draft, setDraft] = useState<Tactics | null>(null);
  const [error, setError] = useState<string>();

  useEffect(() => {
    if (!canvas.current) return;
    return createRewindScene(canvas.current, () => ({
      clock: read,
      ticks: film.current.ticks,
      sheets: film.current.sheets,
      teams: match.teams,
      me,
    }));
  }, [match, me, film, read]);

  useEffect(() => {
    if (!ended) return;
    const timer = setTimeout(onEnd, 1800);
    return () => clearTimeout(timer);
  }, [ended, onEnd]);

  const lines = useMemo(
    () => feedLines(film.current, match).slice(0, now.feed),
    [now.feed, match, film],
  );
  const wait = useCountdown(
    now.pause?.until === null || !now.pause ? null : kickoff + now.pause.until,
    serverNow,
  );
  const shootout = now.tick?.phase === "shootout";
  const over = shootout || ended || (now.tick?.minute === 120 && !!now.pause);
  const minute = now.pause
    ? BREAKS[now.pause.kind]
    : shootout
      ? "Penalties"
      : now.tick
        ? `${now.tick.minute}'`
        : "Kick-off";
  const tactics = draft ?? view.mine?.tactics ?? view.setup!;

  const plan = (t: Tactics) => {
    setDraft(t);
    void send({
      type: "tactics",
      tactics: { shape: t.shape, attack: t.attack, defence: t.defence, mood: t.mood },
    }).then((e) => {
      setError(e);
      setDraft((d) => (d === t ? null : d));
    });
  };

  const tabs = (
    [
      ["subs", "Subs"],
      ["plan", "Tactics"],
      ["feed", "Story"],
    ] as const
  ).filter(([id]) => bench || id !== "subs");
  const team1 = (side: Side, right = false) => (
    <div
      className={`flex min-w-0 flex-1 items-center gap-2 sm:gap-3 ${right ? "flex-row-reverse text-right" : ""}`}
    >
      <Badge team={match.teams[side]} size={34} />
      <div className="min-w-0">
        <p className="truncate font-display text-[clamp(1rem,4.4vw,1.25rem)] font-extrabold uppercase leading-none tracking-tight sm:text-3xl sm:tracking-normal">
          {shortName(match.teams[side])}
        </p>
        <p className="mt-0.5 truncate text-[13px] text-muted-foreground">
          {side === me ? "You" : view.names[1 - view.seat]}
        </p>
      </div>
    </div>
  );

  return (
    <Frame size="xl">
      <div className="grid gap-4 lg:grid-cols-[minmax(0,1fr)_22rem]">
        <div>
          <div className="flex items-center gap-2 rounded-xl border border-border bg-panel px-3 py-2.5 sm:px-5">
            {team1(me)}
            <div className="shrink-0 px-1 text-center">
              <p
                className="font-display text-5xl font-extrabold leading-none tabular-nums sm:text-6xl"
                aria-label={`Score ${now.score[me]} to ${now.score[foe]}`}
              >
                <span key={`a${now.score[me]}`} className="animate-score">
                  {now.score[me]}
                </span>
                <span className="px-1.5 text-muted-foreground">:</span>
                <span key={`b${now.score[foe]}`} className="animate-score">
                  {now.score[foe]}
                </span>
              </p>
              <p className="mt-1 min-w-16 text-[13px] font-bold tabular-nums text-gold">
                {shootout || now.pens[0] + now.pens[1] > 0
                  ? `Pens ${now.pens[me]}:${now.pens[foe]}`
                  : minute}
              </p>
            </div>
            {team1(foe, true)}
          </div>

          <div
            className="match-pitch mt-3"
            style={{ aspectRatio: SCENE_RATIO }}
            role="img"
            aria-label={`Live view: ${team.name} attack to the right, ${match.teams[foe].name} to the left`}
          >
            <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
            {now.call && <Call key={now.call.key} beat={now.call} match={match} />}
            {now.pause && !ended && (
              <div className="animate-fade-fast absolute inset-0 grid place-items-center bg-[#06100b]/60 text-center">
                <div>
                  <p className="font-display text-[11cqw] font-extrabold uppercase leading-none">
                    {BREAKS[now.pause.kind]}
                  </p>
                  <p className="mt-2 text-base font-semibold tabular-nums">
                    {wait
                      ? `Back in ${wait}`
                      : now.pause.kind === "half"
                        ? "A good time for a change"
                        : ""}
                  </p>
                </div>
              </div>
            )}
            {ended && (
              <div className="animate-fade-fast absolute inset-0 grid place-items-center bg-[#06100b]/60">
                <p className="font-display text-[11cqw] font-extrabold uppercase leading-none">
                  Full time
                </p>
              </div>
            )}
          </div>
          <p className="mt-1.5 min-h-5 text-[13px] text-muted-foreground" aria-live="polite">
            {offline
              ? "Connection problem. The match goes on, trying to catch up."
              : view.away
                ? `${view.names[1 - view.seat]} seems to be away. Their plan plays on.`
                : `You attack to the right.`}
          </p>
          <div className="mt-2 hidden max-h-[17rem] overflow-y-auto lg:block">
            <Feed lines={lines} match={match} />
          </div>
        </div>

        <div className="pb-6">
          <div
            role="tablist"
            aria-label="Match controls"
            className={`grid gap-1 rounded-lg border border-border bg-background/60 p-1 ${bench ? "grid-cols-3 lg:grid-cols-2" : "grid-cols-2 lg:hidden"}`}
          >
            {tabs.map(([id, label]) => (
              <button
                key={id}
                role="tab"
                aria-selected={tab === id}
                onClick={() => setTab(id)}
                className={`min-h-11 rounded-md text-sm font-bold ${id === "feed" ? "lg:hidden" : ""} ${tab === id ? "bg-gold text-primary-foreground" : "text-foreground/85"}`}
              >
                {label}
              </button>
            ))}
          </div>
          <div className="mt-3" role="tabpanel">
            {tab === "subs" && bench && view.mine && (
              <Subs team={team} view={bench.view} send={bench.send} over={over} />
            )}
            {tab === "plan" && (
              <>
                <TacticsBoard
                  value={tactics}
                  onChange={plan}
                  disabled={over}
                  hints={false}
                  suit={suit?.(tactics, view.mine?.xi ?? view.setup!.xi)}
                />
                <p className="mt-3 text-[13px] text-muted-foreground">
                  Changes reach the pitch within a few minutes of play.
                </p>
                {error && (
                  <p role="alert" className="mt-1 text-[13px] text-destructive">
                    {error}
                  </p>
                )}
              </>
            )}
            {tab === "feed" && <Feed lines={lines} match={match} />}
          </div>
        </div>
      </div>
    </Frame>
  );
}
