import { SLOTS } from "@/game/engine";
import { formOf } from "@/game/rewind/level";
import { SHAPES, arrange } from "@/game/rewind/tactics";
import type { OnField } from "@/game/rewind/suit";
import type { RMatch, RPlayer, RPos, RTeam, Setup, Shape } from "@/game/rewind/types";
import type { Pos } from "@/game/data";
import type { Xi } from "./draft";
import { PLAYER_BY_ID } from "./pool";
import { TEAM_BY_ID, type BestTeam } from "./teams";

/** The two drafted elevens as a match the Rewind 90 engine can play. */

const ROLE: Record<Pos, RPos> = {
  GK: "GK",
  LB: "LB",
  CB: "CB",
  RB: "RB",
  CDM: "DM",
  CM: "CM",
  CAM: "AM",
  LW: "LW",
  ST: "ST",
  RW: "RW",
};
const SHIRT: Record<string, number> = {
  GK: 1,
  RB: 2,
  LB: 3,
  LCB: 4,
  RCB: 5,
  CDM: 6,
  RW: 7,
  LCM: 8,
  ST: 9,
  RCM: 10,
  LW: 11,
};

const rgb = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
const near = (a: string, b: string) => {
  const [x, y] = [rgb(a), rgb(b)];
  return Math.hypot(...x.map((v, i) => v - y[i]!)) < 150;
};
/** Two red teams cannot play each other in red: the guest changes shirts. */
function away(kit: BestTeam["kit"], other: string): BestTeam["kit"] {
  if (!near(kit[0], other)) return kit;
  if (!near(kit[1], other)) return [kit[1], kit[0]];
  return near("#fbfaf4", other) ? ["#13294b", kit[0]] : ["#fbfaf4", kit[0]];
}

export function squadOf(xi: Xi): RPlayer[] {
  return SLOTS.flatMap((slot) => {
    const p = PLAYER_BY_ID.get(xi[slot.id] ?? "");
    return p ? [{ p, no: SHIRT[slot.id]! }] : [];
  }).map(({ p, no }, id) => ({
    id,
    no,
    name: p.name,
    label: p.short,
    pos: p.positions.map((x) => ROLE[x]),
    rating: p.ovr,
    form: formOf(p.ovr),
    traits: p.traits,
    six: p.six,
    portrait: p.portrait,
  }));
}

function teamOf(team: BestTeam, xi: Xi, kit: BestTeam["kit"]): RTeam {
  return {
    name: team.name,
    short: team.short,
    crest: team.crest,
    mark: team.mark,
    kit,
    boss: "",
    plan: "",
    shape: "4-3-3",
    attack: "short",
    defence: "mid",
    mood: 1,
    squad: squadOf(xi),
  };
}

export function bestMatch(teams: [string, string], xis: [Xi, Xi]): RMatch {
  const [a, b] = teams.map((id) => TEAM_BY_ID.get(id)!) as [BestTeam, BestTeam];
  return {
    id: `best:${teams.join(":")}`,
    cup: "Best XI",
    round: "",
    date: "",
    place: "",
    result: "",
    winner: 0,
    story: "",
    teams: [teamOf(a, xis[0], a.kit), teamOf(b, xis[1], away(b.kit, a.kit[0]))],
  };
}

/** Before anyone has planned: the drafted 4-3-3, short passing, nothing special. */
export function firstSetup(xi: Xi): Setup {
  return {
    shape: "4-3-3",
    attack: "short",
    defence: "mid",
    mood: 1,
    xi: arrange("4-3-3", squadOf(xi)),
  };
}

export const onField = (squad: RPlayer[], shape: Shape, xi: number[]): OnField[] =>
  SHAPES[shape].flatMap((slot, i) =>
    squad[xi[i]!] ? [{ p: squad[xi[i]!]!, role: slot.role }] : [],
  );
