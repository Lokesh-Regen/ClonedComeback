import type { AuctionState } from "./types";

export const ALL_AUCTION_SIDES = ["host", "guest", "seat2", "seat3"] as const;
export type AuctionSide = (typeof ALL_AUCTION_SIDES)[number];
export type AuctionPlayerCount = 2 | 3 | 4;

export function auctionSeats(count: AuctionPlayerCount): AuctionSide[] {
  return ALL_AUCTION_SIDES.slice(0, count) as AuctionSide[];
}

export function pilePerSlotForCount(count: AuctionPlayerCount): number {
  return count + 1;
}

export function emptySideRecord<T>(fill: () => T): Record<AuctionSide, T> {
  return {
    host: fill(),
    guest: fill(),
    seat2: fill(),
    seat3: fill(),
  };
}

export function playerCountOf(state: AuctionState): AuctionPlayerCount {
  const n = state.playerCount ?? 2;
  return (n === 3 || n === 4 ? n : 2) as AuctionPlayerCount;
}

/** Merge persisted state with defaults for 3–4 player fields (legacy 2p saves). */
export function normalizeAuctionState(raw: AuctionState): AuctionState {
  const playerCount = playerCountOf(raw);
  const merge = <T>(partial: Partial<Record<AuctionSide, T>>, fallback: T): Record<AuctionSide, T> => {
    const base = emptySideRecord(() => fallback);
    for (const side of ALL_AUCTION_SIDES) {
      if (partial[side] !== undefined) base[side] = partial[side] as T;
    }
    return base;
  };
  return {
    ...raw,
    playerCount,
    squads: merge(raw.squads as Partial<Record<AuctionSide, AuctionState["squads"]["host"]>>, {}),
    owned: merge(raw.owned as Partial<Record<AuctionSide, string[]>>, []),
    budgets: merge(raw.budgets as Partial<Record<AuctionSide, number>>, 100),
    skips: merge(raw.skips as Partial<Record<AuctionSide, boolean>>, false),
    unplaced: merge(raw.unplaced as Partial<Record<AuctionSide, string | null>>, null),
  };
}