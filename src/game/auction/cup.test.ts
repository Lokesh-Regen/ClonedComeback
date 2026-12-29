import { describe, expect, it } from "vitest";
import { SLOTS, type Squad } from "@/game/engine";
import { buildFilm } from "@/game/matchFilm";
import { fromPerspective, type VersusResult } from "@/game/versus";
import {
  AUCTION_MASTER_POOL,
  auctionView,
  canSkip,
  createAuctionState,
  placeBid,
  raiseBid,
  skipLot,
  stepAuction,
  toPlayer,
  type AuctionSide,
  type AuctionState,
} from "./index";
import {
  CUP_DRAW_MS,
  buildCup,
  cupPhaseAt,
  cupTable,
  cupWithResultOverrides,
  matchMinutes,
  type CupMatch,
} from "./cup";

const T = 1_000_000;
const SIDES: AuctionSide[] = ["host", "guest", "seat2", "seat3"];

const squadOf = (n: number): Squad =>
  Object.fromEntries(
    SLOTS.map((s) => [
      s.id,
      toPlayer(AUCTION_MASTER_POOL.filter((p) => p.slotGroup === s.id)[n]!),
    ]),
  );
const squads = Object.fromEntries(SIDES.map((s, i) => [s, squadOf(i * 2)])) as Record<
  AuctionSide,
  Squad
>;

const must = (r: ReturnType<typeof placeBid>): AuctionState => {
  if (!r.ok) throw new Error(r.error);
  return r.state;
};

describe("skip and bid", () => {
  it("lets a player who skipped earlier press again to end the countdown", () => {
    let s = must(skipLot(createAuctionState(1, T), "host", T));
    expect(canSkip(s, "host")).toBe(false);
    const lot = s.pile[0]!;
    s = must(placeBid(s, "guest", 3, T + 100));
    expect(canSkip(s, "host")).toBe(true);
    s = must(skipLot(s, "host", T + 200));
    expect(s.phase).toBe("placing");
    expect(s.unplaced.guest).toBe(lot);
    expect(s.budgets.guest).toBe(97);
  });

  it("with three players, waits for everyone else before ending the countdown", () => {
    let s = must(skipLot(createAuctionState(2, T, 3), "host", T));
    s = must(placeBid(s, "guest", 3, T));
    expect(canSkip(s, "host")).toBe(false);
    expect(must(skipLot(s, "host", T)).phase).toBe("bidding");
    expect(must(skipLot(s, "seat2", T)).phase).toBe("placing");

    let late = createAuctionState(2, T, 3);
    late = must(skipLot(must(skipLot(late, "host", T)), "seat2", T));
    late = must(placeBid(late, "guest", 1, T));
    expect(canSkip(late, "seat2")).toBe(true);
    expect(must(skipLot(late, "seat2", T)).unplaced.guest).toBeTruthy();
  });

  it("never lets the high bidder skip out of a bid", () => {
    let s = must(skipLot(createAuctionState(3, T), "host", T));
    s = must(placeBid(s, "guest", 3, T));
    expect(auctionView(s, "guest").canSkip).toBe(false);
    expect(skipLot(s, "guest", T).ok).toBe(false);
  });

  it("raises over the bid that stands now, but not blindly, and not twice for one press", () => {
    let s = createAuctionState(4, T);
    const lot = s.pile[0]!;
    s = must(placeBid(s, "guest", 2, T));
    s = must(raiseBid(s, "host", lot, 0, 1, T));
    expect([s.highBid, s.highBidder]).toEqual([3, "host"]);
    expect(must(raiseBid(s, "host", lot, 0, 1, T)).highBid).toBe(3);
    s = must(placeBid(s, "guest", 30, T));
    expect(raiseBid(s, "host", lot, 3, 1, T).ok).toBe(false);
    expect(raiseBid(s, "host", s.pile[1]!, 30, 1, T).ok).toBe(false);
  });

  it("saves only real changes and stamps the end once", () => {
    const s = createAuctionState(5, T);
    expect(stepAuction(s, "host", undefined, T + 10).changed).toBe(false);
    expect(stepAuction(s, "host", (x, me) => placeBid(x, me, 1, T), T + 10).changed).toBe(true);
    const done = stepAuction({ ...s, phase: "complete" }, "host", undefined, T + 50);
    expect([done.changed, done.state.completedAt]).toEqual([true, T + 50]);
    expect(stepAuction(done.state, "host", undefined, T + 99).changed).toBe(false);
  });
});

