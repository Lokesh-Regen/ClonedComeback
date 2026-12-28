import type { Attack, Defence, Mood, RPlayer, RPos, RTeam, Setup, Shape, Tactics } from "./types";

export interface Slot {
  role: RPos;
  /** 0 own goal line, 100 the other one. */
  x: number;
  /** 0 left touchline, 100 right touchline. */
  y: number;
}

const s = (role: RPos, x: number, y: number): Slot => ({ role, x, y });
const GK = s("GK", 4, 50);
const FOUR = [s("RB", 25, 86), s("CB", 19, 63), s("CB", 19, 37), s("LB", 25, 14)];
const THREE = [s("CB", 20, 74), s("CB", 17, 50), s("CB", 20, 26)];
const FIVE = [s("RWB", 27, 91), s("CB", 19, 71), s("CB", 16, 50), s("CB", 19, 29), s("LWB", 27, 9)];

export const SHAPES: Record<Shape, Slot[]> = {
  "4-3-3": [GK, ...FOUR, s("CM", 47, 70), s("DM", 39, 50), s("CM", 47, 30), s("RW", 70, 85), s("ST", 76, 50), s("LW", 70, 15)],
  "4-2-3-1": [GK, ...FOUR, s("DM", 40, 62), s("CM", 42, 38), s("RW", 63, 85), s("AM", 60, 50), s("LW", 63, 15), s("ST", 77, 50)],
  "4-4-2": [GK, ...FOUR, s("RM", 48, 86), s("CM", 43, 61), s("CM", 43, 39), s("LM", 48, 14), s("ST", 74, 61), s("ST", 74, 39)],
  "4-1-4-1": [GK, ...FOUR, s("DM", 36, 50), s("RM", 55, 86), s("CM", 51, 62), s("CM", 51, 38), s("LM", 55, 14), s("ST", 76, 50)],
  "4-3-1-2": [GK, ...FOUR, s("CM", 45, 72), s("DM", 38, 50), s("CM", 45, 28), s("AM", 60, 50), s("ST", 76, 63), s("ST", 76, 37)],
  "3-5-2": [GK, ...THREE, s("RWB", 48, 91), s("CM", 47, 68), s("DM", 39, 50), s("CM", 47, 32), s("LWB", 48, 9), s("ST", 75, 61), s("ST", 75, 39)],
  "3-4-3": [GK, ...THREE, s("RWB", 46, 90), s("CM", 42, 61), s("CM", 42, 39), s("LWB", 46, 10), s("RW", 70, 78), s("ST", 76, 50), s("LW", 70, 22)],
  "3-4-2-1": [GK, ...THREE, s("RWB", 46, 90), s("CM", 41, 61), s("CM", 41, 39), s("LWB", 46, 10), s("AM", 63, 65), s("AM", 63, 35), s("ST", 77, 50)],
  "5-3-2": [GK, ...FIVE, s("CM", 45, 70), s("DM", 39, 50), s("CM", 45, 30), s("ST", 73, 61), s("ST", 73, 39)],
  "5-4-1": [GK, ...FIVE, s("RM", 47, 82), s("CM", 41, 61), s("CM", 41, 39), s("LM", 47, 18), s("ST", 73, 50)],
};
export const SHAPE_NAMES = Object.keys(SHAPES) as Shape[];

export const ATTACKS: Record<Attack, { label: string; hint: string }> = {
  short: { label: "Short passing", hint: "Keep the ball. Creators open a low block, but a press can rob you." },
  counter: { label: "Counter attack", hint: "Give up the ball, then sprint. Deadly against a high press." },
  direct: { label: "Long balls", hint: "Skip the midfield. Flies over a press and suits tall strikers." },
  wing: { label: "Wing play", hint: "Go wide and cross. Hurts narrow teams, less so a back five." },
};
export const DEFENCES: Record<Defence, { label: string; hint: string }> = {
  press: { label: "High press", hint: "Hunt the ball up the pitch. Wins it early, drains legs, leaves space." },
  mid: { label: "Mid block", hint: "Hold the shape around halfway. No big risk either way." },
  low: { label: "Low block", hint: "Sit deep in two lines. Hard to break, hard to get out." },
};
export const MOODS: Record<Mood, { label: string; hint: string }> = {
  0: { label: "Careful", hint: "Fewer chances at both ends." },
  1: { label: "Balanced", hint: "Take what the match gives you." },
  2: { label: "All-out", hint: "More chances for you, and for them." },
};

