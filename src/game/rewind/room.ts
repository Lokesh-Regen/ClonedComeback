import { simulate } from "./engine";
import { MATCH_BY_ID, dealMatch } from "./matches";
import { SHAPES, realSetup, validXi } from "./tactics";
import type {
  Attack, Command, Defence, Mood, OnPitch, PlayerLine, RMatch, Setup, Shape, Side, Simulation,
  Tactics, TeamStats, Tick,
} from "./types";

/**
 * The room as the server keeps it, and the part of it each player may see. Everything here is
 * pure: the time and the random numbers come in from outside.
 */

export const PICK_MS = 45_000;
export const TACTICS_MS = 120_000;
/** The coin toss is shown before the tactics clock really bites. */
export const TOSS_MS = 4_000;
export const KICKOFF_MS = 5_000;
/** Minutes are sent this long before they are played, to cover a slow connection. */
const AHEAD_MS = 1_600;
/** A substitution lands on the first minute nobody has been sent yet. */
const LANDING_MS = 700;
const SEEN_EVERY_MS = 5_000;
export const AWAY_MS = 16_000;

export interface Player {
  device: string;
  name: string;
  seen: number;
}

export interface RewindRoom {
  code: string;
  phase: "lobby" | "pick" | "tactics" | "live";
  players: [Player, Player | null];
  /** The host's choice for the next match; null means a surprise. */
  chosen: string | null;
  seen: string[];
  round: number;
  matchId: string | null;
  seed: number;
  /** By seat: 0 host, 1 guest. */
  picks: [Side | null, Side | null];
  other: [boolean, boolean];
  /** The team each seat plays. */
  sides: [Side, Side] | null;
  toss: boolean;
  ready: [boolean, boolean];
  /** By team. */
  setups: [Setup | null, Setup | null];
  deadline: number | null;
  kickoffAt: number | null;
  commands: Command[];
  again: [boolean, boolean];
}

export type Action =
  | { type: "choose"; matchId: string | null }
  | { type: "deal" }
  | { type: "pick"; side: Side }
  | { type: "other" }
  | { type: "setup"; setup: Setup; ready: boolean }
  | { type: "sub"; out: number; in: number }
  | { type: "tactics"; tactics: Tactics }
  | { type: "again" };

type Seat = 0 | 1;
export type Ctx = { now: number; random: () => number };

export const CODE_RE = /^[A-Z0-9]{6}$/;

export const newRoom = (code: string, player: Omit<Player, "seen">, now: number): RewindRoom => ({
  code,
  phase: "lobby",
  players: [{ ...player, seen: now }, null],
  chosen: null,
  seen: [],
  round: 0,
  matchId: null,
  seed: 0,
  picks: [null, null],
  other: [false, false],
  sides: null,
  toss: false,
  ready: [false, false],
  setups: [null, null],
  deadline: null,
  kickoffAt: null,
  commands: [],
  again: [false, false],
});

export const seatOf = (room: RewindRoom, device: string): Seat | null =>
  room.players[0].device === device ? 0 : room.players[1]?.device === device ? 1 : null;

const matchOf = (room: RewindRoom): RMatch => MATCH_BY_ID.get(room.matchId!)!;

export const simulateRoom = (room: RewindRoom): Simulation =>
  simulate(matchOf(room), room.setups as [Setup, Setup], room.commands, room.seed);

function deal(room: RewindRoom, ctx: Ctx): RewindRoom {
  const matchId = room.chosen && MATCH_BY_ID.has(room.chosen) ? room.chosen : dealMatch(room.seen, ctx.random);
  return {
    ...room,
    phase: "pick",
    chosen: null,
    seen: [...room.seen.filter((id) => id !== matchId), matchId].slice(-60),
    round: room.round + 1,
    matchId,
    seed: Math.floor(ctx.random() * 2 ** 31),
    picks: [null, null],
    other: [false, false],
    sides: null,
    toss: false,
    ready: [false, false],
    setups: [null, null],
    deadline: ctx.now + PICK_MS,
    kickoffAt: null,
    commands: [],
    again: [false, false],
  };
}