describe("league and knockout", () => {
  it("three players: everyone meets once and the table adds up", () => {
    let draws = 0;
    for (let i = 0; i < 120; i++) {
      const cup = buildCup(squads, 3, `room-${i}`);
      expect(cup).toEqual(buildCup(squads, 3, `room-${i}`));
      const pairs = cup.matches.map((m) => [m.home, m.away].sort().join());
      expect(new Set(pairs).size).toBe(3);
      const table = cupTable(cup.draw, cup.matches);
      expect(table.every((r) => r.played === 2)).toBe(true);
      expect(table.reduce((n, r) => n + r.goalsFor - r.goalsAgainst, 0)).toBe(0);
      expect(cup.champion).toBe(table[0]!.side);
      for (let k = 1; k < 3; k++) {
        const [a, b] = [table[k - 1]!, table[k]!];
        expect(a.points).toBeGreaterThanOrEqual(b.points);
        if (a.points === b.points) {
          expect(a.goalsFor - a.goalsAgainst).toBeGreaterThanOrEqual(b.goalsFor - b.goalsAgainst);
        }
      }
      for (const m of cup.matches) {
        expect([m.result.extraTime, m.result.shootout]).toEqual([false, undefined]);
        expect(m.winner === null).toBe(m.result.home === m.result.away);
        if (!m.winner) draws++;
      }
    }
    expect(draws).toBeGreaterThan(0);
  });

  it("four players: two semi-finals, their winners meet, the draw is fair", () => {
    const met = new Map<string, number>();
    for (let i = 0; i < 900; i++) {
      const cup = buildCup(squads, 4, `${i * 7919}-room:0`);
      const [one, two, final] = cup.matches as [CupMatch, CupMatch, CupMatch];
      expect(new Set([one.home, one.away, two.home, two.away]).size).toBe(4);
      expect([final.home, final.away]).toEqual([one.winner, two.winner]);
      expect(cup.champion).toBe(final.winner);
      const semi = [one, two].find((m) => m.home === "host" || m.away === "host")!;
      const rival = semi.home === "host" ? semi.away : semi.home;
      met.set(rival, (met.get(rival) ?? 0) + 1);
    }
    // 300 each on average.
    for (const s of ["guest", "seat2", "seat3"]) {
      expect(met.get(s)).toBeGreaterThan(230);
      expect(met.get(s)).toBeLessThan(370);
    }
  });

  it("keeps every device on the same match, whoever's side it is seen from", () => {
    const cup = buildCup(squads, 4, "sync");
    for (const m of cup.matches) {
      const [h, a] = [m.home, m.away].map((s) => ({ name: s, squad: squads[s] }));
      const home = buildFilm(fromPerspective(m.result, "home").events, matchMinutes(m.result), h!, a!);
      const away = buildFilm(fromPerspective(m.result, "away").events, matchMinutes(m.result), a!, h!);
      expect(away.end).toBe(home.end);
      expect(away.reveal).toEqual(home.reveal);
    }
    expect(cupPhaseAt(cup, 0).type).toBe("draw");
    expect(cupPhaseAt(cup, CUP_DRAW_MS)).toEqual({ type: "match", index: 0 });
    expect(cupPhaseAt(cup, cup.matches[0]!.end).type).toBe("break");
    expect(cupPhaseAt(cup, cup.matches[1]!.start)).toEqual({ type: "match", index: 1 });
    expect(cupPhaseAt(cup, cup.matches[2]!.end)).toEqual({ type: "done" });
  });

  it("re-pairs the final when a live semi-final winner changes", () => {
    const seed = "repairs";
    const cup = buildCup(squads, 4, seed);
    const [sf1, sf2] = cup.matches as [CupMatch, CupMatch];
    const flippedSide = sf2.winner === sf2.home ? sf2.away : sf2.home;
    const penWinner: "home" | "away" = flippedSide === sf2.home ? "home" : "away";
    const override = {
      ...sf2.result,
      shootout: { home: 5, away: 3, winner: penWinner } as const,
      winner: penWinner,
    };
    const repaired = cupWithResultOverrides(cup, squads, seed, { 1: override });
    expect(repaired.matches[1]!.winner).toBe(flippedSide);
    expect([repaired.matches[2]!.home, repaired.matches[2]!.away]).toEqual([
      sf1.winner,
      flippedSide,
    ]);
  });

  it("separates level teams by goal difference, goals, then the match between them", () => {
    const m = (home: AuctionSide, away: AuctionSide, h: number, a: number) =>
      ({
        home,
        away,
        winner: h === a ? null : h > a ? home : away,
        result: { home: h, away: a, homeXg: 1, awayXg: 1 } as VersusResult,
      }) as CupMatch;
    const order = (ms: CupMatch[]) => cupTable(["host", "guest", "seat2"], ms).map((r) => r.side);
    // One win each.
    expect(order([m("host", "guest", 1, 0), m("guest", "seat2", 3, 0), m("seat2", "host", 1, 0)])).toEqual(
      ["guest", "host", "seat2"],
    );
    // Host and guest level on points, difference and goals: the guest won their match.
    expect(order([m("host", "guest", 1, 2), m("guest", "seat2", 0, 1), m("seat2", "host", 0, 1)])).toEqual(
      ["guest", "host", "seat2"],
    );
  });
});
