import type { BestAction, BestView } from "@/game/bestxi/room";
import { useLiveRoom, type SendOf } from "@/lib/liveRoom";
import { generateRoomCode, getDeviceId } from "@/lib/multiplayer";
import { bestCreateServer, bestServer } from "@/lib/bestxi.functions";

export async function createBest(name: string): Promise<{ code?: string; error?: string }> {
  try {
    for (let i = 0; i < 8; i++) {
      const res = await bestCreateServer({
        data: { device: getDeviceId(), name, code: generateRoomCode() },
      });
      if (res.view) return { code: res.view.code };
    }
  } catch {
    /* fall through */
  }
  return { error: "Unable to create a room. Please try again." };
}

export async function joinBest(code: string, name: string): Promise<{ error?: string }> {
  try {
    const res = await bestServer({ data: { device: getDeviceId(), name, code } });
    return { error: res.error };
  } catch {
    return { error: "Unable to join. Check the code and try again." };
  }
}

export const useBestRoom = (code: string) => useLiveRoom<BestView, BestAction>(code, bestServer);
export type BestSend = SendOf<BestAction>;
