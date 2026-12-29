import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { generateDraft } from "@/game/engine";
import { generateUclDraft } from "@/game/ucl/adapter";
import { createAuctionState } from "@/game/auction";
import { seedFrom } from "@/game/versus";
import { auctionSideForDevice, isCupRoom, openGuestSeats } from "@/lib/auctionRoom";
import {
  aiDeviceForSeat,
  ensureAiManagerDisplayNames,
  pickAiManagerName,
  pickAnotherAiManagerName,
  canAddAiToSeat,
  isAiDevice,
  type GuestSeat,
} from "@/lib/aiOpponent";
import type { Tables } from "@/integrations/supabase/types";
import {
  localCreateRoom,
  localGetPlayerByDevice,
  localGetRoom,
  localGetShootout,
  localJoinRoom,
  localFillWithAi,
  localRerollAiManager,
  localLeaveCup,
  localPickGeneration,
  localRecordGeneration,
  localRegisterPlayer,
  localRematch,
  localRoomSnapshot,
  localStartDraft,
  useLocalMultiplayer,
} from "@/lib/multiplayer.local-store";
import type { Database } from "@/integrations/supabase/types";

type RoomPatch = Database["public"]["Tables"]["mp_rooms"]["Update"];

const deviceId = z.string().uuid();
const roomId = z.string().uuid();
const displayName = z
  .string()
  .trim()
  .min(2)
  .max(16)
  .regex(/^[A-Za-z0-9 _-]+$/);
const roomCode = z
  .string()
  .trim()
  .regex(/^[A-Za-z0-9]{6}$/)
  .transform((value) => value.toUpperCase());
const slot = z.enum(["GK", "LB", "LCB", "RCB", "RB", "LCM", "CDM", "RCM", "LW", "ST", "RW"]);
const permanentName = displayName;
const starName = z.string().trim().min(1).max(80).optional();
const starNation = z.string().trim().min(1).max(60).optional();

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

