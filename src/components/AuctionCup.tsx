import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Link } from "@tanstack/react-router";
import { Eye, Trophy } from "lucide-react";
import { TickerTape } from "@/components/Football";
import { ScorerList, Section, Shell, Stat } from "@/components/GameUI";
import { MatchBroadcast } from "@/components/MatchBroadcast";
import { AuctionManagerLineups } from "@/components/AuctionManagerLineups";
import { Pitch } from "@/components/Pitch";
import { auctionStrengthOf, type AuctionSide, type AuctionState } from "@/game/auction";
import { auctionSeats } from "@/game/auction/seats";
import {
  buildCup,
  cupPhaseAt,
  cupTable,
  cupWithResultOverrides,
  matchMinutes,
  type Cup,
  type CupMatch,
  type CupPhase,
} from "@/game/auction/cup";
import { AuctionHalftimePicker } from "@/components/AuctionHalftimePicker";
import { buildFilm, filmMsAtMinute } from "@/game/matchFilm";
import {
  cupMatchSeed,
  auctionFirstHalfEvents,
  defaultAuctionHalftime,
  mergeHalftimeEvents,
  mergeHalftimeView,
  simulateAuctionMatch,
} from "@/game/auction";
import {
  clearHalftimeLocal,
  loadHalftimeLocal,
  markHalftimeLocalOpen,
  saveHalftimeLocalChoice,
} from "@/game/auction/halftimeLocal";
import { fromPerspective } from "@/game/versus";
import { auctionSeatNames, roomAuctionPlayerCount } from "@/lib/auctionRoom";
import {
  fetchAuctionSnapshot,
  getDeviceId,
  halftimeChoose,
  halftimeOpen,
  halftimeSnapshot,
  restartAuction,
  type Room,
} from "@/lib/multiplayer";
import type { HalftimeView } from "@/lib/halftime.functions";
import { refreshHalftimeView, useAiHalftimeHost } from "@/hooks/useAiHalftimeHost";
import { keepSame, secondHalfStartMs, useCupHalftimeSlip } from "@/hooks/useHalftimeFilmPause";

type Names = Record<AuctionSide, string>;
type Loaded = { state: AuctionState; side: AuctionSide; offset: number };

/** Everything after a 3 or 4 player auction: the draw, every match for everyone, the champion. */
export function AuctionCup({ room, onRestart }: { room: Room; onRestart: (room: Room) => void }) {
  const [loaded, setLoaded] = useState<Loaded | null>(null);

  useEffect(() => {
    let stop = false;
    let retry: ReturnType<typeof setTimeout>;
    const load = async () => {
      const { state, side, now } = await fetchAuctionSnapshot(room.id, room.generation);
      if (stop) return;
      if (state?.completedAt && side && now) setLoaded({ state, side, offset: now - Date.now() });
      else retry = setTimeout(() => void load(), 1500);
    };
    void load();
    return () => {
      stop = true;
      clearTimeout(retry);
    };
  }, [room.id, room.generation]);

  if (!loaded) {
    return (
      <Shell>
        <p className="text-sm text-muted-foreground">Making the draw…</p>
      </Shell>
    );
  }
  return <CupRoom room={room} loaded={loaded} onRestart={onRestart} />;
}

