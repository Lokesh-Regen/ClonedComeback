import {
  AUCTION_PLAYER_BY_ID,
  auctionSeats,
  canBid,
  canSkip,
  canTakeLotOnSlot,
  playerCountOf,
  raiseBid,
  slotAccepts,
  type AuctionPlayer,
  type AuctionSide,
  type AuctionState,
} from "@/game/auction";
import type { SlotId } from "@/game/engine";
import {
  aiAuctionPersona,
  bestPlacementSlot,
  inPositionSlotsForLot,
  lotSurplus,
  maxWillingBidEuros,
  pickBidRaise,
  slotsStillNeeded,
  type AiMarket,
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
  /** AI-Pep, AI-Mou and so on: each shops in his own way. */
  manager?: string | null,
): AiAuctionCommand {
  const lotId = state.pile[0] ?? "";
  const squad = state.squads[side];
  const persona = aiAuctionPersona(roomSeed, side, manager);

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
    const market = marketFor(state, side);
    let cap = maxWillingBidEuros(lot, squad, budget, persona, market);
    if (cap > 0 && state.highBid > 0) cap = pushRival(state, side, lot, cap, persona.spoil, market);

    if (state.highBidder === side && state.highBid > 0 && state.highBid <= cap) {
      if (canSkip(state, side)) return { kind: "skip", lot: lotId };
      return null;
    }

    if (cap < state.highBid + 1) {
      if (canSkip(state, side)) return { kind: "skip", lot: lotId };
      return null;
    }

    const raise = pickBidRaise(state.highBid, cap, lotSurplus(lot, squad, persona)?.points);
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

/** What anyone at the table can count: how many are left for each place, and who still has money. */
function marketFor(state: AuctionState, side: AuctionSide): AiMarket {
  const rivals = auctionSeats(playerCountOf(state)).filter(
    (s) => s !== side && !state.skips[s] && slotsStillNeeded(state.squads[s]) > 0,
  );
  return {
    left: (slot) => state.pile.filter((id) => slotAccepts(slot, AUCTION_PLAYER_BY_ID[id]!)).length,
    rivalBudget: Math.max(0, ...rivals.map((s) => state.budgets[s])),
  };
}

/** If the man in front wants the player more than we do, make him pay for it. */
function pushRival(
  state: AuctionState,
  side: AuctionSide,
  lot: AuctionPlayer,
  cap: number,
  spoil: number,
  market: AiMarket,
) {
  const rival = state.highBidder;
  if (!rival || rival === side) return cap;
  const theirs = maxWillingBidEuros(
    lot,
    state.squads[rival],
    state.budgets[rival],
    aiAuctionPersona(0, rival),
    market,
  );
  if (theirs <= cap) return cap;
  const mine = state.budgets[side] - (slotsStillNeeded(state.squads[side]) - 1) * 4;
  return Math.max(cap, Math.floor(Math.min(cap * (1 + spoil), theirs * 0.8, mine)));
}

export function aiAuctionRoomSeed(roomId: string, generation: number): number {
  return seedFrom(`${roomId}:${generation}:ai-auction`);
}
