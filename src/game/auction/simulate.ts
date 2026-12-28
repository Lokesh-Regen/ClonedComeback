import type { Squad } from "@/game/engine";
import { simulateVersus, type VersusResult } from "@/game/versus";
import { auctionStrengthOf } from "./chemistry";
import type { AuctionHalftimeMood } from "./simConstants";
import { AUCTION_GOAL_RATE_MULTIPLIER } from "./types";

export const defaultAuctionHalftime = (): { home: AuctionHalftimeMood; away: AuctionHalftimeMood } => ({
  home: "balanced",
  away: "balanced",
});

export function simulateAuctionMatch(
  home: Squad,
  away: Squad,
  seed: number,
  opts?: {
    allowDraw?: boolean;
    halftime?: { home: AuctionHalftimeMood; away: AuctionHalftimeMood };
  },
): VersusResult {
  return simulateVersus(home, away, seed, null, {
    interactivePenalties: false,
    auction: {
      strengthValues: {
        home: auctionStrengthOf(home).value,
        away: auctionStrengthOf(away).value,
      },
      goalRateMultiplier: AUCTION_GOAL_RATE_MULTIPLIER,
      allowDraw: opts?.allowDraw,
      halftime: opts?.halftime ?? defaultAuctionHalftime(),
    },
  });
}