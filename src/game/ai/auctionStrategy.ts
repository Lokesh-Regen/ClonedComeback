import {
  AUCTION_MASTER_POOL,
  AUCTION_PLAYER_BY_ID,
  auctionChemistry,
  auctionPlayersForSlot,
  auctionStrengthOf,
  slotAccepts,
  toPlayer,
} from "@/game/auction";
import type { AuctionPlayer } from "@/game/auction";
import { SLOTS, type SlotId, type Squad } from "@/game/engine";
import { aiPickFromSeed } from "@/game/ai/choices";

const XI = 11;

type Line = "GK" | "DEF" | "MID" | "ATT";
const LINE: Record<SlotId, Line> = {
  GK: "GK",
  LB: "DEF",
  LCB: "DEF",
  RCB: "DEF",
  RB: "DEF",
  LCM: "MID",
  CDM: "MID",
  RCM: "MID",
  LW: "ATT",
  ST: "ATT",
  RW: "ATT",
};

/** How a manager shops. Everything is around 1: they all want to win, each in his own way. */
export type AiAuctionPersona = {
  /** Share of a fair price he will go to. */
  spend: number;
  /** How steeply he pays more for better players. */
  star: number;
  /** How much shared clubs are worth to him. */
  chem: number;
  /** Where he spends first, in OVR points. */
  taste: Partial<Record<Line, number>>;
  /** How far beyond his own price he goes to make a rival pay. */
  spoil: number;
};

const STYLES: Record<string, Partial<AiAuctionPersona>> = {
  pep: { chem: 1.3, taste: { MID: 1.2 } },
  mou: { spoil: 0.16, taste: { GK: 1, DEF: 1.2 } },
  carlo: { star: 1.12, taste: { ATT: 0.8 } },
  flick: { spend: 1.05, taste: { ATT: 1, MID: 0.5 } },
  wenger: { spend: 0.95, chem: 1.2, taste: { MID: 0.8 } },
  arteta: { chem: 1.15, taste: { DEF: 0.8 } },
  fergi: { spoil: 0.12, star: 1.05 },
  klopp: { spend: 1.04, chem: 1.1, taste: { ATT: 0.8 } },
  conte: { taste: { DEF: 1, MID: 0.6 } },
  simeone: { spoil: 0.14, spend: 0.97, taste: { GK: 0.8, DEF: 1 } },
  zidane: { star: 1.12, taste: { MID: 0.8 } },
  ange: { spend: 1.07, taste: { ATT: 1.1 } },
};

export function aiAuctionPersona(
  roomSeed: number,
  side: string,
  name?: string | null,
): AiAuctionPersona {
  const n = aiPickFromSeed(roomSeed + side.charCodeAt(0) * 17);
  const style = STYLES[(name ?? "").replace(/^AI-/i, "").toLowerCase()] ?? {};
  // The same manager is never quite the same twice.
  const mood = 0.97 + (n % 7) / 100;
  return { star: 1, chem: 1, taste: {}, spoil: 0.05, ...style, spend: (style.spend ?? 1) * mood };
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
  /** Lift to squad chemistry (0–100) when placed in `slot`. */
  chem: number;
  slot: SlotId | null;
};