export const createRoomServer = createServerFn({ method: "POST" })
  .inputValidator((data) =>
    z
      .object({
        device: deviceId,
        name: displayName,
        code: roomCode,
        mode: z.enum(["classic", "ucl", "auction"]).default("classic"),
        auctionPlayerCount: z.union([z.literal(2), z.literal(3), z.literal(4)]).default(2),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    if (useLocalMultiplayer()) {
      return localCreateRoom(
        data.device,
        data.name,
        data.code,
        data.mode,
        data.mode === "auction" ? data.auctionPlayerCount : 2,
      );
    }
    const client = await admin();
    const { data: result, error } = await client.rpc("mp_create_room", {
      _device: data.device,
      _name: data.name,
      _code: data.code,
      _mode: data.mode,
    });
    if (error) throw new Error("Unable to create room.");
    if (data.mode !== "auction" || data.auctionPlayerCount === 2) return result;

    // 3 or 4 players: the room size lives in its own column (migration 0005_auction_seats).
    const created = result as unknown as { status: string; room?: Tables<"mp_rooms"> };
    if (created.status !== "ok" || !created.room) return result;
    const { data: sized, error: sizeError } = await client
      .from("mp_rooms")
      .update({ auction_player_count: data.auctionPlayerCount })
      .eq("id", created.room.id)
      .select("*")
      .maybeSingle();
    if (sizeError || !sized) {
      await client.from("mp_rooms").update({ status: "closed" }).eq("id", created.room.id);
      return {
        status: "error",
        message: "3 and 4 player rooms are not switched on yet: the game's database needs an update.",
      };
    }
    return { status: "ok", room: sized };
  });

type Admin = Awaited<ReturnType<typeof admin>>;
type RoomRow = Tables<"mp_rooms">;

async function persistAiManagerNames(client: Admin, room: RoomRow): Promise<RoomRow> {
  const fixed = ensureAiManagerDisplayNames(room);
  if (fixed === room) return room;
  const { data: saved, error } = await client
    .from("mp_rooms")
    .update({
      guest_name: fixed.guest_name,
      seat2_name: fixed.seat2_name,
      seat3_name: fixed.seat3_name,
    })
    .eq("id", room.id)
    .select("*")
    .maybeSingle();
  if (error || !saved) return fixed;
  return saved;
}

/** Take the next free seat. Each claim only succeeds while the seat is still empty. */
async function joinCup(client: Admin, room: Tables<"mp_rooms">, device: string, name: string) {
  if (auctionSideForDevice(room, device)) return { status: "ok", room };
  if (room.status !== "lobby") {
    return { status: "error", message: "That game has already started." };
  }
  const seats = {
    guest: { guest_device: device, guest_name: name, guest_seen_at: new Date().toISOString() },
    seat2: { seat2_device: device, seat2_name: name },
    seat3: { seat3_device: device, seat3_name: name },
  };
  for (const seat of openGuestSeats(room)) {
    const { data: joined } = await client
      .from("mp_rooms")
      .update(seats[seat])
      .eq("id", room.id)
      .eq("status", "lobby")
      .is(`${seat}_device`, null)
      .select("*")
      .maybeSingle();
    if (joined) return { status: "ok", room: joined };
  }
  return { status: "error", message: "That room is already full." };
}

/** Leaving a 3 or 4 player room: a guest frees the seat, the host closes the lobby. */
async function leaveCup(client: Admin, room: Tables<"mp_rooms">, device: string) {
  const side = auctionSideForDevice(room, device);
  if (!side) return { status: "error", message: "Not in this room." };
  // Once the auction is under way the others play on.
  if (room.status !== "lobby") return { status: "ok", room };
  const changes = {
    host: { status: "closed" },
    guest: { guest_device: null, guest_name: null },
    seat2: { seat2_device: null, seat2_name: null },
    seat3: { seat3_device: null, seat3_name: null },
  };
  await client.from("mp_rooms").update(changes[side]).eq("id", room.id).eq("status", "lobby");
  return { status: "ok", room };
}

const guestSeat = z.enum(["guest", "seat2", "seat3"]);

export const fillWithAiServer = createServerFn({ method: "POST" })
  .inputValidator((data) =>
    z.object({ room: roomId, device: deviceId, seat: guestSeat }).parse(data),
  )
  .handler(async ({ data }) => {
    const seat = data.seat as GuestSeat;
    if (useLocalMultiplayer()) {
      return localFillWithAi(data.room, data.device, seat);
    }
    const client = await admin();
    const { data: room } = await client.from("mp_rooms").select("*").eq("id", data.room).maybeSingle();
    if (!room || room.host_device !== data.device) {
      return { status: "error", message: "Only the host can add AI opponents." };
    }
    if (!canAddAiToSeat(room, seat)) {
      return { status: "error", message: "That seat is not available for AI." };
    }
    const dev = room[`${seat}_device` as keyof typeof room] as string | null;
    if (dev && !isAiDevice(dev)) {
      return { status: "error", message: "A player has already joined." };
    }
    const seatPatch: RoomPatch = {
      [`${seat}_device`]: aiDeviceForSeat(seat),
      [`${seat}_name`]: pickAiManagerName(room),
    };
    if (seat === "guest") seatPatch.guest_seen_at = new Date().toISOString();
    const { data: updated, error } = await client
      .from("mp_rooms")
      .update(seatPatch)
      .eq("id", room.id)
      .eq("status", "lobby")
      .is(`${seat}_device`, null)
      .select("*")
      .maybeSingle();
    if (error || !updated) return { status: "error", message: "Unable to add AI opponents." };
    const roomOut = await persistAiManagerNames(client, updated);
    return { status: "ok", room: roomOut };
  });

export const rerollAiManagerServer = createServerFn({ method: "POST" })
  .inputValidator((data) =>
    z.object({ room: roomId, device: deviceId, seat: guestSeat }).parse(data),
  )
  .handler(async ({ data }) => {
    const seat = data.seat as GuestSeat;
    if (useLocalMultiplayer()) {
      return localRerollAiManager(data.room, data.device, seat);
    }
    const client = await admin();
    const { data: room } = await client.from("mp_rooms").select("*").eq("id", data.room).maybeSingle();
    if (!room || room.host_device !== data.device) {
      return { status: "error", message: "Only the host can change AI managers." };
    }
    if (room.status !== "lobby") {
      return { status: "error", message: "You can only change AI managers before the game starts." };
    }
    const dev = room[`${seat}_device` as keyof typeof room] as string | null;
    if (!dev || !isAiDevice(dev)) {
      return { status: "error", message: "That seat is not an AI manager." };
    }
    const nextName = pickAnotherAiManagerName(room, seat);
    const { data: updated, error } = await client
      .from("mp_rooms")
      .update({ [`${seat}_name`]: nextName } as RoomPatch)
      .eq("id", room.id)
      .eq("status", "lobby")
      .select("*")
      .maybeSingle();
    if (error || !updated) return { status: "error", message: "Unable to change AI manager." };
    return { status: "ok", room: updated };
  });

export const joinRoomServer = createServerFn({ method: "POST" })
  .inputValidator((data) =>
    z.object({ device: deviceId, name: displayName, code: roomCode }).parse(data),
  )
  .handler(async ({ data }) => {
    if (useLocalMultiplayer()) {
      return localJoinRoom(data.code, data.device, data.name);
    }
    const client = await admin();
    const { data: found } = await client
      .from("mp_rooms")
      .select("*")
      .eq("code", data.code)
      .neq("status", "closed")
      .maybeSingle();
    if (found && isCupRoom(found)) return joinCup(client, found, data.device, data.name);
    const { data: result, error } = await client.rpc("mp_join_room", {
      _code: data.code,
      _device: data.device,
      _name: data.name,
    });
    if (error) throw new Error("Unable to join room.");
    return result;
  });

export const startDraftServer = createServerFn({ method: "POST" })
  .inputValidator((data) =>
    z
      .object({
        room: roomId,
        device: deviceId,
        teamIds: z.array(z.string().min(1).max(80)).length(11),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    if (useLocalMultiplayer()) {
      return localStartDraft(data.room, data.device, data.teamIds);
    }
    const client = await admin();
    const { data: result, error } = await client.rpc("mp_start_draft", {
      _room: data.room,
      _device: data.device,
      _team_ids: data.teamIds,
    });
    if (error) throw new Error("Unable to start draft.");
    return result;
  });

export const readRoomServer = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ room: roomId, device: deviceId }).parse(data))
  .handler(async ({ data }) => {
    if (useLocalMultiplayer()) {
      return localRoomSnapshot(data.room, data.device);
    }
    const client = await admin();
    const { data: snapshot, error } = await client.rpc("mp_room_snapshot", {
      _room: data.room,
      _device: data.device,
    });
    if (error) throw new Error("Unable to read room.");
    if (snapshot) {
      const snap = snapshot as { room: RoomRow; picks: Tables<"mp_picks">[] };
      snap.room = await persistAiManagerNames(client, snap.room);
      return snap;
    }
    // That routine only knows the host and the first guest.
    const { data: room } = await client.from("mp_rooms").select("*").eq("id", data.room).maybeSingle();
    if (!room || !isCupRoom(room) || !auctionSideForDevice(room, data.device)) return null;
    const patched = await persistAiManagerNames(client, room);
    const { data: picks } = await client.from("mp_picks").select("*").eq("room_id", room.id);
    return { room: patched, picks: picks ?? [] };
  });

