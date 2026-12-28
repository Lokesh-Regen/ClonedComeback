import type { Squad } from "@/game/engine";
import { buildFilm } from "@/game/matchFilm";
import { fromPerspective, seedFrom, type VersusResult } from "@/game/versus";
import { auctionSeats, type AuctionSide } from "./seats";
import { AUCTION_HT_PICK_MS } from "./simConstants";
import { simulateAuctionMatch } from "./simulate";

/**
 * What follows a 3 or 4 player auction: a league (everyone meets once) or a knockout
 * (two semi-finals and a final). Everything here is worked out from the squads and the room,
 * so every device shows the same draw, the same matches and the same champion at the same time.
 */

/** Time to read the draw before the first kickoff. */
export const CUP_DRAW_MS = 14_000;
/** The final score stays on the pitch this long. */
export const CUP_HOLD_MS = 2_000;
/** Result, table or bracket between two matches. */
export const CUP_BREAK_MS = 11_000;

export type CupStage = "league" | "semi" | "final";

export interface CupMatch {
  stage: CupStage;
  /** "Match 1 of 3", "Semi-final 1", "Final". */
  label: string;
  home: AuctionSide;
  away: AuctionSide;
  result: VersusResult;
  /** Null for a drawn league match. */
  winner: AuctionSide | null;
  /** Milliseconds after the auction ended. */
  start: number;
  end: number;
}

export interface CupRow {
  side: AuctionSide;
  played: number;
  won: number;
  drawn: number;
  lost: number;
  goalsFor: number;
  goalsAgainst: number;
  points: number;
}

export interface Cup {
  format: "league" | "knockout";
  /** Seats in the order they were drawn. */
  draw: AuctionSide[];
  matches: CupMatch[];
  champion: AuctionSide;
}

export type CupPhase =
  | { type: "draw"; until: number }
  | { type: "match"; index: number }
  | { type: "break"; index: number; until: number }
  | { type: "done" };

export const matchMinutes = (r: VersusResult) => (r.extraTime || r.shootout ? 120 : 90);

export function buildCup(
  squads: Record<AuctionSide, Squad>,
  playerCount: 3 | 4,
  seed: string,
): Cup {
  const draw = auctionSeats(playerCount)
    .map((side) => ({ side, n: seedFrom(`${side}:${seed}`) }))
    .sort((a, b) => a.n - b.n || a.side.localeCompare(b.side))
    .map((d) => d.side);

  const matches: CupMatch[] = [];
  let clock = CUP_DRAW_MS;
  const play = (stage: CupStage, label: string, home: AuctionSide, away: AuctionSide) => {
    const result = simulateAuctionMatch(squads[home], squads[away], seedFrom(`${seed}:${matches.length}`), {
      allowDraw: stage === "league",
    });
    const film = buildFilm(
      fromPerspective(result, "home").events,
      matchMinutes(result),
      { name: home, squad: squads[home] },
      { name: away, squad: squads[away] },
    );
    const level = result.home === result.away && !result.shootout;
    const match: CupMatch = {
      stage,
      label,
      home,
      away,
      result,
      winner: level ? null : result.winner === "home" ? home : away,
      start: clock,
      end: clock + film.end + CUP_HOLD_MS + AUCTION_HT_PICK_MS,
    };
    matches.push(match);
    clock = match.end + CUP_BREAK_MS;
    return match;
  };

  if (playerCount === 3) {
    const [a, b, c] = draw as [AuctionSide, AuctionSide, AuctionSide];
    // Everyone is first-named once.
    play("league", "Match 1 of 3", a, b);
    play("league", "Match 2 of 3", b, c);
    play("league", "Match 3 of 3", c, a);
    return { format: "league", draw, matches, champion: cupTable(draw, matches)[0]!.side };
  }

  const [a, b, c, d] = draw as [AuctionSide, AuctionSide, AuctionSide, AuctionSide];
  const first = play("semi", "Semi-final 1", a, b);
  const second = play("semi", "Semi-final 2", c, d);
  // Knockout matches always have a winner: extra time, then penalties.
  const final = play("final", "Final", first.winner!, second.winner!);
  return { format: "knockout", draw, matches, champion: final.winner! };
}

