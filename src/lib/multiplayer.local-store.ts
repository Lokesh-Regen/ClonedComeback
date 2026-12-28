/**
 * File-backed multiplayer store used when SUPABASE_SERVICE_ROLE_KEY is absent.
 * Lets local / LAN play work without Lovable Cloud secrets.
 */
import { existsSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { dirname, join } from "node:path";
import type { SlotId, Squad } from "@/game/engine";
import {
  isGoal,
  resolvePendingKick,
  submitChoice,
  validTakers,
  viewFor,
  winnerOf,
  type Dir,
  type Kick,
  type ShootoutState,
} from "@/game/shootout";
import { PLAYER_BY_ID, seedFrom, simulateVersus } from "@/game/versus";
import { UCL_PLAYER_BY_ID, uclStrengthOf } from "@/game/ucl/adapter";
import {
  createAuctionState,
  stepAuction,
  AUCTION_PLAYER_BY_ID,
  lockedHalftime,
  type AuctionAction,
  type AuctionSide,
  type AuctionState,
} from "@/game/auction";
import { AUCTION_HT_PICK_MS, type AuctionHalftimeMood } from "@/game/auction/simConstants";
import {
  auctionLobbyFull,
  auctionSideForDevice,
  openGuestSeats,
  roomAuctionPlayerCount,
} from "@/lib/auctionRoom";
import {
  aiDeviceForSeat,
  ensureAiManagerDisplayNames,
  pickAiManagerName,
  pickAnotherAiManagerName,
  isAiDevice,
  canAddAiToSeat,
  type GuestSeat,
} from "@/lib/aiOpponent";

export type LocalPlayer = {
  id: string;
  device_id: string;
  permanent_name: string;
  permanent_name_key: string;
  wins: number;
  losses: number;
  draws: number;
  games: number;
  current_streak: number;
  best_streak: number;
  fav_player_name: string | null;
  fav_player_nation: string | null;
  created_at: string;
  updated_at: string;
};

export type LocalRoom = {
  id: string;
  code: string;
  host_device: string;
  host_name: string;
  guest_device: string | null;
  guest_name: string | null;
  seat2_device: string | null;
  seat2_name: string | null;
  seat3_device: string | null;
  seat3_name: string | null;
  auction_player_count: 2 | 3 | 4;
  status: string;
  team_ids: string[];
  started_at: string | null;
  mode: "classic" | "ucl" | "auction";
  generation: number;
  rematch_requests: number;
  rematch_request_id: string | null;
  rematch_requested_at: string | null;
  host_seen_at: string | null;
  guest_seen_at: string | null;
  created_at: string;
  updated_at: string;
};

export type LocalAuction = {
  room_id: string;
  generation: number;
  state: AuctionState;
  updated_at: string;
};

export type LocalPick = {
  id: string;
  room_id: string;
  round: number;
  device_id: string;
  player_id: string;
  slot: string;
  created_at: string;
};

export type LocalMatch = {
  id: string;
  room_id: string;
  generation: number;
  host_player: string;
  guest_player: string;
  host_name: string;
  guest_name: string;
  host_score: number;
  guest_score: number;
  winner_player: string | null;
  motm_name: string | null;
  motm_nation: string | null;
  created_at: string;
};

export type LocalShootout = {
  room_id: string;
  generation: number;
  winner: "host" | "guest" | null;
  first_side: "host" | "guest";
  host_takers: string[] | null;
  guest_takers: string[] | null;
  kicks: unknown[];
  kick_count: number;
};

export type LocalShootoutChoice = {
  room_id: string;
  generation: number;
  kick_index: number;
  side: "host" | "guest";
  direction: "L" | "C" | "R";
};

export type LocalLivePenalty = {
  room_id: string;
  generation: number;
  event_index: number;
  minute: number;
  attack_side: "host" | "guest";
  taker_id: string | null;
  outcome: "goal" | "save" | null;
  resolved_at: string | null;
};

export type LocalLivePenaltyChoice = {
  room_id: string;
  generation: number;
  event_index: number;
  side: "host" | "guest";
  direction: Dir;
  taker_id: string | null;
};

type Store = {
  players: LocalPlayer[];
  rooms: LocalRoom[];
  picks: LocalPick[];
  matches: LocalMatch[];
  shootouts: LocalShootout[];
  shootoutChoices: LocalShootoutChoice[];
  livePenalties: LocalLivePenalty[];
  livePenaltyChoices: LocalLivePenaltyChoice[];
  auctions: LocalAuction[];
  halftimes: LocalHalftime[];
  halftimeChoices: LocalHalftimeChoice[];
};

type LocalHalftime = {
  room_id: string;
  generation: number;
  match_key: string;
  opened_at: number | null;
};

type LocalHalftimeChoice = {
  room_id: string;
  generation: number;
  match_key: string;
  side: AuctionSide;
  choice: "attack" | "balanced" | "defend";
};

const empty = (): Store => ({
  players: [],
  rooms: [],
  picks: [],
  matches: [],
  shootouts: [],
  shootoutChoices: [],
  livePenalties: [],
  livePenaltyChoices: [],
  auctions: [],
  halftimes: [],
  halftimeChoices: [],
});

function storePath() {
  return join(process.cwd(), ".data", "local-multiplayer.json");
}

function load(): Store {
  const path = storePath();
  if (!existsSync(path)) return empty();
  try {
    const store = { ...empty(), ...(JSON.parse(readFileSync(path, "utf8")) as Store) };
    for (const room of store.rooms) {
      room.seat2_device ??= null;
      room.seat2_name ??= null;
      room.seat3_device ??= null;
      room.seat3_name ??= null;
      room.auction_player_count ??= 2;
    }
    return store;
  } catch {
    return empty();
  }
}

function save(store: Store) {
  const path = storePath();
  mkdirSync(dirname(path), { recursive: true });
  writeFileSync(path, JSON.stringify(store, null, 2), "utf8");
}

function now() {
  return new Date().toISOString();
}

function uuid() {
  return crypto.randomUUID();
}

export function useLocalMultiplayer() {
  return !process.env.SUPABASE_SERVICE_ROLE_KEY;
}

export function localRegisterPlayer(device: string, name: string) {
  const store = load();
  const existing = store.players.find((p) => p.device_id === device);
  if (existing) return { status: "ok" as const, player: existing };

  const trimmed = name.trim();
  if (!/^[A-Za-z0-9 _-]{2,16}$/.test(trimmed)) {
    return { status: "error" as const, message: "Use 2–16 letters, numbers, spaces, - or _." };
  }
  const key = trimmed.toLowerCase();
  if (store.players.some((p) => p.permanent_name_key === key)) {
    return {
      status: "taken" as const,
      message: "That name is already taken. Please choose another.",
    };
  }

  const player: LocalPlayer = {
    id: uuid(),
    device_id: device,
    permanent_name: trimmed,
    permanent_name_key: key,
    wins: 0,
    losses: 0,
    draws: 0,
    games: 0,
    current_streak: 0,
    best_streak: 0,
    fav_player_name: null,
    fav_player_nation: null,
    created_at: now(),
    updated_at: now(),
  };
  store.players.push(player);
  save(store);
  return { status: "ok" as const, player };
}

export function localGetPlayerByDevice(device: string) {
  return load().players.find((p) => p.device_id === device) ?? null;
}

export function localCreateRoom(
  device: string,
  name: string,
  code: string,
  mode: "classic" | "ucl" | "auction",
  auctionPlayerCount: 2 | 3 | 4 = 2,
) {
  const store = load();
  const vCode = code.trim().toUpperCase();
  if (!/^[A-Z0-9]{6}$/.test(vCode)) {
    return { status: "error" as const, message: "Unable to create room. Please try again." };
  }
  if (store.rooms.some((r) => r.code === vCode && r.status !== "closed")) {
    return { status: "taken" as const, message: "Unable to create room. Please try again." };
  }
  const room: LocalRoom = {
    id: uuid(),
    code: vCode,
    host_device: device,
    host_name: name.trim().slice(0, 16),
    guest_device: null,
    guest_name: null,
    seat2_device: null,
    seat2_name: null,
    seat3_device: null,
    seat3_name: null,
    auction_player_count:
      mode === "auction" && (auctionPlayerCount === 3 || auctionPlayerCount === 4)
        ? auctionPlayerCount
        : 2,
    status: "lobby",
    team_ids: [],
    started_at: null,
    mode: mode === "ucl" ? "ucl" : mode === "auction" ? "auction" : "classic",
    generation: 0,
    rematch_requests: 0,
    rematch_request_id: null,
    rematch_requested_at: null,
    host_seen_at: now(),
    guest_seen_at: null,
    created_at: now(),
    updated_at: now(),
  };
  store.rooms.push(room);
  save(store);
  return { status: "ok" as const, room };
}

export function localJoinRoom(code: string, device: string, name: string) {
  const store = load();
  const vCode = code.trim().toUpperCase();
  const room = store.rooms.find((r) => r.code === vCode && r.status !== "closed");
  if (!room) return { status: "error" as const, message: "No room found with that code." };
  if (
    room.host_device === device ||
    room.guest_device === device ||
    room.seat2_device === device ||
    room.seat3_device === device
  ) {
    return { status: "ok" as const, room };
  }
  if (room.status !== "lobby") {
    return { status: "error" as const, message: "That game has already started." };
  }
  const seat = openGuestSeats(room)[0];
  if (!seat) return { status: "error" as const, message: "That room is already full." };
  room[`${seat}_device`] = device;
  room[`${seat}_name`] = name.trim().slice(0, 16);
  if (seat === "guest") room.guest_seen_at = now();
  room.updated_at = now();
  save(store);
  return { status: "ok" as const, room };
}

export function localFillWithAi(roomId: string, hostDevice: string, seat: GuestSeat) {
  const store = load();
  const room = store.rooms.find((r) => r.id === roomId);
  if (!room || room.host_device !== hostDevice) {
    return { status: "error" as const, message: "Only the host can add AI opponents." };
  }
  if (!canAddAiToSeat(room, seat)) {
    return { status: "error" as const, message: "That seat is not available for AI." };
  }
  const dev = room[`${seat}_device`];
  if (dev && !isAiDevice(dev)) {
    return { status: "error" as const, message: "A player has already joined." };
  }
  room[`${seat}_device`] = aiDeviceForSeat(seat);
  room[`${seat}_name`] = pickAiManagerName(room);
  if (seat === "guest") room.guest_seen_at = now();
  room.updated_at = now();
  const fixed = ensureAiManagerDisplayNames(room);
  Object.assign(room, fixed);
  save(store);
  return { status: "ok" as const, room };
}

export function localRerollAiManager(roomId: string, hostDevice: string, seat: GuestSeat) {
  const store = load();
  const room = store.rooms.find((r) => r.id === roomId);
  if (!room || room.host_device !== hostDevice) {
    return { status: "error" as const, message: "Only the host can change AI managers." };
  }
  if (room.status !== "lobby") {
    return { status: "error" as const, message: "You can only change AI managers before the game starts." };
  }
  const dev = room[`${seat}_device`];
  if (!dev || !isAiDevice(dev)) {
    return { status: "error" as const, message: "That seat is not an AI manager." };
  }
  room[`${seat}_name`] = pickAnotherAiManagerName(room, seat);
  room.updated_at = now();
  save(store);
  return { status: "ok" as const, room };
}

export function localStartDraft(roomId: string, device: string, teamIds: string[]) {
  const store = load();
  const room = store.rooms.find((r) => r.id === roomId);
  if (!room || room.host_device !== device) {
    return { status: "error" as const, message: "Only the host can start the draft." };
  }
  if (room.status === "drafting") return { status: "ok" as const, room };
  if (room.status !== "lobby" || !room.guest_device || teamIds.length !== 11) {
    return { status: "error" as const, message: "Draft unavailable." };
  }
  room.status = "drafting";
  room.team_ids = teamIds;
  room.started_at = now();
  room.updated_at = now();
  save(store);
  return { status: "ok" as const, room };
}

export function localRoomSnapshot(roomId: string, device: string) {
  const store = load();
  const room = store.rooms.find((r) => r.id === roomId);
  if (
    !room ||
    (room.host_device !== device &&
      room.guest_device !== device &&
      room.seat2_device !== device &&
      room.seat3_device !== device)
  ) {
    return null;
  }
  if (room.host_device === device) room.host_seen_at = now();
  else if (room.guest_device === device) room.guest_seen_at = now();
  room.updated_at = now();
  const fixed = ensureAiManagerDisplayNames(room);
  if (fixed !== room) Object.assign(room, fixed);
  save(store);
  const picks = store.picks
    .filter((p) => p.room_id === roomId)
    .sort((a, b) => a.round - b.round);
  return { room, picks };
}

export function localPickGeneration(input: {
  room: string;
  generation: number;
  round: number;
  device: string;
  playerId: string;
  slot: string;
  shared: boolean;
}) {
  const store = load();
  const room = store.rooms.find((r) => r.id === input.room);
  if (
    !room ||
    room.generation !== input.generation ||
    room.status !== "drafting" ||
    (room.host_device !== input.device && room.guest_device !== input.device)
  ) {
    return { status: "error" as const, message: "Stale draft." };
  }

  const mine = store.picks.filter((p) => p.room_id === input.room && p.device_id === input.device);
  const existing = mine.find((p) => p.round === input.round);
  if (existing) {
    return { status: "ok" as const, player_id: existing.player_id, slot: existing.slot };
  }
  if (input.round !== mine.length) {
    return { status: "error" as const, message: "Invalid draft progression." };
  }
  if (mine.some((p) => p.slot === input.slot || p.player_id === input.playerId)) {
    return { status: "error" as const, message: "Invalid draft progression." };
  }
  if (
    !input.shared &&
    store.picks.some(
      (p) => p.room_id === input.room && p.round === input.round && p.player_id === input.playerId,
    )
  ) {
    return { status: "taken" as const, message: "Your opponent got there first." };
  }

  store.picks.push({
    id: uuid(),
    room_id: input.room,
    round: input.round,
    device_id: input.device,
    player_id: input.playerId,
    slot: input.slot,
    created_at: now(),
  });
  save(store);
  return { status: "ok" as const, player_id: input.playerId, slot: input.slot };
}

export function localRecordGeneration(input: {
  room: string;
  generation: number;
  hostDevice: string;
  guestDevice: string;
  hostName: string;
  guestName: string;
  hostScore: number;
  guestScore: number;
  winner: "host" | "guest" | "draw";
  hostStarName?: string;
  hostStarNation?: string;
  guestStarName?: string;
  guestStarNation?: string;
}) {
  const store = load();
  const room = store.rooms.find((r) => r.id === input.room);
  if (
    !room ||
    room.host_device !== input.hostDevice ||
    room.guest_device !== input.guestDevice ||
    room.generation !== input.generation
  ) {
    return { status: "error" as const, message: "Invalid or stale match." };
  }
  if (store.matches.some((m) => m.room_id === input.room && m.generation === input.generation)) {
    return { status: "ok" as const, recorded: false };
  }

  const shootout = store.shootouts.find(
    (s) => s.room_id === input.room && s.generation === input.generation,
  );
  if (shootout && !shootout.winner) {
    return { status: "error" as const, message: "Shootout still in progress." };
  }
  const winner = shootout?.winner ?? input.winner;

  const host = store.players.find((p) => p.device_id === input.hostDevice);
  const guest = store.players.find((p) => p.device_id === input.guestDevice);
  if (!host || !guest) {
    return { status: "error" as const, message: "Missing player identity." };
  }

  const winnerId = winner === "host" ? host.id : winner === "guest" ? guest.id : null;
  store.matches.push({
    id: uuid(),
    room_id: input.room,
    generation: input.generation,
    host_player: host.id,
    guest_player: guest.id,
    host_name: input.hostName.slice(0, 16),
    guest_name: input.guestName.slice(0, 16),
    host_score: input.hostScore,
    guest_score: input.guestScore,
    winner_player: winnerId,
    motm_name: input.hostStarName?.slice(0, 80) ?? null,
    motm_nation: input.hostStarNation?.slice(0, 60) ?? null,
    created_at: now(),
  });

  for (const p of [host, guest]) {
    p.games += 1;
    if (winnerId === p.id) {
      p.wins += 1;
      p.current_streak += 1;
      p.best_streak = Math.max(p.best_streak, p.current_streak);
    } else if (winnerId) {
      p.losses += 1;
      p.current_streak = 0;
    } else {
      p.draws += 1;
    }
    p.updated_at = now();
  }

  room.status = "completed";
  room.updated_at = now();
  save(store);
  return { status: "ok" as const, recorded: true };
}

export function localRematch(input: {
  room: string;
  device: string;
  generation: number;
  action: "request" | "accept" | "decline" | "leave";
  request: string;
  teams: string[];
}) {
  const store = load();
  const room = store.rooms.find((r) => r.id === input.room);
  if (
    !room ||
    (room.host_device !== input.device && room.guest_device !== input.device) ||
    room.generation !== input.generation
  ) {
    return { status: "error" as const, message: "Stale request." };
  }

  if (input.action === "leave") {
    room.status = "closed";
    room.rematch_request_id = null;
    room.rematch_requested_at = null;
    room.updated_at = now();
    save(store);
    return { status: "ok" as const, room };
  }

  if (room.status !== "completed" || !room.guest_device) {
    return { status: "error" as const, message: "Match is not complete." };
  }

  if (input.action === "request") {
    if (room.host_device !== input.device) {
      return { status: "error" as const, message: "Only host may request." };
    }
    if (room.rematch_requests >= 3) {
      return { status: "error" as const, message: "Three requests used." };
    }
    room.rematch_requests += 1;
    room.rematch_request_id = input.request;
    room.rematch_requested_at = now();
    room.updated_at = now();
    save(store);
    return { status: "ok" as const, room };
  }

  if (input.action === "decline") {
    room.rematch_request_id = null;
    room.rematch_requested_at = null;
    room.updated_at = now();
    save(store);
    return { status: "ok" as const, room };
  }

  if (room.mode === "auction") {
    store.picks = store.picks.filter((p) => p.room_id !== room.id);
    store.auctions = store.auctions.filter((a) => a.room_id !== room.id);
    room.generation += 1;
    room.status = "auctioning";
    room.team_ids = [];
    room.started_at = now();
    room.rematch_request_id = null;
    room.rematch_requested_at = null;
    room.updated_at = now();
    store.auctions.push(freshAuction(room));
    save(store);
    return { status: "ok" as const, room };
  }

  if (input.teams.length !== 11) {
    return { status: "error" as const, message: "Invalid draft." };
  }
  store.picks = store.picks.filter((p) => p.room_id !== room.id);
  room.generation += 1;
  room.status = "drafting";
  room.team_ids = input.teams;
  room.started_at = now();
  room.rematch_requests = 0;
  room.rematch_request_id = null;
  room.rematch_requested_at = null;
  room.updated_at = now();
  save(store);
  return { status: "ok" as const, room };
}

export function localGetRoom(roomId: string) {
  return load().rooms.find((r) => r.id === roomId) ?? null;
}

export function localGetPicks(roomId: string) {
  return load().picks.filter((p) => p.room_id === roomId);
}

export function localGetShootout(roomId: string, generation: number) {
  return (
    load().shootouts.find((s) => s.room_id === roomId && s.generation === generation) ?? null
  );
}

function localSquads(roomId: string) {
  const store = load();
  const room = store.rooms.find((r) => r.id === roomId);
  if (!room) return null;
  const squad = (dev: string | null) => {
    const s: Squad = {};
    for (const p of store.picks.filter((x) => x.room_id === roomId && x.device_id === dev)) {
      const auction = AUCTION_PLAYER_BY_ID[p.player_id];
      const player =
        PLAYER_BY_ID[p.player_id] ??
        UCL_PLAYER_BY_ID[p.player_id] ??
        (auction
          ? {
              id: auction.id,
              name: auction.name,
              nation: auction.nation,
              positions: auction.positions,
              ovr: auction.ovr,
              club: auction.club,
              season: auction.season,
            }
          : undefined);
      if (player) s[p.slot as SlotId] = player;
    }
    return s;
  };
  const squads = { host: squad(room.host_device), guest: squad(room.guest_device) };
  return { room, squads };
}

function localOppOnline(room: LocalRoom, side: "host" | "guest") {
  const seen = side === "host" ? room.guest_seen_at : room.host_seen_at;
  return Boolean(seen && Date.now() - new Date(seen).getTime() < 45_000);
}

function localShootoutState(store: Store, row: LocalShootout) {
  const pending: ShootoutState["pending"] = {};
  for (const c of store.shootoutChoices) {
    if (
      c.room_id !== row.room_id ||
      c.generation !== row.generation ||
      c.kick_index !== row.kick_count
    )
      continue;
    pending[c.side] = c.direction;
  }
  const state: ShootoutState = {
    first: row.first_side,
    takers: { host: row.host_takers, guest: row.guest_takers },
    kicks: row.kicks as Kick[],
    pending,
  };
  return { state };
}

export function localShootoutSnapshot(roomId: string, device: string, generation: number) {
  const store = load();
  const room = store.rooms.find((r) => r.id === roomId);
  if (!room || (room.host_device !== device && room.guest_device !== device) || room.generation !== generation)
    throw new Error("Not in this room.");
  const side: "host" | "guest" = room.host_device === device ? "host" : "guest";
  if (room.host_device === device) room.host_seen_at = now();
  else room.guest_seen_at = now();
  room.updated_at = now();
  save(store);

  let row = store.shootouts.find((s) => s.room_id === roomId && s.generation === generation);
  if (!row) {
    const ctx = localSquads(roomId);
    if (!ctx) throw new Error("Not in this room.");
    const chems =
      room.mode === "ucl"
        ? { home: uclStrengthOf(ctx.squads.host).chem, away: uclStrengthOf(ctx.squads.guest).chem }
        : null;
    const v = simulateVersus(
      ctx.squads.host,
      ctx.squads.guest,
      seedFrom(`${roomId}:${generation}`),
      chems,
      { interactivePenalties: true },
    );
    if (!v.needsInteractiveShootout) throw new Error("No shootout for this match.");
    const first = seedFrom(`${roomId}:${generation}:shootout-first`) % 2 === 0 ? "host" : "guest";
    row = {
      room_id: roomId,
      generation,
      winner: null,
      first_side: first,
      host_takers: null,
      guest_takers: null,
      kicks: [],
      kick_count: 0,
    };
    store.shootouts.push(row);
    save(store);
  }
  const { state } = localShootoutState(load(), row);
  return { status: "ok" as const, view: viewFor(state, side), oppOnline: localOppOnline(room, side) };
}

export function localShootoutSetTakers(
  roomId: string,
  device: string,
  generation: number,
  takers: string[],
) {
  const store = load();
  const room = store.rooms.find((r) => r.id === roomId);
  if (!room || room.generation !== generation) throw new Error("Stale match.");
  const side: "host" | "guest" = room.host_device === device ? "host" : "guest";
  const ctx = localSquads(roomId);
  if (!ctx) throw new Error("Not in this room.");
  const squadIds = Object.values(ctx.squads[side]).map((p) => p!.id);
  const order = validTakers(takers, squadIds);
  if (!order) throw new Error("Pick eleven different players from your XI.");
  const row = store.shootouts.find((s) => s.room_id === roomId && s.generation === generation);
  if (!row) throw new Error("No shootout.");
  if (side === "host" && row.host_takers) throw new Error("Order locked.");
  if (side === "guest" && row.guest_takers) throw new Error("Order locked.");
  if (side === "host") row.host_takers = order;
  else row.guest_takers = order;
  save(store);
  const { state } = localShootoutState(store, row);
  return { status: "ok" as const, view: viewFor(state, side), oppOnline: localOppOnline(room, side) };
}

export function localShootoutChoose(
  roomId: string,
  device: string,
  generation: number,
  kick: number,
  dir: "L" | "C" | "R",
) {
  const store = load();
  const room = store.rooms.find((r) => r.id === roomId);
  if (!room || room.generation !== generation) throw new Error("Stale match.");
  const side: "host" | "guest" = room.host_device === device ? "host" : "guest";
  const row = store.shootouts.find((s) => s.room_id === roomId && s.generation === generation);
  if (!row) throw new Error("No shootout.");
  const { state } = localShootoutState(store, row);
  const result = submitChoice(state, side, dir, kick);
  if (!result.ok) {
    const { state: st } = localShootoutState(store, row);
    return { status: "ok" as const, view: viewFor(st, side), oppOnline: localOppOnline(room, side), rejected: result.error };
  }
  const dup = store.shootoutChoices.some(
    (c) =>
      c.room_id === roomId &&
      c.generation === generation &&
      c.kick_index === kick &&
      c.side === side,
  );
  if (dup) {
    const { state: st } = localShootoutState(store, row);
    return {
      status: "ok" as const,
      view: viewFor(st, side),
      oppOnline: localOppOnline(room, side),
      rejected: "Already locked in.",
    };
  }
  store.shootoutChoices.push({ room_id: roomId, generation, kick_index: kick, side, direction: dir });
  const pendingState = result.state;
  const resolved = resolvePendingKick(pendingState);
  if (resolved) {
    row.kicks = [...(row.kicks as object[]), resolved];
    row.kick_count = row.kicks.length;
    row.winner = winnerOf(row.kicks as Kick[]);
  }
  save(store);
  const { state: finalState } = localShootoutState(load(), row);
  return { status: "ok" as const, view: viewFor(finalState, side), oppOnline: localOppOnline(room, side) };
}

function livePenaltyResponse(store: Store, room: LocalRoom, side: "host" | "guest", row: LocalLivePenalty) {
  const attack = row.attack_side;
  const defend: "host" | "guest" = attack === "host" ? "guest" : "host";
  const pending: Partial<Record<"host" | "guest", Dir>> = {};
  let takerId = row.taker_id;
  for (const c of store.livePenaltyChoices) {
    if (
      c.room_id !== row.room_id ||
      c.generation !== row.generation ||
      c.event_index !== row.event_index
    )
      continue;
    pending[c.side] = c.direction;
    if (c.taker_id) takerId = c.taker_id;
  }
  const resolved = row.outcome;
  return {
    status: "ok" as const,
    attack,
    defend,
    takerId,
    myChoice: pending[side] ?? null,
    oppLocked: Boolean(pending[side === attack ? defend : attack]),
    resolved,
    shot: resolved ? (pending[attack] ?? null) : null,
    save: resolved ? (pending[defend] ?? null) : null,
    oppOnline: localOppOnline(room, side),
  };
}

export function localLivePenaltyEnsure(input: {
  room: string;
  device: string;
  generation: number;
  eventIndex: number;
  minute: number;
  attackSide: "host" | "guest";
  suggestedTaker?: string;
}) {
  const store = load();
  const room = store.rooms.find((r) => r.id === input.room);
  if (!room || room.generation !== input.generation) throw new Error("Stale match.");
  let row = store.livePenalties.find(
    (p) =>
      p.room_id === input.room &&
      p.generation === input.generation &&
      p.event_index === input.eventIndex,
  );
  if (!row) {
    row = {
      room_id: input.room,
      generation: input.generation,
      event_index: input.eventIndex,
      minute: input.minute,
      attack_side: input.attackSide,
      taker_id: input.suggestedTaker ?? null,
      outcome: null,
      resolved_at: null,
    };
    store.livePenalties.push(row);
    save(store);
  }
  const side: "host" | "guest" = room.host_device === input.device ? "host" : "guest";
  return livePenaltyResponse(store, room, side, row);
}

export function localLivePenaltyView(
  roomId: string,
  device: string,
  generation: number,
  eventIndex: number,
) {
  const store = load();
  const room = store.rooms.find((r) => r.id === roomId);
  if (!room) throw new Error("Not in this room.");
  const row = store.livePenalties.find(
    (p) => p.room_id === roomId && p.generation === generation && p.event_index === eventIndex,
  );
  if (!row) return { status: "none" as const };
  const side: "host" | "guest" = room.host_device === device ? "host" : "guest";
  return livePenaltyResponse(store, room, side, row);
}

export function localLivePenaltyChoose(input: {
  room: string;
  device: string;
  generation: number;
  eventIndex: number;
  dir: Dir;
  takerId?: string;
}) {
  const store = load();
  const room = store.rooms.find((r) => r.id === input.room);
  if (!room || room.generation !== input.generation) throw new Error("Stale match.");
  const row = store.livePenalties.find(
    (p) =>
      p.room_id === input.room &&
      p.generation === input.generation &&
      p.event_index === input.eventIndex,
  );
  if (!row || row.resolved_at) throw new Error("Penalty closed.");
  const side: "host" | "guest" = room.host_device === input.device ? "host" : "guest";
  const attack = row.attack_side;
  if (side === attack && input.takerId) row.taker_id = input.takerId;
  const dup = store.livePenaltyChoices.some(
    (c) =>
      c.room_id === input.room &&
      c.generation === input.generation &&
      c.event_index === input.eventIndex &&
      c.side === side,
  );
  if (dup) {
    return {
      ...livePenaltyResponse(store, room, side, row),
      rejected: "Already locked in.",
    };
  }
  store.livePenaltyChoices.push({
    room_id: input.room,
    generation: input.generation,
    event_index: input.eventIndex,
    side,
    direction: input.dir,
    taker_id: side === attack ? (input.takerId ?? null) : null,
  });
  const defend: "host" | "guest" = attack === "host" ? "guest" : "host";
  const shot = store.livePenaltyChoices.find(
    (c) =>
      c.room_id === input.room &&
      c.generation === input.generation &&
      c.event_index === input.eventIndex &&
      c.side === attack,
  )?.direction;
  const saveDir = store.livePenaltyChoices.find(
    (c) =>
      c.room_id === input.room &&
      c.generation === input.generation &&
      c.event_index === input.eventIndex &&
      c.side === defend,
  )?.direction;
  if (shot && saveDir) {
    row.outcome = isGoal(shot, saveDir) ? "goal" : "save";
    row.resolved_at = now();
  }
  save(store);
  return livePenaltyResponse(load(), room, side, row);
}

/* ---------- Auction XI ---------- */

function materializeAuctionPicks(store: Store, room: LocalRoom, state: AuctionState) {
  store.picks = store.picks.filter((p) => p.room_id !== room.id);
  const write = (device: string | null, squad: Squad) => {
    if (!device) return;
    let round = 0;
    for (const slot of Object.keys(squad) as SlotId[]) {
      const player = squad[slot];
      if (!player) continue;
      store.picks.push({
        id: uuid(),
        room_id: room.id,
        round,
        device_id: device,
        player_id: player.id,
        slot,
        created_at: now(),
      });
      round += 1;
    }
  };
  write(room.host_device, state.squads.host);
  write(room.guest_device, state.squads.guest);
  write(room.seat2_device, state.squads.seat2);
  write(room.seat3_device, state.squads.seat3);
}

const AUCTION_TEAMS = Array.from({ length: 11 }, (_, i) => `auction:slot:${i}`);

function freshAuction(room: LocalRoom): LocalAuction {
  return {
    room_id: room.id,
    generation: room.generation,
    state: createAuctionState(
      seedFrom(`${room.id}:${room.generation}`),
      undefined,
      roomAuctionPlayerCount(room),
    ),
    updated_at: now(),
  };
}

/** Read the auction, move it on (with the player's action, if any) and save what changed. */
export function localAuctionAct(
  roomId: string,
  device: string,
  generation: number,
  act?: AuctionAction,
) {
  const store = load();
  const room = store.rooms.find((r) => r.id === roomId);
  const side = room && auctionSideForDevice(room, device);
  if (!room || !side || room.mode !== "auction" || room.generation !== generation) {
    throw new Error("Not in this auction.");
  }
  let row = store.auctions.find((a) => a.room_id === roomId && a.generation === generation);
  let dirty = touchSeat(room, side);
  if (!row) {
    if (room.status !== "auctioning") throw new Error("Auction not started.");
    row = freshAuction(room);
    store.auctions.push(row);
    dirty = true;
  }
  const step = stepAuction(row.state, side, act);
  if (step.changed) {
    row.state = step.state;
    row.updated_at = now();
    dirty = true;
  }
  if (step.state.phase === "complete" && room.status === "auctioning") {
    materializeAuctionPicks(store, room, step.state);
    room.status = "drafting";
    room.team_ids = AUCTION_TEAMS;
    room.updated_at = now();
    dirty = true;
  }
  if (dirty) save(store);
  return { room, side, state: step.state, error: step.error };
}

/** Note that a player is still here, at most every few seconds. True if there is something to save. */
function touchSeat(room: LocalRoom, side: AuctionSide): boolean {
  if (side !== "host" && side !== "guest") return false;
  const key = side === "host" ? "host_seen_at" : "guest_seen_at";
  if (Date.now() - new Date(room[key] ?? 0).getTime() < 5000) return false;
  room[key] = now();
  return true;
}

export function localStartAuction(roomId: string, device: string) {
  const store = load();
  const room = store.rooms.find((r) => r.id === roomId);
  if (!room || room.host_device !== device) {
    return { status: "error" as const, message: "Only the host can start the auction." };
  }
  if (room.mode !== "auction") {
    return { status: "error" as const, message: "This room is not Auction XI." };
  }
  if (room.status === "auctioning" || room.status === "drafting") {
    return { status: "ok" as const, room };
  }
  if (room.status !== "lobby" || !auctionLobbyFull(room)) {
    return { status: "error" as const, message: "Waiting for all players to join." };
  }
  store.auctions = store.auctions.filter((a) => a.room_id !== room.id);
  store.picks = store.picks.filter((p) => p.room_id !== room.id);
  room.status = "auctioning";
  room.team_ids = [];
  room.started_at = now();
  room.updated_at = now();
  store.auctions.push(freshAuction(room));
  save(store);
  return { status: "ok" as const, room };
}

export function localRestartAuction(roomId: string, device: string, generation: number) {
  const store = load();
  const room = store.rooms.find((r) => r.id === roomId);
  if (!room || room.host_device !== device) {
    return { status: "error" as const, message: "Only the host can start a new auction." };
  }
  if (room.generation !== generation || room.status !== "drafting") {
    return { status: "error" as const, message: "This game has already moved on." };
  }
  store.picks = store.picks.filter((p) => p.room_id !== room.id);
  store.auctions = store.auctions.filter((a) => a.room_id !== room.id);
  room.generation += 1;
  room.status = "auctioning";
  room.team_ids = [];
  room.started_at = now();
  room.updated_at = now();
  store.auctions.push(freshAuction(room));
  save(store);
  return { status: "ok" as const, room };
}

/** Leaving a 3 or 4 player room: a guest frees the seat, the host closes the lobby. */
export function localLeaveCup(roomId: string, device: string) {
  const store = load();
  const room = store.rooms.find((r) => r.id === roomId);
  const side = room && auctionSideForDevice(room, device);
  if (!room || !side) return { status: "error" as const, message: "Not in this room." };
  // Once the auction is under way the others play on.
  if (room.status === "lobby") {
    if (side === "host") room.status = "closed";
    else {
      room[`${side}_device`] = null;
      room[`${side}_name`] = null;
    }
    room.updated_at = now();
    save(store);
  }
  return { status: "ok" as const, room };
}

function localHalftimeView(
  store: Store,
  room: LocalRoom,
  matchKey: string,
  homeSide: AuctionSide,
  awaySide: AuctionSide,
  playerSide: AuctionSide | null,
) {
  const row = store.halftimes.find(
    (h) => h.room_id === room.id && h.generation === room.generation && h.match_key === matchKey,
  );
  const choices = store.halftimeChoices.filter(
    (c) =>
      c.room_id === room.id && c.generation === room.generation && c.match_key === matchKey,
  );
  const map: Partial<Record<AuctionSide, AuctionHalftimeMood>> = {};
  for (const c of choices) map[c.side] = c.choice;
  const openedAt = row?.opened_at ?? null;
  const { locked, home, away } = lockedHalftime(
    openedAt,
    Date.now(),
    map[homeSide],
    map[awaySide],
    AUCTION_HT_PICK_MS,
  );
  const mine = playerSide ? (map[playerSide] ?? null) : null;
  const oppSide = playerSide === homeSide ? awaySide : playerSide === awaySide ? homeSide : null;
  return {
    status: "ok" as const,
    openedAt,
    mine,
    opp: locked && oppSide ? (map[oppSide] ?? null) : null,
    locked,
    home,
    away,
    pickMs: AUCTION_HT_PICK_MS,
  };
}

export function localHalftimeSnapshot(input: {
  room: string;
  device: string;
  generation: number;
  matchKey: string;
  homeSide: AuctionSide;
  awaySide: AuctionSide;
  open: boolean;
}) {
  const store = load();
  const room = store.rooms.find((r) => r.id === input.room);
  if (!room || room.generation !== input.generation) throw new Error("Not in this room.");
  let row = store.halftimes.find(
    (h) =>
      h.room_id === input.room &&
      h.generation === input.generation &&
      h.match_key === input.matchKey,
  );
  if (!row) {
    row = {
      room_id: input.room,
      generation: input.generation,
      match_key: input.matchKey,
      opened_at: input.open ? Date.now() : null,
    };
    store.halftimes.push(row);
  } else if (input.open && row.opened_at === null) {
    row.opened_at = Date.now();
  }
  if (input.open) {
    store.halftimeChoices = store.halftimeChoices.filter(
      (c) =>
        !(
          c.room_id === input.room &&
          c.generation === input.generation &&
          c.match_key === input.matchKey
        ),
    );
    if (row.opened_at === null) row.opened_at = Date.now();
  }
  save(store);
  const playerSide =
    auctionSideForDevice(room, input.device) ??
    (room.host_device === input.device
      ? input.homeSide
      : room.guest_device === input.device
        ? input.awaySide
        : null);
  return localHalftimeView(
    store,
    room,
    input.matchKey,
    input.homeSide,
    input.awaySide,
    playerSide,
  );
}

export function localHalftimeChoose(
  roomId: string,
  device: string,
  generation: number,
  matchKey: string,
  choice: AuctionHalftimeMood,
  homeSide: AuctionSide = "host",
  awaySide: AuctionSide = "guest",
) {
  const store = load();
  const room = store.rooms.find((r) => r.id === roomId);
  if (!room || room.generation !== generation) throw new Error("Stale match.");
  const playerSide =
    auctionSideForDevice(room, device) ??
    (room.host_device === device ? homeSide : room.guest_device === device ? awaySide : null);
  if (!playerSide) throw new Error("Not in this room.");
  if (playerSide !== homeSide && playerSide !== awaySide) {
    throw new Error("You are not in this fixture.");
  }
  store.halftimeChoices = store.halftimeChoices.filter(
    (c) =>
      !(
        c.room_id === roomId &&
        c.generation === generation &&
        c.match_key === matchKey &&
        c.side === playerSide
      ),
  );
  store.halftimeChoices.push({
    room_id: roomId,
    generation,
    match_key: matchKey,
    side: playerSide,
    choice,
  });
  save(store);
  return localHalftimeView(store, room, matchKey, homeSide, awaySide, playerSide);
}
