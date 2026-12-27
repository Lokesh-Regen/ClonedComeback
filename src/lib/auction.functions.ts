import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  createAuctionState,
  ensureProgress,
  normalizeAuctionState,
  placeBid,
  placeWonPlayer,
  resolveLotTimer,
  skipLot,
  takeCurrentLotOnSlot,
  AUCTION_PLAYER_BY_ID,
  type AuctionState,
} from "@/game/auction";
import { seedFrom } from "@/game/versus";
import type { SlotId } from "@/game/engine";
import {
  localAuctionBid,
  localAuctionPlace,
  localAuctionSkip,
  localAuctionSnapshot,
  localAuctionTakeLot,
  localStartAuction,
  useLocalMultiplayer,
} from "@/lib/multiplayer.local-store";

const base = {
  room: z.string().uuid(),
  device: z.string().uuid(),
  generation: z.number().int().min(0),
};
const slot = z.enum(["GK", "LB", "LCB", "RCB", "RB", "LCM", "CDM", "RCM", "LW", "ST", "RW"]);

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

type Admin = Awaited<ReturnType<typeof admin>>;

async function loadAuctionRow(client: Admin, room: string, generation: number) {
  const { data } = await client
    .from("mp_auctions")
    .select("*")
    .eq("room_id", room)
    .eq("generation", generation)
    .maybeSingle();
  if (!data) return null;
  return {
    room_id: data.room_id as string,
    generation: data.generation as number,
    state: data.state as unknown as AuctionState,
  };
}

async function upsertAuction(
  client: Admin,
  room: string,
  generation: number,
  state: AuctionState,
) {
  await client.from("mp_auctions").upsert({
    room_id: room,
    generation,
    state: JSON.parse(JSON.stringify(state)),
    updated_at: new Date().toISOString(),
  });
}

async function materializePicks(
  client: Admin,
  roomId: string,
  hostDevice: string,
  guestDevice: string | null,
  state: AuctionState,
) {
  await client.from("mp_picks").delete().eq("room_id", roomId);
  const rows: {
    room_id: string;
    round: number;
    device_id: string;
    player_id: string;
    slot: string;
  }[] = [];
  const write = (device: string | null, squad: AuctionState["squads"]["host"]) => {
    if (!device) return;
    let round = 0;
    for (const [s, player] of Object.entries(squad)) {
      if (!player) continue;
      rows.push({
        room_id: roomId,
        round,
        device_id: device,
        player_id: player.id,
        slot: s,
      });
      round += 1;
    }
  };
  write(hostDevice, state.squads.host);
  write(guestDevice, state.squads.guest);
  if (rows.length) await client.from("mp_picks").insert(rows);
}

async function cloudSnapshot(roomId: string, device: string, generation: number) {
  const client = await admin();
  const { data: room } = await client.from("mp_rooms").select("*").eq("id", roomId).maybeSingle();
  if (!room || (room.host_device !== device && room.guest_device !== device)) {
    throw new Error("Not in this auction.");
  }
  if (room.generation !== generation) throw new Error("Stale auction.");
  const side = room.host_device === device ? ("host" as const) : ("guest" as const);
  let row = await loadAuctionRow(client, roomId, generation);
  if (!row) {
    const state = createAuctionState(seedFrom(`${room.id}:${room.generation}`));
    await upsertAuction(client, room.id, room.generation, state);
    row = { room_id: room.id, generation: room.generation, state };
  }
  let state = ensureProgress(resolveLotTimer(normalizeAuctionState(row.state)));
  if (state.phase === "complete") {
    await materializePicks(client, room.id, room.host_device, room.guest_device, state);
    await client
      .from("mp_rooms")
      .update({
        status: "drafting",
        team_ids: Array.from({ length: 11 }, (_, i) => `auction:slot:${i}`),
      })
      .eq("id", room.id);
  }
  await upsertAuction(client, room.id, room.generation, state);
  const lotId = state.pile[0];
  return {
    status: "ok" as const,
    room,
    state,
    side,
    lot: lotId ? AUCTION_PLAYER_BY_ID[lotId] ?? null : null,
  };
}

export const startAuctionServer = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ room: base.room, device: base.device }).parse(data))
  .handler(async ({ data }) => {
    if (useLocalMultiplayer()) return localStartAuction(data.room, data.device);
    const client = await admin();
    const { data: room } = await client.from("mp_rooms").select("*").eq("id", data.room).maybeSingle();
    if (!room || room.host_device !== data.device) {
      return { status: "error", message: "Only the host can start the auction." };
    }
    if (room.mode !== "auction") {
      return { status: "error", message: "This room is not Auction XI." };
    }
    if (room.status === "auctioning" || room.status === "drafting") {
      return { status: "ok", room };
    }
    if (room.status !== "lobby" || !room.guest_device) {
      return { status: "error", message: "Auction unavailable." };
    }
    const seed = seedFrom(`${room.id}:${room.generation}`);
    const state = createAuctionState(seed);
    await client.from("mp_auctions").delete().eq("room_id", room.id);
    await upsertAuction(client, room.id, room.generation, state);
    const { data: updated, error } = await client
      .from("mp_rooms")
      .update({
        status: "auctioning",
        team_ids: [],
        started_at: new Date().toISOString(),
      })
      .eq("id", room.id)
      .select("*")
      .maybeSingle();
    if (error || !updated) return { status: "error", message: "Unable to start auction." };
    return { status: "ok", room: updated };
  });

