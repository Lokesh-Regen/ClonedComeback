import { useEffect } from "react";
import type { Squad } from "@/game/engine";
import { aiPenaltyDir } from "@/game/ai/choices";
import { seedFrom } from "@/game/versus";
import { isAiDevice } from "@/lib/aiOpponent";
import type { Room } from "@/lib/multiplayer";
import {
  livePenaltyChooseServer,
  livePenaltyStateServer,
} from "@/lib/livePenalty.functions";

export function useAiLivePenaltyHost({
  room,
  hostDevice,
  eventIndex,
  attackSide,
  guestSquad,
  active,
}: {
  room: Room;
  hostDevice: string;
  eventIndex: number;
  attackSide: "host" | "guest";
  guestSquad: Squad;
  active: boolean;
}) {
  const aiDev = room.guest_device;
  const enabled =
    active &&
    room.host_device === hostDevice &&
    isAiDevice(aiDev) &&
    Boolean(aiDev);

  useEffect(() => {
    if (!enabled || !aiDev) return;
    let busy = false;
    const aiSide = "guest";
    const tick = async () => {
      if (busy) return;
      busy = true;
      try {
        const view = await livePenaltyStateServer({
          data: {
            room: room.id,
            device: aiDev,
            generation: room.generation,
            eventIndex,
          },
        });
        if (view.status !== "ok" || view.resolved || view.myChoice) return;
        const seed = seedFrom(`${room.id}:${room.generation}:lp:${eventIndex}:${aiSide}`);
        const dir = aiPenaltyDir(seed);
        const takerId =
          attackSide === aiSide
            ? guestSquad.ST?.id ?? Object.values(guestSquad).find(Boolean)?.id
            : undefined;
        await livePenaltyChooseServer({
          data: {
            room: room.id,
            device: aiDev,
            generation: room.generation,
            eventIndex,
            dir,
            takerId,
          },
        });
      } finally {
        busy = false;
      }
    };
    void tick();
    const id = setInterval(() => void tick(), 500);
    return () => clearInterval(id);
  }, [enabled, aiDev, room, eventIndex, attackSide, guestSquad, hostDevice]);
}