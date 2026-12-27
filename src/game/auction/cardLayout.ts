import type { PortraitFocus } from "./portraitFocus";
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
  stats: CardBox;
};

/** Shared slot map for the four clean tier templates (percent of card). */
const SHARED_LAYOUT: AuctionCardLayout = {
  // Rating, flag and crest share the printed column between the two vertical rules (centre 24.9%).
  rating: { left: 14.9, top: 13.6, width: 20, height: 16.4 },
  flag: { left: 18.4, top: 32.5, width: 13.2, height: 5.8 },
  crest: { left: 14.9, top: 41, width: 20, height: 12.4 },
  portrait: { left: 42.6, top: 14.9, width: 40.7, height: 39.8 },
  ribbon: { left: 13.5, top: 55.4, width: 73, height: 8.8 },
  stats: { left: 16, top: 66.4, width: 68, height: 21 },
};

export const AUCTION_CARD_LAYOUT: Record<AuctionTier, AuctionCardLayout> = {
  legendary: SHARED_LAYOUT,
  excellent: SHARED_LAYOUT,
  good: SHARED_LAYOUT,
  average: SHARED_LAYOUT,
};

/** The photo window traced along the inner edge of the printed frame; the ribbon hides its lower tip. */
export const AUCTION_PORTRAIT_CLIP =
  "polygon(0.2% 16.1%, 5.3% 14.8%, 14.7% 11.7%, 21% 7.5%, 26.5% 4.6%, 33.8% 1.8%, 36.2% 3.4%, 40.5% 4.1%, 45.3% 3.3%, 49.9% 0.2%, 54.7% 3.3%, 59.5% 4.1%, 63.6% 3.4%, 66% 1.7%, 73.5% 4.6%, 78.4% 7.4%, 83.7% 11%, 91.6% 14.4%, 99.4% 16.1%, 99.4% 86%, 97.2% 88.9%, 93% 90.4%, 61.8% 100%, 37.4% 100%, 6.9% 90.8%, 2% 89%, 0.2% 86%)";

/** Portrait window height / width, from the template artwork (420 x 303.6 px). */
const WINDOW_RATIO = 1.383;
/** Every head is this tall, and starts this far down, as a share of the window. */
const HEAD_HEIGHT = 0.52;
const HEAD_TOP = 0.13;

/**
 * Size and place a photo so the head lands in the same spot on every card, while the photo
 * always covers the whole window. Returned values are percentages of the window.
 */
export function portraitImageStyle([ratio, x, top, chin]: PortraitFocus): {
  left: string;
  top: string;
  width: string;
  height: string;
} {
  // Heights in window heights, widths in window widths.
  const cover = Math.max(1, ratio / WINDOW_RATIO);
  const h = Math.max(cover, HEAD_HEIGHT / (chin - top));
  const w = (h * WINDOW_RATIO) / ratio;
  const clamp = (v: number, size: number) => Math.min(0, Math.max(1 - size, v));
  const pct = (v: number) => `${(v * 100).toFixed(2)}%`;
  return {
    left: pct(clamp(0.5 - x * w, w)),
    top: pct(clamp(HEAD_TOP - top * h, h)),
    width: pct(w),
    height: pct(h),
  };
}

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
