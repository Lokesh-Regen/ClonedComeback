/**
 * Auction chemistry / crest display.
 * In-position players use UCL-style club-link chemistry and represented cores.
 * Out-of-position slots contribute rating only (0 chemistry) and show nation flags.
 */
import type { Player } from "@/game/data";
import { SLOTS, type SlotId, type Squad, type Strength } from "@/game/engine";
import { clubCrest } from "@/game/ucl/primary";
import { uclChemistryFromConnections } from "@/game/ucl/chemistry";
import { UCL_CLUB_BY_ID } from "@/game/ucl/data";
import { auctionSlotRating } from "./cardStats";
import { AUCTION_PLAYER_BY_ID } from "./pool";
import {
  AUCTION_RATING_ANCHOR,
  AUCTION_RATING_SPAN,
  AUCTION_STRENGTH_CHEM_WEIGHT,
  AUCTION_STRENGTH_RATING_WEIGHT,
} from "./simConstants";
import type { AuctionPlayer } from "./types";
import { SLOTS as SLOT_DEFS } from "@/game/engine";

export function slotAccepts(slot: SlotId, p: Player | AuctionPlayer): boolean {
  const accepts = SLOTS.find((s) => s.id === slot)!.accepts;
  return accepts.some((a) => p.positions.includes(a));
}

/** In-position auction players only (OOP excluded from chem + cores). */
export function inPositionAuctionPlayers(squad: Squad): AuctionPlayer[] {
  const out: AuctionPlayer[] = [];
  for (const slot of SLOTS) {
    const p = squad[slot.id];
    if (!p) continue;
    if (!slotAccepts(slot.id, p)) continue;
    const ap = AUCTION_PLAYER_BY_ID[p.id];
    if (ap) out.push(ap);
  }
  return out;
}

function sharedClub(a: AuctionPlayer, b: AuctionPlayer): boolean {
  const small = a.clubIds.length <= b.clubIds.length ? a.clubIds : b.clubIds;
  const large = new Set(small === a.clubIds ? b.clubIds : a.clubIds);
  return small.some((id) => large.has(id));
}

/** Pelé-only: no EU clubs in pool → fixed lot / squad chem lift (everyone else: club links only). */
export const PELE_ICON_LINK_MULT = 6;

export function isPeleIconChem(p: AuctionPlayer): boolean {
  return p.careerProfileId === "pele";
}

/** @deprecated Use isPeleIconChem — only Pelé gets non-club chem UI. */
export function usesNationChem(p: AuctionPlayer): boolean {
  return isPeleIconChem(p);
}

export const AUCTION_NATION_LINK_PREFIX = "nation:";

export function auctionConnectionCount(players: AuctionPlayer[]): number {
  let n = 0;
  for (let i = 0; i < players.length; i += 1) {
    for (let j = i + 1; j < players.length; j += 1) {
      if (sharedClub(players[i], players[j])) n += 1;
    }
  }
  if (players.some(isPeleIconChem)) {
    n += PELE_ICON_LINK_MULT - 1;
  }
  return n;
}

export function auctionChemistry(squad: Squad): { connections: number; chemistry: number } {
  const players = inPositionAuctionPlayers(squad);
  const connections = auctionConnectionCount(players);
  return { connections, chemistry: uclChemistryFromConnections(connections) };
}

/**
 * Squad strength = player rating + chemistry (OOP: rating counts, 0 chem contribution).
 * Uses the same rating+chem blend shape as UCL for match scoring.
 */
function auctionCardTeamRating(squad: Squad): number {
  let sum = 0;
  let n = 0;
  for (const slot of SLOT_DEFS) {
    const p = squad[slot.id];
    if (!p) continue;
    const ap = AUCTION_PLAYER_BY_ID[p.id];
    if (!ap) continue;
    sum += auctionSlotRating(ap, slot.id);
    n += 1;
  }
  return n ? sum / n : 0;
}

