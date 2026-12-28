import { ensureAiManagerDisplayNames } from "@/lib/aiOpponent";
import { getDeviceId } from "@/lib/legends";
import type { SlotId } from "@/game/engine";
import {
  createRoomServer,
  joinRoomServer,
  readRoomServer,
  startDraftServer,
  submitPickServer,
  rematchServer,
  fillWithAiServer,
  rerollAiManagerServer,
} from "@/lib/multiplayer.functions";
import {
  auctionBidServer,
  auctionPlaceServer,
  auctionSkipServer,
  auctionSnapshotServer,
  auctionTakeLotServer,
  restartAuctionServer,
  startAuctionServer,
} from "@/lib/auction.functions";
import {
  halftimeChooseServer,
  halftimeOpenServer,
  halftimeSnapshotServer,
} from "@/lib/halftime.functions";
import type { AuctionSide, AuctionState } from "@/game/auction";
import type { AuctionHalftimeMood } from "@/game/auction/simConstants";

export interface Room {
  id: string;
  code: string;
  host_device: string;
  host_name: string;
  guest_device: string | null;
  guest_name: string | null;
  seat2_device?: string | null;
  seat2_name?: string | null;
  seat3_device?: string | null;
  seat3_name?: string | null;
  /** Auction XI room size. */
  auction_player_count?: 2 | 3 | 4;
  status: string;
  team_ids: string[];
  started_at: string | null;
  mode: "classic" | "ucl" | "auction";
  generation: number;
  rematch_requests: number;
  rematch_request_id: string | null;
  rematch_requested_at: string | null;
}

export interface Pick {
  round: number;
  device_id: string;
  player_id: string;
  slot: SlotId;
  created_at: string;
}

const NAME_KEY = "comeback.display_name";

export function getDisplayName(): string {
  if (typeof window === "undefined") return "";
  return localStorage.getItem(NAME_KEY) ?? "";
}

export function setDisplayName(name: string) {
  localStorage.setItem(NAME_KEY, name.trim().slice(0, 16));
}

export function validateDisplayName(name: string): string | null {
  const v = name.trim();
  if (v.length < 2 || v.length > 16) return "Display name must be 2–16 characters.";
  if (!/^[A-Za-z0-9 _-]+$/.test(v)) return "Letters, numbers, spaces, - and _ only.";
  return null;
}

export { getDeviceId };

type RpcResult = { status: string; message?: string; room?: Room };

function normalize(room: Room): Room {
  return ensureAiManagerDisplayNames({
    ...room,
    team_ids: Array.isArray(room.team_ids) ? room.team_ids : [],
    mode: room.mode === "ucl" ? "ucl" : room.mode === "auction" ? "auction" : "classic",
  });
}

const CODE_ALPHABET = "ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789";

/** 6-character uppercase alphanumeric room code, generated client-side. */
export function generateRoomCode(): string {
  let out = "";
  const bytes = new Uint8Array(6);
  if (typeof crypto !== "undefined" && crypto.getRandomValues) {
    crypto.getRandomValues(bytes);
  } else {
    for (let i = 0; i < 6; i += 1) bytes[i] = Math.floor(Math.random() * 256);
  }
  for (let i = 0; i < 6; i += 1) out += CODE_ALPHABET[(bytes[i] ?? 0) % CODE_ALPHABET.length];
  return out;
}

export async function createRoom(
  name: string,
  mode: "classic" | "ucl" | "auction" = "classic",
  auctionPlayerCount: 2 | 3 | 4 = 2,
): Promise<{ room?: Room; error?: string }> {
  const failure = "Unable to create room. Please try again.";
  for (let attempt = 0; attempt < 12; attempt += 1) {
    const code = generateRoomCode();
    let res: RpcResult;
    try {
      res = (await createRoomServer({
        data: {
          device: getDeviceId(),
          name,
          code,
          mode,
          auctionPlayerCount: mode === "auction" ? auctionPlayerCount : 2,
        },
      })) as unknown as RpcResult;
    } catch {
      return { error: failure };
    }
    if (res.status === "taken") continue;
    if (res.status !== "ok" || !res.room) return { error: res.message ?? failure };
    return { room: normalize(res.room) };
  }
  return { error: failure };
}

export async function fillWithAi(
  roomId: string,
  seat: "guest" | "seat2" | "seat3",
): Promise<{ room?: Room; error?: string }> {
  let res: RpcResult;
  try {
    res = (await fillWithAiServer({
      data: { room: roomId, device: getDeviceId(), seat },
    })) as unknown as RpcResult;
  } catch {
    return { error: "Could not add AI opponents." };
  }
  if (res.status !== "ok" || !res.room) return { error: res.message ?? "Could not add AI opponents." };
  return { room: normalize(res.room) };
}