export const auctionSnapshotServer = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object(base).parse(data))
  .handler(async ({ data }) => {
    if (useLocalMultiplayer()) {
      return localAuctionSnapshot(data.room, data.device, data.generation);
    }
    return cloudSnapshot(data.room, data.device, data.generation);
  });

export const auctionBidServer = createServerFn({ method: "POST" })
  .inputValidator((data) =>
    z.object({ ...base, amount: z.number().int().min(1).max(100) }).parse(data),
  )
  .handler(async ({ data }) => {
    if (useLocalMultiplayer()) {
      return localAuctionBid(data.room, data.device, data.generation, data.amount);
    }
    const snap = await cloudSnapshot(data.room, data.device, data.generation);
    const result = placeBid(snap.state, snap.side, data.amount);
    if (!result.ok) return { status: "error", message: result.error, state: snap.state };
    const client = await admin();
    await upsertAuction(client, data.room, data.generation, result.state);
    return { status: "ok", state: result.state, side: snap.side };
  });

export const auctionSkipServer = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object(base).parse(data))
  .handler(async ({ data }) => {
    if (useLocalMultiplayer()) {
      return localAuctionSkip(data.room, data.device, data.generation);
    }
    const snap = await cloudSnapshot(data.room, data.device, data.generation);
    const result = skipLot(snap.state, snap.side);
    if (!result.ok) return { status: "error", message: result.error, state: snap.state };
    const client = await admin();
    let state = result.state;
    if (state.phase === "complete") {
      const { data: room } = await client.from("mp_rooms").select("*").eq("id", data.room).maybeSingle();
      if (room) {
        await materializePicks(client, room.id, room.host_device, room.guest_device, state);
        await client
          .from("mp_rooms")
          .update({
            status: "drafting",
            team_ids: Array.from({ length: 11 }, (_, i) => `auction:slot:${i}`),
          })
          .eq("id", room.id);
      }
    }
    await upsertAuction(client, data.room, data.generation, state);
    return { status: "ok", state, side: snap.side };
  });

export const auctionPlaceServer = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ ...base, slot }).parse(data))
  .handler(async ({ data }) => {
    if (useLocalMultiplayer()) {
      return localAuctionPlace(data.room, data.device, data.generation, data.slot as SlotId);
    }
    const snap = await cloudSnapshot(data.room, data.device, data.generation);
    const result = placeWonPlayer(snap.state, snap.side, data.slot as SlotId);
    if (!result.ok) return { status: "error", message: result.error, state: snap.state };
    const client = await admin();
    let state = result.state;
    if (state.phase === "complete") {
      const { data: room } = await client.from("mp_rooms").select("*").eq("id", data.room).maybeSingle();
      if (room) {
        await materializePicks(client, room.id, room.host_device, room.guest_device, state);
        await client
          .from("mp_rooms")
          .update({
            status: "drafting",
            team_ids: Array.from({ length: 11 }, (_, i) => `auction:slot:${i}`),
          })
          .eq("id", room.id);
      }
    }
    await upsertAuction(client, data.room, data.generation, state);
    return { status: "ok", state, side: snap.side };
  });

export const auctionTakeLotServer = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ ...base, slot }).parse(data))
  .handler(async ({ data }) => {
    if (useLocalMultiplayer()) {
      return localAuctionTakeLot(data.room, data.device, data.generation, data.slot as SlotId);
    }
    const snap = await cloudSnapshot(data.room, data.device, data.generation);
    const result = takeCurrentLotOnSlot(snap.state, snap.side, data.slot as SlotId);
    if (!result.ok) return { status: "error", message: result.error, state: snap.state };
    const client = await admin();
    let state = result.state;
    if (state.phase === "complete") {
      const { data: room } = await client.from("mp_rooms").select("*").eq("id", data.room).maybeSingle();
      if (room) {
        await materializePicks(client, room.id, room.host_device, room.guest_device, state);
        await client
          .from("mp_rooms")
          .update({
            status: "drafting",
            team_ids: Array.from({ length: 11 }, (_, i) => `auction:slot:${i}`),
          })
          .eq("id", room.id);
      }
    }
    await upsertAuction(client, data.room, data.generation, state);
    return { status: "ok", state, side: snap.side };
  });
