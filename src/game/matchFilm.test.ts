import { describe, expect, it } from "vitest";
import { AUCTION_MASTER_POOL, toPlayer } from "./auction";
import { TEAMS } from "./data";
import { OPPONENTS, SLOTS, simulateMatch, type MatchEvent, type Squad } from "./engine";
import { GOAL_CALL_NAMES, SAVE_CALL_NAMES, goalCall, saveCall } from "./goalCalls";
import { beatAt, buildFilm, isGoalEvent, minuteAt, revealedAt } from "./matchFilm";
import { UCL_PLAYER_BY_ID } from "./ucl/adapter";
import { fromPerspective, simulateVersus } from "./versus";

const squad = (skip: number): Squad => {
  const used = new Set<string>();
  const out: Squad = {};
  for (const s of SLOTS) {
    const fits = AUCTION_MASTER_POOL.filter(
      (p) => !used.has(p.id) && p.positions.some((x) => s.accepts.includes(x)),
    );
    const p = fits[skip % fits.length]!;
    used.add(p.id);
    out[s.id] = toPlayer(p);
  }
  return out;
};
const A = squad(0);
const B = squad(3);
const team = (name: string, s?: Squad) => ({ name, squad: s });
const film = (events: MatchEvent[], total = 90) => buildFilm(events, total, team("A", A), team("B", B));

describe("goal calls", () => {
  it("uses the signature lines and a plain call for everyone else", () => {
    expect(goalCall("Lionel Messi").title).toBe("It's GOAT time!");
    expect(goalCall("Cristiano Ronaldo").title).toBe("Siuuuuu!");
    expect(goalCall("Pelé").title).toBe("Black Pearl strikes!");
    expect(goalCall("Eric Dier").title).toBe("Goal scored by Eric Dier");
    expect(saveCall("Iker Casillas")).toBe("San Iker!");
  });

  it("only names players who exist in the game", () => {
    const names = new Set([
      ...TEAMS.flatMap((t) => t.players.map((p) => p.name)),
      ...Object.values(UCL_PLAYER_BY_ID).map((p) => p.name),
      ...AUCTION_MASTER_POOL.map((p) => p.name),
      ...OPPONENTS,
    ]);
    expect([...GOAL_CALL_NAMES, ...SAVE_CALL_NAMES].filter((n) => !names.has(n))).toEqual([]);
  });

  it("rates Messi just above Ronaldo in the auction", () => {
    const ovr = (n: string) => AUCTION_MASTER_POOL.find((p) => p.name === n)!.ovr;
    expect(ovr("Lionel Messi") - ovr("Cristiano Ronaldo")).toBe(1);
  });
});

describe("match film", () => {
  it("shows every goal and red card in slow motion, in order, and ends on the real score", () => {
    for (let seed = 0; seed < 300; seed++) {
      const v = simulateVersus(A, B, seed * 17 + 3, null, { goalRateMultiplier: 1.85 });
      const r = fromPerspective(v, "home");
      const f = film(r.events, r.extraTime ? 120 : 90);
      const slow = new Set(f.beats.map((b) => b.index));
      r.events.forEach((e, i) => {
        if (isGoalEvent(e) || e.kind === "red" || e.kind === "second-yellow") expect(slow.has(i)).toBe(true);
      });
      expect(f.reveal).toEqual([...f.reveal].sort((a, b) => a - b));
      expect(revealedAt(f, f.end)).toBe(r.events.length);
      expect(r.events[r.events.length - 1]!.us).toBe(r.us);
      for (const b of f.beats) {
        const e = r.events[b.index]!;
        // The score never changes before the ball lands.
        expect(revealedAt(f, b.hit - 1)).toBeLessThanOrEqual(b.index);
        expect(minuteAt(f, b.hit)).toBe(e.minute);
        expect(beatAt(f, b.hit)).toBe(b);
        if (isGoalEvent(e)) {
          const own = b.moment.side === "us" ? A : B;
          expect(own[SLOTS[b.moment.actor]!.id]?.id).toBe(e.playerId);
        }
        if (e.kind === "save") expect(b.moment.side).toBe(e.side === "us" ? "them" : "us");
      }
    }
  });

  it("plays the same film on both devices", () => {
    for (let seed = 0; seed < 60; seed++) {
      const v = simulateVersus(A, B, seed);
      const home = buildFilm(fromPerspective(v, "home").events, 90, team("A", A), team("B", B));
      const away = buildFilm(fromPerspective(v, "away").events, 90, team("B", B), team("A", A));
      expect(away.reveal).toEqual(home.reveal);
      expect(away.beats.map((b) => [b.moment.actor, b.moment.style, b.moment.actorName])).toEqual(
        home.beats.map((b) => [b.moment.actor, b.moment.style, b.moment.actorName]),
      );
    }
  });

  it("settling a live penalty never re-times what was already shown", () => {
    let seen = 0;
    for (let seed = 0; seed < 400 && seen < 20; seed++) {
      const v = simulateVersus(A, B, seed, null, { interactivePenalties: true });
      const events = fromPerspective(v, "home").events;
      const at = events.findIndex((e) => e.kind === "pen-award");
      if (at < 0) continue;
      seen++;
      const before = film(events);
      for (const kind of ["pen-goal", "pen-miss"] as const) {
        const after = film(events.map((e, i) => (i === at ? { ...e, kind } : e)));
        expect(after.reveal.slice(0, at)).toEqual(before.reveal.slice(0, at));
        expect(after.beats.find((b) => b.index === at)!.start).toBe(
          before.beats.find((b) => b.index === at)!.start,
        );
      }
    }
    expect(seen).toBe(20);
  });

  it("names the visiting scorers in single-player and credits our keeper for saves", () => {
    for (let i = 0; i < 100; i++) {
      const r = simulateMatch(A);
      const f = buildFilm(r.events, 120, team("Your XI", A), team("Visitors"));
      for (const b of f.beats) {
        const e = r.events[b.index]!;
        if (e.kind === "goal" && e.side === "them") expect(OPPONENTS).toContain(b.moment.actorName);
        if (e.kind === "save") {
          expect(b.moment.side).toBe("them");
          expect(b.moment.keeperName).toBe(A.GK!.name);
        }
      }
    }
  });
});