function settleTeams(room: RewindRoom, ctx: Ctx): RewindRoom {
  const [a, b] = room.picks;
  const clash = a !== null && a === b;
  const coin: Side = ctx.random() < 0.5 ? 0 : 1;
  const host: Side = a !== null && !clash ? a : b !== null && !clash ? ((1 - b) as Side) : coin;
  const m = matchOf(room);
  return {
    ...room,
    phase: "tactics",
    sides: [host, (1 - host) as Side],
    toss: clash || (a === null && b === null),
    ready: [false, false],
    setups: [realSetup(m.teams[0]), realSetup(m.teams[1])],
    deadline: ctx.now + TOSS_MS + TACTICS_MS,
  };
}

const kickOff = (room: RewindRoom, now: number): RewindRoom => ({
  ...room,
  phase: "live",
  deadline: null,
  kickoffAt: now + KICKOFF_MS,
});

/** Anything the clock does on its own. */
export function advance(room: RewindRoom, ctx: Ctx): RewindRoom {
  if (room.deadline === null || ctx.now < room.deadline) return room;
  if (room.phase === "pick") return settleTeams(room, ctx);
  if (room.phase === "tactics") return kickOff(room, ctx.now);
  return room;
}

export function joinRoom(room: RewindRoom, player: Omit<Player, "seen">, now: number): { room: RewindRoom; error?: string } {
  const seat = seatOf(room, player.device);
  if (seat !== null) return { room };
  if (room.players[1]) return { room, error: "This room already has two players." };
  return { room: { ...room, players: [room.players[0], { ...player, seen: now }] } };
}

export const set = <T,>(pair: [T, T], i: 0 | 1, v: T): [T, T] => (i === 0 ? [v, pair[1]] : [pair[0], v]);

export const validTactics = (t: Tactics) => !!SHAPES[t.shape];

/** The first minute that has not been sent to anyone. */
export function landingTick(sim: Simulation, sinceKickoff: number): Tick | null {
  const tick = sim.ticks.find((x) => x.start > sinceKickoff + AHEAD_MS + LANDING_MS);
  return tick?.phase === "play" ? tick : null;
}
const landing = (room: RewindRoom, now: number) => landingTick(simulateRoom(room), now - room.kickoffAt!);

/** Several quick changes before the same minute count as one. Null when somebody will not stop. */
export function withTactics(commands: Command[], side: Side, tick: Tick, t: Tactics): Command[] | null {
  const rest = commands.filter((c) => !(c.kind === "tactics" && c.side === side && c.at === tick.i));
  if (rest.length > 200) return null;
  return [...rest, { side, at: tick.i, kind: "tactics", shape: t.shape, attack: t.attack, defence: t.defence, mood: t.mood }];
}

