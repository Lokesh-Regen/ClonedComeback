import { describe, expect, it } from "vitest";
import { existsSync } from "node:fs";
import { flagCode } from "../data";
import { simulate } from "./engine";
import { MATCHES, MATCH_BY_ID, dealMatch } from "./matches";
import { SHAPES, SHAPE_NAMES, arrange, misfit, realSetup, validXi } from "./tactics";
import type { Attack, Command, Defence, RMatch, Setup } from "./types";

const real = (m: RMatch): [Setup, Setup] => [realSetup(m.teams[0]), realSetup(m.teams[1])];

/** Average over every match and a few seeds, with side 0's setup changed. */
function average(change: (s: Setup, m: RMatch) => Setup, foe = (s: Setup) => s, runs = 24, commands: (m: RMatch) => Command[] = () => []) {
  let goals = 0, against = 0, wins = 0, n = 0, steals = 0, passes = 0, breaks = 0, poss = 0;
  for (const m of MATCHES) {
    const [a, b] = real(m);
    const setups: [Setup, Setup] = [change(a, m), foe(b)];
    for (let seed = 1; seed <= runs; seed++) {
      const r = simulate(m, setups, commands(m), seed * 7919 + MATCHES.indexOf(m) * 1_000_003);
      const reg = r.ticks[89]!.score;
      goals += reg[0]; against += reg[1]; n++;
      if (r.winner === 0) wins++;
      steals += r.stats[0].steals; passes += r.stats[0].passes; breaks += r.stats[0].breaks; poss += r.stats[0].possession;
    }
  }
  return { goals: goals / n, against: against / n, wins: wins / n, steals: steals / n, passes: passes / n, breaks: breaks / n, poss: poss / n };
}

describe("rewind matches", () => {
  it("has a full, playable squad for every team", () => {
    expect(MATCHES.length).toBeGreaterThanOrEqual(35);
    expect(new Set(MATCHES.map((m) => m.id)).size).toBe(MATCHES.length);
    for (const m of MATCHES) {
      expect(m.teams[0].kit[0]).not.toBe(m.teams[1].kit[0]);
      for (const t of m.teams) {
        expect(t.squad.length, `${m.id} ${t.name}`).toBeGreaterThanOrEqual(16);
        expect(new Set(t.squad.map((p) => p.no)).size, `${m.id} ${t.name}`).toBe(t.squad.length);
        const setup = realSetup(t);
        expect(validXi(t, setup.xi), `${m.id} ${t.name}`).toBe(true);
        setup.xi.forEach((id, i) => {
          const role = SHAPES[t.shape][i]!.role;
          expect(misfit(role, t.squad[id]!), `${m.id} ${t.squad[id]!.name} as ${role}`).toBeLessThanOrEqual(5.5);
        });
        if (t.crest) expect(existsSync(`public/assets/clubs/${t.crest}.svg`), t.crest).toBe(true);
        else expect(flagCode(t.name), t.name).not.toBe("un");
      }
    }
  });

  it("does not repeat a match until all have been played", () => {
    const seen: string[] = [];
    for (let i = 0; i < MATCHES.length; i++) seen.push(dealMatch(seen, Math.random));
    expect(new Set(seen).size).toBe(MATCHES.length);
    expect(dealMatch(seen, () => 0.5)).not.toBe(seen.at(-1));
  });
});

describe("rewind formations", () => {
  it("has eleven places in each shape and fills them", () => {
    const t = MATCHES[0]!.teams[0];
    for (const shape of SHAPE_NAMES) {
      expect(SHAPES[shape]).toHaveLength(11);
      expect(validXi(t, arrange(shape, t.squad.slice(0, 11)))).toBe(true);
    }
  });
  it("leaves one place empty with ten men, never the goal", () => {
    const xi = arrange("4-4-2", MATCHES[0]!.teams[0].squad.slice(0, 10));
    expect(xi.filter((id) => id < 0)).toHaveLength(1);
    expect(xi[0]).toBe(0);
  });
});