function CupRoom({
  room,
  loaded,
  onRestart,
}: {
  room: Room;
  loaded: Loaded;
  onRestart: (room: Room) => void;
}) {
  const { state, side, offset } = loaded;
  const names = useMemo(() => auctionSeatNames(room), [room]);
  const lineupSides = useMemo(
    () => auctionSeats(roomAuctionPlayerCount(room) === 4 ? 4 : 3),
    [room.auction_player_count],
  );
  const cup = useMemo(
    () =>
      buildCup(
        state.squads,
        roomAuctionPlayerCount(room) === 4 ? 4 : 3,
        `${room.id}:${room.generation}`,
      ),
    [state, room.id, room.generation, room.auction_player_count],
  );
  const completedAt = state.completedAt!;
  const clock = useCallback(() => Date.now() + offset - completedAt, [offset, completedAt]);

  const [resultOverrides, setResultOverrides] = useState<Record<number, import("@/game/versus").VersusResult>>({});
  const roomSeed = `${room.id}:${room.generation}`;
  const displayCup = useMemo(
    () => cupWithResultOverrides(cup, state.squads, roomSeed, resultOverrides),
    [cup, state.squads, roomSeed, resultOverrides],
  );

  const [phase, setPhase] = useState<CupPhase>(() => cupPhaseAt(displayCup, clock()));
  useEffect(() => {
    const id = setInterval(() => {
      const next = cupPhaseAt(displayCup, clock());
      setPhase((p) => (JSON.stringify(p) === JSON.stringify(next) ? p : next));
    }, 100);
    return () => clearInterval(id);
  }, [displayCup, clock]);

  if (phase.type === "draw") {
    return (
      <Shell wide>
        <div className="animate-screen">
          <h1 className="font-display text-5xl font-bold">
            {cup.format === "league" ? "The fixtures" : "The draw"}
          </h1>
          <p className="mt-2 text-sm text-foreground/90">
            {cup.format === "league"
              ? "Everyone plays everyone once. Win for 3 points, draw for 1. Top of the table is champion."
              : "Drawn at random. Win your semi-final to reach the final."}
          </p>
          <div className="mt-6">
            <AuctionManagerLineups
              names={names}
              squads={state.squads}
              sides={lineupSides}
              me={side}
              sectionTitle="Every manager's XI"
            />
          </div>
          <div className="mt-6">
            {cup.format === "league" ? (
              <Fixtures cup={cup} names={names} me={side} />
            ) : (
              <Bracket cup={cup} played={0} names={names} me={side} />
            )}
          </div>
          <Countdown label={cup.matches[0]!.label} until={phase.until} clock={clock} />
        </div>
      </Shell>
    );
  }

  if (phase.type === "match") {
    return (
      <CupMatchView
        key={phase.index}
        cup={displayCup}
        match={displayCup.matches[phase.index]!}
        matchIndex={phase.index}
        room={room}
        names={names}
        me={side}
        state={state}
        clock={clock}
        roomSeed={`${room.id}:${room.generation}`}
        onResult={(index, result) =>
          setResultOverrides((prev) => ({ ...prev, [index]: result }))
        }
      />
    );
  }

  if (phase.type === "break") {
    const match = displayCup.matches[phase.index]!;
    const next = displayCup.matches[phase.index + 1]!;
    return (
      <Shell>
        <div key={phase.index} className="animate-screen">
          <p className="text-center text-sm font-semibold text-gold">{match.label}</p>
          <h1 className="mt-1 text-center font-display text-5xl font-bold [overflow-wrap:anywhere]">
            {headline(match, names, side)}
          </h1>
          <ResultCard match={match} names={names} />
          <div className="mt-6">
            <Standings cup={displayCup} played={phase.index + 1} names={names} me={side} />
          </div>
          <Countdown
            label={`${next.label}: ${names[next.home]} v ${names[next.away]}`}
            until={phase.until}
            clock={clock}
          />
        </div>
      </Shell>
    );
  }

  return (
    <CupEnd room={room} cup={displayCup} state={state} names={names} me={side} onRestart={onRestart} />
  );
}

function headline(match: CupMatch, names: Names, me: AuctionSide) {
  if (!match.winner) return "Honours even";
  const mine = match.winner === me;
  const who = mine ? "You" : names[match.winner];
  if (match.stage === "semi") return `${who} ${mine ? "reach" : "reaches"} the final`;
  return `${who} ${mine ? "win" : "wins"}`;
}

