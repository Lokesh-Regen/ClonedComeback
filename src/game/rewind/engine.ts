import { suitOf } from "./suit";
import { SHAPES, arrange, misfit } from "./tactics";
import type {
  Command, OnPitch, Pattern, PlayerLine, REvent, RMatch, RPlayer, RPos, Setup, ShotStyle, Side,
  Simulation, TeamStats, Tick,
} from "./types";

/**
 * One match, minute by minute. The result depends only on the match, both setups, the commands
 * and the seed, and every minute has its own random numbers. So a substitution in the 60th
 * minute can never change anything that has already been shown.
 */

export const MAX_SUBS = 5;
export const MINUTE_MS = 950;
const HALF_TIME_MS = 11_000;
const EXTRA_TIME_MS = 6_000;
const SHOOTOUT_MS = 5_000;
export const KICK_MS = 3_000;
/** Slow motion, by what happened. */
export const EVENT_MS = { goal: 6_400, save: 3_400, post: 3_400, wide: 3_000, red: 3_400 } as const;

const clamp = (v: number, a: number, b: number) => Math.min(b, Math.max(a, v));

export function rngFor(seed: number, tick: number) {
  let a = (Math.imul(seed ^ 0x9e3779b9, 0x85ebca6b) ^ Math.imul(tick + 1, 0xc2b2ae35)) >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

/** How much each role adds to attack, midfield and defence. */
const WEIGHT: Record<RPos, [number, number, number]> = {
  GK: [0, 0, 0],
  CB: [0.05, 0.12, 1],
  RB: [0.28, 0.35, 0.8], LB: [0.28, 0.35, 0.8],
  RWB: [0.42, 0.5, 0.62], LWB: [0.42, 0.5, 0.62],
  DM: [0.2, 1, 0.72],
  CM: [0.45, 1, 0.4],
  AM: [0.86, 0.75, 0.14],
  RM: [0.6, 0.7, 0.36], LM: [0.6, 0.7, 0.36],
  RW: [0.9, 0.38, 0.15], LW: [0.9, 0.38, 0.15],
  ST: [1, 0.16, 0.06],
};
/** An ordinary eleven adds up to about this much, so the strengths below sit near 1. */
const USUAL = [4.45, 4.75, 4.5] as const;
const SHOOTS: Record<RPos, number> = {
  GK: 0, CB: 0.16, RB: 0.14, LB: 0.14, RWB: 0.3, LWB: 0.3, DM: 0.24, CM: 0.55, AM: 1.05,
  RM: 0.75, LM: 0.75, RW: 1.3, LW: 1.3, ST: 2.1,
};
const NARROW = new Set(["4-3-1-2", "3-4-2-1", "3-5-2"]);
const BACK_FIVE = new Set(["5-3-2", "5-4-1"]);

interface TeamState extends OnPitch {
  energy: number[];
  used: Set<number>;
  subs: number;
}

const has = (p: RPlayer, t: string) => p.traits.includes(t);
/** What a tired player has left of his rating. */
const tiredness = (energy: number) => Math.max(0, 82 - energy) * 0.4;

export function simulate(
  match: RMatch,
  setups: [Setup, Setup],
  commands: Command[],
  seed: number,
): Simulation {
  const squads = [match.teams[0].squad, match.teams[1].squad] as const;
  const teams = ([0, 1] as const).map((k): TeamState => ({
    xi: [...setups[k].xi],
    shape: setups[k].shape,
    attack: setups[k].attack,
    defence: setups[k].defence,
    mood: setups[k].mood,
    energy: squads[k].map(() => 100),
    used: new Set(setups[k].xi),
    subs: 0,
  })) as [TeamState, TeamState];
  const lines = squads.map((squad) =>
    squad.map((p): PlayerLine => ({ id: p.id, minutes: 0, goals: 0, assists: 0, saves: 0, mark: 0 })),
  ) as [PlayerLine[], PlayerLine[]];
  const stats = ([0, 1] as const).map((): TeamStats => ({
    possession: 0, passes: 0, shots: 0, onTarget: 0, xg: 0, steals: 0, breaks: 0, crosses: 0, longBalls: 0,
  })) as [TeamStats, TeamStats];

  // A side that was taken apart on the night (Brazil 1-7) gets some of the gap back. Second chances.
  const level = ([0, 1] as const).map((k) => setups[k].xi.reduce((n, id) => n + squads[k][id]!.form, 0) / 11);
  const lift = ([0, 1] as const).map((k) => Math.max(0, level[1 - k]! - level[k]! - 2.5));

  const ticks: Tick[] = [];
  const sheets: Simulation["sheets"] = [];
  const energy: Simulation["energy"] = [];
  const subsUsed: Simulation["subsUsed"] = [];
  const score: [number, number] = [0, 0];
  const yellows = [new Set<number>(), new Set<number>()] as const;
  let now = 0;

  const snapshot = () => {
    sheets.push(
      teams.map(({ xi, shape, attack, defence, mood }) => ({ xi: [...xi], shape, attack, defence, mood })) as [OnPitch, OnPitch],
    );
    energy.push([[...teams[0].energy], [...teams[1].energy]]);
    subsUsed.push([teams[0].subs, teams[1].subs]);
  };

  /** Everyone still on the pitch, with his role and what he is worth right now. */
  const active = (k: Side) =>
    teams[k].xi.flatMap((id, slot) => {
      if (id < 0) return [];
      const p = squads[k][id]!;
      const role = SHAPES[teams[k].shape][slot]!.role;
      // Coming off the bench magnifies what a player is: a match-winner lifts the team, a passenger sinks it.
      const bench = lines[k][id]!.on ? (p.form - 79) * 0.5 + 1.5 : 0;
      return [{ p, id, role, eff: p.form + lift[k]! + bench - misfit(role, p) - tiredness(teams[k].energy[id]!) }];
    });

  const apply = (c: Command, events: REvent[]) => {
    const t = teams[c.side];
    const squad = squads[c.side];
    if (c.kind === "tactics") {
      if (c.shape !== t.shape) {
        t.xi = arrange(c.shape, t.xi.filter((id) => id >= 0).map((id) => squad[id]!));
        t.shape = c.shape;
      }
      t.attack = c.attack;
      t.defence = c.defence;
      t.mood = c.mood;
      return;
    }
    const slot = t.xi.indexOf(c.out);
    const coming = squad[c.in];
    if (slot < 0 || !coming || t.used.has(c.in) || t.subs >= MAX_SUBS) return;
    if ((coming.pos[0] === "GK") !== (slot === 0)) return;
    t.xi[slot] = c.in;
    t.used.add(c.in);
    t.subs++;
    if (misfit(SHAPES[t.shape][slot]!.role, coming) > 4) {
      t.xi = arrange(t.shape, t.xi.filter((id) => id >= 0).map((id) => squad[id]!));
    }
    lines[c.side][c.out]!.off = minute;
    lines[c.side][c.in]!.on = minute;
    events.push({ type: "sub", side: c.side, who: c.out, other: c.in, seed: 0 });
  };

  let minute = 0;
  const play = (m: number, pause: number) => {
    minute = m;
    const i = ticks.length + 1;
    const rng = rngFor(seed, i);
    const events: REvent[] = [];
    for (const c of commands) if (c.at === i) apply(c, events);
    snapshot();

    const on = [active(0), active(1)] as const;
    const power = on.map((list) => {
      const sum = [0, 0, 0];
      for (const { role, eff } of list) {
        const v = Math.exp((eff - 80) / 20);
        WEIGHT[role].forEach((w, n) => (sum[n]! += w * v));
      }
      return sum.map((v, n) => v / USUAL[n]!);
    });
    const count = (k: Side, trait: string, roles?: RPos[]) =>
      on[k].filter((x) => has(x.p, trait) && (!roles || roles.includes(x.role))).length;

    // Who has the ball.
    const pull = ([0, 1] as const).map((k) => {
      const t = teams[k];
      const style = { short: 1.3, wing: 1.05, direct: 0.82, counter: 0.72 }[t.attack];
      return power[k]![1]! ** 1.25 * style * { press: 1.14, mid: 1, low: 0.8 }[t.defence];
    });
    const share = pull[0]! / (pull[0]! + pull[1]!);
    stats[0].possession += share;
    stats[1].possession += 1 - share;

    // Card stats, where the players have them: a plan works as well as the men it is given to.
    const suits = on.map((list) => (list.length && list.every((x) => x.p.six) ? suitOf(list) : null));

    const chances: { side: Side; pattern: Pattern; xg: number; style: ShotStyle }[] = [];
    ([0, 1] as const).forEach((k) => {
      const o = (1 - k) as Side;
      const me = teams[k];
      const foe = teams[o];
      const mine = k === 0 ? share : 1 - share;
      const wide: RPos[] = ["RW", "LW", "RM", "LM", "RWB", "LWB", "RB", "LB"];
      const front: RPos[] = ["ST", "RW", "LW", "AM", "RM", "LM"];
      const makers = count(k, "c");
      const fresh = clamp((on[k].reduce((n, x) => n + me.energy[x.id]!, 0) / Math.max(1, on[k].length) - 55) / 40, 0, 1);

      // How often a chance comes, and how good it is, for this plan against that plan.
      let often = 1;
      let good = 1;
      if (me.attack === "short") {
        if (foe.defence === "press") often *= clamp(0.8 + makers * 0.055, 0.8, 1.16);
        if (foe.defence === "low") {
          often *= 1.12 + makers * 0.02;
          good *= 0.9;
        }
      } else if (me.attack === "counter") {
        const legs = count(k, "p", front);
        good *= 0.98 + legs * 0.06;
        if (foe.defence === "press") good *= 1.24;
        if (foe.defence === "low") {
          often *= 0.76;
          good *= 0.86;
        }
        if (foe.mood === 2) good *= 1.14;
        if (foe.mood === 0) often *= 0.9;
      } else if (me.attack === "direct") {
        often *= foe.defence === "press" ? 1.16 : foe.defence === "low" ? 0.98 : 1.08;
        good *= 0.88 + count(k, "h", front) * 0.08;
      } else {
        const wingers = on[k].filter((x) => wide.includes(x.role) && /[pbc]/.test(x.p.traits)).length;
        often *= 0.93 + wingers * 0.045;
        good *= 0.96 + count(k, "h", ["ST", "AM"]) * 0.05;
        if (NARROW.has(foe.shape)) often *= 1.17;
        if (BACK_FIVE.has(foe.shape)) often *= 0.86;
      }
      if (me.defence === "press") often *= 1 + 0.27 * fresh;
      if (me.defence === "low") often *= 0.78;
      if (foe.defence === "press") good *= 1.07 + (1 - clamp((foe.energy[foe.xi[1]!] ?? 60) / 100, 0, 1)) * 0.2;
      if (foe.defence === "low") {
        often *= 0.96;
        good *= 0.94;
      }
      often *= [0.78, 1, 1.26][me.mood]! * [0.8, 1, 1.18][foe.mood]!;
      const [plan, block] = [suits[k], suits[o]];
      if (plan) often *= Math.exp((plan[me.attack] - 80) * 0.011 + (plan[me.defence] - 80) * 0.002);
      if (block) good *= Math.exp((80 - block[foe.defence]) * 0.009);
      const behind = score[o] - score[k];
      if (m > 70 && behind > 0) often *= 1.14;

      const edge = clamp((power[k]![0]! / Math.max(0.2, power[o]![2]!)) ** 0.72, 0.3, 3);
      const rate = 0.075 * often * edge * (0.7 + mine * 0.6);

      // What the crowd sees even when no shot comes of it.
      stats[k].passes += Math.round(mine * 9.5 * { short: 1.3, wing: 1, direct: 0.75, counter: 0.8 }[me.attack]);
      if (me.defence === "press" && rng() < 0.3 * fresh + 0.06) stats[k].steals++;
      else if (rng() < 0.06) stats[k].steals++;
      if (me.attack === "counter" && rng() < 0.2) stats[k].breaks++;
      if (me.attack === "direct" && rng() < 0.42) stats[k].longBalls++;
      if (me.attack === "wing" && rng() < 0.3) stats[k].crosses++;
      else if (rng() < 0.08) stats[k].crosses++;

      if (rng() >= rate) return;
      const r = rng();
      const spotKick = r < 0.014;
      const freeKick = !spotKick && r < 0.05 + count(k, "k") * 0.004;
      const roll = rng();
      const airy = { short: 0.12, counter: 0.08, direct: 0.36, wing: 0.42 }[me.attack];
      const style: ShotStyle = spotKick
        ? "penalty"
        : freeKick
          ? "free-kick"
          : roll < airy
            ? "header"
            : roll < airy + (foe.defence === "low" ? 0.32 : 0.2)
              ? "long"
              : "close";
      const base = { penalty: 0.76, "free-kick": 0.07, header: 0.105, long: 0.045, close: 0.165 }[style];
      const pattern: Pattern =
        me.attack === "counter"
          ? "break"
          : me.defence === "press" && rng() < 0.4 * fresh
            ? "steal"
            : ({ short: "build", direct: "long", wing: "wing" } as const)[me.attack];
      const xg = spotKick ? 0.76 : clamp(base * good * (0.55 + rng() * 0.95), 0.015, 0.62);
      chances.push({ side: k, pattern, xg, style });
    });

    // At most one chance a minute is told, the better one, so the story stays clear.
    chances.sort((a, b) => b.xg - a.xg);
    const top = chances[0];
    if (top) {
      const k = top.side;
      const o = (1 - k) as Side;
      const pool = on[k].filter((x) => x.role !== "GK");
      const pick = (weight: (x: (typeof pool)[number]) => number, not = -1) => {
        const list = pool.filter((x) => x.id !== not);
        let r = rng() * list.reduce((n, x) => n + weight(x), 0);
        return list.find((x) => (r -= weight(x)) <= 0) ?? list[list.length - 1]!;
      };
      const worth = (x: { eff: number }) => Math.exp((x.eff - 80) / 11);
      const shooter =
        top.style === "penalty" || top.style === "free-kick"
          ? [...pool].sort((a, b) => b.eff + (has(b.p, "k") ? 25 : 0) + (has(b.p, "f") ? 4 : 0) - (a.eff + (has(a.p, "k") ? 25 : 0) + (has(a.p, "f") ? 4 : 0)))[0]!
          : pick((x) =>
              top.style === "header"
                ? worth(x) * (SHOOTS[x.role] + (x.role === "CB" ? 0.55 : 0)) * (has(x.p, "h") ? 2.6 : 0.45)
                : top.style === "long"
                  ? worth(x) * (x.role === "ST" ? 0.8 : x.role === "CB" ? 0.05 : 0.9)
                  : worth(x) * SHOOTS[x.role] * (has(x.p, "f") ? 1.35 : 1) * (top.pattern === "break" && has(x.p, "p") ? 1.4 : 1),
            );
      const passer = pick(
        (x) =>
          worth(x) *
          (WEIGHT[x.role][1] + WEIGHT[x.role][0] * 0.6) *
          (has(x.p, "c") ? 2.2 : 1) *
          (top.pattern === "wing" && /W|R[MB]|L[MB]/.test(x.role) ? 2 : 1),
        shooter.id,
      );
      const keeper = on[o].find((x) => x.role === "GK");
      const wall = keeper ? clamp(Math.exp((83 - keeper.eff) / 26), 0.5, 1.9) : 2;
      const boot = shooter.p.six ? Math.exp((shooter.p.six[top.style === "header" ? 5 : 1]! - 84) / 60) : 1;
      const skill = clamp(Math.exp((shooter.eff - 82) / 26), 0.45, 1.75) * (has(shooter.p, "f") ? 1.12 : 1) * boot;
      const chance =
        top.style === "penalty" ? clamp(0.76 * skill ** 0.25 * wall ** 0.3, 0.55, 0.92) : clamp(top.xg * skill * wall, 0.01, 0.75);
      stats[k].shots++;
      stats[k].xg += top.xg;
      const event = (type: REvent["type"], other?: number): REvent => ({
        type, side: k, who: shooter.id, other, style: top.style, seed: rng(),
      });
      if (rng() < chance) {
        const alone = top.style === "penalty" || top.style === "free-kick" || rng() < 0.16;
        score[k]++;
        stats[k].onTarget++;
        lines[k][shooter.id]!.goals++;
        if (!alone) lines[k][passer.id]!.assists++;
        events.push(event("goal", alone ? undefined : passer.id));
      } else {
        const r = rng();
        if (r < 0.42 && keeper) {
          stats[k].onTarget++;
          lines[o][keeper.id]!.saves++;
          // Only the good ones stop the show.
          if (top.xg > 0.13 || top.style === "penalty") events.push(event("save", passer.id));
        } else if (r < 0.5 && top.xg > 0.06) events.push(event("post", passer.id));
        else if (top.xg > 0.2) events.push(event("wide", passer.id));
      }
    }

    // Cards. A press and a careful defence both foul, a second yellow is a red.
    ([0, 1] as const).forEach((k) => {
      const heat = 0.013 * (teams[k].defence === "press" ? 1.35 : 1) * (teams[k].mood === 2 ? 1.2 : 1);
      if (rng() >= heat) return;
      const list = on[k].filter((x) => x.role !== "GK" && teams[k].xi.includes(x.id));
      const who = list[Math.floor(rng() ** 1.4 * list.length)];
      if (!who) return;
      const second = yellows[k].has(who.id);
      // The referee thinks twice about a second one.
      if (second && rng() < 0.55) return;
      const off = second || rng() < 0.025;
      yellows[k].add(who.id);
      const line = lines[k][who.id]!;
      if (off) {
        line.red = true;
        line.off = m;
        teams[k].xi[teams[k].xi.indexOf(who.id)] = -1;
      } else line.yellow = true;
      events.push({ type: off ? "red" : "yellow", side: k, who: who.id, seed: rng() });
    });

    // Legs. Pressing costs a lot, and so does chasing the game with ten men.
    ([0, 1] as const).forEach((k) => {
      const t = teams[k];
      const load = { press: 0.58, mid: 0.43, low: 0.36 }[t.defence] * [0.94, 1, 1.1][t.mood]! * (t.attack === "counter" ? 1.05 : 1);
      for (const { id, role, p } of on[k]) {
        lines[k][id]!.minutes++;
        const mine = role === "GK" ? 0.12 : role === "CB" ? 0.8 : 1;
        t.energy[id] = Math.max(20, t.energy[id]! - load * mine * (has(p, "e") ? 0.76 : 1) * (11 / Math.max(8, on[k].length)));
      }
    });

    const big = events.find((e) => e.type === "goal") ?? events.find((e) => e.type in EVENT_MS);
    const side: Side = big && big.type !== "red" ? big.side : rng() < share ? 0 : 1;
    const t = teams[side];
    const usual: Pattern =
      t.defence === "press" && rng() < 0.3
        ? "steal"
        : ({ short: "build", counter: "break", direct: "long", wing: "wing" } as const)[t.attack];
    const push = 0.15 + rng() * 0.75;
    const start = now + pause;
    const length = MINUTE_MS + events.reduce((n, e) => n + (e.type in EVENT_MS ? EVENT_MS[e.type as keyof typeof EVENT_MS] : 0), 0);
    ticks.push({
      i, phase: "play", minute: m, start, length, breakBefore: pause, side,
      pattern: top && big?.side === top.side ? top.pattern : usual,
      lean: (side === 0 ? 1 : -1) * push,
      events, score: [...score], pens: [0, 0],
    });
    now = start + length;
  };

  for (let m = 1; m <= 90; m++) play(m, m === 46 ? HALF_TIME_MS : 0);
  if (score[0] === score[1]) {
    for (let m = 91; m <= 120; m++) play(m, m === 91 ? EXTRA_TIME_MS : m === 106 ? 3_000 : 0);
  }

  let pens: [number, number] | null = null;
  if (score[0] === score[1]) {
    pens = [0, 0];
    const takers = ([0, 1] as const).map((k) =>
      active(k)
        .map((x) => ({ ...x, nerve: x.eff + (has(x.p, "k") ? 10 : 0) + (has(x.p, "f") ? 5 : 0) - (x.role === "GK" ? 40 : 0) }))
        .sort((a, b) => b.nerve - a.nerve),
    );
    const taken = [0, 0];
    const first: Side = rngFor(seed, 9_000)() < 0.5 ? 0 : 1;
    for (let kick = 0; kick < 60; kick++) {
      const side = (kick % 2 === 0 ? first : 1 - first) as Side;
      const i = ticks.length + 1;
      const rng = rngFor(seed, i);
      snapshot();
      const list = takers[side]!;
      const taker = list[taken[side]! % list.length]!;
      const wall = active((1 - side) as Side).find((x) => x.role === "GK");
      const p = clamp(0.75 + (taker.nerve - 86) / 130 - ((wall?.eff ?? 60) - 82) / 110, 0.5, 0.93);
      const scored = rng() < p;
      taken[side]!++;
      if (scored) pens[side]++;
      else if (wall) lines[1 - side]![wall.id]!.saves++;
      const pause = kick === 0 ? SHOOTOUT_MS : 0;
      ticks.push({
        i, phase: "shootout", minute: 120, start: now + pause, length: KICK_MS, breakBefore: pause, side,
        pattern: "build", lean: side === 0 ? 1 : -1,
        events: [{ type: "kick", side, who: taker.id, style: "penalty", scored, seed: rng() }],
        score: [...score], pens: [...pens],
      });
      now += pause + KICK_MS;
      const left = [0, 1].map((k) => Math.max(0, 5 - taken[k]!));
      const over =
        taken[0]! >= 5 && taken[1]! >= 5
          ? taken[0] === taken[1] && pens[0] !== pens[1]
          : pens[0] > pens[1] + left[1]! || pens[1] > pens[0] + left[0]!;
      if (over) break;
    }
  }

  const played = ticks.filter((t) => t.phase === "play").length;
  const winner: Side = pens ? (pens[0] > pens[1] ? 0 : 1) : score[0] > score[1] ? 0 : 1;
  let best: Simulation["best"] = { side: winner, id: 0 };
  let top = -1;
  ([0, 1] as const).forEach((k) => {
    stats[k].possession = Math.round((stats[k].possession / played) * 100);
    stats[k].xg = Math.round(stats[k].xg * 100) / 100;
    const against = score[1 - k]!;
    for (const l of lines[k]) {
      if (!l.minutes) continue;
      const p = squads[k][l.id]!;
      const back = p.pos[0] === "GK" || /B/.test(p.pos[0]!);
      const mood = rngFor(seed, 20_000 + k * 100 + l.id)();
      l.mark =
        6.3 + (p.form - 80) / 22 + l.goals * 1.05 + l.assists * 0.7 + l.saves * 0.22 +
        (back ? (against === 0 ? 0.6 : -0.28 * against) : 0) + (k === winner ? 0.3 : -0.15) -
        (l.red ? 1.8 : 0) - (l.yellow ? 0.2 : 0) + (mood - 0.5) * 0.8;
      l.mark = Math.round(clamp(l.mark, 3, 10) * 10) / 10;
      const rank = l.mark + (k === winner ? 0.45 : 0) + l.goals * 0.2;
      if (rank > top) {
        top = rank;
        best = { side: k, id: l.id };
      }
    }
  });
  stats[1].possession = 100 - stats[0].possession;

  return { ticks, sheets, energy, subsUsed, end: now, score, pens, winner, minutes: played, stats, lines, best };
}
