import {
  AUCTION_PLAYER_BY_ID,
  auctionLotChemPreview,
  auctionStrengthOf,
  slotAccepts,
  toPlayer,
} from "@/game/auction";
import type { AuctionPlayer } from "@/game/auction";
import { SLOTS, type SlotId, type Squad } from "@/game/engine";
import { aiPickFromSeed } from "@/game/ai/choices";

const XI = 11;
/** €m kept for each empty slot after winning this lot. */
const MIN_RESERVE_PER_EMPTY = 7;
/** Max single-lot spend even for elite targets. */
const HARD_LOT_CAP = 26;

export type AiAuctionPersona = {
  spend: number;
  minGain: number;
};

export function aiAuctionPersona(roomSeed: number, side: string): AiAuctionPersona {
  const n = aiPickFromSeed(roomSeed + side.charCodeAt(0) * 17);
  const spend = 0.88 + (n % 25) / 100;
  const minGain = 0.008 + (n % 6) / 1000;
  return { spend, minGain };
}

export function squadFillCount(squad: Squad): number {
  return SLOTS.filter((s) => squad[s.id]).length;
}

export function slotsStillNeeded(squad: Squad): number {
  return Math.max(0, XI - squadFillCount(squad));
}

/** In-position empty slots this lot can legally fill (only what is on the lot card). */
export function inPositionSlotsForLot(lotId: string, squad: Squad): SlotId[] {
  const ap = AUCTION_PLAYER_BY_ID[lotId];
  if (!ap) return [];
  return SLOTS.filter((s) => !squad[s.id] && slotAccepts(s.id, ap)).map((s) => s.id);
}

function slotFitScore(ap: AuctionPlayer, slot: SlotId): number {
  if (!slotAccepts(slot, ap)) return -1;
  let score = 0;
  if (ap.slotGroup === slot) score += 8;
  const primary = ap.positions[0];
  const def = SLOTS.find((s) => s.id === slot);
  if (def?.accepts.some((p) => primary === p || (primary === "CB" && p === "CB"))) score += 3;
  return score;
}

/** Prefer authored slot, then best strength among legal positions only. */
export function bestPlacementSlot(lotId: string, squad: Squad): SlotId | null {
  const ap = AUCTION_PLAYER_BY_ID[lotId];
  if (!ap) return null;
  const legal = inPositionSlotsForLot(lotId, squad);
  if (legal.length) {
    if (legal.includes(ap.slotGroup)) return ap.slotGroup;
    const base = auctionStrengthOf(squad).value;
    let best: { slot: SlotId; score: number } | null = null;
    for (const slot of legal) {
      const value = auctionStrengthOf({ ...squad, [slot]: toPlayer(ap) }).value;
      const fit = slotFitScore(ap, slot);
      const score = value * 100 + fit;
      if (!best || score > best.score) best = { slot, score };
    }
    return best?.slot ?? legal[0]!;
  }
  if (slotsStillNeeded(squad) <= 1) {
    const open = SLOTS.find((s) => !squad[s.id]);
    return open?.id ?? null;
  }
  return null;
}

/** Marginal team strength only when placed in-position. */
export function marginalLotStrengthGain(lotId: string, squad: Squad): number {
  const ap = AUCTION_PLAYER_BY_ID[lotId];
  if (!ap) return 0;
  const legal = inPositionSlotsForLot(lotId, squad);
  if (!legal.length) return 0;
  const base = auctionStrengthOf(squad).value;
  let best = 0;
  for (const slot of legal) {
    const next = { ...squad, [slot]: toPlayer(ap) };
    best = Math.max(best, auctionStrengthOf(next).value - base);
  }
  return best;
}

function roleNeedBoost(lot: AuctionPlayer, squad: Squad): number {
  const emptyIds = SLOTS.filter((s) => !squad[s.id]).map((s) => s.id);
  if (emptyIds.includes("GK") && lot.positions.includes("GK")) return 5;
  for (const slot of emptyIds) {
    if (slotAccepts(slot, lot) && lot.slotGroup === slot) return 4;
  }
  if (emptyIds.includes("ST") && lot.positions.includes("ST") && lot.ovr >= 84) return 2;
  return 0;
}

/**
 * Max bid from visible lot + squad state. Returns 0 when the lot fits nowhere in-position.
 */
export function maxWillingBidEuros(
  lot: AuctionPlayer,
  squad: Squad,
  budget: number,
  persona: AiAuctionPersona,
): number {
  const needed = slotsStillNeeded(squad);
  if (needed <= 0) return 0;

  const legal = inPositionSlotsForLot(lot.id, squad);
  if (!legal.length) return 0;

  const preview = auctionLotChemPreview(lot, squad);
  const gain = marginalLotStrengthGain(lot.id, squad);
  if (gain < persona.minGain && needed > 2 && !preview.highlight.length && roleNeedBoost(lot, squad) < 3) {
    return 0;
  }

  const topLink = preview.links[0]?.mult ?? 1;
  const chemEuros = topLink >= 3 ? 4 : topLink >= 2 ? 2 : 0;
  const ratingEuros = Math.max(0, (lot.ovr - 82) * 0.45);
  const gainEuros = gain * 120;
  const roleEuros = roleNeedBoost(lot, squad);

  let willing = (2 + ratingEuros + gainEuros + chemEuros + roleEuros) * persona.spend;
  if (needed > 8) willing *= 0.65;
  else if (needed > 5) willing *= 0.82;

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