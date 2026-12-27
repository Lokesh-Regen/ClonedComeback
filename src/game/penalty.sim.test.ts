import { describe, expect, it } from "vitest";
import { TEAMS } from "./data";
import { SLOTS, type Squad } from "./engine";
import {
  DIRS,
  ORDER_LEN,
  REGULATION_PER_TEAM,
  kickerSide,
  other,
  submitChoice,
  takerSlot,
  tally,
  viewFor,
  winnerOf,
  type Dir,
  type ShootSide,
  type ShootoutState,
} from "./shootout";
import { fromPerspective, simulateVersus } from "./versus";

function xi(offset: number): Squad {
  const squad: Squad = {};
  const used = new Set<string>();
  const pool = TEAMS.slice(offset)
    .concat(TEAMS.slice(0, offset))
    .flatMap((t) => t.players);
  for (const slot of SLOTS) {
    const player = pool.find(
      (p) => !used.has(p.name) && p.positions.some((pos) => slot.accepts.includes(pos)),
    );
    if (!player) throw new Error(slot.id);
    squad[slot.id] = player;
    used.add(player.name);
  }
  return squad;
}

function mulberry(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function playShootout(seed: number, first: ShootSide) {
  const rnd = mulberry(seed);
  const pick = (): Dir => DIRS[Math.floor(rnd() * 3)]!;
  let state: ShootoutState = {
    first,
    takers: {
      host: Array.from({ length: ORDER_LEN }, (_, i) => `h${i}`),
      guest: Array.from({ length: ORDER_LEN }, (_, i) => `g${i}`),
    },
    kicks: [],
    pending: {},
  };
  const order: ShootSide[] = rnd() < 0.5 ? ["host", "guest"] : ["guest", "host"];
  for (let guard = 0; guard < 80 && !winnerOf(state.kicks); guard++) {
    const kick = state.kicks.length;
    for (const side of order) {
      const oppBefore = viewFor(state, other(side));
      expect(oppBefore.myChoice).toBe(state.pending[other(side)] ?? null);
      expect("pending" in oppBefore).toBe(false);
      const res = submitChoice(state, side, pick(), kick);
      expect(res.ok).toBe(true);
      if (!res.ok) return state;
      state = res.state;
      const opp = viewFor(state, other(side));
      if (!res.resolved) {
        expect(opp.oppLocked).toBe(true);
        expect(opp.kicks).toHaveLength(kick);
      }
    }
    const t = tally(state.kicks);
    expect(Math.abs(t.hostTaken - t.guestTaken)).toBeLessThanOrEqual(1);
    const last = state.kicks.at(-1)!;
    expect(last.taker).toBe(state.takers[last.side]![takerSlot(last.index)]);
    expect(last.side).toBe(kickerSide(last.index, first));
    expect(last.goal).toBe(last.shot !== last.save);
  }
  const winner = winnerOf(state.kicks);
  expect(winner).not.toBeNull();
  const t = tally(state.kicks);
  if (winner === "host") expect(t.host).toBeGreaterThan(t.guest);
  if (winner === "guest") expect(t.guest).toBeGreaterThan(t.host);
  if (t.hostTaken > REGULATION_PER_TEAM || t.guestTaken > REGULATION_PER_TEAM) {
    expect(t.hostTaken).toBe(t.guestTaken);
  }
  const dup = submitChoice(state, "host", "L", state.kicks.length);
  expect(dup.ok).toBe(false);
  return state;
}

describe("penalty simulations", () => {
  it("plays 400 shootouts without rule breaks", () => {
    let early = 0;
    let sudden = 0;
    for (let i = 0; i < 400; i++) {
      const state = playShootout(i * 17 + 3, i % 2 === 0 ? "host" : "guest");
      const t = tally(state.kicks);
      if (t.hostTaken < REGULATION_PER_TEAM || t.guestTaken < REGULATION_PER_TEAM) early++;
      if (t.hostTaken > REGULATION_PER_TEAM) sudden++;
    }
    expect(early).toBeGreaterThan(0);
    expect(sudden).toBeGreaterThan(0);
  });

  it("runs 120 interactive matches: ET then shootout only when still level", () => {
    let draws = 0;
    let pens = 0;
    let decidedInEt = 0;
    for (let i = 0; i < 120; i++) {
      const home = xi(i % 20);
      const away = xi((i + 5) % 20);
      const classic = simulateVersus(home, away, i * 91 + 4);
      const live = simulateVersus(home, away, i * 91 + 4, null, { interactivePenalties: true });
      expect(live.home).toBe(classic.home);
      expect(live.away).toBe(classic.away);
      expect(live.extraTime).toBe(classic.extraTime);
      if (live.home !== live.away) {
        expect(live.needsInteractiveShootout).toBeFalsy();
        expect(live.shootout).toBeUndefined();
        expect(classic.shootout).toBeUndefined();
        if (live.extraTime) decidedInEt++;
      } else {
        draws++;
        expect(live.extraTime).toBe(true);
        expect(live.needsInteractiveShootout).toBe(true);
        expect(live.shootout).toBeUndefined();
        expect(classic.shootout).toBeTruthy();
        expect(fromPerspective(live, "home").won).toBe(false);
        expect(fromPerspective(live, "away").won).toBe(false);
      }
      const awards = live.events.filter((e) => e.kind === "pen-award");
      pens += awards.length;
      expect(classic.events.some((e) => e.kind === "pen-award")).toBe(false);
      let h = 0;
      let a = 0;
      for (const e of live.events) {
        if (e.kind === "goal" || e.kind === "pen-goal" || e.kind === "free-kick" || e.kind === "long-range" || e.kind === "own-goal") {
          if (e.side === "home") h++;
          else if (e.side === "away") a++;
        }
        expect(e.home).toBe(h);
        expect(e.away).toBe(a);
      }
      expect(h).toBe(live.home);
      expect(a).toBe(live.away);
    }
    expect(draws).toBeGreaterThan(0);
    expect(pens + decidedInEt + draws).toBeGreaterThan(0);
  });
});