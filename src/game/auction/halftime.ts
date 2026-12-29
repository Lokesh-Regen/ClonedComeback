import type { AuctionSide } from "@/game/auction";
import { seedFrom, type VersusEvent, type VersusResult } from "@/game/versus";
import type { HalftimeView } from "@/lib/halftime.functions";
import type { loadHalftimeLocal } from "./halftimeLocal";
import { AUCTION_HT_PICK_MS, type AuctionHalftimeMood } from "./simConstants";

/** Live broadcast before half-time choices: no second-half spoilers from the preview sim. */
export function auctionFirstHalfEvents<E extends Pick<VersusEvent, "minute" | "kind">>(events: E[]): E[] {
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

/** Merge cloud snapshot with browser-side choices (used when sync fails or vs AI). */
export function mergeHalftimeView(
  server: HalftimeView | null,
  local: ReturnType<typeof loadHalftimeLocal>,
  openedAtClient: number | null,
  homeSide: AuctionSide,
  awaySide: AuctionSide,
  playerSide: AuctionSide | null,
): HalftimeView {
  const choices: Partial<Record<AuctionSide, AuctionHalftimeMood>> = { ...local.choices };
  if (server?.locked) {
    choices[homeSide] = server.home;
    choices[awaySide] = server.away;
  } else if (server?.mine && playerSide) {
    choices[playerSide] = server.mine;
  }
  const openedAt = server?.openedAt ?? local.openedAt ?? openedAtClient;
  const pickMs = server?.pickMs ?? AUCTION_HT_PICK_MS;
  const { locked, home, away } = lockedHalftime(
    openedAt,
    Date.now(),
    choices[homeSide],
    choices[awaySide],
    pickMs,
  );
  const mine = playerSide ? (choices[playerSide] ?? null) : null;
  const oppSide =
    playerSide === homeSide ? awaySide : playerSide === awaySide ? homeSide : null;
  const opp = locked && oppSide ? (choices[oppSide] ?? null) : null;
  return { status: "ok", openedAt, mine, opp, locked, home, away, pickMs };
}