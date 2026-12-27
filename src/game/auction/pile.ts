import { SLOTS } from "@/game/engine";
import { auctionPlayersForSlot } from "./pool";
import { AUCTION_PILE_PER_SLOT } from "./types";

/** Deterministic mulberry32 RNG from a 32-bit seed. */
export function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export function shuffleInPlace<T>(arr: T[], rnd: () => number): T[] {
  for (let i = arr.length - 1; i > 0; i -= 1) {
    const j = Math.floor(rnd() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}

/**
 * Per-match pile: randomly draw 3 of 10 from each slot group, then shuffle.
 * Returns 33 auction player ids.
 */
export function buildMatchPile(seed: number, perSlot: number = AUCTION_PILE_PER_SLOT): string[] {
  const rnd = mulberry32(seed);
  const n = Math.max(1, Math.min(10, Math.floor(perSlot)));
  const ids: string[] = [];
  for (const { id: slot } of SLOTS) {
    const group = [...auctionPlayersForSlot(slot)];
    shuffleInPlace(group, rnd);
    ids.push(...group.slice(0, n).map((p) => p.id));
  }
  shuffleInPlace(ids, rnd);
  return ids;
}
