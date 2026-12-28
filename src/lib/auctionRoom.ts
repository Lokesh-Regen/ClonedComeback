import type { AuctionSide, AuctionPlayerCount } from "@/game/auction";

/** The seat columns of a room, from the database, the local store or the client. */
export interface AuctionSeatFields {
  host_device: string;
  host_name: string;
  guest_device: string | null;
  guest_name: string | null;
  seat2_device?: string | null;
  seat2_name?: string | null;
  seat3_device?: string | null;
  seat3_name?: string | null;
  auction_player_count?: number;
}

export function roomAuctionPlayerCount(room: AuctionSeatFields): AuctionPlayerCount {
  const n = room.auction_player_count ?? 2;
  return n === 3 || n === 4 ? n : 2;
}

/** 3 or 4 players: a league or a knockout follows the auction. */
export const isCupRoom = (room: AuctionSeatFields & { mode: string }) =>
  room.mode === "auction" && roomAuctionPlayerCount(room) > 2;

export function auctionSeatDevices(room: AuctionSeatFields): Record<AuctionSide, string | null> {
  return {
    host: room.host_device,
    guest: room.guest_device,
    seat2: room.seat2_device ?? null,
    seat3: room.seat3_device ?? null,
  };
}

export function auctionSideForDevice(room: AuctionSeatFields, device: string): AuctionSide | null {
  const seats = auctionSeatDevices(room);
  return (Object.keys(seats) as AuctionSide[]).find((s) => seats[s] === device) ?? null;
}

/** Map device to the side it plays in this fixture (2p head-to-head uses host/guest seats). */
export function auctionPlayerSideForFixture(
  room: AuctionSeatFields,
  device: string,
  homeSide: AuctionSide,
  awaySide: AuctionSide,
): AuctionSide | null {
  return (
    auctionSideForDevice(room, device) ??
    (room.host_device === device ? homeSide : room.guest_device === device ? awaySide : null)
  );
}

export function auctionSeatNames(room: AuctionSeatFields): Record<AuctionSide, string> {
  return {
    host: room.host_name,
    guest: room.guest_name ?? "Player 2",
    seat2: room.seat2_name ?? "Player 3",
    seat3: room.seat3_name ?? "Player 4",
  };
}

export function auctionLobbyPlayerCount(room: AuctionSeatFields): number {
  return Object.values(auctionSeatDevices(room)).filter(Boolean).length;
}

export function auctionLobbyFull(room: AuctionSeatFields): boolean {
  return auctionLobbyPlayerCount(room) >= roomAuctionPlayerCount(room);
}

/** Seats a newcomer can take, in joining order. */
export function openGuestSeats(room: AuctionSeatFields): Exclude<AuctionSide, "host">[] {
  const seats = auctionSeatDevices(room);
  return (["guest", "seat2", "seat3"] as const)
    .slice(0, roomAuctionPlayerCount(room) - 1)
    .filter((s) => !seats[s]);
}
