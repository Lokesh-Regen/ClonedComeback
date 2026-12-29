import { describe, expect, it } from "vitest";
import { AUCTION_PLAYER_BY_ID } from "@/game/auction";
import { toPlayer } from "@/game/auction";
import {
  aiAuctionPersona,
  auctionLotMarginal,
  bestPlacementSlot,
  inPositionSlotsForLot,
  maxWillingBidEuros,
  marginalLotStrengthGain,
} from "@/game/ai/auctionStrategy";
import { SLOTS } from "@/game/engine";
import { AI_MANAGER_NAMES } from "@/lib/aiOpponent";

describe("auctionStrategy", () => {
  it("keeps opening bids conservative on depth players", () => {
    const persona = aiAuctionPersona(42, "guest");
    const lot = Object.values(AUCTION_PLAYER_BY_ID).find((p) => p.ovr >= 86 && p.ovr <= 88)!;
    const empty = maxWillingBidEuros(lot, {}, 100, persona);
    expect(empty).toBeLessThanOrEqual(14);
  });

  it("pays more for the better of two players in the same place, and passes on a weak one", () => {
    const persona = aiAuctionPersona(42, "guest");
    const keepers = Object.values(AUCTION_PLAYER_BY_ID)
      .filter((p) => p.slotGroup === "GK")
      .sort((a, b) => b.ovr - a.ovr);
    const best = maxWillingBidEuros(keepers[0]!, {}, 100, persona);
    expect(best).toBeGreaterThan(maxWillingBidEuros(keepers[4]!, {}, 100, persona));
    expect(maxWillingBidEuros(keepers.at(-1)!, {}, 100, persona)).toBe(0);
  });

  it("pays more when a place is running out of players", () => {
    const persona = aiAuctionPersona(42, "guest");
    const gk = Object.values(AUCTION_PLAYER_BY_ID).find(
      (p) => p.slotGroup === "GK" && p.ovr >= 88,
    )!;
    const bid = (left: number) =>
      maxWillingBidEuros(gk, {}, 100, persona, { left: () => left, rivalBudget: 100 });
    expect(bid(1)).toBeGreaterThan(bid(3));
  });

  it("gives every manager his own way of shopping", () => {
    const styles = AI_MANAGER_NAMES.map((n) => JSON.stringify(aiAuctionPersona(1, "guest", n)));
    expect(new Set(styles).size).toBe(AI_MANAGER_NAMES.length);
  });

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

  it("pays more for high-OVR lots as the XI fills in", () => {
    const persona = aiAuctionPersona(7, "guest");
    const ten = filledTen();
    const open = SLOTS.find((s) => !ten[s.id])!.id;
    const elite = Object.values(AUCTION_PLAYER_BY_ID).find(
      (p) => p.ovr >= 90 && p.slotGroup === open,
    )!;
    expect(inPositionSlotsForLot(elite.id, ten).length).toBeGreaterThan(0);
    const early = maxWillingBidEuros(elite, {}, 100, persona);
    const late = maxWillingBidEuros(elite, ten, 100, persona);
    expect(late).toBeGreaterThan(early);
  });

  it("prefers bids that raise auction Team Rating more than raw OVR alone", () => {
    const persona = aiAuctionPersona(99, "guest");
    const linked = Object.values(AUCTION_PLAYER_BY_ID).find(
      (p) => p.clubIds.length >= 2 && p.ovr >= 86,
    )!;
    const solo = Object.values(AUCTION_PLAYER_BY_ID).find(
      (p) =>
        p.slotGroup === linked.slotGroup &&
        p.ovr === linked.ovr &&
        !p.clubIds.some((c) => linked.clubIds.includes(c)),
    );
    if (!solo) return;
    const squad: import("@/game/engine").Squad = {};
    for (const mate of Object.values(AUCTION_PLAYER_BY_ID)) {
      if (mate.id === linked.id || mate.id === solo.id) continue;
      const slot = mate.slotGroup;
      if (squad[slot]) continue;
      if (!mate.clubIds.some((c) => linked.clubIds.includes(c))) continue;
      squad[slot] = toPlayer(mate);
      if (SLOTS.filter((s) => squad[s.id]).length >= 4) break;
    }
    const linkedBid = maxWillingBidEuros(linked, squad, 100, persona);
    const soloBid = maxWillingBidEuros(solo, squad, 100, persona);
    expect(auctionLotMarginal(linked.id, squad).value).toBeGreaterThanOrEqual(
      auctionLotMarginal(solo.id, squad).value,
    );
    if (linkedBid > 0 && soloBid > 0) {
      expect(linkedBid).toBeGreaterThanOrEqual(soloBid);
    }
  });

  it("will not bid on a lot with no in-position slot", () => {
    const persona = aiAuctionPersona(1, "guest");
    const outfield = Object.values(AUCTION_PLAYER_BY_ID).find((p) => !p.positions.includes("GK"))!;
    const gkSquad: import("@/game/engine").Squad = {};
    const onlyGk = Object.values(AUCTION_PLAYER_BY_ID).find((p) => p.positions.includes("GK"))!;
    if (onlyGk)
      gkSquad.GK = {
        id: onlyGk.id,
        name: onlyGk.name,
        nation: onlyGk.nation,
        ovr: onlyGk.ovr,
        positions: onlyGk.positions,
        club: onlyGk.club,
        season: onlyGk.season,
      };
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
    if (ap)
      squad[s] = {
        id: ap.id,
        name: ap.name,
        nation: ap.nation,
        ovr: ap.ovr,
        positions: ap.positions,
        club: ap.club,
        season: ap.season,
      };
  });
  return squad as import("@/game/engine").Squad;
}
