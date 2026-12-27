import { describe, expect, it } from "vitest";
import {
  DIRS,
  ORDER_LEN,
  REGULATION_PER_TEAM,
  defaultPenaltyOrder,
  isGoal,
  kickerSide,
  other,
  submitChoice,
  takerSlot,
  tally,
  validTakers,
  winnerOf,
  type ShootSide,
  type ShootoutState,
} from "./shootout";
import type { Squad } from "./engine";

function mkOrder(tag: string) {
  return Array.from({ length: ORDER_LEN }, (_, i) => `${tag}${i}`);
}

function fresh(first: ShootSide = "host"): ShootoutState {
  return {
    first,
    takers: { host: mkOrder("h"), guest: mkOrder("g") },
    kicks: [],
    pending: {},
  };
}

describe("shootout directions", () => {
  it("matches save, differs goal", () => {
    expect(isGoal("L", "L")).toBe(false);
    expect(isGoal("C", "R")).toBe(true);
  });
});

describe("alternating order", () => {
  it("alternates from first kicker", () => {
    expect(kickerSide(0, "host")).toBe("host");
    expect(kickerSide(1, "host")).toBe("guest");
    expect(kickerSide(2, "guest")).toBe("guest");
    expect(kickerSide(3, "guest")).toBe("host");
  });

  it("cycles taker slots through 11", () => {
    expect(takerSlot(0)).toBe(0);
    expect(takerSlot(1)).toBe(0);
    expect(takerSlot(20)).toBe(10);
    expect(takerSlot(22)).toBe(0);
  });
});

describe("submitChoice", () => {
  it("hides until both lock, then reveals", () => {
    let s = fresh();
    const h0 = submitChoice(s, "host", "L", 0);
    if (!h0.ok) throw new Error();
    expect(h0.resolved).toBeNull();
    s = h0.state;
    expect(s.pending.host).toBe("L");
    expect(s.pending.guest).toBeUndefined();
    const done = submitChoice(s, "guest", "C", 0);
    expect(done.ok && done.resolved?.goal).toBe(true);
  });

  it("rejects duplicate submission", () => {
    let s = fresh();
    const a = submitChoice(s, "host", "L", 0);
    if (!a.ok) throw new Error();
    s = a.state;
    const dup = submitChoice(s, "host", "R", 0);
    expect(dup.ok).toBe(false);
  });

  it("rejects stale kick index", () => {
    const bad = submitChoice(fresh(), "host", "L", 1);
    expect(bad.ok).toBe(false);
  });
});

describe("winnerOf", () => {
  it("ends early when trailing side cannot catch up", () => {
    const kicks = Array.from({ length: 8 }, (_, i) => ({
      index: i,
      side: kickerSide(i, "host"),
      taker: "a",
      shot: "L" as const,
      save: "C" as const,
      goal: kickerSide(i, "host") === "host",
    }));
    expect(winnerOf(kicks)).toBe("host");
  });

  it("decides sudden death only after both shoot in the round", () => {
    const kicks: import("./shootout").Kick[] = Array.from({ length: REGULATION_PER_TEAM * 2 }, (_, i) => ({
      index: i,
      side: kickerSide(i, "host"),
      taker: "a",
      shot: "L" as const,
      save: "C" as const,
      goal: true,
    }));
    expect(winnerOf(kicks)).toBeNull();
    kicks.push({
      index: kicks.length,
      side: "host",
      taker: "a",
      shot: "L",
      save: "C",
      goal: false,
    });
    expect(winnerOf(kicks)).toBeNull();
    kicks.push({
      index: kicks.length,
      side: "guest",
      taker: "a",
      shot: "L",
      save: "L",
      goal: true,
    });
    expect(winnerOf(kicks)).toBe("guest");
  });
});

describe("validTakers", () => {
  it("requires eleven unique squad ids", () => {
    const squad = mkOrder("x");
    expect(validTakers(squad, squad)?.length).toBe(ORDER_LEN);
    expect(validTakers(squad.slice(0, 5), squad)).toBeNull();
  });
});

describe("defaultPenaltyOrder", () => {
  it("orders forwards before keeper", () => {
    const squad: Squad = {
      GK: { id: "gk", name: "GK", club: "c", season: "s", nation: "n", ovr: 80, positions: ["GK"] },
      ST: { id: "st", name: "ST", club: "c", season: "s", nation: "n", ovr: 90, positions: ["ST"] },
    };
    const order = defaultPenaltyOrder(squad);
    expect(order[0]).toBe("st");
    expect(order.includes("gk")).toBe(true);
  });
});

describe("sudden death scoreline", () => {
  it("keeps the full tally, for example 6–5, after both have kicked the extra round", () => {
    const kicks: import("./shootout").Kick[] = [];
    for (let i = 0; i < 10; i++) {
      kicks.push({
        index: i,
        side: kickerSide(i, "host"),
        taker: "a",
        shot: "L",
        save: "R",
        goal: true,
      });
    }
    expect(winnerOf(kicks)).toBeNull();
    kicks.push({
      index: 10,
      side: "host",
      taker: "a",
      shot: "L",
      save: "R",
      goal: true,
    });
    expect(winnerOf(kicks)).toBeNull();
    expect(tally(kicks)).toMatchObject({ host: 6, guest: 5, hostTaken: 6, guestTaken: 5 });
    kicks.push({
      index: 11,
      side: "guest",
      taker: "a",
      shot: "C",
      save: "C",
      goal: false,
    });
    expect(winnerOf(kicks)).toBe("host");
    expect(tally(kicks)).toMatchObject({ host: 6, guest: 5, hostTaken: 6, guestTaken: 6 });
  });
});

describe("host joiner parity", () => {
  for (const first of ["host", "guest"] as ShootSide[]) {
    it(`same kick sequence for ${first} first`, () => {
      const s = fresh(first);
      for (const dir of DIRS) {
        const kicker = kickerSide(s.kicks.length, s.first);
        const defender = other(kicker);
        const r1 = submitChoice(s, kicker, dir, s.kicks.length);
        if (!r1.ok) throw new Error();
        let state = r1.state;
        if (!r1.resolved) {
          const r2 = submitChoice(state, defender, dir === "L" ? "C" : "L", state.kicks.length);
          if (!r2.ok) throw new Error();
          state = r2.state;
        }
        const t = tally(state.kicks);
        expect(t.host + t.guest).toBe(state.kicks.length);
      }
    });
  }
});