export function act(before: RewindRoom, seat: Seat, action: Action, ctx: Ctx): { room: RewindRoom; error?: string } {
  const room = before;
  const fail = (error: string) => ({ room, error });
  const side = room.sides?.[seat];

  switch (action.type) {
    case "choose":
      if (seat !== 0 || room.phase !== "lobby") return fail("Only the host can choose the match.");
      if (action.matchId && !MATCH_BY_ID.has(action.matchId)) return fail("That match is not in the list.");
      return { room: { ...room, chosen: action.matchId } };

    case "deal":
      if (seat !== 0 || room.phase !== "lobby") return fail("Only the host can start.");
      if (!room.players[1]) return fail("Waiting for your opponent.");
      return { room: deal(room, ctx) };

    case "pick": {
      if (room.phase !== "pick") return fail("The teams are already set.");
      const next = { ...room, picks: set(room.picks, seat, action.side) };
      return { room: next.picks[0] !== null && next.picks[1] !== null ? settleTeams(next, ctx) : next };
    }

    case "other": {
      if (room.phase !== "pick") return fail("The teams are already set.");
      const next = { ...room, other: set(room.other, seat, true) };
      return { room: next.other[0] && next.other[1] ? deal(next, ctx) : next };
    }

    case "setup": {
      if (room.phase !== "tactics" || side === undefined) return fail("The match has started.");
      const { setup } = action;
      if (!validTactics(setup) || !validXi(matchOf(room).teams[side], setup.xi)) return fail("That line-up is not valid.");
      const next = { ...room, setups: set(room.setups, side, setup), ready: set(room.ready, seat, action.ready) };
      return { room: next.ready[0] && next.ready[1] ? kickOff(next, ctx.now) : next };
    }

    case "sub": {
      if (room.phase !== "live" || side === undefined) return fail("The match is not on.");
      const tick = landing(room, ctx.now);
      if (!tick) return fail("Too late for a change.");
      const next = { ...room, commands: [...room.commands, { side, at: tick.i, kind: "sub" as const, out: action.out, in: action.in }] };
      const made = simulateRoom(next).ticks[tick.i - 1]!.events.some(
        (e) => e.type === "sub" && e.side === side && e.who === action.out && e.other === action.in,
      );
      return made ? { room: next } : fail("That change is not possible.");
    }

    case "tactics": {
      if (room.phase !== "live" || side === undefined) return fail("The match is not on.");
      const tick = landing(room, ctx.now);
      if (!tick) return fail("Too late for a change.");
      if (!validTactics(action.tactics)) return fail("That plan is not valid.");
      const commands = withTactics(room.commands, side, tick, action.tactics);
      return commands ? { room: { ...room, commands } } : fail("Too many changes.");
    }

    case "again": {
      if (room.phase !== "live" || ctx.now < room.kickoffAt! + simulateRoom(room).end) return fail("The match is still on.");
      const next = { ...room, again: set(room.again, seat, true) };
      return { room: next.again[0] && next.again[1] ? deal(next, ctx) : next };
    }
  }
}

/** Mark the player as present, but not on every single refresh. */
export function touch<R extends Pick<RewindRoom, "players">>(room: R, seat: Seat, now: number): R {
  const me = room.players[seat]!;
  if (now - me.seen < SEEN_EVERY_MS) return room;
  const players: RewindRoom["players"] = [...room.players];
  players[seat] = { ...me, seen: now };
  return { ...room, players };
}

/* ---------- what one player may see ---------- */

/** The opponent's sheet shows where his players stand, not what his plan is called. */
export type SeenSheet = Pick<OnPitch, "xi" | "shape" | "defence">;

export interface LiveTick extends Tick {
  /** Only when a team sheet changed (and on the first minute sent). */
  sheets?: [SeenSheet, SeenSheet];
}

export interface FullTime {
  score: [number, number];
  pens: [number, number] | null;
  winner: Side;
  minutes: number;
  stats: [TeamStats, TeamStats];
  lines: [PlayerLine[], PlayerLine[]];
  best: { side: Side; id: number };
  start: [Tactics, Tactics];
  finish: [Tactics, Tactics];
}

export interface RewindView {
  code: string;
  phase: RewindRoom["phase"] | "done";
  round: number;
  seat: Seat;
  names: [string, string | null];
  away: boolean;
  chosen: string | null;
  matchId: string | null;
  myPick: Side | null;
  theyPicked: boolean;
  other: { me: boolean; them: boolean };
  side: Side | null;
  toss: boolean;
  setup: Setup | null;
  ready: { me: boolean; them: boolean };
  deadline: number | null;
  kickoffAt: number | null;
  /** New minutes since the last answer. */
  ticks: LiveTick[];
  /** My energy by squad index, my plan, changes left and changes on their way. */
  mine: {
    energy: number[];
    tactics: Tactics;
    xi: number[];
    subs: number;
    pending: Command[];
    /** Everyone who has been on the pitch. */
    used: number[];
  } | null;
  result: FullTime | null;
  again: { me: boolean; them: boolean };
}

