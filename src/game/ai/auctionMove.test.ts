import { describe, expect, it } from "vitest";
import * as A from "@/game/auction";
import type { AuctionSide, AuctionState } from "@/game/auction";
import { aiAuctionCommand, type AiAuctionCommand } from "./auctionMove";
import {
  auctionLotMarginal,
  bestPlacementSlot,
  inPositionSlotsForLot,
  slotsStillNeeded,
} from "./auctionStrategy";
import { aiHalftimeMood } from "./choices";
import { AI_MANAGER_NAMES } from "@/lib/aiOpponent";

type Move = (s: AuctionState, side: AuctionSide) => AiAuctionCommand;

/** A decent person: pays for ratings and shared clubs, and keeps a little back. */
const person: Move = (s, side) => {
  const lot = s.pile[0] ?? "";
  const squad = s.squads[side];
  const need = slotsStillNeeded(squad);
  const at = bestPlacementSlot(s.unplaced[side] ?? lot, squad);
  if (s.unplaced[side]) return at ? { kind: "place", slot: at } : null;
  if (A.canTakeLotOnSlot(s, side)) return at ? { kind: "take", slot: at } : null;
  if (A.canBid(s, side) && s.highBidder !== side && inPositionSlotsForLot(lot, squad).length) {
    const { chem } = auctionLotMarginal(lot, squad);
    const fair =
      (s.budgets[side] / need) *
      Math.exp((A.AUCTION_PLAYER_BY_ID[lot]!.ovr - 88) * 0.16 + chem * 0.05);
    if (Math.min(fair, s.budgets[side] - (need - 1) * 2) >= s.highBid + 1)
      return { kind: "bid", lot, seen: s.highBid, raise: 1 };
  }
  return A.canSkip(s, side) ? { kind: "skip", lot } : null;
};

function play(seed: number, moves: Move[]) {
  let now = 0;
  let s = A.createAuctionState(seed, 0, moves.length as 2 | 3 | 4);
  const seats = A.auctionSeats(moves.length as 2 | 3 | 4);
  for (let n = 0; n < 9000 && s.phase !== "complete"; n++) {
    const before = A.auctionSyncSignature(s);
    seats.forEach((_, k) => {
      const i = (k + n) % seats.length;
      const c = moves[i]!(s, seats[i]!);
      if (!c) return;
      s = A.stepAuction(
        s,
        seats[i]!,
        (x, y) =>
          c.kind === "bid"
            ? A.raiseBid(x, y, c.lot, c.seen, c.raise, now)
            : c.kind === "skip"
              ? A.skipLot(x, y, now)
              : c.kind === "place"
                ? A.placeWonPlayer(x, y, c.slot, now)
                : A.takeCurrentLotOnSlot(x, y, c.slot, now),
        now,
      ).state;
    });
    now += before === A.auctionSyncSignature(s) ? A.AUCTION_LOT_MS + 1000 : 500;
    s = A.stepAuction(s, "host", undefined, now).state;
  }
  return s;
}

describe("AI managers at the auction", () => {
  it("build a better team than a decent bidder, and win more often", () => {
    let mine = 0,
      theirs = 0,
      wins = 0;
    const games = 48;
    for (let i = 0; i < games; i++) {
      const seed = i * 7919 + 13;
      const s = play(seed, [
        person,
        (x, y) => aiAuctionCommand(x, y, seed, AI_MANAGER_NAMES[i % 12]),
      ]);
      expect(s.phase).toBe("complete");
      theirs += A.auctionStrengthOf(s.squads.host).value / games;
      mine += A.auctionStrengthOf(s.squads.guest).value / games;
      for (let k = 0; k < 20; k++)
        if (A.simulateAuctionMatch(s.squads.host, s.squads.guest, seed + k).winner === "away")
          wins++;
    }
    expect(mine).toBeGreaterThan(theirs + 0.1);
    expect(wins / (games * 20)).toBeGreaterThan(0.6);
  });

  it("finish a four-manager auction without overspending", () => {
    for (let i = 0; i < 8; i++) {
      const s = play(
        i + 1,
        AI_MANAGER_NAMES.slice(i, i + 4).map(
          (n): Move =>
            (x, y) =>
              aiAuctionCommand(x, y, i, n),
        ),
      );
      expect(s.phase).toBe("complete");
      for (const side of A.auctionSeats(4)) {
        expect(slotsStillNeeded(s.squads[side])).toBe(0);
        expect(s.budgets[side]).toBeGreaterThanOrEqual(0);
      }
    }
  });

  it("read the score at half time", () => {
    const moods = (lead: number) =>
      Array.from({ length: 200 }, (_, i) => aiHalftimeMood(i * 977 + 5, lead));
    const share = (list: string[], m: string) => list.filter((x) => x === m).length / list.length;
    expect(share(moods(-1), "attack")).toBeGreaterThan(0.7);
    expect(share(moods(2), "defend")).toBeGreaterThan(0.5);
    expect(share(moods(0), "defend")).toBeLessThan(0.2);
  });
});
