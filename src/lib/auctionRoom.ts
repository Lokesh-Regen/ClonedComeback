import type { AuctionSide, AuctionPlayerCount } from "@/game/auction";
import type { Room } from "@/lib/multiplayer";

export function roomAuctionPlayerCount(room: Room): AuctionPlayerCount {
  const n = room.auction_player_count ?? 2;
  return n === 3 || n === 4 ? n : 2;
}

export function auctionDeviceInRoom(room: Room, device: string): boolean {
  return (
    room.host_device === device ||
    room.guest_device === device ||
    room.seat2_device === device ||
    room.seat3_device === device
  );
}

export function auctionSideForDevice(room: Room, device: string): AuctionSide | null {
  if (room.host_device === device) return "host";
  if (room.guest_device === device) return "guest";
  if (room.seat2_device === device) return "seat2";
  if (room.seat3_device === device) return "seat3";
  return null;
}

export function auctionSeatNames(room: Room): Record<AuctionSide, string> {
  return {
    host: room.host_name,
    guest: room.guest_name ?? "Guest",
    seat2: room.seat2_name ?? "Player 3",
    seat3: room.seat3_name ?? "Player 4",
  };
}

export function auctionLobbyPlayerCount(room: Room): number {
  let n = 1;
  if (room.guest_device) n += 1;
  if (room.seat2_device) n += 1;
  if (room.seat3_device) n += 1;
  return n;
}

export function auctionLobbyFull(room: Room): boolean {
  return auctionLobbyPlayerCount(room) >= roomAuctionPlayerCount(room);
}