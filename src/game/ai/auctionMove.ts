import {
  AUCTION_PLAYER_BY_ID,
  canBid,
  canSkip,
  canTakeLotOnSlot,
  raiseBid,
  type AuctionSide,
  type AuctionState,
} from "@/game/auction";
import type { SlotId } from "@/game/engine";
import {
  aiAuctionPersona,
  auctionLotMarginal,
  bestPlacementSlot,
  inPositionSlotsForLot,
  maxWillingBidEuros,
  pickBidRaise,
  slotsStillNeeded,
} from "@/game/ai/auctionStrategy";
import { seedFrom } from "@/game/versus";

export type AiAuctionCommand =
  | { kind: "bid"; lot: string; seen: number; raise: 1 | 5 | 10 }
  | { kind: "skip"; lot: string }
  | { kind: "place"; slot: SlotId }
  | { kind: "take"; slot: SlotId }
  | null;

export function aiAuctionCommand(
  state: AuctionState,
  side: AuctionSide,
  roomSeed: number,
): AiAuctionCommand {
  const lotId = state.pile[0] ?? "";
  const squad = state.squads[side];
  const persona = aiAuctionPersona(roomSeed, side);

  const unplaced = state.unplaced[side];
  if (unplaced) {
    const slot = bestPlacementSlot(unplaced, squad);
    return slot ? { kind: "place", slot } : null;
  }

  if (canTakeLotOnSlot(state, side)) {
    const slot = bestPlacementSlot(lotId, squad);
    return slot ? { kind: "take", slot } : null;
  }

  if (canBid(state, side)) {
    const lot = AUCTION_PLAYER_BY_ID[lotId];
    if (!lot || slotsStillNeeded(squad) <= 0 || !inPositionSlotsForLot(lotId, squad).length) {
      if (canSkip(state, side)) return { kind: "skip", lot: lotId };
      return null;
    }

    const budget = state.budgets[side];
    const cap = maxWillingBidEuros(lot, squad, budget, persona);

    if (state.highBidder === side && state.highBid > 0 && state.highBid <= cap) {
      if (canSkip(state, side)) return { kind: "skip", lot: lotId };
      return null;
    }

    if (cap < state.highBid + 1) {
      if (canSkip(state, side)) return { kind: "skip", lot: lotId };
      return null;
    }

    const raise = pickBidRaise(state.highBid, cap, auctionLotMarginal(lotId, squad));
    if (raise) {
      const seen = state.highBid;
      const test = raiseBid(state, side, lotId, seen, raise);
      if (test.ok && test.state.highBid <= cap) {
        return { kind: "bid", lot: lotId, seen, raise };
      }
    }

    if (canSkip(state, side)) return { kind: "skip", lot: lotId };
    return null;
  }

  if (canSkip(state, side)) {
    return { kind: "skip", lot: lotId };
  }

  return null;
}

export function aiAuctionRoomSeed(roomId: string, generation: number): number {
  return seedFrom(`${roomId}:${generation}:ai-auction`);
}