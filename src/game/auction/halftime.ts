import { seedFrom, type VersusEvent, type VersusResult } from "@/game/versus";
import type { AuctionHalftimeMood } from "./simConstants";

/** Live broadcast before half-time choices: no second-half spoilers from the preview sim. */
export function auctionFirstHalfEvents(events: VersusEvent[]): VersusEvent[] {
  return events.filter((e) => e.minute < 45 || (e.minute === 45 && e.kind === "info"));
}

export function mergeHalftimeEvents(preview: VersusResult, resolved: VersusResult): VersusEvent[] {
  const first = resolved.events.filter((e) => e.minute < 45);
  const half = resolved.events.find((e) => e.minute === 45 && e.kind === "info");
  const second = resolved.events.filter((e) => e.minute > 45);
  if (!first.length) return preview.events;
  return [...first, ...(half ? [half] : []), ...second];
}

export const cupMatchSeed = (roomSeed: string, matchIndex: number) =>
  seedFrom(`${roomSeed}:${matchIndex}`);

export function lockedHalftime(
  openedAt: number | null,
  now: number,
  home: AuctionHalftimeMood | null | undefined,
  away: AuctionHalftimeMood | null | undefined,
  pickMs: number,
): { locked: boolean; home: AuctionHalftimeMood; away: AuctionHalftimeMood } {
  if (home && away) {
    return { locked: true, home, away };
  }
  const expired = openedAt !== null && now >= openedAt + pickMs;
  const h = home ?? (expired ? "balanced" : null);
  const a = away ?? (expired ? "balanced" : null);
  if (h && a) return { locked: true, home: h, away: a };
  if (expired) return { locked: true, home: h ?? "balanced", away: a ?? "balanced" };
  return { locked: false, home: h ?? "balanced", away: a ?? "balanced" };
}