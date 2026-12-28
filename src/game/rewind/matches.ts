import { EUROPE } from "./matchesEurope";
import { INTERNATIONAL } from "./matchesInternational";
import { levelOf } from "./level";
import type { RMatch, RPlayer, RPos, RTeam, RawTeam } from "./types";

const ENTRY = /^(\d+) (.+?) ([A-Z]{2,3}(?:\/[A-Z]{2,3})*) (\d+)(?: ([a-z]+))?$/;

function parse(list: string, from: number, year: number): RPlayer[] {
  return list.split(";").map((raw, i) => {
    const m = raw.trim().match(ENTRY);
    if (!m) throw new Error(`Bad player entry: ${raw}`);
    return {
      id: from + i,
      no: Number(m[1]),
      name: m[2]!,
      pos: m[3]!.split("/") as RPos[],
      ...levelOf(m[2]!, Number(m[4]), year),
      traits: m[5] ?? "",
    };
  });
}

function team({ xi, bench, ...rest }: RawTeam, year: number): RTeam {
  return { ...rest, squad: [...parse(xi, 0, year), ...parse(bench, 11, year)] };
}

const yearOf = (date: string) => Number(date.slice(-4));

export const MATCHES: RMatch[] = [...INTERNATIONAL, ...EUROPE].map((m) => ({
  ...m,
  teams: [team(m.teams[0], yearOf(m.date)), team(m.teams[1], yearOf(m.date))],
}));

export const MATCH_BY_ID = new Map(MATCHES.map((m) => [m.id, m]));

export const shortName = (t: { name: string; short?: string }) => t.short ?? t.name;

/** The next random match, avoiding the ones this room has already seen. */
export function dealMatch(seen: string[], random: () => number): string {
  const fresh = MATCHES.filter((m) => !seen.includes(m.id));
  const pool = fresh.length ? fresh : MATCHES.filter((m) => m.id !== seen.at(-1));
  return pool[Math.floor(random() * pool.length)]!.id;
}
