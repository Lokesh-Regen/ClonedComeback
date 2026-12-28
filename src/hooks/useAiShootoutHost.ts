import { useEffect } from "react";
import type { Squad } from "@/game/engine";
import { aiPenaltyDir } from "@/game/ai/choices";
import { defaultPenaltyOrder } from "@/game/shootout";
import { seedFrom } from "@/game/versus";
import { isAiDevice } from "@/lib/aiOpponent";
import type { Room } from "@/lib/multiplayer";
import { shootoutChooseServer, shootoutStateServer, shootoutTakersServer } from "@/lib/shootout.functions";

export function useAiShootoutHost({
  room,
  hostDevice,
  guestSquad,
}: {
  room: Room;
  hostDevice: string;
  guestSquad: Squad;
}) {
  const aiDev = room.guest_device;
  const enabled =
    room.host_device === hostDevice && isAiDevice(aiDev) && Boolean(aiDev);

  useEffect(() => {
    if (!enabled || !aiDev) return;
    let busy = false;
    const tick = async () => {
      if (busy) return;
      busy = true;
      try {
        const res = await shootoutStateServer({
          data: { room: room.id, device: aiDev, generation: room.generation },
        });
        if (res.status !== "ok" || res.view.winner) return;
        const v = res.view;
        if (!v.myTakers) {
          await shootoutTakersServer({
            data: {
              room: room.id,
              device: aiDev,
              generation: room.generation,
              takers: defaultPenaltyOrder(guestSquad),
            },
          });
          return;
        }
        if (v.myChoice) return;
        const seed = seedFrom(`${room.id}:${room.generation}:so:${v.nextIndex}`);
        const dir = aiPenaltyDir(seed);
        await shootoutChooseServer({
          data: { room: room.id, device: aiDev, generation: room.generation, kick: v.nextIndex, dir },
        });
      } finally {
        busy = false;
      }
    };
    void tick();
    const id = setInterval(() => void tick(), 800);
    return () => clearInterval(id);
  }, [enabled, aiDev, room.id, room.generation, guestSquad, hostDevice]);
}