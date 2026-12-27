import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import type { SlotId, Squad } from "@/game/engine";
import { isGoal, type Dir, type ShootSide } from "@/game/shootout";
import { PLAYER_BY_ID } from "@/game/versus";
import { UCL_PLAYER_BY_ID } from "@/game/ucl/adapter";
import { PRESENCE_MS } from "@/lib/shootout.functions";
import {
  localLivePenaltyChoose,
  localLivePenaltyEnsure,
  localLivePenaltyView,
  useLocalMultiplayer,
} from "@/lib/multiplayer.local-store";

const base = {
  room: z.string().uuid(),
  device: z.string().uuid(),
  generation: z.number().int().min(0),
  eventIndex: z.number().int().min(0),
};

async function admin() {
  const { supabaseAdmin } = await import("@/integrations/supabase/client.server");
  return supabaseAdmin;
}

async function squads(client: Awaited<ReturnType<typeof admin>>, room: string) {
  const { data: r } = await client.from("mp_rooms").select("host_device,guest_device,mode").eq("id", room).maybeSingle();
  if (!r) throw new Error("Room not found.");
  const { data: picks } = await client.from("mp_picks").select("device_id,player_id,slot").eq("room_id", room);
  const squad = (dev: string | null) => {
    const s: Squad = {};
    for (const p of picks ?? []) {
      if (p.device_id !== dev) continue;
      const player = PLAYER_BY_ID[p.player_id] ?? UCL_PLAYER_BY_ID[p.player_id];
      if (player) s[p.slot as SlotId] = player;
    }
    return s;
  };
  return { r, squads: { host: squad(r.host_device), guest: squad(r.guest_device) } };
}

export const livePenaltyEnsureServer = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        ...base,
        minute: z.number().int().min(0),
        attackSide: z.enum(["host", "guest"]),
        suggestedTaker: z.string().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    if (useLocalMultiplayer()) {
      return localLivePenaltyEnsure(data);
    }
    const client = await admin();
    await client.from("mp_live_penalties").upsert(
      {
        room_id: data.room,
        generation: data.generation,
        event_index: data.eventIndex,
        minute: data.minute,
        event_kind: "pen-miss",
        attack_side: data.attackSide,
        taker_id: data.suggestedTaker ?? null,
      },
      { onConflict: "room_id,generation,event_index", ignoreDuplicates: true },
    );
    return livePenaltyView(client, data.room, data.device, data.generation, data.eventIndex);
  });

export const livePenaltyStateServer = createServerFn({ method: "POST" })
  .inputValidator((d) => z.object(base).parse(d))
  .handler(async ({ data }) => {
    if (useLocalMultiplayer()) {
      return localLivePenaltyView(data.room, data.device, data.generation, data.eventIndex);
    }
    const client = await admin();
    return livePenaltyView(client, data.room, data.device, data.generation, data.eventIndex);
  });

async function livePenaltyView(
  client: Awaited<ReturnType<typeof admin>>,
  room: string,
  device: string,
  generation: number,
  eventIndex: number,
) {
  const { data: r } = await client.from("mp_rooms").select("*").eq("id", room).maybeSingle();
  if (!r || (r.host_device !== device && r.guest_device !== device)) throw new Error("Not in this room.");
  const side: ShootSide = r.host_device === device ? "host" : "guest";
  await client
    .from("mp_rooms")
    .update(side === "host" ? { host_seen_at: new Date().toISOString() } : { guest_seen_at: new Date().toISOString() })
    .eq("id", room);
  const seen = side === "host" ? r.guest_seen_at : r.host_seen_at;
  const oppOnline = Boolean(seen && Date.now() - new Date(seen).getTime() < PRESENCE_MS);
  const { data: row } = await client
    .from("mp_live_penalties")
    .select("*")
    .eq("room_id", room)
    .eq("generation", generation)
    .eq("event_index", eventIndex)
    .maybeSingle();
  if (!row) return { status: "none" as const };
  const { data: choices } = await client
    .from("mp_live_penalty_choices")
    .select("side,direction,taker_id")
    .eq("room_id", room)
    .eq("generation", generation)
    .eq("event_index", eventIndex);
  const pending: Partial<Record<ShootSide, Dir>> = {};
  let takerId: string | null = row.taker_id;
  for (const c of choices ?? []) {
    pending[c.side as ShootSide] = c.direction as Dir;
    if (c.taker_id) takerId = c.taker_id;
  }
  const attack = row.attack_side as ShootSide;
  const defend: ShootSide = attack === "host" ? "guest" : "host";
  const resolved = row.outcome as "goal" | "save" | null;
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
    oppOnline,
  };
}

export const livePenaltyChooseServer = createServerFn({ method: "POST" })
  .inputValidator((d) =>
    z
      .object({
        ...base,
        dir: z.enum(["L", "C", "R"]),
        takerId: z.string().optional(),
      })
      .parse(d),
  )
  .handler(async ({ data }) => {
    if (useLocalMultiplayer()) {
      return localLivePenaltyChoose(data);
    }
    const client = await admin();
    const { data: r } = await client.from("mp_rooms").select("*").eq("id", data.room).maybeSingle();
    if (!r || (r.host_device !== data.device && r.guest_device !== data.device))
      throw new Error("Not in this room.");
    const side: ShootSide = r.host_device === data.device ? "host" : "guest";
    const { data: row } = await client
      .from("mp_live_penalties")
      .select("*")
      .eq("room_id", data.room)
      .eq("generation", data.generation)
      .eq("event_index", data.eventIndex)
      .maybeSingle();
    if (!row || row.resolved_at) throw new Error("Penalty closed.");
    const attack = row.attack_side as ShootSide;
    const defend: ShootSide = attack === "host" ? "guest" : "host";
    if (side === attack && data.takerId) {
      await client
        .from("mp_live_penalties")
        .update({ taker_id: data.takerId })
        .eq("room_id", data.room)
        .eq("generation", data.generation)
        .eq("event_index", data.eventIndex)
        .is("taker_id", null);
    }
    const { error } = await client.from("mp_live_penalty_choices").insert({
      room_id: data.room,
      generation: data.generation,
      event_index: data.eventIndex,
      side,
      direction: data.dir,
      taker_id: side === attack ? data.takerId : null,
    });
    if (error) {
      return { ...(await livePenaltyView(client, data.room, data.device, data.generation, data.eventIndex)), rejected: "Already locked in." };
    }
    const view = await livePenaltyView(client, data.room, data.device, data.generation, data.eventIndex);
    if (view.status !== "ok" || !view.myChoice) return view;
    const { data: all } = await client
      .from("mp_live_penalty_choices")
      .select("side,direction")
      .eq("room_id", data.room)
      .eq("generation", data.generation)
      .eq("event_index", data.eventIndex);
    const shot = all?.find((c) => c.side === attack)?.direction as Dir | undefined;
    const save = all?.find((c) => c.side === defend)?.direction as Dir | undefined;
    if (shot && save) {
      const outcome = isGoal(shot, save) ? "goal" : "save";
      await client
        .from("mp_live_penalties")
        .update({ outcome, resolved_at: new Date().toISOString() })
        .eq("room_id", data.room)
        .eq("generation", data.generation)
        .eq("event_index", data.eventIndex)
        .is("resolved_at", null);
    }
    return livePenaltyView(client, data.room, data.device, data.generation, data.eventIndex);
  });