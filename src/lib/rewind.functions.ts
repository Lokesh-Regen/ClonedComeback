import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  CODE_RE, act, advance, joinRoom, newRoom, seatOf, touch, viewFor,
  type Action, type RewindRoom, type RewindView,
} from "@/game/rewind/room";
import { useLocalMultiplayer } from "@/lib/multiplayer.local-store";

/**
 * Rewind 90 rooms. They live in their own table (or their own local file), so nothing here can
 * touch the other modes. The other player's device id and tactics never leave the server.
 */

const device = z.string().uuid();
const code = z.string().regex(CODE_RE);
const name = z.string().trim().min(2).max(16).regex(/^[A-Za-z0-9 _-]+$/);
const side = z.union([z.literal(0), z.literal(1)]);
const id = z.number().int().min(0).max(40);
const tactics = {
  shape: z.enum(["4-3-3", "4-2-3-1", "4-4-2", "4-1-4-1", "4-3-1-2", "3-5-2", "3-4-3", "3-4-2-1", "5-3-2", "5-4-1"]),
  attack: z.enum(["short", "counter", "direct", "wing"]),
  defence: z.enum(["press", "mid", "low"]),
  mood: z.union([z.literal(0), z.literal(1), z.literal(2)]),
};
const action = z.discriminatedUnion("type", [
  z.object({ type: z.literal("choose"), matchId: z.string().max(40).nullable() }),
  z.object({ type: z.literal("deal") }),
  z.object({ type: z.literal("pick"), side }),
  z.object({ type: z.literal("other") }),
  z.object({ type: z.literal("setup"), ready: z.boolean(), setup: z.object({ ...tactics, xi: z.array(id).length(11) }) }),
  z.object({ type: z.literal("sub"), out: id, in: id }),
  z.object({ type: z.literal("tactics"), tactics: z.object(tactics) }),
  z.object({ type: z.literal("again") }),
]);

type Saved = { state: RewindRoom; updated_at: string };
interface Store {
  read(code: string): Promise<Saved | null>;
  /** False when the code is taken. */
  create(room: RewindRoom): Promise<boolean>;
  /** False when somebody else saved first. */
  save(room: RewindRoom, was: string): Promise<boolean>;
}

/* The state is plain JSON, but the generated column type cannot know that. */
const toJson = (state: RewindRoom) => JSON.parse(JSON.stringify(state));

async function cloudStore(): Promise<Store> {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  return {
    async read(c) {
      const { data, error } = await db.from("mp_rewinds").select("state, updated_at").eq("code", c).maybeSingle();
      if (error) throw new Error("Unable to load the room.");
      return data as unknown as Saved | null;
    },
    async create(room) {
      // Rooms nobody has touched for two days make way.
      const old = new Date(Date.now() - 2 * 86_400_000).toISOString();
      await db.from("mp_rewinds").delete().lt("updated_at", old);
      const { error } = await db.from("mp_rewinds").insert({ code: room.code, state: toJson(room) });
      if (error && error.code !== "23505") throw new Error("Unable to create the room.");
      return !error;
    },
    async save(room, was) {
      const stamp = Math.max(Date.now(), new Date(was).getTime() + 1);
      const { data, error } = await db
        .from("mp_rewinds")
        .update({ state: toJson(room), updated_at: new Date(stamp).toISOString() })
        .eq("code", room.code)
        .eq("updated_at", was)
        .select("code");
      if (error) throw new Error("Unable to save the room.");
      return !!data?.length;
    },
  };
}

async function localStore(): Promise<Store> {
  const { localRewindStore } = await import("@/lib/rewind.local-store");
  return localRewindStore;
}

const store = () => (useLocalMultiplayer() ? localStore() : cloudStore());

export type RewindReply = { error?: string; view?: RewindView; now: number };

export const rewindCreateServer = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ device, name, code }).parse(data))
  .handler(async ({ data }): Promise<RewindReply & { taken?: boolean }> => {
    const now = Date.now();
    const room = newRoom(data.code, { device: data.device, name: data.name }, now);
    if (!(await (await store()).create(room))) return { taken: true, now };
    return { view: viewFor(room, 0, 0, now), now };
  });

/** Join, refresh and every move go through here: read, change, save if nobody was faster. */
export const rewindServer = createServerFn({ method: "POST" })
  .inputValidator((data) =>
    z
      .object({
        code,
        device,
        /** Given when joining. */
        name: name.optional(),
        /** The match this move belongs to, so a late tap cannot hit the next one. */
        round: z.number().int().min(0).optional(),
        since: z.number().int().min(0).default(0),
        action: action.optional(),
      })
      .parse(data),
  )
  .handler(async ({ data }): Promise<RewindReply> => {
    const db = await store();
    for (let attempt = 0; attempt < 8; attempt++) {
      const saved = await db.read(data.code);
      const now = Date.now();
      if (!saved) return { error: "Room not found. Check the code.", now };
      const ctx = { now, random: Math.random };
      let room = saved.state;
      let error: string | undefined;

      if (data.name) {
        const joined = joinRoom(room, { device: data.device, name: data.name }, now);
        if (joined.error) return { error: joined.error, now };
        room = joined.room;
      }
      const seat = seatOf(room, data.device);
      if (seat === null) return { error: "You are not in this room.", now };

      room = touch(advance(room, ctx), seat, now);
      if (data.action) {
        if (data.round !== undefined && data.round !== room.round) error = "This match has already moved on.";
        else ({ room, error } = act(room, seat, data.action as Action, ctx));
      }
      if (room !== saved.state && !(await db.save(room, saved.updated_at))) continue;
      return { error, view: viewFor(room, seat, data.since, now), now };
    }
    return { error: "The room is busy. Try again.", now: Date.now() };
  });