const plan = ({ shape, attack, defence, mood }: Tactics): Tactics => ({ shape, attack, defence, mood });
const seen = ({ xi, shape, defence }: OnPitch): SeenSheet => ({ xi, shape, defence });

export function viewFor(room: RewindRoom, seat: Seat, since: number, now: number): RewindView {
  const foe = (1 - seat) as Seat;
  const side = room.sides?.[seat] ?? null;
  const live = room.phase === "live" && side !== null;
  const view: RewindView = {
    code: room.code,
    phase: room.phase,
    round: room.round,
    seat,
    names: [room.players[0].name, room.players[1]?.name ?? null],
    away: !!room.players[foe] && now - room.players[foe]!.seen > AWAY_MS,
    chosen: room.chosen,
    matchId: room.matchId,
    myPick: room.picks[seat],
    theyPicked: room.picks[foe] !== null,
    other: { me: room.other[seat], them: room.other[foe] },
    side,
    toss: room.toss,
    setup: side === null ? null : room.setups[side],
    ready: { me: room.ready[seat], them: room.ready[foe] },
    deadline: room.deadline,
    kickoffAt: room.kickoffAt,
    ticks: [],
    mine: null,
    result: null,
    again: { me: room.again[seat], them: room.again[foe] },
  };
  if (!live) return view;
  const { done, ...parts } = livePart(simulateRoom(room), room, side, since, now);
  return { ...view, ...parts, phase: done ? "done" : view.phase };
}

/** The part of a view that belongs to a match being played. */
export function livePart(
  sim: Simulation,
  room: Pick<RewindRoom, "setups" | "commands" | "kickoffAt">,
  side: Side,
  since: number,
  now: number,
): Pick<RewindView, "ticks" | "mine" | "result"> & { done: boolean } {
  const view: ReturnType<typeof livePart> = { ticks: [], mine: null, result: null, done: false };
  const t = now - room.kickoffAt!;
  const sent = sim.ticks.filter((x) => x.start <= t + AHEAD_MS);
  view.ticks = sent.slice(Math.max(0, since)).map((tick, n) => {
    const i = tick.i - 1;
    const now2 = sim.sheets[i]!;
    const old = i > 0 ? sim.sheets[i - 1]! : null;
    const same = old && n > 0 && JSON.stringify(old.map(seen)) === JSON.stringify(now2.map(seen));
    return same ? tick : { ...tick, sheets: [seen(now2[0]), seen(now2[1])] };
  });
  // The plan the player sees is the newest one he asked for, even if it lands in a moment.
  const at = Math.max(0, sent.length - 1);
  const ahead = Math.min(sim.ticks.length - 1, at + 1);
  const latest = room.commands.some((c) => c.side === side && c.at > sent.length) ? ahead : at;
  const sheet = sim.sheets[latest]![side];
  const used = new Set(room.setups[side]!.xi);
  for (const c of room.commands) if (c.side === side && c.kind === "sub") used.add(c.in);
  view.mine = {
    energy: sim.energy[at]![side].map(Math.round),
    tactics: plan(sheet),
    xi: sheet.xi,
    subs: sim.subsUsed[latest]![side],
    pending: room.commands.filter((c) => c.side === side && c.at > sent.length),
    used: [...used],
  };
  if (t >= sim.end) {
    view.done = true;
    const last = sim.sheets.at(-1)!;
    view.result = {
      score: sim.score, pens: sim.pens, winner: sim.winner, minutes: sim.minutes,
      stats: sim.stats, lines: sim.lines, best: sim.best,
      start: [plan(room.setups[0]!), plan(room.setups[1]!)],
      finish: [plan(last[0]), plan(last[1])],
    };
  }
  return view;
}

export type { Attack, Defence, Mood, Shape };
