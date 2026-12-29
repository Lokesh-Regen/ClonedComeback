import type { AuctionHalftimeMood } from "@/game/auction/simConstants";
import type { Dir } from "@/game/shootout";

const DIRS: Dir[] = ["L", "C", "R"];

/** Deterministic pseudo-choice from a stable seed (room, generation, kick, etc.). */
export function aiPickFromSeed(seed: number): number {
  let x = seed | 0;
  x ^= x << 13;
  x ^= x >>> 17;
  x ^= x << 5;
  return Math.abs(x);
}

/** What a manager says at half time: chase when behind, protect a lead, mostly stay calm when level. */
export function aiHalftimeMood(seed: number, lead = 0): AuctionHalftimeMood {
  const n = aiPickFromSeed(seed) % 100;
  if (lead < 0) return n < 85 ? "attack" : "balanced";
  if (lead > 0) return n < (lead > 1 ? 70 : 50) ? "defend" : n < 90 ? "balanced" : "attack";
  return n < 50 ? "balanced" : n < 92 ? "attack" : "defend";
}

export function aiPenaltyDir(seed: number): Dir {
  return DIRS[aiPickFromSeed(seed) % DIRS.length]!;
}
