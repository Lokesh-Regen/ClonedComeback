import type { AuctionSide } from "@/game/auction";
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

export function aiDisplayNameForSeat(seat: Exclude<AuctionSide, "host">): string {
  if (seat === "guest") return "AI Manager";
  return seat === "seat2" ? "AI Manager 2" : "AI Manager 3";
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

export type GuestSeat = Exclude<AuctionSide, "host">;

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