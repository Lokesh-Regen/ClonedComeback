import type { AuctionHalftimeMood } from "@/game/auction/simConstants";
import type { Dir } from "@/game/shootout";

const HT: AuctionHalftimeMood[] = ["balanced", "attack", "defend"];
const DIRS: Dir[] = ["L", "C", "R"];

/** Deterministic pseudo-choice from a stable seed (room, generation, kick, etc.). */
export function aiPickFromSeed(seed: number): number {
  let x = seed | 0;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  return Math.abs(x);
}

export function aiHalftimeMood(seed: number): AuctionHalftimeMood {
  return HT[aiPickFromSeed(seed) % HT.length]!;
}

export function aiPenaltyDir(seed: number): Dir {
  return DIRS[aiPickFromSeed(seed) % DIRS.length]!;
}