export const submitPickServer = createServerFn({ method: "POST" })
  .inputValidator((data) =>
    z
      .object({
        room: roomId,
        round: z.number().int().min(0).max(10),
        generation: z.number().int().min(0),
        device: deviceId,
        playerId: z.string().min(1).max(80),
        slot,
        shared: z.boolean(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    if (useLocalMultiplayer()) {
      return localPickGeneration({
        room: data.room,
        generation: data.generation,
        round: data.round,
        device: data.device,
        playerId: data.playerId,
        slot: data.slot,
        shared: data.shared,
      });
    }
    const client = await admin();
    const { data: result, error } = await client.rpc("mp_pick_generation", {
      _room: data.room,
      _generation: data.generation,
      _round: data.round,
      _device: data.device,
      _player_id: data.playerId,
      _slot: data.slot,
      _shared: data.shared,
    });
    if (error) throw new Error("Unable to submit pick.");
    return result;
  });

export const registerPlayerServer = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ device: deviceId, name: permanentName }).parse(data))
  .handler(async ({ data }) => {
    if (useLocalMultiplayer()) {
      return localRegisterPlayer(data.device, data.name);
    }
    try {
      const client = await admin();
      const { data: result, error } = await client.rpc("mp_register_player", {
        _device: data.device,
        _name: data.name,
      });
      if (error) {
        return { status: "error", message: "Unable to register player." };
      }
      return result;
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unable to register player.";
      return { status: "error", message };
    }
  });

export const fetchMyPlayerServer = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ device: deviceId }).parse(data))
  .handler(async ({ data }) => {
    if (useLocalMultiplayer()) {
      return localGetPlayerByDevice(data.device);
    }
    const client = await admin();
    const { data: row } = await client
      .from("mp_players")
      .select("*")
      .eq("device_id", data.device)
      .maybeSingle();
    return row;
  });

