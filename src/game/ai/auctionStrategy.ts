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
/** €m kept for each empty slot after winning this lot (ramps up early auction). */
function reservePerEmptySlot(needed: number): number {
  if (needed >= 10) return 9;
  if (needed >= 7) return 8;
  return 7;
}
/** Max single-lot spend; tighter while the XI is still mostly empty. */
function lotHardCap(needed: number, lotOvr: number): number {
  const base = needed >= 9 ? 12 : needed >= 7 ? 16 : needed >= 5 ? 20 : 26;
  if (lotOvr >= 91 && needed <= 6) return Math.max(base, 22);
  return base;
}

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

export type AuctionLotMarginal = {
  value: number;
  rating: number;
  slot: SlotId | null;
};

/** Best in-position slot and lift to auction Team Rating (OVR average + chem). */
export function auctionLotMarginal(lotId: string, squad: Squad): AuctionLotMarginal {
  const ap = AUCTION_PLAYER_BY_ID[lotId];
  if (!ap) return { value: 0, rating: 0, slot: null };
  const legal = inPositionSlotsForLot(lotId, squad);
  const base = auctionStrengthOf(squad);
  if (!legal.length) return { value: 0, rating: 0, slot: null };

  let best: { value: number; rating: number; slot: SlotId; score: number } | null = null;
  for (const slot of legal) {
    const next = auctionStrengthOf({ ...squad, [slot]: toPlayer(ap) });
    const value = next.value - base.value;
    const rating = next.rating - base.rating;
    const fit = slotFitScore(ap, slot);
    const score = value * 10_000 + rating * 100 + fit;
    if (!best || score > best.score) {
      best = { value, rating, slot, score };
    }
  }
  return best ? { value: best.value, rating: best.rating, slot: best.slot } : { value: 0, rating: 0, slot: null };
}

/** Prefer authored slot when it is tied for best Team Rating lift. */
export function bestPlacementSlot(lotId: string, squad: Squad): SlotId | null {
  const ap = AUCTION_PLAYER_BY_ID[lotId];
  if (!ap) return null;
  const marginal = auctionLotMarginal(lotId, squad);
  if (marginal.slot) {
    const legal = inPositionSlotsForLot(lotId, squad);
    if (legal.includes(ap.slotGroup)) {
      const atNatural = auctionStrengthOf({ ...squad, [ap.slotGroup]: toPlayer(ap) });
      const atBest = auctionStrengthOf({ ...squad, [marginal.slot]: toPlayer(ap) });
      if (atNatural.value >= atBest.value - 0.0005 && atNatural.rating >= atBest.rating - 1) {
        return ap.slotGroup;
      }
    }
    return marginal.slot;
  }
  if (slotsStillNeeded(squad) <= 1) {
    const open = SLOTS.filter((s) => !squad[s.id]);
    if (!open.length) return null;
    const base = auctionStrengthOf(squad);
    let best: { slot: SlotId; score: number } | null = null;
    for (const { id: slot } of open) {
      const next = auctionStrengthOf({ ...squad, [slot]: toPlayer(ap) });
      const score = (next.value - base.value) * 10_000 + (next.rating - base.rating);
      if (!best || score > best.score) best = { slot, score };
    }
    return best?.slot ?? open[0]!.id;
  }
  return null;
}

/** Marginal match-strength value (0..1 scale) when placed in-position. */
export function marginalLotStrengthGain(lotId: string, squad: Squad): number {
  return auctionLotMarginal(lotId, squad).value;
}

/** Share of per-slot budget this lot may consume at most. */
function lotBudgetShare(
  lot: AuctionPlayer,
  marginal: Pick<AuctionLotMarginal, "value" | "rating">,
  roleEuros: number,
  needed: number,
): number {
  if (roleEuros >= 4) return 0.4;
  if (marginal.rating >= 2 || marginal.value >= 0.032) return 0.34;
  if (lot.ovr >= 90 && marginal.value >= 0.02) return 0.3;
  if (lot.ovr >= 87 && marginal.value >= 0.015) return 0.22;
  if (needed >= 8) return 0.11;
  if (needed >= 5) return 0.16;
  return 0.2;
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
  const marginal = auctionLotMarginal(lot.id, squad);
  const { value: gain, rating: ratingGain } = marginal;
  const roleEuros = roleNeedBoost(lot, squad);
  if (gain < persona.minGain && needed > 2 && !preview.highlight.length && roleEuros < 3) {
    return 0;
  }
  if (needed >= 8 && gain < 0.016 && roleEuros < 4 && lot.ovr < 89) {
    return 0;
  }

  const topLink = preview.links[0]?.mult ?? 1;
  const chemEuros = topLink >= 3 ? 2 : topLink >= 2 ? 1 : 0;
  const ratingEuros = Math.max(0, ratingGain) * 1.6;
  const filled = squadFillCount(squad);
  const gainScale = 0.4 + 0.6 * Math.min(1, filled / 5);
  const gainEuros = gain * 120 * gainScale;
  let willing = (1.5 + ratingEuros + gainEuros + chemEuros + roleEuros) * persona.spend;

  const perSlot = budget / needed;
  const shareCap = perSlot * lotBudgetShare(lot, marginal, roleEuros, needed);
  willing = Math.min(willing, shareCap + roleEuros * 0.5);

  willing = Math.min(willing, lotHardCap(needed, lot.ovr));
  const reserve = reservePerEmptySlot(needed);
  const affordable = Math.max(0, budget - (needed - 1) * reserve);
  return Math.floor(Math.min(willing, affordable));
}

export function pickBidRaise(
  highBid: number,
  cap: number,
  marginal: Pick<AuctionLotMarginal, "value" | "rating">,
): 1 | 5 | 10 | null {
  const min = highBid + 1;
  if (min > cap) return null;
  const headroom = cap - min;
  const hot = marginal.rating >= 2 || marginal.value >= 0.04;
  const warm = marginal.rating >= 1 || marginal.value >= 0.02;
  if (hot && headroom >= 10 && min + 10 <= cap) return 10;
  if (warm && headroom >= 5 && min + 5 <= cap) return 5;
  return 1;
}