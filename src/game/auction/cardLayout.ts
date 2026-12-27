import type { AuctionTier } from "./types";

export type CardBox = {
  left: number;
  top: number;
  width: number;
  height: number;
};

export type AuctionCardLayout = {
  rating: CardBox;
  flag: CardBox;
  crest: CardBox;
  portrait: CardBox;
  ribbon: CardBox;
  footer: CardBox;
};

/** Shared slot map for the four clean tier templates (percent of card). */
const SHARED_LAYOUT: AuctionCardLayout = {
  rating: { left: 11.5, top: 13.2, width: 24, height: 16.5 },
  flag: { left: 17.6, top: 32.6, width: 14.8, height: 7.4 },
  crest: { left: 18.6, top: 41.2, width: 13.4, height: 13.2 },
  portrait: { left: 43.4, top: 19.0, width: 41.6, height: 34.4 },
  ribbon: { left: 13.5, top: 56.6, width: 73, height: 7.6 },
  footer: { left: 13, top: 67.2, width: 74, height: 18.5 },
};

export const AUCTION_CARD_LAYOUT: Record<AuctionTier, AuctionCardLayout> = {
  legendary: SHARED_LAYOUT,
  excellent: SHARED_LAYOUT,
  good: SHARED_LAYOUT,
  average: SHARED_LAYOUT,
};

/** Inner shield clip so the portrait stays inside the photo frame. */
export const AUCTION_PORTRAIT_CLIP =
  "polygon(12% 2%, 88% 2%, 98% 14%, 98% 77%, 50% 98%, 2% 77%, 2% 14%)";

const SURNAME_PARTICLES = new Set([
  "van",
  "de",
  "da",
  "di",
  "del",
  "la",
  "le",
  "von",
  "dos",
  "das",
  "ter",
]);

/** Ribbon label: last name, keeping particles such as van / de / ter. */
export function auctionCardSurname(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length <= 1) return parts[0] ?? name;
  const last = parts[parts.length - 1]!;
  const prev = parts[parts.length - 2]!;
  if (SURNAME_PARTICLES.has(prev.toLowerCase())) {
    return `${prev} ${last}`;
  }
  return last;
}

export function boxStyle(box: CardBox): {
  left: string;
  top: string;
  width: string;
  height: string;
} {
  return {
    left: `${box.left}%`,
    top: `${box.top}%`,
    width: `${box.width}%`,
    height: `${box.height}%`,
  };
}
