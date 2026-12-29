import { simulate } from "@/game/rewind/engine";
import {
  AWAY_MS,
  KICKOFF_MS,
  landingTick,
  livePart,
  set,
  validTactics,
  withTactics,
  type Ctx,
  type Player,
  type RewindView,
} from "@/game/rewind/room";
import { validXi } from "@/game/rewind/tactics";
import type { Command, Setup, Tactics } from "@/game/rewind/types";
import { PICKS, bestCard, dealCards, placeFor, type Xi } from "./draft";
import { bestMatch, firstSetup } from "./match";
import { PLAYER_BY_ID } from "./pool";
import { TEAMS, type Kind } from "./teams";

/** Best XI as the server keeps it. Pure, like the Rewind 90 room it borrows the match from. */

export const REVEAL_MS = 5_500;
export const PICK_MS = 25_000;
/** Somebody who left does not hold the other one up. */
const AWAY_PICK_MS = 2_500;
export const PLAN_MS = 90_000;

type Seat = 0 | 1;

export interface Draft {
  xi: Xi;
  /** The three cards on the table; empty when the eleven is complete. */
  cards: string[];
  seen: string[];
  last: string | null;
  deadline: number;
}

export interface BestRoom {
  code: string;
  phase: "lobby" | "draft" | "tactics" | "live";
  players: [Player, Player | null];
  /** What the host asked for; null means a surprise. */
  kind: Kind | null;
  round: number;
  /** Teams of the last few matches, so they do not come straight back. */
  recent: string[];
  teams: [string, string] | null;
  seed: number;
  drafts: [Draft, Draft] | null;
  setups: [Setup | null, Setup | null];
  ready: [boolean, boolean];
  /** End of the reveal, then of the planning. */
  deadline: number | null;
  kickoffAt: number | null;
  commands: Command[];
  again: [boolean, boolean];
}

export type BestAction =
  | { type: "kind"; kind: Kind | null }
  | { type: "deal" }
  | { type: "take"; id: string }
  | { type: "setup"; setup: Setup; ready: boolean }
  | { type: "tactics"; tactics: Tactics }
  | { type: "again" };

type Result = { room: BestRoom; error?: string };

export const newRoom = (code: string, player: Omit<Player, "seen">, now: number): BestRoom => ({
  code,
  phase: "lobby",
  players: [{ ...player, seen: now }, null],
  kind: null,
  round: 0,
  recent: [],
  teams: null,
  seed: 0,
  drafts: null,
  setups: [null, null],
  ready: [false, false],
  deadline: null,
  kickoffAt: null,
  commands: [],
  again: [false, false],
});

export const seatOf = (room: BestRoom, device: string): Seat | null =>
  room.players[0].device === device ? 0 : room.players[1]?.device === device ? 1 : null;

export function joinRoom(room: BestRoom, player: Omit<Player, "seen">, now: number): Result {
  if (seatOf(room, player.device) !== null) return { room };
  if (room.players[1]) return { room, error: "This room already has two players." };
  return { room: { ...room, players: [room.players[0], { ...player, seen: now }] } };
}

const matchOf = (room: BestRoom) =>
  bestMatch(room.teams!, [room.drafts![0].xi, room.drafts![1].xi]);
export const simulateRoom = (room: BestRoom) =>
  simulate(matchOf(room), room.setups as [Setup, Setup], room.commands, room.seed);

/** Two different teams of one kind: league against league, club against club, nation against nation. */
export function drawTeams(
  kind: Kind | null,
  recent: string[],
  random: () => number,
): [string, string] {
  const r = random();
  const k = kind ?? (r < 0.44 ? "club" : r < 0.8 ? "nation" : "league");
  const all = TEAMS.filter((t) => t.kind === k).map((t) => t.id);
  const fresh = all.filter((id) => !recent.includes(id));
  const take = (list: string[]) => list[Math.floor(random() * list.length)]!;
  const a = take(fresh.length ? fresh : all);
  const rest = (fresh.length > 1 ? fresh : all).filter((id) => id !== a);
  return [a, take(rest)];
}

function deal(room: BestRoom, ctx: Ctx): BestRoom {
  const teams = drawTeams(room.kind, room.recent, ctx.random);
  const start = ctx.now + REVEAL_MS;
  const draft = (team: string): Draft => {
    const cards = dealCards(team, {}, [], ctx.random);
    return { xi: {}, cards, seen: cards, last: null, deadline: start + PICK_MS };
  };
  return {
    ...room,
    phase: "draft",
    round: room.round + 1,
    teams,
    recent: [...room.recent, ...teams].slice(-6),
    seed: Math.floor(ctx.random() * 2 ** 31),
    drafts: [draft(teams[0]), draft(teams[1])],
    setups: [null, null],
    ready: [false, false],
    deadline: start,
    kickoffAt: null,
    commands: [],
    again: [false, false],
  };
}

function take(room: BestRoom, seat: Seat, id: string, ctx: Ctx): BestRoom {
  const old = room.drafts![seat];
  const slot = placeFor(PLAYER_BY_ID.get(id)!, old.xi)!;
  const xi: Xi = { ...old.xi, [slot]: id };
  const full = Object.keys(xi).length === PICKS;
  const cards = full ? [] : dealCards(room.teams![seat], xi, old.seen, ctx.random);
  const draft: Draft = {
    xi,
    cards,
    seen: [...old.seen, ...cards],
    last: id,
    deadline: ctx.now + PICK_MS,
  };
  const next = { ...room, drafts: set(room.drafts!, seat, draft) };
  if (next.drafts.some((d) => d.cards.length)) return next;
  return {
    ...next,
    phase: "tactics",
    setups: [firstSetup(next.drafts[0].xi), firstSetup(next.drafts[1].xi)],
    ready: [false, false],
    deadline: ctx.now + PLAN_MS,
  };
}

