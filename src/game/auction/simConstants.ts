/** Tunables for Auction XI match simulation (calibrate via scripts/calibrate-auction-sim.ts). */

export const AUCTION_RATING_ANCHOR = 78;
export const AUCTION_RATING_SPAN = 9;
export const AUCTION_STRENGTH_RATING_WEIGHT = 0.5;
export const AUCTION_STRENGTH_CHEM_WEIGHT = 0.5;

export const AUCTION_SHO_BASE = 84;
export const AUCTION_REF_BASE = 88;
export const AUCTION_SHO_REF_COEF = 0.003;
export const AUCTION_SHO_REF_ADJ_MAX = 0.06;

export const AUCTION_BIG_CHANCE_BASE_WITH_GK = 0.69;
export const AUCTION_BIG_CHANCE_BASE_OPEN = 0.73;
export const AUCTION_LOW_CHANCE_CONV_WITH_GK = 0.07;
export const AUCTION_LOW_CHANCE_CONV_OPEN = 0.12;

/** Outfield player in goal or OOP keeper treated as emergency keeper. */
export const AUCTION_EMERGENCY_KEEPER_REF = 52;

export const AUCTION_RED_OPP_CHANCE_BONUS = 1.1;
export const AUCTION_TRAIL_FROM_MIN = 75;
export const AUCTION_TRAIL_OWN_BONUS = 1.1;
export const AUCTION_TRAIL_OPP_BONUS = 1.05;

export const AUCTION_HT_PICK_MS = 10_000;

export type AuctionHalftimeMood = "attack" | "balanced" | "defend";

export const AUCTION_HT_ATTACK_OWN = 1.15;
export const AUCTION_HT_ATTACK_OPP = 1.1;
export const AUCTION_HT_DEFEND_OWN = 0.85;
export const AUCTION_HT_DEFEND_OPP = 0.85;

export const AUCTION_PEN_CONV_MIN = 0.65;
export const AUCTION_PEN_CONV_MAX = 0.85;
export const AUCTION_PEN_SHO_WEIGHT = 0.004;
export const AUCTION_PEN_REF_WEIGHT = 0.004;

export const AUCTION_NORMAL_BLOCKS = 6;
export const AUCTION_EXTRA_BLOCKS = 2;
export const AUCTION_BLOCK_MINUTES = 15;