export function auctionStrengthOf(squad: Squad): Strength {
  const players = Object.values(squad).filter(Boolean) as Player[];
  if (!players.length) return { rating: 0, chem: 0, value: 0 };
  const rawRating = auctionCardTeamRating(squad);
  const rating = Math.round(rawRating);
  const chem = auctionChemistry(squad).chemistry;
  const ratingScore = Math.max(
    0,
    Math.min(100, ((rawRating - AUCTION_RATING_ANCHOR) / AUCTION_RATING_SPAN) * 100),
  );
  const value =
    (ratingScore * AUCTION_STRENGTH_RATING_WEIGHT + chem * AUCTION_STRENGTH_CHEM_WEIGHT) / 100;
  return { rating, chem, value: Math.max(0, Math.min(1, value)) };
}

/**
 * Represented club core per in-position player (display-only).
 * Same idea as UCL representedCores: badge follows strongest shared club.
 */
export function auctionRepresentedCores(squad: Squad): Map<string, string> {
  const xi = inPositionAuctionPlayers(squad);
  const counts = new Map<string, number>();
  for (const p of xi) for (const c of p.clubIds) counts.set(c, (counts.get(c) ?? 0) + 1);

  const out = new Map<string, string>();
  for (const p of xi) {
    const clubs = [...p.clubIds];
    if (!clubs.length) continue;
    const card = Object.values(UCL_CLUB_BY_ID).find((c) => c.displayName === p.club)?.clubId;
    const others = (c: string) => (counts.get(c) ?? 0) - 1;
    const best = Math.max(0, ...clubs.map(others));
    if (best <= 0) {
      out.set(
        p.id,
        card && clubs.includes(card) ? card : [...clubs].sort()[0],
      );
      continue;
    }
    const tied = clubs.filter((c) => others(c) === best).sort();
    out.set(p.id, card && tied.includes(card) ? card : tied[0]);
  }
  return out;
}

/** Crest URL for in-position players; null for empty/OOP (UI shows flag). */
export function auctionSquadCrests(squad: Squad): Record<string, string | null> {
  const cores = auctionRepresentedCores(squad);
  const crests: Record<string, string | null> = {};
  for (const slot of SLOTS) {
    const p = squad[slot.id];
    if (!p) continue;
    if (!slotAccepts(slot.id, p)) {
      crests[p.id] = null;
      continue;
    }
    crests[p.id] = clubCrest(cores.get(p.id)) ?? null;
  }
  return crests;
}

/**
 * Lot-card preview: club link multipliers if the player is placed in-position
 * on an open slot (prefers their authored slot group).
 */
export function auctionLotChemPreview(
  candidate: AuctionPlayer,
  squad: Squad,
): {
  canPlayInPosition: boolean;
  /** Sorted desc; mult = in-position mates at club + 1 (self). */
  links: { clubId: string; mult: number }[];
  highlight: { clubId: string; mult: number }[];
} {
  const open = SLOTS.filter((s) => !squad[s.id] && slotAccepts(s.id, candidate));
  if (!open.length) {
    return { canPlayInPosition: false, links: [], highlight: [] };
  }
  const drafted = inPositionAuctionPlayers(squad);
  const links = candidate.clubIds
    .map((clubId) => ({
      clubId,
      mult: 1 + drafted.filter((d) => d.clubIds.includes(clubId)).length,
    }))
    .sort((a, b) => b.mult - a.mult || a.clubId.localeCompare(b.clubId));

  if (isPeleIconChem(candidate)) {
    links.push({
      clubId: `${AUCTION_NATION_LINK_PREFIX}${candidate.nation}`,
      mult: PELE_ICON_LINK_MULT,
    });
    links.sort((a, b) => b.mult - a.mult || a.clubId.localeCompare(b.clubId));
  }

  const highlight = links.filter((l) => l.mult >= 2);
  return { canPlayInPosition: true, links, highlight };
}

/** Club cores panel rows (active ≥2, then potential ×1). */
export function auctionClubCores(squad: Squad) {
  const drafted = inPositionAuctionPlayers(squad);
  const counts = new Map<string, number>();
  for (const p of drafted) {
    for (const clubId of p.clubIds) counts.set(clubId, (counts.get(clubId) ?? 0) + 1);
  }
  const all = [...counts.entries()].map(([clubId, count]) => ({ clubId, count }));
  const active = all
    .filter((c) => c.count >= 2)
    .sort((a, b) => b.count - a.count || a.clubId.localeCompare(b.clubId));
  const potential = all
    .filter((c) => c.count === 1)
    .sort((a, b) => a.clubId.localeCompare(b.clubId));
  return { active, potential };
}
