import type { AuctionSide } from "@/game/auction";
import { seedFrom } from "@/game/versus";
import {
  auctionSeatDevices,
  type AuctionSeatFields,
} from "@/lib/auctionRoom";

/** Fixed UUIDs reserved for synthetic opponents (never used as real device ids). */
export const AI_SEAT_DEVICES: Record<Exclude<AuctionSide, "host">, string> = {
  guest: "00000000-0000-4000-a000-000000000001",
  seat2: "00000000-0000-4000-a000-000000000002",
  seat3: "00000000-0000-4000-a000-000000000003",
};

export function aiDeviceForSeat(seat: Exclude<AuctionSide, "host">): string {
  return AI_SEAT_DEVICES[seat];
}

export type GuestSeat = Exclude<AuctionSide, "host">;

/** Legend-style manager personas shown in lobbies and match copy. */
export const AI_MANAGER_NAMES = [
  "AI-Pep",
  "AI-Mou",
  "AI-Carlo",
  "AI-Flick",
  "AI-Wenger",
  "AI-Arteta",
  "AI-Fergi",
  "AI-Klopp",
  "AI-Conte",
  "AI-Simeone",
  "AI-Zidane",
  "AI-Ange",
] as const;

export type AiManagerName = (typeof AI_MANAGER_NAMES)[number];

const GUEST_SEATS: GuestSeat[] = ["guest", "seat2", "seat3"];

const LEGACY_AI_LABEL = /^AI\s*Manager(\s*[23])?$/i;

export function isLegacyAiManagerLabel(name: string | null | undefined): boolean {
  if (!name) return true;
  return LEGACY_AI_LABEL.test(name.trim());
}

type RoomWithAiNames = AuctionSeatFields & {
  id?: string;
  guest_name?: string | null;
  seat2_name?: string | null;
  seat3_name?: string | null;
};

/** Names already taken by other AI seats in this room. */
export function aiManagerNamesInUse(room: AuctionSeatFields): Set<string> {
  const taken = new Set<string>();
  const seats = auctionSeatDevices(room);
  for (const seat of GUEST_SEATS) {
    const dev = seats[seat];
    if (!dev || !isAiDevice(dev)) continue;
    const name = room[`${seat}_name`];
    if (name) taken.add(name);
  }
  return taken;
}

/** Random unused persona; reuses the pool only when every name is taken. */
export function pickAiManagerName(
  room: AuctionSeatFields,
  rng: () => number = Math.random,
): string {
  const taken = aiManagerNamesInUse(room);
  const available = AI_MANAGER_NAMES.filter((n) => !taken.has(n));
  const pool = available.length ? available : [...AI_MANAGER_NAMES];
  const i = Math.floor(rng() * pool.length) % pool.length;
  return pool[i]!;
}

/** Different persona for one AI seat (excludes current name and other seats when possible). */
export function pickAnotherAiManagerName(
  room: AuctionSeatFields,
  seat: GuestSeat,
  rng: () => number = Math.random,
): string {
  const current = room[`${seat}_name`];
  const taken = aiManagerNamesInUse(room);
  if (current) taken.add(current);
  const available = AI_MANAGER_NAMES.filter((n) => !taken.has(n));
  if (available.length) {
    const i = Math.floor(rng() * available.length) % available.length;
    return available[i]!;
  }
  const alt = AI_MANAGER_NAMES.filter((n) => n !== current);
  if (alt.length) {
    const i = Math.floor(rng() * alt.length) % alt.length;
    return alt[i]!;
  }
  return current ?? AI_MANAGER_NAMES[0];
}

function deterministicAiName(roomKey: string, seat: GuestSeat, taken: Set<string>): string {
  const pool = AI_MANAGER_NAMES.filter((n) => !taken.has(n));
  const choices = pool.length ? pool : [...AI_MANAGER_NAMES];
  const idx = Math.abs(seedFrom(`${roomKey}:${seat}:ai-name`)) % choices.length;
  return choices[idx]!;
}

/**
 * Replace legacy “AI Manager” labels with personas (deterministic per room seat).
 * Call whenever a room snapshot is loaded or returned from fillWithAi.
 */
export function ensureAiManagerDisplayNames<T extends RoomWithAiNames>(room: T): T {
  const seats = auctionSeatDevices(room);
  const roomKey = room.id ?? "local";
  const taken = new Set<string>();
  let changed = false;
  const out = { ...room };

  for (const seat of GUEST_SEATS) {
    const dev = seats[seat];
    if (!dev || !isAiDevice(dev)) continue;
    const field = `${seat}_name` as const;
    const current = out[field] ?? null;
    if (current && !isLegacyAiManagerLabel(current)) {
      taken.add(current);
      continue;
    }
    const name = deterministicAiName(roomKey, seat, taken);
    taken.add(name);
    if (current !== name) {
      out[field] = name;
      changed = true;
    }
  }

  return changed ? out : room;
}

/** @deprecated Use `pickAiManagerName(room)` when seating AI. */
export function aiDisplayNameForSeat(seat: Exclude<AuctionSide, "host">): string {
  void seat;
  return AI_MANAGER_NAMES[0];
}

export function isAiDevice(id: string | null | undefined): boolean {
  if (!id) return false;
  return Object.values(AI_SEAT_DEVICES).includes(id);
}

export function roomHasAiOpponent(room: AuctionSeatFields): boolean {
  return Object.values(auctionSeatDevices(room)).some((d) => isAiDevice(d));
}

export function aiDeviceForSide(
  room: AuctionSeatFields,
  side: AuctionSide,
): string | null {
  const dev = auctionSeatDevices(room)[side];
  return isAiDevice(dev) ? dev : null;
}

/** True when this guest seat is empty and the room is still in the lobby. */
export function canAddAiToSeat(
  room: AuctionSeatFields & { status: string },
  seat: GuestSeat,
): boolean {
  if (room.status !== "lobby") return false;
  const seats = auctionSeatDevices(room);
  const need =
    room.auction_player_count === 3 || room.auction_player_count === 4
      ? room.auction_player_count
      : 2;
  const order: GuestSeat[] = ["guest", "seat2", "seat3"];
  const inFormat = order.slice(0, need - 1).includes(seat);
  return inFormat && !seats[seat];
}