/** True once this side has lost a knockout match before the given one. */
const isOut = (cup: Cup, match: CupMatch, side: AuctionSide) =>
  cup.format === "knockout" &&
  cup.matches
    .slice(0, cup.matches.indexOf(match))
    .some((m) => (m.home === side || m.away === side) && m.winner !== side);

function CupMatchView({
  cup,
  match,
  matchIndex,
  room,
  roomSeed,
  names,
  me,
  state,
  clock,
  onResult,
}: {
  cup: Cup;
  match: CupMatch;
  matchIndex: number;
  room: Room;
  roomSeed: string;
  names: Names;
  me: AuctionSide;
  state: AuctionState;
  clock: () => number;
  onResult: (index: number, result: import("@/game/versus").VersusResult) => void;
}) {
  const playing = match.home === me || match.away === me;
  const view = match.away === me ? "away" : "home";
  const [ours, theirs] = view === "home" ? [match.home, match.away] : [match.away, match.home];
  const us = useMemo(() => ({ name: names[ours], squad: state.squads[ours] }), [names, ours, state]);
  const them = useMemo(
    () => ({ name: names[theirs], squad: state.squads[theirs] }),
    [names, theirs, state],
  );
  const [htView, setHtView] = useState<HalftimeView | null>(null);
  const [htHold, setHtHold] = useState(false);
  const htOpened = useRef(false);
  const htApplied = useRef(false);
  const htSlipMs = useRef(0);
  const [htResolved, setHtResolved] = useState(false);
  const [events, setEvents] = useState(() =>
    auctionFirstHalfEvents(fromPerspective(match.result, view).events),
  );
  useEffect(() => {
    if (!htResolved) {
      if (!htOpened.current) setEvents(auctionFirstHalfEvents(fromPerspective(match.result, view).events));
      return;
    }
    setEvents(keepSame(fromPerspective(match.result, view).events));
  }, [match.result, view, htResolved]);
  const total = useMemo(() => {
    const last = events.reduce((m, e) => Math.max(m, e.minute), 90);
    return last > 90 ? 120 : matchMinutes(match.result);
  }, [events, match.result]);
  const film = useMemo(() => buildFilm(events, total, us, them), [events, total, us, them]);
  const htFilmMs = useMemo(() => filmMsAtMinute(film, 45), [film]);
  const matchKey = `cup:${matchIndex}`;
  const matchSeed = cupMatchSeed(roomSeed, matchIndex);
  const clientHtOpenedAt = useRef<number | null>(null);
  const applyHtView = useCallback(
    (server: HalftimeView | null) => {
      if (htApplied.current) return;
      const local = loadHalftimeLocal(room.id, room.generation, matchKey);
      const playerSide = playing ? me : null;
      setHtView(
        mergeHalftimeView(
          server,
          local,
          clientHtOpenedAt.current,
          match.home,
          match.away,
          playerSide,
        ),
      );
    },
    [room.id, room.generation, matchKey, match.home, match.away, playing, me],
  );
  const refreshHt = useCallback(() => {
    void refreshHalftimeView(room.id, room.generation, matchKey, match.home, match.away)
      .then(applyHtView)
      .catch(() => applyHtView(null));
  }, [room.id, room.generation, matchKey, match.home, match.away, applyHtView]);

  useEffect(() => {
    htOpened.current = false;
    htApplied.current = false;
    htSlipMs.current = 0;
    setHtResolved(false);
    setHtHold(false);
    setHtView(null);
    clientHtOpenedAt.current = null;
    clearHalftimeLocal(room.id, room.generation, matchKey);
  }, [matchIndex, matchSeed, room.generation, room.id, matchKey]);

  useCupHalftimeSlip(htHold, htSlipMs);

  const filmClock = useCallback(() => {
    let raw = Math.min(film.end, Math.max(0, clock() - match.start - htSlipMs.current));
    // Nothing after 45' is known until both have picked.
    if (!htResolved) raw = Math.min(raw, htFilmMs);
    return raw;
  }, [film, clock, match, htResolved, htFilmMs]);

  useEffect(() => {
    const tick = () => {
      const ms = Math.min(film.end, Math.max(0, clock() - match.start - htSlipMs.current));
      if (ms >= htFilmMs && !htOpened.current) {
        htOpened.current = true;
        if (ms > htFilmMs) htSlipMs.current += ms - htFilmMs;
        clientHtOpenedAt.current = Date.now();
        markHalftimeLocalOpen(room.id, room.generation, matchKey);
        setHtHold(true);
        void halftimeOpen(room.id, room.generation, matchKey, match.home, match.away)
          .then(applyHtView)
          .catch(() => refreshHt());
      }
    };
    const id = setInterval(tick, 200);
    return () => clearInterval(id);
  }, [clock, match, htFilmMs, room.id, room.generation, matchKey, match.home, match.away, film.end, applyHtView, refreshHt]);

  useEffect(() => {
    if (!htHold) return;
    refreshHt();
    const id = setInterval(refreshHt, 500);
    return () => clearInterval(id);
  }, [refreshHt, htHold]);

  const htOpenedAt = htView?.openedAt ?? clientHtOpenedAt.current;
  const htPickMs = htView?.pickMs ?? 10_000;
  const htLocked =
    Boolean(htView?.locked) ||
    (htOpenedAt != null && Date.now() >= htOpenedAt + htPickMs);

  useEffect(() => {
    if (!htLocked || htApplied.current) return;
    htApplied.current = true;
    const homeSquad = state.squads[match.home];
    const awaySquad = state.squads[match.away];
    const preview = simulateAuctionMatch(homeSquad, awaySquad, matchSeed, {
      allowDraw: match.stage === "league",
      halftime: defaultAuctionHalftime(),
    });
    const resolved = simulateAuctionMatch(homeSquad, awaySquad, matchSeed, {
      allowDraw: match.stage === "league",
      halftime: { home: htView?.home ?? "balanced", away: htView?.away ?? "balanced" },
    });
    const merged = { ...resolved, events: mergeHalftimeEvents(preview, resolved) };
    onResult(matchIndex, merged);
    const next = fromPerspective(merged, view).events;
    setEvents(next);
    htSlipMs.current = clock() - match.start - secondHalfStartMs(next, us, them);
    setHtHold(false);
    setHtResolved(true);
  }, [htLocked, htView, state.squads, match, matchSeed, matchIndex, onResult, view, clock, us, them]);

  const htSecondsLeft =
    htOpenedAt != null ? Math.ceil((htOpenedAt + htPickMs - Date.now()) / 1000) : 10;

  const atBreak = events[events.length - 1];
  useAiHalftimeHost({
    room,
    matchKey,
    homeSide: match.home,
    awaySide: match.away,
    windowOpen: Boolean(htHold),
    score: view === "home" ? [atBreak?.us ?? 0, atBreak?.them ?? 0] : [atBreak?.them ?? 0, atBreak?.us ?? 0],
    onView: refreshHt,
  });

  return (
    <Shell wide>
      {!playing && (
        <p className="mb-3 flex items-center justify-center gap-2 text-sm font-semibold text-foreground">
          <Eye aria-hidden="true" className="h-4 w-4 text-gold" />
          {isOut(cup, match, me) ? "You're out. Watch who takes the title." : "You're watching this one."}
        </p>
      )}
      <MatchBroadcast
        film={film}
        clock={filmClock}
        events={events}
        us={us}
        them={them}
        heading={(minute, ended) => `${match.label} · ${ended ? "Full time" : `${minute}'`}`}
        subline={() => `${us.name} vs ${them.name}`}
        pitchOverlay={
          htHold ? (
            <AuctionHalftimePicker
              secondsLeft={htSecondsLeft}
              mine={htView?.mine ?? null}
              opp={htView?.opp ?? null}
              locked={htLocked}
              canPick={playing}
              visible={playing && !htView?.mine}
              onPick={async (choice) => {
                saveHalftimeLocalChoice(room.id, room.generation, matchKey, me, choice);
                applyHtView(null);
                try {
                  const server = await halftimeChoose(
                    room.id,
                    room.generation,
                    matchKey,
                    match.home,
                    match.away,
                    choice,
                  );
                  applyHtView(server);
                } catch {
                  refreshHt();
                }
              }}
            />
          ) : undefined
        }
      />
    </Shell>
  );
}

function CupEnd({
  room,
  cup,
  state,
  names,
  me,
  onRestart,
}: {
  room: Room;
  cup: Cup;
  state: AuctionState;
  names: Names;
  me: AuctionSide;
  onRestart: (room: Room) => void;
}) {
  const [sheet, setSheet] = useState<AuctionSide>(cup.champion);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const locked = useRef(false);
  const mine = cup.champion === me;
  const last = cup.matches[cup.matches.length - 1]!;

  const again = async () => {
    if (locked.current) return;
    locked.current = true;
    setBusy(true);
    const res = await restartAuction(room);
    locked.current = false;
    setBusy(false);
    if (res.room) onRestart(res.room);
    else setError(res.error ?? null);
  };

  return (
    <Shell>
      <TickerTape />
      <div className="animate-screen text-center">
        <Trophy aria-hidden="true" strokeWidth={1.5} className="mx-auto h-20 w-20 text-gold" />
        <p className="mt-3 text-sm font-semibold text-gold">
          {cup.format === "league" ? "League champion" : "Knockout champion"}
        </p>
        <h1 className="mt-1 font-display text-6xl font-black leading-none [overflow-wrap:anywhere]">
          {names[cup.champion]}
        </h1>
        <p className="mt-3 text-sm text-foreground/90">
          {mine
            ? "That's you. The trophy is yours."
            : cup.format === "league"
              ? "Top of the table when it mattered."
              : `Beat ${names[last.winner === last.home ? last.away : last.home]} in the final.`}
        </p>
      </div>

      <div className="mt-8">
        <Standings cup={cup} played={cup.matches.length} names={names} me={me} />
      </div>

      <Section title="Every match">
        <div className="space-y-3">
          {cup.matches.map((m) => (
            <div key={m.label}>
              <p className="text-sm font-semibold text-gold">{m.label}</p>
              <ResultCard match={m} names={names} compact />
            </div>
          ))}
        </div>
      </Section>

      <Section title="The teams">
        <div
          className={`glass-card mb-3 grid gap-1 rounded-lg p-1 ${cup.draw.length === 4 ? "grid-cols-2 sm:grid-cols-4" : "grid-cols-3"}`}
        >
          {cup.draw.map((s) => (
            <button
              key={s}
              type="button"
              aria-pressed={sheet === s}
              onClick={() => setSheet(s)}
              className={`min-h-11 min-w-0 truncate rounded-md px-1 text-[13px] font-semibold transition-colors ${
                sheet === s ? "bg-gold text-primary-foreground" : "text-muted-foreground"
              }`}
            >
              {names[s]}
            </button>
          ))}
        </div>
        <TeamSheet state={state} side={sheet} />
      </Section>

      <div className="mt-10 space-y-3">
        {me === "host" ? (
          <button
            type="button"
            disabled={busy}
            onClick={() => void again()}
            className="btn-gold w-full rounded-md py-4 font-display text-lg font-bold uppercase"
          >
            New auction, same players
          </button>
        ) : (
          <p className="text-center text-sm text-muted-foreground">
            Stay here if {names.host} starts another auction.
          </p>
        )}
        {error && <p className="text-center text-sm text-destructive">{error}</p>}
        <Link
          to="/"
          reloadDocument
          className="btn-ghost-gold block rounded-md py-3 text-center text-[13px] font-medium uppercase"
        >
          Home
        </Link>
      </div>
    </Shell>
  );
}

/* ---------------- pieces ---------------- */

function Countdown({
  label,
  until,
  clock,
}: {
  label: string;
  until: number;
  clock: () => number;
}) {
  const read = () => Math.max(0, Math.ceil((until - clock()) / 1000));
  const [left, setLeft] = useState(read);
  useEffect(() => {
    const id = setInterval(() => setLeft(read()), 200);
    return () => clearInterval(id);
  }, [until, clock]);
  return (
    <div className="glass-card mt-6 rounded-md px-3 py-4 text-center">
      <p className="text-sm text-muted-foreground [overflow-wrap:anywhere]">{label}</p>
      <p className="font-display text-6xl font-bold tabular-nums">{left}</p>
    </div>
  );
}

function TeamSheet({ state, side }: { state: AuctionState; side: AuctionSide }) {
  const strength = useMemo(() => auctionStrengthOf(state.squads[side]), [state, side]);
  return (
    <>
      <Pitch squad={state.squads[side]} auction />
      <div className="mt-4 grid grid-cols-2 gap-3">
        <Stat label="Team Rating" value={strength.rating} />
        <Stat label="Chemistry" value={strength.chem} />
      </div>
    </>
  );
}

function ResultCard({
  match,
  names,
  compact = false,
}: {
  match: CupMatch;
  names: Names;
  compact?: boolean;
}) {
  const r = match.result;
  return (
    <div className={`glass-card rounded-xl text-center ${compact ? "mt-1.5 p-3" : "mt-6 p-5"}`}>
      <div className="flex items-center justify-center gap-3">
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">{names[match.home]}</span>
        <span
          className={`whitespace-nowrap font-display font-bold tabular-nums ${compact ? "text-4xl" : "text-6xl"}`}
        >
          {r.home} – {r.away}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-semibold">{names[match.away]}</span>
      </div>
      {r.shootout ? (
        <p className="mt-1 text-sm text-gold">
          {names[match.winner!]} {Math.max(r.shootout.home, r.shootout.away)}–
          {Math.min(r.shootout.home, r.shootout.away)} on penalties
        </p>
      ) : r.extraTime ? (
        <p className="mt-1 text-sm text-gold">After extra time</p>
      ) : null}
      <div className={`grid grid-cols-2 gap-4 text-left ${compact ? "mt-2" : "mt-4"}`}>
        <ScorerList title={names[match.home]} lines={r.homeScorers} />
        <ScorerList title={names[match.away]} lines={r.awayScorers} />
      </div>
    </div>
  );
}

function Fixtures({ cup, names, me }: { cup: Cup; names: Names; me: AuctionSide }) {
  return (
    <ol className="space-y-2">
      {cup.matches.map((m, i) => (
        <li
          key={m.label}
          style={{ animationDelay: `${i * 70}ms` }}
          className="glass-card animate-screen flex items-center gap-3 rounded-lg px-4 py-3"
        >
          <span className="w-4 font-display text-lg text-gold">{i + 1}</span>
          <Team side={m.home} names={names} me={me} className="flex-1 text-right" />
          <span className="text-sm text-muted-foreground">v</span>
          <Team side={m.away} names={names} me={me} className="flex-1" />
        </li>
      ))}
    </ol>
  );
}

function Team({
  side,
  names,
  me,
  className = "",
}: {
  side: AuctionSide;
  names: Names;
  me: AuctionSide;
  className?: string;
}) {
  return (
    <span
      className={`min-w-0 truncate text-sm font-semibold ${side === me ? "text-gold" : ""} ${className}`}
    >
      {names[side]}
    </span>
  );
}

function Standings(props: { cup: Cup; played: number; names: Names; me: AuctionSide }) {
  return props.cup.format === "league" ? <Table {...props} /> : <Bracket {...props} />;
}

function Table({
  cup,
  played,
  names,
  me,
}: {
  cup: Cup;
  played: number;
  names: Names;
  me: AuctionSide;
}) {
  const rows = cupTable(cup.draw, cup.matches.slice(0, played));
  const over = played === cup.matches.length;
  return (
    <div className="glass-card rounded-xl px-3 py-2">
      <table className="w-full table-fixed text-center text-sm tabular-nums">
        <caption className="sr-only">League table</caption>
        <thead className="text-xs text-muted-foreground">
          <tr className="[&>th]:py-2 [&>th]:font-medium">
            <th scope="col" className="w-[34%] text-left">Team</th>
            {[
              ["P", "Played"],
              ["W", "Won"],
              ["D", "Drawn"],
              ["L", "Lost"],
              ["GD", "Goal difference"],
              ["Pts", "Points"],
            ].map(([short, long]) => (
              <th key={short} scope="col">
                <abbr title={long} className="no-underline">
                  {short}
                </abbr>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {rows.map((r, i) => {
            const gd = r.goalsFor - r.goalsAgainst;
            return (
              <tr
                key={r.side}
                className={`border-t border-border/60 [&>td]:py-2.5 ${over && i === 0 ? "bg-gold/15" : ""}`}
              >
                <th scope="row" className="truncate py-2.5 text-left font-semibold">
                  <span className="mr-1.5 font-display text-gold">{i + 1}</span>
                  <span className={r.side === me ? "text-gold" : ""}>{names[r.side]}</span>
                </th>
                <td>{r.played}</td>
                <td>{r.won}</td>
                <td>{r.drawn}</td>
                <td>{r.lost}</td>
                <td>{gd > 0 ? `+${gd}` : gd}</td>
                <td className="font-display text-xl font-bold">{r.points}</td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

function Bracket({
  cup,
  played,
  names,
  me,
}: {
  cup: Cup;
  played: number;
  names: Names;
  me: AuctionSide;
}) {
  const box = (i: number) => {
    const m = cup.matches[i]!;
    const done = played > i;
    const pens = m.result.shootout;
    const row = (home: boolean) => {
      const side = home ? m.home : m.away;
      // The finalists are only known once their semi-final has been played.
      const known = m.stage !== "final" || played > (home ? 0 : 1);
      const lost = done && m.winner !== side;
      return (
        <div
          key={home ? "home" : "away"}
          className={`flex min-h-10 items-center gap-2 px-2.5 ${home ? "border-b border-border/60" : ""} ${lost ? "opacity-55" : ""}`}
        >
          {known ? (
            <Team side={side} names={names} me={me} className="flex-1" />
          ) : (
            <span className="min-w-0 flex-1 truncate text-xs text-muted-foreground">
              Winner {home ? 1 : 2}
            </span>
          )}
          {done && (
            <span className="font-display text-xl font-bold tabular-nums">
              {home ? m.result.home : m.result.away}
              {pens && (
                <span className="ml-1 text-sm text-gold">({home ? pens.home : pens.away})</span>
              )}
            </span>
          )}
        </div>
      );
    };
    return (
      <div className="animate-screen" style={{ animationDelay: `${i * 110}ms` }}>
        <p className="mb-1 text-xs font-semibold text-gold">{m.label}</p>
        <div className="glass-card overflow-hidden rounded-lg">
          {row(true)}
          {row(false)}
        </div>
      </div>
    );
  };
  return (
    <div className="grid grid-cols-[1fr_1.25rem_1fr] items-center">
      <div className="space-y-4">
        {box(0)}
        {box(1)}
      </div>
      <svg
        viewBox="0 0 20 100"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="h-full w-full text-foreground/40"
      >
        <path
          d="M0 28H10V78H0M10 54H20"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.5"
          vectorEffect="non-scaling-stroke"
        />
      </svg>
      {box(2)}
    </div>
  );
}