/** Best in-position slot and lift to auction Team Rating (OVR average + chem). */
export function auctionLotMarginal(lotId: string, squad: Squad): AuctionLotMarginal {
  const ap = AUCTION_PLAYER_BY_ID[lotId];
  if (!ap) return { value: 0, rating: 0, chem: 0, slot: null };
  const legal = inPositionSlotsForLot(lotId, squad);
  const base = auctionStrengthOf(squad);
  const baseChem = auctionChemistry(squad).chemistry;
  if (!legal.length) return { value: 0, rating: 0, chem: 0, slot: null };

  let best: { value: number; rating: number; chem: number; slot: SlotId; score: number } | null =
    null;
  for (const slot of legal) {
    const nextSquad = { ...squad, [slot]: toPlayer(ap) };
    const next = auctionStrengthOf(nextSquad);
    const value = next.value - base.value;
    const rating = next.rating - base.rating;
    const chem = auctionChemistry(nextSquad).chemistry - baseChem;
    const fit = slotFitScore(ap, slot);
    const score = value * 10_000 + rating * 100 + chem * 80 + fit;
    if (!best || score > best.score) {
      best = { value, rating, chem, slot, score };
    }
  }
  return best
    ? { value: best.value, rating: best.rating, chem: best.chem, slot: best.slot }
    : { value: 0, rating: 0, chem: 0, slot: null };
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

/** What a manager can see of the room besides his own team. */
export type AiMarket = {
  /** Lots still to come, this one included, that can play in a place. Numbers, never names. */
  left: (slot: SlotId) => number;
  /** The most any rival who is still bidding could pay. */
  rivalBudget: number;
};

/** What a place usually brings, from the ten players authored for it. */
const TYPICAL = Object.fromEntries(
  SLOTS.map((s) => {
    const list = auctionPlayersForSlot(s.id);
    return [s.id, list.reduce((n, p) => n + p.ovr, 0) / list.length];
  }),
) as Record<SlotId, number>;

/** Players of the whole pool he shares a club with: how easily a team grows around him. */
const REACH = new Map(
  AUCTION_MASTER_POOL.map((p) => [
    p.id,
    AUCTION_MASTER_POOL.filter((q) => q !== p && q.clubIds.some((c) => p.clubIds.includes(c)))
      .length,
  ]),
);
const MEAN_REACH = [...REACH.values()].reduce((a, b) => a + b, 0) / REACH.size;

/** Links a normal signing would bring now: the average of everyone authored for the place. */
function usualChem(slot: SlotId, squad: Squad, base: number): number {
  const list = auctionPlayersForSlot(slot).filter(
    (p) => !Object.values(squad).some((q) => q?.id === p.id),
  );
  if (!list.length) return 0;
  return (
    list.reduce(
      (n, p) => n + auctionChemistry({ ...squad, [slot]: toPlayer(p) }).chemistry - base,
      0,
    ) / list.length
  );
}

/**
 * How much better than a normal signing he is for this team, in OVR points. Rating and
 * chemistry count about the same in a match, so a point of either is worth a point here.
 */
export function lotSurplus(
  lot: AuctionPlayer,
  squad: Squad,
  persona: AiAuctionPersona,
): { slot: SlotId; points: number } | null {
  const base = auctionChemistry(squad).chemistry;
  const needed = slotsStillNeeded(squad);
  let best: { slot: SlotId; points: number } | null = null;
  for (const slot of inPositionSlotsForLot(lot.id, squad)) {
    const chem =
      auctionChemistry({ ...squad, [slot]: toPlayer(lot) }).chemistry -
      base -
      usualChem(slot, squad, base);
    const future = ((REACH.get(lot.id)! - MEAN_REACH) / MEAN_REACH) * 3 * (needed / XI);
    const points =
      lot.ovr -
      TYPICAL[slot] +
      (chem * 0.8 + future) * persona.chem +
      (persona.taste[LINE[slot]] ?? 0);
    if (!best || points > best.points) best = { slot, points };
  }
  return best;
}

/** €m kept back for every other empty place. */
const KEEP = 2;

/**
 * The most this manager pays for the lot. A normal player for the place is worth an equal share
 * of what is left; every point better or worse moves the price by about a fifth. Money has no
 * use after the last signing, so his share grows if he has been too careful.
 */
export function maxWillingBidEuros(
  lot: AuctionPlayer,
  squad: Squad,
  budget: number,
  persona: AiAuctionPersona,
  market?: AiMarket,
): number {
  const needed = slotsStillNeeded(squad);
  if (needed <= 0) return 0;
  const surplus = lotSurplus(lot, squad, persona);
  if (!surplus) return 0;
  const { slot, points } = surplus;

  // Somebody better is still to come: let the rival have this one.
  const left = market?.left(slot) ?? 3;
  if (points < -1.5 && left > 1) return 0;

  const share = budget / needed;
  const scarce = left <= 1 ? 1.5 : left === 2 ? 1.15 : 1;
  const willing = share * Math.exp(points * 0.19 * persona.star) * persona.spend * scarce;
  const ceiling = needed > 6 ? budget * 0.34 : needed > 3 ? budget * 0.5 : budget;
  const affordable = Math.max(0, budget - (needed - 1) * KEEP);
  return Math.floor(Math.min(willing, ceiling, affordable));
}

/** Small steps win a player cheaply; a big one shows a rival far below his price to forget it. */
export function pickBidRaise(highBid: number, cap: number, points = 0): 1 | 5 | 10 | null {
  const min = highBid + 1;
  if (min > cap) return null;
  if (highBid > 0 && points >= 3 && cap - highBid >= 12) return 5;
  return 1;
}
