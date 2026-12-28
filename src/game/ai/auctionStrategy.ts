import {
  AUCTION_PLAYER_BY_ID,
  auctionLotChemPreview,
  auctionStrengthOf,
  toPlayer,
} from "@/game/auction";
import type { AuctionPlayer } from "@/game/auction";
import { SLOTS, type SlotId, type Squad } from "@/game/engine";
import { aiPickFromSeed } from "@/game/ai/choices";

const XI = 11;
/** €m kept for each empty slot after winning this lot. */
const MIN_RESERVE_PER_EMPTY = 5;
/** Max single-lot spend even for elite targets. */
const HARD_LOT_CAP = 32;

export type AiAuctionPersona = {
  /** Bid ceiling multiplier (~0.88–1.12). */
  spend: number;
  /** Minimum marginal strength gain to enter a lot (0–1 scale). */
  minGain: number;
};

export function aiAuctionPersona(roomSeed: number, side: string): AiAuctionPersona {
  const n = aiPickFromSeed(roomSeed + side.charCodeAt(0) * 17);
  const spend = 0.88 + (n % 25) / 100;
  const minGain = 0.006 + (n % 7) / 1000;
  return { spend, minGain };
}

export function squadFillCount(squad: Squad): number {
  return SLOTS.filter((s) => squad[s.id]).length;
}

export function slotsStillNeeded(squad: Squad): number {
  return Math.max(0, XI - squadFillCount(squad));
}

/** Slot that maximises auction strength (rating + chemistry rules). */
export function bestPlacementSlot(lotId: string, squad: Squad): SlotId | null {
  const ap = AUCTION_PLAYER_BY_ID[lotId];
  if (!ap) return null;
  const base = auctionStrengthOf(squad).value;
  let best: { slot: SlotId; value: number } | null = null;
  for (const { id } of SLOTS) {
    if (squad[id]) continue;
    const next = { ...squad, [id]: toPlayer(ap) };
    const value = auctionStrengthOf(next).value;
    if (!best || value > best.value) best = { slot: id, value };
  }
  return best?.slot ?? null;
}

/** Change in team strength value if the lot is placed optimally. */
export function marginalLotStrengthGain(lotId: string, squad: Squad): number {
  const ap = AUCTION_PLAYER_BY_ID[lotId];
  if (!ap) return 0;
  const base = auctionStrengthOf(squad).value;
  let best = 0;
  for (const { id } of SLOTS) {
    if (squad[id]) continue;
    const next = { ...squad, [id]: toPlayer(ap) };
    best = Math.max(best, auctionStrengthOf(next).value - base);
  }
  return best;
}

function criticalRoleBoost(lot: AuctionPlayer, squad: Squad): number {
  const empty = SLOTS.filter((s) => !squad[s.id]);
  const needGk = empty.some((s) => s.id === "GK");
  if (needGk && lot.positions.includes("GK")) return 6;
  const needSt = empty.some((s) => s.id === "ST");
  if (needSt && lot.positions.includes("ST") && lot.ovr >= 84) return 2;
  return 0;
}

/**
 * Highest absolute bid (€m) this manager should pay for the current lot,
 * from marginal strength + chemistry preview and remaining budget.
 */
export function maxWillingBidEuros(
  lot: AuctionPlayer,
  squad: Squad,
  budget: number,
  persona: AiAuctionPersona,
): number {
  const needed = slotsStillNeeded(squad);
  if (needed <= 0) return 0;

  const preview = auctionLotChemPreview(lot, squad);
  const gain = marginalLotStrengthGain(lot.id, squad);
  if (gain < persona.minGain && needed > 2 && !preview.highlight.length) return 0;
  if (!preview.canPlayInPosition && lot.ovr < 87 && needed > 3) return 0;

  const topLink = preview.links[0]?.mult ?? 1;
  const chemEuros = topLink >= 3 ? 5 : topLink >= 2 ? 3 : 0;
  const ratingEuros = (lot.ovr - 80) * 0.55;
  const gainEuros = gain * 140;
  const roleEuros = criticalRoleBoost(lot, squad);

  let willing = (3 + ratingEuros + gainEuros + chemEuros + roleEuros) * persona.spend;
  if (needed > 7) willing *= 0.72;
  else if (needed > 4) willing *= 0.88;

  willing = Math.min(willing, HARD_LOT_CAP);
  const affordable = Math.max(0, budget - (needed - 1) * MIN_RESERVE_PER_EMPTY);
  return Math.floor(Math.min(willing, affordable));
}

export function pickBidRaise(
  highBid: number,
  cap: number,
  lotOvr: number,
): 1 | 5 | 10 | null {
  const min = highBid + 1;
  if (min > cap) return null;
  const headroom = cap - min;
  if (lotOvr >= 91 && headroom >= 10 && min + 10 <= cap) return 10;
  if (lotOvr >= 88 && headroom >= 5 && min + 5 <= cap) return 5;
  return 1;
}