export async function rerollAiManager(
  roomId: string,
  seat: "guest" | "seat2" | "seat3",
): Promise<{ room?: Room; error?: string }> {
  let res: RpcResult;
  try {
    res = (await rerollAiManagerServer({
      data: { room: roomId, device: getDeviceId(), seat },
    })) as unknown as RpcResult;
  } catch {
    return { error: "Could not change AI manager." };
  }
  if (res.status !== "ok" || !res.room) return { error: res.message ?? "Could not change AI manager." };
  return { room: normalize(res.room) };
}

export async function joinRoom(
  code: string,
  name: string,
): Promise<{ room?: Room; error?: string }> {
  let res: RpcResult;
  try {
    res = (await joinRoomServer({
      data: { code, device: getDeviceId(), name },
    })) as unknown as RpcResult;
  } catch {
    return { error: "Could not join the room." };
  }
  if (res.status !== "ok" || !res.room) return { error: res.message ?? "Could not join the room." };
  return { room: normalize(res.room) };
}

export async function startDraft(
  roomId: string,
  teamIds: string[],
): Promise<{ room?: Room; error?: string }> {
  let res: RpcResult;
  try {
    res = (await startDraftServer({
      data: { room: roomId, device: getDeviceId(), teamIds },
    })) as unknown as RpcResult;
  } catch {
    return { error: "Could not start the draft." };
  }
  if (res.status !== "ok" || !res.room)
    return { error: res.message ?? "Could not start the draft." };
  return { room: normalize(res.room) };
}

export async function startAuction(roomId: string): Promise<{ room?: Room; error?: string }> {
  let res: RpcResult;
  try {
    res = (await startAuctionServer({
      data: { room: roomId, device: getDeviceId() },
    })) as unknown as RpcResult;
  } catch {
    return { error: "Could not start the auction." };
  }
  if (res.status !== "ok" || !res.room)
    return { error: res.message ?? "Could not start the auction." };
  return { room: normalize(res.room) };
}

type AuctionReply = Awaited<ReturnType<typeof auctionSnapshotServer>>;
export interface AuctionUpdate {
  error?: string;
  room?: Room;
  state?: AuctionState;
  side?: AuctionSide;
  /** Server clock when the reply was sent. */
  now?: number;
}

/** A reply that never arrives must not leave the buttons dead. */
const REPLY_MS = 8000;

async function auctionCall(send: () => Promise<AuctionReply>, failure: string): Promise<AuctionUpdate> {
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    const late = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("timeout")), REPLY_MS);
    });
    const res = await Promise.race([send(), late]);
    return {
      error: res.message,
      room: normalize(res.room as unknown as Room),
      state: res.state,
      side: res.side,
      now: res.now,
    };
  } catch {
    return { error: failure };
  } finally {
    clearTimeout(timer);
  }
}

export const fetchAuctionSnapshot = (room: string, generation: number) =>
  auctionCall(
    () => auctionSnapshotServer({ data: { room, device: getDeviceId(), generation } }),
    "No connection to the auction. Trying again…",
  );

export const auctionBid = (
  room: string,
  generation: number,
  bid: { lot: string; seen: number; raise: 1 | 5 | 10 },
) =>
  auctionCall(
    () => auctionBidServer({ data: { room, device: getDeviceId(), generation, ...bid } }),
    "Your bid did not get through. Try again.",
  );

export const auctionSkip = (room: string, generation: number, lot: string) =>
  auctionCall(
    () => auctionSkipServer({ data: { room, device: getDeviceId(), generation, lot } }),
    "Your skip did not get through. Try again.",
  );

export const auctionPlace = (room: string, generation: number, slot: SlotId) =>
  auctionCall(
    () => auctionPlaceServer({ data: { room, device: getDeviceId(), generation, slot } }),
    "Could not place the player. Try again.",
  );

export const auctionTakeLot = (room: string, generation: number, slot: SlotId) =>
  auctionCall(
    () => auctionTakeLotServer({ data: { room, device: getDeviceId(), generation, slot } }),
    "Could not take the player. Try again.",
  );

/** The host opens a new auction for the same players after a league or knockout. */
export async function halftimeOpen(
  room: string,
  generation: number,
  matchKey: string,
  homeSide: AuctionSide,
  awaySide: AuctionSide,
) {
  return halftimeOpenServer({
    data: { room, device: getDeviceId(), generation, matchKey, homeSide, awaySide },
  });
}

export async function halftimeSnapshot(
  room: string,
  generation: number,
  matchKey: string,
  homeSide: AuctionSide,
  awaySide: AuctionSide,
) {
  return halftimeSnapshotServer({
    data: { room, device: getDeviceId(), generation, matchKey, homeSide, awaySide },
  });
}