describe("rewind engine", () => {
  const m = MATCH_BY_ID.get("wc26-final")!;

  it("is deterministic, and a later command leaves earlier minutes alone", () => {
    const plain = simulate(m, real(m), [], 42);
    expect(simulate(m, real(m), [], 42)).toEqual(plain);
    const out = plain.sheets[0]![0].xi[10]!;
    const changed = simulate(m, real(m), [
      { side: 0, at: 60, kind: "sub", out, in: 11 },
      { side: 1, at: 60, kind: "tactics", shape: "3-4-3", attack: "direct", defence: "press", mood: 2 },
    ], 42);
    expect(changed.ticks.slice(0, 59)).toEqual(plain.ticks.slice(0, 59));
    expect(changed.sheets[59]![0].xi).toContain(11);
    expect(changed.sheets[59]![0].xi).not.toContain(out);
    expect(changed.sheets[59]![1].shape).toBe("3-4-3");
  });

  it("allows five substitutions and nobody returns", () => {
    const xi = real(m)[0].xi;
    const cmds: Command[] = [1, 2, 3, 4, 5, 6].map((n) => ({ side: 0, at: 10 + n, kind: "sub", out: xi[n]!, in: 10 + n }));
    cmds.push({ side: 0, at: 30, kind: "sub", out: 11, in: xi[1]! });
    const r = simulate(m, real(m), cmds, 5);
    expect(r.subsUsed.at(-1)![0]).toBe(5);
    expect(r.sheets.at(-1)![0].xi).not.toContain(xi[1]);
  });

  it("always finds a winner and scores like real football", () => {
    let goals = 0, n = 0, pens = 0, reds = 0, beats = 0, long = 0, realWins = 0;
    const odds: Record<string, number> = {};
    for (const match of MATCHES) for (let seed = 1; seed <= 30; seed++) {
      const r = simulate(match, real(match), [], seed * 104729 + MATCHES.indexOf(match) * 1_000_003);
      if (r.pens) expect(r.pens[0]).not.toBe(r.pens[1]);
      else expect(r.score[0]).not.toBe(r.score[1]);
      goals += r.ticks[89]!.score[0] + r.ticks[89]!.score[1];
      if (r.pens) pens++;
      if (r.winner === match.winner) {
        realWins++;
        odds[match.id] = (odds[match.id] ?? 0) + 1 / 30;
      }
      for (const t of r.ticks) for (const e of t.events) {
        if (e.type === "red") reds++;
        if (["goal", "save", "post", "wide"].includes(e.type)) beats++;
      }
      long = Math.max(long, r.end);
      n++;
    }
    // Nobody sits down to a lost cause.
    expect(Math.max(...Object.values(odds))).toBeLessThan(0.98);
    expect(goals / n).toBeGreaterThan(2.1);
    expect(goals / n).toBeLessThan(3.5);
    expect(reds / n).toBeLessThan(0.3);
    expect(realWins / n).toBeGreaterThan(0.5);
  }, 60_000);

  it("plays the chosen tactics", () => {
    const only = (attack: Attack, defence: Defence) => (s: Setup): Setup => ({ ...s, attack, defence, mood: 1 });
    const foe = (defence: Defence) => (s: Setup): Setup => ({ ...s, attack: "short", defence, mood: 1 });
    const table: Record<string, string> = {};
    const net: Record<string, number> = {};
    for (const a of ["short", "counter", "direct", "wing"] as Attack[])
      for (const d of ["press", "mid", "low"] as Defence[]) {
        const r = average(only(a, "mid"), foe(d), 8);
        net[`${a}>${d}`] = r.goals;
        table[`${a} v ${d}`] = `${r.goals.toFixed(2)}-${r.against.toFixed(2)} win ${r.wins.toFixed(2)}`;
      }
    expect(net["counter>press"]).toBeGreaterThan(net["counter>low"]! * 1.3);
    expect(net["direct>press"]).toBeGreaterThan(net["direct>low"]!);
    expect(net["counter>press"]).toBeGreaterThan(net["short>press"]!);
    expect(net["short>low"]).toBeGreaterThan(net["counter>low"]!);

    const press = average(only("short", "press"), undefined, 8);
    const low = average(only("counter", "low"), undefined, 8);
    expect(press.steals).toBeGreaterThan(low.steals * 2);
    expect(press.passes).toBeGreaterThan(low.passes * 1.3);
    expect(low.breaks).toBeGreaterThan(press.breaks + 10);
    // No plan is a free win.
    for (const r of [press, low]) expect(Math.abs(r.wins - 0.5)).toBeLessThan(0.16);
  }, 60_000);

  it("rewards good substitutes and punishes poor ones", () => {
    const swaps = (best: boolean) => (match: RMatch): Command[] => {
      const t = match.teams[0];
      const setup = realSetup(t);
      const pairs = setup.xi.slice(1).flatMap((out, n) =>
        t.squad.slice(11).filter((p) => p.pos[0] !== "GK").map((p) => ({
          out, in: p.id,
          gain: p.form - misfit(SHAPES[setup.shape][n + 1]!.role, p) - t.squad[out]!.form,
        })),
      ).sort((a, b) => (best ? b.gain - a.gain : a.gain - b.gain));
      const cmds: Command[] = [];
      for (const p of pairs) {
        if (cmds.length === 5 || cmds.some((c) => c.kind === "sub" && (c.out === p.out || c.in === p.in))) continue;
        cmds.push({ side: 0, at: 58, kind: "sub", out: p.out, in: p.in });
      }
      return cmds;
    };
    const same = (s: Setup) => s;
    const none = average(same, undefined, 40);
    const good = average(same, undefined, 40, swaps(true));
    const poor = average(same, undefined, 40, swaps(false));
    expect(good.wins).toBeGreaterThan(none.wins + 0.03);
    expect(poor.wins).toBeLessThan(good.wins - 0.06);
  }, 60_000);
});