export function cupMatchWithResult(match: CupMatch, result: VersusResult): CupMatch {
  const level = result.home === result.away && !result.shootout;
  return {
    ...match,
    result,
    winner: level ? null : result.winner === "home" ? match.home : match.away,
  };
}

/**
 * Apply live match results. In knockout, re-pairs the final when a semi-final winner
 * changes so the bracket matches who actually advanced (e.g. after penalties).
 */
export function cupWithResultOverrides(
  cup: Cup,
  squads: Record<AuctionSide, Squad>,
  roomSeed: string,
  overrides: Partial<Record<number, VersusResult>>,
): Cup {
  let matches = cup.matches.map((m, i) =>
    cupMatchWithResult(m, overrides[i] ?? m.result),
  );

  if (cup.format === "knockout" && matches.length === 3) {
    const sf1 = matches[0]!;
    const sf2 = matches[1]!;
    const w1 = sf1.winner;
    const w2 = sf2.winner;
    const finalOrig = matches[2]!;
    if (w1 && w2) {
      const paired = finalOrig.home === w1 && finalOrig.away === w2;
      if (!paired) {
        const result = simulateAuctionMatch(squads[w1], squads[w2], seedFrom(`${roomSeed}:2`), {
          allowDraw: false,
        });
        matches = [
          sf1,
          sf2,
          {
            ...finalOrig,
            home: w1,
            away: w2,
            result,
            winner: result.winner === "home" ? w1 : w2,
          },
        ];
      }
    }
  }

  const champion =
    cup.format === "league"
      ? cupTable(cup.draw, matches)[0]!.side
      : matches[matches.length - 1]!.winner!;
  return { ...cup, matches, champion };
}

/**
 * Points, goal difference, goals scored, then the match between the two sides, then the better
 * chances created (xG difference). The draw order only settles a dead heat on all of those.
 */
export function cupTable(draw: AuctionSide[], played: CupMatch[]): CupRow[] {
  const xg = new Map<AuctionSide, number>(draw.map((s) => [s, 0]));
  const rows = draw.map((side): CupRow => {
    const row: CupRow = {
      side,
      played: 0,
      won: 0,
      drawn: 0,
      lost: 0,
      goalsFor: 0,
      goalsAgainst: 0,
      points: 0,
    };
    for (const m of played) {
      if (m.home !== side && m.away !== side) continue;
      const home = m.home === side;
      row.played += 1;
      row.goalsFor += home ? m.result.home : m.result.away;
      row.goalsAgainst += home ? m.result.away : m.result.home;
      const edge = m.result.homeXg - m.result.awayXg;
      xg.set(side, xg.get(side)! + (home ? edge : -edge));
      if (!m.winner) row.drawn += 1;
      else if (m.winner === side) row.won += 1;
      else row.lost += 1;
    }
    row.points = row.won * 3 + row.drawn;
    return row;
  });

  const diff = (r: CupRow) => r.goalsFor - r.goalsAgainst;
  const level = (a: CupRow, b: CupRow) =>
    a.points === b.points && diff(a) === diff(b) && a.goalsFor === b.goalsFor;
  return rows.sort((a, b) => {
    const main = b.points - a.points || diff(b) - diff(a) || b.goalsFor - a.goalsFor;
    if (main) return main;
    // Between exactly two sides; three level sides would beat each other in a circle.
    if (rows.filter((r) => level(r, a)).length === 2) {
      const met = played.find(
        (m) => (m.home === a.side && m.away === b.side) || (m.home === b.side && m.away === a.side),
      );
      if (met?.winner) return met.winner === a.side ? -1 : 1;
    }
    return xg.get(b.side)! - xg.get(a.side)! || draw.indexOf(a.side) - draw.indexOf(b.side);
  });
}

/** What everyone should be looking at, this long after the auction ended. */
export function cupPhaseAt(cup: Cup, ms: number): CupPhase {
  if (ms < cup.matches[0]!.start) return { type: "draw", until: cup.matches[0]!.start };
  for (let i = 0; i < cup.matches.length; i++) {
    if (ms < cup.matches[i]!.end) return { type: "match", index: i };
    const next = cup.matches[i + 1];
    if (next && ms < next.start) return { type: "break", index: i, until: next.start };
  }
  return { type: "done" };
}