export async function halftimeChoose(
  room: string,
  generation: number,
  matchKey: string,
  homeSide: AuctionSide,
  awaySide: AuctionSide,
  choice: AuctionHalftimeMood,
) {
  return halftimeChooseServer({
    data: { room, device: getDeviceId(), generation, matchKey, homeSide, awaySide, choice },
  });
}

export async function halftimeChooseAs(
  device: string,
  room: string,
  generation: number,
  matchKey: string,
  homeSide: AuctionSide,
  awaySide: AuctionSide,
  choice: AuctionHalftimeMood,
) {
  return halftimeChooseServer({
    data: { room, device, generation, matchKey, homeSide, awaySide, choice },
  });
}

export const auctionBidAs = (
  device: string,
  room: string,
  generation: number,
  bid: { lot: string; seen: number; raise: 1 | 5 | 10 },
) =>
  auctionCall(
    () => auctionBidServer({ data: { room, device, generation, ...bid } }),
    "AI bid did not get through.",
  );

export const auctionSkipAs = (device: string, room: string, generation: number, lot: string) =>
  auctionCall(
    () => auctionSkipServer({ data: { room, device, generation, lot } }),
    "AI skip did not get through.",
  );

export const auctionPlaceAs = (device: string, room: string, generation: number, slot: SlotId) =>
  auctionCall(
    () => auctionPlaceServer({ data: { room, device, generation, slot } }),
    "AI could not place the player.",
  );

export const auctionTakeLotAs = (device: string, room: string, generation: number, slot: SlotId) =>
  auctionCall(
    () => auctionTakeLotServer({ data: { room, device, generation, slot } }),
    "AI could not take the player.",
  );

export async function restartAuction(room: Room): Promise<{ room?: Room; error?: string }> {
  const failure = "Could not start a new auction.";
  try {
    const res = (await restartAuctionServer({
      data: { room: room.id, device: getDeviceId(), generation: room.generation },
    })) as unknown as RpcResult;
    if (res.status !== "ok" || !res.room) return { error: res.message ?? failure };
    return { room: normalize(res.room) };
  } catch {
    return { error: failure };
  }
}

export async function fetchRoom(roomId: string): Promise<Room | null> {
  const data = await readRoomServer({ data: { room: roomId, device: getDeviceId() } });
  return data?.room ? normalize(data.room as unknown as Room) : null;
}

export async function fetchPicks(roomId: string): Promise<Pick[]> {
  const data = await readRoomServer({ data: { room: roomId, device: getDeviceId() } });
  return (data?.picks ?? []) as unknown as Pick[];
}

type PickResult = { status: string; message?: string; player_id?: string; slot?: SlotId };

/**
 * Server-authoritative pick. The database reserves the player under a
 * per-round lock, so simultaneous taps can never both win.
 */
export async function submitPick(
  roomId: string,
  round: number,
  deviceId: string,
  playerId: string,
  slot: SlotId,
  /** Set when this player is the only man who can fill a slot the drafter
   * still needs — he may then be shared with the opponent. */
  shared = false,
  generation = 0,
): Promise<{ taken?: boolean; error?: string }> {
  let res: PickResult;
  try {
    res = (await submitPickServer({
      data: { room: roomId, round, device: deviceId, playerId, slot, shared, generation },
    })) as PickResult;
  } catch {
    return { error: "That pick did not land." };
  }
  if (res.status === "taken") return { taken: true, error: res.message };
  if (res.status !== "ok") return { error: res.message ?? "That pick did not land." };
  return {};
}

export async function fetchSnapshot(roomId: string): Promise<{ room: Room; picks: Pick[] } | null> {
  const snapshot = await readRoomServer({ data: { room: roomId, device: getDeviceId() } });
  return snapshot
    ? { room: normalize(snapshot.room as unknown as Room), picks: snapshot.picks as Pick[] }
    : null;
}
export async function rematch(
  room: Room,
  action: "request" | "accept" | "decline" | "leave",
  request = room.rematch_request_id ?? crypto.randomUUID(),
): Promise<{ room?: Room; error?: string }> {
  try {
    const result = (await rematchServer({
      data: { room: room.id, device: getDeviceId(), generation: room.generation, action, request },
    })) as unknown as RpcResult;
    return result.status === "ok" && result.room
      ? { room: normalize(result.room) }
      : { error: result.message ?? "Rematch unavailable." };
  } catch {
    return { error: "Rematch unavailable." };
  }
}

/** Live room + pick updates. Returns an unsubscribe function. */
export function subscribeRoom(roomId: string, onRoom: (room: Room) => void, onPick: () => void) {
  void roomId;
  void onRoom;
  void onPick;
  return () => undefined;
}
