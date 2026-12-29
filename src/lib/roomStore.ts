import { useLocalMultiplayer } from "@/lib/multiplayer.local-store";

/** Where Rewind 90 and Best XI keep their rooms: one table (or one local file) for each mode. */
export type RoomTable = "mp_rewinds" | "mp_bestxi";
const FILE: Record<RoomTable, string> = { mp_rewinds: "rewind", mp_bestxi: "bestxi" };

type Room = { code: string };
type Saved<T> = { state: T; updated_at: string };
export interface RoomStore<T> {
  read(code: string): Promise<Saved<T> | null>;
  /** False when the code is taken. */
  create(room: T): Promise<boolean>;
  /** False when somebody else saved first. */
  save(room: T, was: string): Promise<boolean>;
}

/* The state is plain JSON, but the generated column type cannot know that. */
const toJson = (state: unknown) => JSON.parse(JSON.stringify(state));

async function cloudStore<T extends Room>(table: RoomTable): Promise<RoomStore<T>> {
  const { supabaseAdmin: db } = await import("@/integrations/supabase/client.server");
  return {
    async read(c) {
      const { data, error } = await db
        .from(table)
        .select("state, updated_at")
        .eq("code", c)
        .maybeSingle();
      if (error) throw new Error("Unable to load the room.");
      return data as unknown as Saved<T> | null;
    },
    async create(room) {
      // Rooms nobody has touched for two days make way.
      const old = new Date(Date.now() - 2 * 86_400_000).toISOString();
      await db.from(table).delete().lt("updated_at", old);
      const { error } = await db.from(table).insert({ code: room.code, state: toJson(room) });
      if (error && error.code !== "23505") throw new Error("Unable to create the room.");
      return !error;
    },
    async save(room, was) {
      const stamp = Math.max(Date.now(), new Date(was).getTime() + 1);
      const { data, error } = await db
        .from(table)
        .update({ state: toJson(room), updated_at: new Date(stamp).toISOString() })
        .eq("code", room.code)
        .eq("updated_at", was)
        .select("code");
      if (error) throw new Error("Unable to save the room.");
      return !!data?.length;
    },
  };
}

export async function roomStore<T extends Room>(table: RoomTable): Promise<RoomStore<T>> {
  if (!useLocalMultiplayer()) return cloudStore<T>(table);
  const { localRoomStore } = await import("@/lib/room.local-store");
  return localRoomStore<T>(FILE[table]);
}
