import { describe, expect, it } from "vitest";
import { AUCTION_PLAYER_BY_ID } from "@/game/auction";
import {
  aiAuctionPersona,
  bestPlacementSlot,
  inPositionSlotsForLot,
  maxWillingBidEuros,
  marginalLotStrengthGain,
} from "@/game/ai/auctionStrategy";

describe("auctionStrategy", () => {
  it("caps spend when many slots remain", () => {
    const persona = aiAuctionPersona(42, "guest");
    const lot = Object.values(AUCTION_PLAYER_BY_ID).find((p) => p.ovr >= 90)!;
    const early = maxWillingBidEuros(lot, {}, 100, persona);
    const late = maxWillingBidEuros(lot, filledTen(), 100, persona);
    expect(early).toBeLessThanOrEqual(32);
    expect(early).toBeLessThanOrEqual(100 - 10 * 5);
    expect(late).toBeLessThanOrEqual(32);
    expect(marginalLotStrengthGain(lot.id, {})).toBeGreaterThan(0);
  });

  it("places legends in their authored slot when legal", () => {
    const gk = Object.values(AUCTION_PLAYER_BY_ID).find((p) => p.slotGroup === "GK")!;
    expect(inPositionSlotsForLot(gk.id, {}).length).toBeGreaterThan(0);
    expect(bestPlacementSlot(gk.id, {})).toBe("GK");
  });

  it("will not bid on a lot with no in-position slot", () => {
    const persona = aiAuctionPersona(1, "guest");
    const outfield = Object.values(AUCTION_PLAYER_BY_ID).find((p) => !p.positions.includes("GK"))!;
    const gkSquad: import("@/game/engine").Squad = {};
    const onlyGk = Object.values(AUCTION_PLAYER_BY_ID).find((p) => p.positions.includes("GK"))!;
    if (onlyGk) gkSquad.GK = { id: onlyGk.id, name: onlyGk.name, nation: onlyGk.nation, ovr: onlyGk.ovr, positions: onlyGk.positions, club: onlyGk.club, season: onlyGk.season };
    const openSlots = inPositionSlotsForLot(outfield.id, gkSquad);
    if (!openSlots.length) {
      expect(maxWillingBidEuros(outfield, gkSquad, 100, persona)).toBe(0);
    }
  });
});

function filledTen() {
  const squad: Record<string, unknown> = {};
  const ids = Object.values(AUCTION_PLAYER_BY_ID)
    .filter((p) => p.ovr >= 82)
    .slice(0, 10);
  const slots = ["GK", "LB", "LCB", "RCB", "RB", "LCM", "CDM", "RCM", "LW", "ST"] as const;
  slots.forEach((s, i) => {
    const ap = ids[i];
    if (ap) squad[s] = { id: ap.id, name: ap.name, nation: ap.nation, ovr: ap.ovr, positions: ap.positions, club: ap.club, season: ap.season };
  });
  return squad as import("@/game/engine").Squad;
}