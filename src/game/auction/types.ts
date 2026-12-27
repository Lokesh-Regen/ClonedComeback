import type { Player, Pos } from "@/game/data";
import type { SlotId, Squad } from "@/game/engine";
import type { AuctionSide } from "./seats";

/** Auction display tiers (map to Classic-ish bands). */
export type AuctionTier = "average" | "good" | "excellent" | "legendary";

export type { AuctionSide, AuctionPlayerCount } from "./seats";

export interface AuctionPlayer {
  id: string;
  name: string;
  nation: string;
  positions: Pos[];
  ovr: number;
  club: string;
  season: string;
  tier: AuctionTier;
  /** Which of the 11 XI slots this player was authored into the master pool for. */
  slotGroup: SlotId;
  careerProfileId: string;
  /** The European clubs in `careerClubIds`: these drive chemistry and crest cores. */
  clubIds: string[];
  /** Every club shown on the lot, in career order. Look up with `auctionClub`. */
  careerClubIds: string[];
  /** Club id he plays for today, "retired" or "free agent". */
  now: string;
  /** Public URL for lot-card portrait (vendored under /assets/auction/portraits). */
  portraitAsset: string;
}

export const AUCTION_BUDGET = 100;
export const AUCTION_MIN_INCREMENT = 1;
export const AUCTION_LOT_MS = 10_000;
export const AUCTION_POOL_PER_SLOT = 10;
export const AUCTION_PILE_PER_SLOT = 3;
/** Classic sim goal/pressure scale for Auction XI (same diff → same favorite). */
export const AUCTION_GOAL_RATE_MULTIPLIER = 1.85;

export type AuctionPhase = "bidding" | "placing" | "recycle" | "autofill" | "complete";

export interface AuctionState {
  seed: number;
  /** 2 → 33 lots, 3 → 44, 4 → 55 (per-slot draws scale with player count). */
  playerCount?: 2 | 3 | 4;
  /** Remaining lot order; index 0 is the active lot when bidding. */
  pile: string[];
  /** Players already owned (won or auto-filled) by each side. */
  owned: Record<AuctionSide, string[]>;
  squads: Record<AuctionSide, Squad>;
  budgets: Record<AuctionSide, number>;
  /** Current high bid in €m; 0 means no bid yet. */
  highBid: number;
  highBidder: AuctionSide | null;
  skips: Record<AuctionSide, boolean>;
  /** Epoch ms when the current lot timer ends. */
  lotEndsAt: number;
  /** Won but not yet placed on the pitch. */
  unplaced: Record<AuctionSide, string | null>;
  phase: AuctionPhase;
  /** Goes up with every change, so a late reply never replaces a newer state. */
  rev?: number;
  /** Epoch ms when the last XI was completed; the league or knockout is timed from this. */
  completedAt?: number;
  /** Consecutive unbid/skip resolutions since last award (full cycle → autofill). */
  unbidStreak: number;
}

export function toPlayer(p: AuctionPlayer): Player {
  return {
    id: p.id,
    name: p.name,
    nation: p.nation,
    positions: p.positions,
    ovr: p.ovr,
    club: p.club,
    season: p.season,
  };
}
