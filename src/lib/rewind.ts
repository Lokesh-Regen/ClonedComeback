import type { Action, RewindView } from "@/game/rewind/room";
import { useLiveRoom, type SendOf } from "@/lib/liveRoom";
import { generateRoomCode, getDeviceId } from "@/lib/multiplayer";
import { rewindCreateServer, rewindServer } from "@/lib/rewind.functions";

export async function createRewind(name: string): Promise<{ code?: string; error?: string }> {
  try {
    for (let i = 0; i < 8; i++) {
      const res = await rewindCreateServer({
        data: { device: getDeviceId(), name, code: generateRoomCode() },
      });
      if (res.view) return { code: res.view.code };
    }
  } catch {
    /* fall through */
  }
  return { error: "Unable to create a room. Please try again." };
}

export async function joinRewind(code: string, name: string): Promise<{ error?: string }> {
  try {
    const res = await rewindServer({ data: { device: getDeviceId(), name, code } });
    return { error: res.error };
  } catch {
    return { error: "Unable to join. Check the code and try again." };
  }
}

export const useRewindRoom = (code: string) => useLiveRoom<RewindView, Action>(code, rewindServer);
export type Send = SendOf<Action>;
export type { Film } from "@/lib/liveRoom";
