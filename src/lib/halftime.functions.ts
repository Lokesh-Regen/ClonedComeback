import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { AuctionSide } from "@/game/auction";
import { lockedHalftime } from "@/game/auction/halftime";
import { AUCTION_HT_PICK_MS, type AuctionHalftimeMood } from "@/game/auction/simConstants";
import { auctionPlayerSideForFixture, auctionSideForDevice } from "@/lib/auctionRoom";
import {
  localHalftimeChoose,
  localHalftimeSnapshot,
  useLocalMultiplayer,
} from "@/lib/multiplayer.local-store";

const mood = z.enum(["attack", "balanced", "defend"]);
const auctionSide = z.enum(["host", "guest", "seat2", "seat3"]);
const base = {
  room: z.string().uuid(),
  device: z.string().uuid(),
  generation: z.number().int().min(0),
  matchKey: z.string().min(1).max(48).default("h2h"),
  homeSide: auctionSide.default("host"),
  awaySide: auctionSide.default("guest"),
};

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

type Admin = Awaited<ReturnType<typeof admin>>;

const sideChoices = (rows: { side: string; choice: string }[]) => {
  const out: Partial<Record<AuctionSide, AuctionHalftimeMood>> = {};
  for (const c of rows) {
    if (c.side === "host" || c.side === "guest" || c.side === "seat2" || c.side === "seat3") {
      out[c.side] = c.choice as AuctionHalftimeMood;
    }
  }
  return out;
};

export type HalftimeView = {
  status: "ok";
  openedAt: number | null;
  mine: AuctionHalftimeMood | null;
  opp: AuctionHalftimeMood | null;
  locked: boolean;
  home: AuctionHalftimeMood;
  away: AuctionHalftimeMood;
  pickMs: number;
};

async function buildView(
  client: Admin,
  roomId: string,
  generation: number,
  matchKey: string,
  homeSide: AuctionSide,
  awaySide: AuctionSide,
  playerSide: AuctionSide | null,
): Promise<HalftimeView> {
  const { data: row } = await client
    .from("mp_halftime")
    .select("opened_at")
    .eq("room_id", roomId)
    .eq("generation", generation)
    .eq("match_key", matchKey)
    .maybeSingle();
  const { data: choiceRows } = await client
    .from("mp_halftime_choices")
    .select("side,choice")
    .eq("room_id", roomId)
    .eq("generation", generation)
    .eq("match_key", matchKey);
  const choices = sideChoices(choiceRows ?? []);
  const openedAt = row?.opened_at ? new Date(row.opened_at).getTime() : null;
  const now = Date.now();
  const { locked, home, away } = lockedHalftime(
    openedAt,
    now,
    choices[homeSide],
    choices[awaySide],
    AUCTION_HT_PICK_MS,
  );
  const mine = playerSide ? (choices[playerSide] ?? null) : null;
  const oppSide = playerSide === homeSide ? awaySide : playerSide === awaySide ? homeSide : null;
  const opp = locked && oppSide ? (choices[oppSide] ?? null) : null;
  return {
    status: "ok",
    openedAt,
    mine,
    opp,
    locked,
    home,
    away,
    pickMs: AUCTION_HT_PICK_MS,
  };
}

async function ensureRow(client: Admin, roomId: string, generation: number, matchKey: string, open: boolean) {
  const { data: row } = await client
    .from("mp_halftime")
    .select("opened_at")
    .eq("room_id", roomId)
    .eq("generation", generation)
    .eq("match_key", matchKey)
    .maybeSingle();
  if (!row) {
    await client.from("mp_halftime").insert({
      room_id: roomId,
      generation,
      match_key: matchKey,
      opened_at: new Date().toISOString(),
    });
    return;
  }
  if (open && !row.opened_at) {
    await client
      .from("mp_halftime")
      .update({ opened_at: new Date().toISOString() })
      .eq("room_id", roomId)
      .eq("generation", generation)
      .eq("match_key", matchKey);
  }
}

export const halftimeOpenServer = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object(base).parse(d))
  .handler(async ({ data }) => {
    if (useLocalMultiplayer()) {
      return localHalftimeSnapshot({
        ...data,
        open: true,
      });
    }
    const client = await admin();
    const { data: r } = await client.from("mp_rooms").select("*").eq("id", data.room).maybeSingle();
    if (!r) throw new Error("No room.");
    if (!auctionSideForDevice(r, data.device) && r.host_device !== data.device && r.guest_device !== data.device) {
      throw new Error("Not in this room.");
    }
    await ensureRow(client, data.room, data.generation, data.matchKey, true);
    const playerSide = auctionPlayerSideForFixture(r, data.device, data.homeSide, data.awaySide);
    return buildView(
      client,
      data.room,
      data.generation,
      data.matchKey,
      data.homeSide,
      data.awaySide,
      playerSide,
    );
  });

export const halftimeSnapshotServer = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object(base).parse(d))
  .handler(async ({ data }) => {
    if (useLocalMultiplayer()) {
      return localHalftimeSnapshot({ ...data, open: false });
    }
    const client = await admin();
    const { data: r } = await client.from("mp_rooms").select("*").eq("id", data.room).maybeSingle();
    if (!r) throw new Error("No room.");
    const playerSide = auctionPlayerSideForFixture(r, data.device, data.homeSide, data.awaySide);
    return buildView(
      client,
      data.room,
      data.generation,
      data.matchKey,
      data.homeSide,
      data.awaySide,
      playerSide,
    );
  });

export const halftimeChooseServer = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object({ ...base, choice: mood }).parse(d))
  .handler(async ({ data }) => {
    if (useLocalMultiplayer()) {
      return localHalftimeChoose(
        data.room,
        data.device,
        data.generation,
        data.matchKey,
        data.choice,
        data.homeSide,
        data.awaySide,
      );
    }
    const client = await admin();
    const { data: r } = await client.from("mp_rooms").select("*").eq("id", data.room).maybeSingle();
    if (!r) throw new Error("No room.");
    if (r.generation !== data.generation) throw new Error("Stale match.");
    const playerSide = auctionPlayerSideForFixture(
      r,
      data.device,
      data.homeSide,
      data.awaySide,
    );
    if (!playerSide) throw new Error("Not in this room.");
    if (playerSide !== data.homeSide && playerSide !== data.awaySide) {
      throw new Error("You are not in this fixture.");
    }
    await ensureRow(client, data.room, data.generation, data.matchKey, false);
    const { error } = await client.from("mp_halftime_choices").upsert(
      {
        room_id: data.room,
        generation: data.generation,
        match_key: data.matchKey,
        side: playerSide,
        choice: data.choice,
      },
      { onConflict: "room_id,generation,match_key,side" },
    );
    if (error) throw new Error("Unable to save choice.");
    return buildView(
      client,
      data.room,
      data.generation,
      data.matchKey,
      data.homeSide,
      data.awaySide,
      playerSide,
    );
  });