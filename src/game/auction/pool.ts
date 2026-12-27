/**
 * Auction XI master pool: 110 curated icons from `catalog.ts`.
 */
import type { SlotId } from "@/game/engine";
import { UCL_CLUB_BY_ID } from "@/game/ucl/data";
import { AUCTION_CATALOG } from "./catalog";
import { AUCTION_POOL_PER_SLOT, type AuctionPlayer } from "./types";

function slug(name: string): string {
  return name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");
}

function knownClubs(ids: string[]): string[] {
  return ids.filter((id) => Boolean(UCL_CLUB_BY_ID[id]));
}

export const AUCTION_MASTER_POOL: AuctionPlayer[] = AUCTION_CATALOG.map((row) => {
  const careerProfileId = slug(row.name);
  return {
    id: `auc:${careerProfileId}`,
    name: row.name,
    nation: row.nation,
    positions: row.positions,
    ovr: row.ovr,
    club: row.club,
    season: row.season,
    tier: row.tier,
    slotGroup: row.slot,
    careerProfileId,
    clubIds: knownClubs(row.clubs),
    careerClubIds: row.clubs,
    now: row.now,
    portraitAsset: row.portraitAsset ?? `/assets/auction/portraits/${careerProfileId}.jpg`,
  };
});

export const AUCTION_PLAYER_BY_ID: Record<string, AuctionPlayer> = Object.fromEntries(
  AUCTION_MASTER_POOL.map((p) => [p.id, p]),
);

export function auctionPlayersForSlot(slot: SlotId): AuctionPlayer[] {
  return AUCTION_MASTER_POOL.filter((p) => p.slotGroup === slot);
}

/** Assert frozen pool shape (used by tests). */
export function auctionPoolStats() {
  const bySlot: Record<string, number> = {};
  const byTier: Record<string, number> = {};
  for (const p of AUCTION_MASTER_POOL) {
    bySlot[p.slotGroup] = (bySlot[p.slotGroup] ?? 0) + 1;
    byTier[p.tier] = (byTier[p.tier] ?? 0) + 1;
  }
  return {
    total: AUCTION_MASTER_POOL.length,
    bySlot,
    byTier,
    expectedPerSlot: AUCTION_POOL_PER_SLOT,
  };
}
