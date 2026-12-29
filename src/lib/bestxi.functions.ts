import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import {
  act,
  advance,
  joinRoom,
  newRoom,
  seatOf,
  viewFor,
  type BestAction,
  type BestRoom,
  type BestView,
} from "@/game/bestxi/room";
import { CODE_RE, touch } from "@/game/rewind/room";
import { roomStore } from "@/lib/roomStore";

/** Best XI rooms. The server deals the cards, so nobody can choose his own three. */

const device = z.string().uuid();
const code = z.string().regex(CODE_RE);
const name = z
  .string()
  .trim()
  .min(2)
  .max(16)
  .regex(/^[A-Za-z0-9 _-]+$/);
const tactics = {
  shape: z.enum([
    "4-3-3",
    "4-2-3-1",
    "4-4-2",
    "4-1-4-1",
    "4-3-1-2",
    "3-5-2",
    "3-4-3",
    "3-4-2-1",
    "5-3-2",
    "5-4-1",
  ]),
  attack: z.enum(["short", "counter", "direct", "wing"]),
  defence: z.enum(["press", "mid", "low"]),
  mood: z.union([z.literal(0), z.literal(1), z.literal(2)]),
};
const action = z.discriminatedUnion("type", [
  z.object({ type: z.literal("kind"), kind: z.enum(["league", "club", "nation"]).nullable() }),
  z.object({ type: z.literal("deal") }),
  z.object({ type: z.literal("take"), id: z.string().max(60) }),
  z.object({
    type: z.literal("setup"),
    ready: z.boolean(),
    setup: z.object({ ...tactics, xi: z.array(z.number().int().min(0).max(10)).length(11) }),
  }),
  z.object({ type: z.literal("tactics"), tactics: z.object(tactics) }),
  z.object({ type: z.literal("again") }),
]);

const store = () => roomStore<BestRoom>("mp_bestxi");

export type BestReply = { error?: string; view?: BestView; now: number };

export const bestCreateServer = createServerFn({ method: "POST" })
  .inputValidator((data) => z.object({ device, name, code }).parse(data))
  .handler(async ({ data }): Promise<BestReply & { taken?: boolean }> => {
    const now = Date.now();
    const room = newRoom(data.code, { device: data.device, name: data.name }, now);
    if (!(await (await store()).create(room))) return { taken: true, now };
    return { view: viewFor(room, 0, 0, now), now };
  });

/** Join, refresh and every move go through here: read, change, save if nobody was faster. */
export const bestServer = createServerFn({ method: "POST" })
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
  .handler(async ({ data }): Promise<BestReply> => {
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
        if (data.round !== undefined && data.round !== room.round)
          error = "This match has already moved on.";
        else ({ room, error } = act(room, seat, data.action as BestAction, ctx));
      }
      if (room !== saved.state && !(await db.save(room, saved.updated_at))) continue;
      return { error, view: viewFor(room, seat, data.since, now), now };
    }
    return { error: "The room is busy. Try again.", now: Date.now() };
  });
