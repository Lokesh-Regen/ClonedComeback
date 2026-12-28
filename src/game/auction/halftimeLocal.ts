import type { AuctionSide } from "@/game/auction";
import type { AuctionHalftimeMood } from "./simConstants";

type Stored = {
  openedAt: number | null;
  choices: Partial<Record<AuctionSide, AuctionHalftimeMood>>;
};

const KEY = (roomId: string, generation: number, matchKey: string) =>
  `auction-ht:${roomId}:${generation}:${matchKey}`;

function read(raw: string | null): Stored {
  if (!raw) return { openedAt: null, choices: {} };
  try {
    const p = JSON.parse(raw) as Stored;
    return {
      openedAt: typeof p.openedAt === "number" ? p.openedAt : null,
      choices: p.choices && typeof p.choices === "object" ? p.choices : {},
    };
  } catch {
    return { openedAt: null, choices: {} };
  }
}

export function loadHalftimeLocal(
  roomId: string,
  generation: number,
  matchKey: string,
): Stored {
  if (typeof window === "undefined") return { openedAt: null, choices: {} };
  return read(sessionStorage.getItem(KEY(roomId, generation, matchKey)));
}

export function markHalftimeLocalOpen(roomId: string, generation: number, matchKey: string) {
  if (typeof window === "undefined") return;
  const data = read(sessionStorage.getItem(KEY(roomId, generation, matchKey)));
  if (data.openedAt === null) data.openedAt = Date.now();
  sessionStorage.setItem(KEY(roomId, generation, matchKey), JSON.stringify(data));
}

export function saveHalftimeLocalChoice(
  roomId: string,
  generation: number,
  matchKey: string,
  side: AuctionSide,
  choice: AuctionHalftimeMood,
) {
  if (typeof window === "undefined") return;
  const data = read(sessionStorage.getItem(KEY(roomId, generation, matchKey)));
  if (data.openedAt === null) data.openedAt = Date.now();
  data.choices[side] = choice;
  sessionStorage.setItem(KEY(roomId, generation, matchKey), JSON.stringify(data));
}

export function clearHalftimeLocal(roomId: string, generation: number, matchKey: string) {
  if (typeof window === "undefined") return;
  sessionStorage.removeItem(KEY(roomId, generation, matchKey));
}