const kickOff = (room: BestRoom, now: number): BestRoom => ({
  ...room,
  phase: "live",
  deadline: null,
  kickoffAt: now + KICKOFF_MS,
});

/** Anything the clock does on its own. */
export function advance(before: BestRoom, ctx: Ctx): BestRoom {
  let room = before;
  if (room.phase === "draft") {
    for (const seat of [0, 1] as const) {
      const draft = room.drafts![seat];
      if (!draft.cards.length) continue;
      const gone = ctx.now - room.players[seat]!.seen > AWAY_MS;
      const until = gone
        ? Math.min(draft.deadline, draft.deadline - PICK_MS + AWAY_PICK_MS)
        : draft.deadline;
      if (ctx.now >= until) room = take(room, seat, bestCard(draft.cards, draft.xi), ctx);
    }
  } else if (room.phase === "tactics" && ctx.now >= room.deadline!) room = kickOff(room, ctx.now);
  return room;
}

export function act(room: BestRoom, seat: Seat, action: BestAction, ctx: Ctx): Result {
  const fail = (error: string): Result => ({ room, error });
  switch (action.type) {
    case "kind":
      if (seat !== 0 || room.phase !== "lobby") return fail("Only the host can choose.");
      return { room: { ...room, kind: action.kind } };

    case "deal":
      if (seat !== 0 || room.phase !== "lobby") return fail("Only the host can start.");
      if (!room.players[1]) return fail("Waiting for your opponent.");
      return { room: deal(room, ctx) };

    case "take": {
      if (room.phase !== "draft") return fail("The draft is over.");
      if (ctx.now < room.deadline!) return fail("The draft starts in a moment.");
      const { cards, xi } = room.drafts![seat];
      if (!cards.includes(action.id)) return fail("That card has gone.");
      if (!placeFor(PLAYER_BY_ID.get(action.id)!, xi)) return fail("That position is taken.");
      return { room: take(room, seat, action.id, ctx) };
    }

    case "setup": {
      if (room.phase !== "tactics") return fail("The match has started.");
      const { setup } = action;
      if (!validTactics(setup) || !validXi(matchOf(room).teams[seat], setup.xi))
        return fail("That line-up is not valid.");
      const next = {
        ...room,
        setups: set(room.setups, seat, setup),
        ready: set(room.ready, seat, action.ready),
      };
      return { room: next.ready[0] && next.ready[1] ? kickOff(next, ctx.now) : next };
    }

    case "tactics": {
      if (room.phase !== "live") return fail("The match is not on.");
      const tick = landingTick(simulateRoom(room), ctx.now - room.kickoffAt!);
      if (!tick) return fail("Too late for a change.");
      if (!validTactics(action.tactics)) return fail("That plan is not valid.");
      const commands = withTactics(room.commands, seat, tick, action.tactics);
      return commands ? { room: { ...room, commands } } : fail("Too many changes.");
    }

    case "again": {
      if (room.phase !== "live" || ctx.now < room.kickoffAt! + simulateRoom(room).end)
        return fail("The match is still on.");
      const next = { ...room, again: set(room.again, seat, true) };
      return { room: next.again[0] && next.again[1] ? deal(next, ctx) : next };
    }
  }
}

/** Everything the live match screen needs, plus the draft. */
export interface BestView extends Pick<
  RewindView,
  | "code"
  | "phase"
  | "round"
  | "seat"
  | "names"
  | "away"
  | "side"
  | "setup"
  | "ready"
  | "deadline"
  | "kickoffAt"
  | "ticks"
  | "mine"
  | "result"
  | "again"
> {
  stage: BestRoom["phase"];
  kind: Kind | null;
  teams: [string, string] | null;
  /** Both tables are open: seeing the other one's cards is half the fun. */
  drafts: [Omit<Draft, "seen">, Omit<Draft, "seen">] | null;
}

export function viewFor(room: BestRoom, seat: Seat, since: number, now: number): BestView {
  const foe = (1 - seat) as Seat;
  const open = ({ xi, cards, last, deadline }: Draft) => ({ xi, cards, last, deadline });
  const view: BestView = {
    code: room.code,
    phase:
      room.phase === "live"
        ? "live"
        : room.phase === "tactics"
          ? "tactics"
          : room.phase === "draft"
            ? "pick"
            : "lobby",
    stage: room.phase,
    kind: room.kind,
    round: room.round,
    seat,
    side: seat,
    names: [room.players[0].name, room.players[1]?.name ?? null],
    away: !!room.players[foe] && now - room.players[foe]!.seen > AWAY_MS,
    teams: room.teams,
    drafts: room.drafts && [open(room.drafts[0]), open(room.drafts[1])],
    setup: room.setups[seat],
    ready: { me: room.ready[seat], them: room.ready[foe] },
    deadline: room.deadline,
    kickoffAt: room.kickoffAt,
    ticks: [],
    mine: null,
    result: null,
    again: { me: room.again[seat], them: room.again[foe] },
  };
  if (room.phase !== "live") return view;
  const { done, ...parts } = livePart(simulateRoom(room), room, seat, since, now);
  return { ...view, ...parts, phase: done ? "done" : "live" };
}
