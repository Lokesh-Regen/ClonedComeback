import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  createAuctionState,
  placeWonPlayer,
  raiseBid,
  skipLot,
  stepAuction,
  takeCurrentLotOnSlot,
  type AuctionAction,
  type AuctionState,
} from "@/game/auction";
import { seedFrom } from "@/game/versus";
import type { SlotId } from "@/game/engine";
import {
  auctionLobbyFull,
  auctionSeatDevices,
  auctionSideForDevice,
  roomAuctionPlayerCount,
} from "@/lib/auctionRoom";
import {
  localAuctionAct,
  localRestartAuction,
  localStartAuction,
  useLocalMultiplayer,
} from "@/lib/multiplayer.local-store";

const base = {
  room: z.string().uuid(),
  device: z.string().uuid(),
  generation: z.number().int().min(0),
};
const slot = z.enum(["GK", "LB", "LCB", "RCB", "RB", "LCM", "CDM", "RCM", "LW", "ST", "RW"]);
const AUCTION_TEAMS = Array.from({ length: 11 }, (_, i) => `auction:slot:${i}`);

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

type Admin = Awaited<ReturnType<typeof admin>>;
type Target = { room: string; device: string; generation: number };

const toJson = (state: AuctionState) => JSON.parse(JSON.stringify(state));

async function loadRoom(client: Admin, id: string) {
  const { data } = await client.from("mp_rooms").select("*").eq("id", id).maybeSingle();
  return data;
}
type RoomRow = NonNullable<Awaited<ReturnType<typeof loadRoom>>>;

async function loadAuction(client: Admin, room: string, generation: number) {
  const { data } = await client
    .from("mp_auctions")
    .select("*")
    .eq("room_id", room)
    .eq("generation", generation)
    .maybeSingle();
  return data;
}

const freshAuction = (room: RoomRow, generation: number) =>
  createAuctionState(seedFrom(`${room.id}:${generation}`), undefined, roomAuctionPlayerCount(room));

/** Copy the finished squads to the picks table and move the room on to the matches. */
async function finishAuction(client: Admin, room: RoomRow, state: AuctionState) {
  await client.from("mp_picks").delete().eq("room_id", room.id);
  const rows = Object.entries(auctionSeatDevices(room)).flatMap(([side, device]) =>
    device
      ? Object.entries(state.squads[side as keyof AuctionState["squads"]]).flatMap(
          ([position, player], round) =>
            player
              ? [
                  {
                    room_id: room.id,
                    round,
                    device_id: device,
                    player_id: player.id,
                    slot: position,
                  },
                ]
              : [],
        )
      : [],
  );
  if (rows.length) await client.from("mp_picks").insert(rows);
  const change = { status: "drafting", team_ids: AUCTION_TEAMS };
  await client.from("mp_rooms").update(change).eq("id", room.id).eq("status", "auctioning");
  return { ...room, ...change };
}

/**
 * Read the auction, move it on, and save only if something changed. The save goes through only
 * when nobody else has saved since we read it; otherwise we read again and retry. Without that,
 * one player's routine refresh could overwrite another player's bid.
 */
async function cloudAuction(target: Target, act?: AuctionAction) {
  const client = await admin();
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const [room, row] = await Promise.all([
      loadRoom(client, target.room),
      loadAuction(client, target.room, target.generation),
    ]);
    const side = room && auctionSideForDevice(room, target.device);
    if (!room || !side) throw new Error("Not in this auction.");
    if (room.generation !== target.generation) throw new Error("Stale auction.");
    if (!row) {
      if (room.status !== "auctioning") throw new Error("Auction not started.");
      await client.from("mp_auctions").upsert(
        {
          room_id: room.id,
          generation: room.generation,
          state: toJson(freshAuction(room, room.generation)),
          updated_at: new Date().toISOString(),
        },
        { onConflict: "room_id,generation", ignoreDuplicates: true },
      );
      continue;
    }

    const step = stepAuction(row.state as unknown as AuctionState, side, act);
    if (step.changed) {
      const stamp = Math.max(Date.now(), new Date(row.updated_at).getTime() + 1);
      const { data: saved, error } = await client
        .from("mp_auctions")
        .update({ state: toJson(step.state), updated_at: new Date(stamp).toISOString() })
        .eq("room_id", room.id)
        .eq("generation", room.generation)
        .eq("updated_at", row.updated_at)
        .select("room_id");
      if (error) throw new Error("Unable to save the auction.");
      if (!saved?.length) continue;
    }

    let current: RoomRow = room;
    if (step.state.phase === "complete" && room.status === "auctioning") {
      // Whoever saved the last move does this. Others only step in if that never happened.
      const waited = Date.now() - (step.state.completedAt ?? 0);
      if (step.changed || waited > 5000) current = await finishAuction(client, room, step.state);
    }
    return { room: current, side, state: step.state, error: step.error };
  }
  throw new Error("The auction is busy.");
}