/** Points lost when a player fills a role he does not normally play. */
const GAP: Record<RPos, Partial<Record<RPos, number>>> = {
  GK: {},
  RB: { RWB: 1, LB: 5, LWB: 6, CB: 5, RM: 6, DM: 8, CM: 9, RW: 9 },
  LB: { LWB: 1, RB: 5, RWB: 6, CB: 5, LM: 6, DM: 8, CM: 9, LW: 9 },
  RWB: { RB: 1, RM: 3, RW: 5, LWB: 5, LB: 6, CM: 8 },
  LWB: { LB: 1, LM: 3, LW: 5, RWB: 5, RB: 6, CM: 8 },
  CB: { DM: 5, RB: 6, LB: 6 },
  DM: { CM: 2, CB: 6, AM: 8, RB: 8, LB: 8 },
  CM: { DM: 2, AM: 3, RM: 5, LM: 5, RW: 9, LW: 9 },
  AM: { CM: 3, RW: 3, LW: 3, RM: 4, LM: 4, ST: 4 },
  RM: { RW: 1, RWB: 3, LM: 3, AM: 4, LW: 4, CM: 5, RB: 6 },
  LM: { LW: 1, LWB: 3, RM: 3, AM: 4, RW: 4, CM: 5, LB: 6 },
  RW: { RM: 1, LW: 2, AM: 3, LM: 4, ST: 4, RWB: 6, CM: 9 },
  LW: { LM: 1, RW: 2, AM: 3, RM: 4, ST: 4, LWB: 6, CM: 9 },
  ST: { RW: 4, LW: 4, AM: 4, RM: 9, LM: 9 },
};

export function misfit(role: RPos, player: RPlayer): number {
  if ((role === "GK") !== (player.pos[0] === "GK")) return 45;
  return Math.min(
    ...player.pos.map((p, i) => (p === role ? 0 : (GAP[role][p] ?? 15)) + (i ? 0.4 : 0)),
  );
}

/** With ten men, these are the places left empty first. */
const EMPTY: Partial<Record<RPos, number>> = { ST: 0, AM: 1, RW: 3, LW: 3, RM: 5, LM: 5, CM: 7, DM: 9 };

/** Put these players in the formation so the total misfit is as small as it can be. */
export function arrange(shape: Shape, players: RPlayer[]): number[] {
  const slots = SHAPES[shape];
  const n = slots.length;
  const cost = Array.from({ length: n }, (_, k) =>
    slots.map((slot) => {
      const p = players[k];
      if (!p) return EMPTY[slot.role] ?? 30;
      // Better players matter more, and a tiny order term keeps the result stable.
      return misfit(slot.role, p) * (1 + p.form / 400) + k * 1e-6;
    }),
  );
  const size = 1 << n;
  const best = new Float64Array(size).fill(Infinity);
  const last = new Int8Array(size);
  best[0] = 0;
  for (let mask = 0; mask < size; mask++) {
    if (best[mask] === Infinity) continue;
    let k = 0;
    for (let b = mask; b; b &= b - 1) k++;
    if (k === n) break;
    for (let j = 0; j < n; j++) {
      if (mask & (1 << j)) continue;
      const next = mask | (1 << j);
      const c = best[mask]! + cost[k]![j]!;
      if (c < best[next]!) {
        best[next] = c;
        last[next] = j;
      }
    }
  }
  const out = Array<number>(n).fill(-1);
  for (let mask = size - 1, k = n - 1; k >= 0; k--) {
    const j = last[mask]!;
    out[j] = players[k]?.id ?? -1;
    mask &= ~(1 << j);
  }
  return out;
}

/** How the team really lined up. */
export const realSetup = (team: RTeam): Setup => ({
  shape: team.shape,
  attack: team.attack,
  defence: team.defence,
  mood: team.mood,
  xi: arrange(team.shape, team.squad.slice(0, 11)),
});

export const sameTactics = (a: Tactics, b: Tactics) =>
  a.shape === b.shape && a.attack === b.attack && a.defence === b.defence && a.mood === b.mood;

/** A line-up sent by a player: eleven different squad members, with a keeper in goal. */
export function validXi(team: RTeam, xi: number[]): boolean {
  return (
    xi.length === 11 &&
    new Set(xi).size === 11 &&
    xi.every((id) => team.squad[id]) &&
    xi.every((id, i) => (i === 0) === (team.squad[id]!.pos[0] === "GK"))
  );
}