export const recordMatchServer = createServerFn({ method: "POST" })
  .inputValidator((data) =>
    z
      .object({
        room: roomId,
        hostDevice: deviceId,
        generation: z.number().int().min(0),
        guestDevice: deviceId,
        hostName: displayName,
        guestName: displayName,
        hostScore: z.number().int().min(0).max(30),
        guestScore: z.number().int().min(0).max(30),
        winner: z.enum(["host", "guest", "draw"]),
        hostStarName: starName,
        hostStarNation: starNation,
        guestStarName: starName,
        guestStarNation: starNation,
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    if (useLocalMultiplayer()) {
      const shootout = localGetShootout(data.room, data.generation);
      if (shootout && !shootout.winner) throw new Error("Shootout still in progress.");
      if (shootout?.winner) data.winner = shootout.winner;
      return localRecordGeneration({
        room: data.room,
        generation: data.generation,
        hostDevice: data.hostDevice,
        guestDevice: data.guestDevice,
        hostName: data.hostName,
        guestName: data.guestName,
        hostScore: data.hostScore,
        guestScore: data.guestScore,
        winner: data.winner,
        hostStarName: data.hostStarName,
        hostStarNation: data.hostStarNation,
        guestStarName: data.guestStarName,
        guestStarNation: data.guestStarNation,
      });
    }
    const client = await admin();
    const { data: shootout } = await client
      .from("mp_shootouts")
      .select("winner")
      .eq("room_id", data.room)
      .eq("generation", data.generation)
      .maybeSingle();
    if (shootout && !shootout.winner) throw new Error("Shootout still in progress.");
    if (shootout?.winner) data.winner = shootout.winner as "host" | "guest";
    const { data: result, error } = await client.rpc("mp_record_generation", {
      _room: data.room,
      _generation: data.generation,
      _host_device: data.hostDevice,
      _guest_device: data.guestDevice,
      _host_name: data.hostName,
      _guest_name: data.guestName,
      _host_score: data.hostScore,
      _guest_score: data.guestScore,
      _winner: data.winner,
      _host_star_name: data.hostStarName,
      _host_star_nation: data.hostStarNation,
      _guest_star_name: data.guestStarName,
      _guest_star_nation: data.guestStarNation,
    });
    if (error) throw new Error("Unable to record match.");
    return result;
  });

export const rematchServer = createServerFn({ method: "POST" })
  .inputValidator((data) =>
    z
      .object({
        room: roomId,
        device: deviceId,
        generation: z.number().int().min(0),
        action: z.enum(["request", "accept", "decline", "leave"]),
        request: z.string().uuid(),
      })
      .parse(data),
  )
  .handler(async ({ data }) => {
    if (useLocalMultiplayer()) {
      const room = localGetRoom(data.room);
      if (room && isCupRoom(room) && data.action === "leave") {
        return localLeaveCup(data.room, data.device);
      }
      if (!room || (room.host_device !== data.device && room.guest_device !== data.device)) {
        throw new Error("Not in this room.");
      }
      const teams =
        data.action === "accept"
          ? room.mode === "auction"
            ? []
            : (room.mode === "ucl" ? generateUclDraft() : generateDraft()).map((t) => t.id)
          : [];
      return localRematch({
        room: data.room,
        device: data.device,
        generation: data.generation,
        action: data.action,
        request: data.request,
        teams,
      });
    }
    const client = await admin();
    const { data: room } = await client
      .from("mp_rooms")
      .select("*")
      .eq("id", data.room)
      .maybeSingle();
    if (room && isCupRoom(room) && data.action === "leave") {
      return leaveCup(client, room, data.device);
    }
    if (!room || (room.host_device !== data.device && room.guest_device !== data.device))
      throw new Error("Not in this room.");

    if (room.mode === "auction" && data.action === "accept") {
      if (room.generation !== data.generation || room.status !== "completed") {
        return { status: "error", message: "Stale request." };
      }
      const nextGen = room.generation + 1;
      await client.from("mp_picks").delete().eq("room_id", room.id);
      await client.from("mp_auctions").delete().eq("room_id", room.id);
      const state = createAuctionState(seedFrom(`${room.id}:${nextGen}`));
      await client.from("mp_auctions").upsert({
        room_id: room.id,
        generation: nextGen,
        state: JSON.parse(JSON.stringify(state)),
        updated_at: new Date().toISOString(),
      });
      const { data: updated, error } = await client
        .from("mp_rooms")
        .update({
          generation: nextGen,
          status: "auctioning",
          team_ids: [],
          started_at: new Date().toISOString(),
          rematch_requests: 0,
          rematch_request_id: null,
          rematch_requested_at: null,
        })
        .eq("id", room.id)
        .select("*")
        .maybeSingle();
      if (error || !updated) throw new Error("Unable to update rematch.");
      return { status: "ok", room: updated };
    }

    const teams =
      data.action === "accept"
        ? (room.mode === "ucl" ? generateUclDraft() : generateDraft()).map((t) => t.id)
        : [];
    const { data: result, error } = await client.rpc("mp_rematch", {
      _room: data.room,
      _device: data.device,
      _generation: data.generation,
      _action: data.action,
      _request: data.request,
      _teams: teams,
    });
    if (error) throw new Error("Unable to update rematch.");
    return result;
  });