async function run(target: Target, act?: AuctionAction) {
  const done = useLocalMultiplayer()
    ? localAuctionAct(target.room, target.device, target.generation, act)
    : await cloudAuction(target, act);
  return {
    status: done.error ? ("error" as const) : ("ok" as const),
    message: done.error,
    room: done.room,
    side: done.side,
    state: done.state,
    /** Server clock, so every device counts down to the same moment. */
    now: Date.now(),
  };
}

export const startAuctionServer = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ room: base.room, device: base.device }).parse(data))
  .handler(async ({ data }) => {
    if (useLocalMultiplayer()) return localStartAuction(data.room, data.device);
    const client = await admin();
    const room = await loadRoom(client, data.room);
    if (!room || room.host_device !== data.device) {
      return { status: "error", message: "Only the host can start the auction." };
    }
    if (room.mode !== "auction") {
      return { status: "error", message: "This room is not Auction XI." };
    }
    if (room.status === "auctioning" || room.status === "drafting") {
      return { status: "ok", room };
    }
    if (room.status !== "lobby" || !auctionLobbyFull(room)) {
      return { status: "error", message: "Waiting for all players to join." };
    }
    await client.from("mp_auctions").delete().eq("room_id", room.id);
    await client.from("mp_auctions").upsert({
      room_id: room.id,
      generation: room.generation,
      state: toJson(freshAuction(room, room.generation)),
      updated_at: new Date().toISOString(),
    });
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

/** After a league or knockout, the host opens a new auction for the same players. */
export const restartAuctionServer = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object(base).parse(data))
  .handler(async ({ data }) => {
    if (useLocalMultiplayer()) {
      return localRestartAuction(data.room, data.device, data.generation);
    }
    const client = await admin();
    const room = await loadRoom(client, data.room);
    if (!room || room.host_device !== data.device) {
      return { status: "error", message: "Only the host can start a new auction." };
    }
    if (room.generation !== data.generation || room.status !== "drafting") {
      return { status: "error", message: "This game has already moved on." };
    }
    const generation = room.generation + 1;
    await client.from("mp_picks").delete().eq("room_id", room.id);
    await client.from("mp_auctions").upsert({
      room_id: room.id,
      generation,
      state: toJson(freshAuction(room, generation)),
      updated_at: new Date().toISOString(),
    });
    const { data: updated, error } = await client
      .from("mp_rooms")
      .update({
        generation,
        status: "auctioning",
        team_ids: [],
        started_at: new Date().toISOString(),
      })
      .eq("id", room.id)
      .eq("generation", room.generation)
      .select("*")
      .maybeSingle();
    if (error || !updated) return { status: "error", message: "Unable to start a new auction." };
    return { status: "ok", room: updated };
  });

export const auctionSnapshotServer = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object(base).parse(data))
  .handler(({ data }) => run(data));

export const auctionBidServer = createServerFn({ method: "POST" })
  .inputValidator((data) =>
    z
      .object({
        ...base,
        /** The player on screen when the button was pressed. */
        lot: z.string().min(1).max(80),
        /** The high bid on screen when the button was pressed. */
        seen: z.number().int().min(0).max(100),
        raise: z.union([z.literal(1), z.literal(5), z.literal(10)]),
      })
      .parse(data),
  )
  .handler(({ data }) =>
    run(data, (state, side) => raiseBid(state, side, data.lot, data.seen, data.raise)),
  );

export const auctionSkipServer = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ ...base, lot: z.string().min(1).max(80) }).parse(data))
  .handler(({ data }) =>
    run(data, (state, side) =>
      state.pile[0] === data.lot
        ? skipLot(state, side)
        : { ok: false, error: "That player has already gone." },
    ),
  );

export const auctionPlaceServer = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ ...base, slot }).parse(data))
  .handler(({ data }) =>
    run(data, (state, side) => placeWonPlayer(state, side, data.slot as SlotId)),
  );

export const auctionTakeLotServer = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ ...base, slot }).parse(data))
  .handler(({ data }) =>
    run(data, (state, side) => takeCurrentLotOnSlot(state, side, data.slot as SlotId)),
  );
