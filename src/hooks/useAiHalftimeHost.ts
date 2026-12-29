import { useEffect, useRef } from "react";
import type { AuctionSide } from "@/game/auction";
import { aiHalftimeMood } from "@/game/ai/choices";
import { saveHalftimeLocalChoice } from "@/game/auction/halftimeLocal";
import { seedFrom } from "@/game/versus";
import { aiDeviceForSide, isAiDevice, roomHasAiOpponent } from "@/lib/aiOpponent";
import { getDeviceId, halftimeChooseAs, halftimeSnapshot, type Room } from "@/lib/multiplayer";

/** The human client submits half-time choices for every AI seat in this fixture. */
export function useAiHalftimeHost({
  room,
  matchKey,
  homeSide,
  awaySide,
  windowOpen,
  score,
  onView,
}: {
  room: Room;
  matchKey: string;
  homeSide: AuctionSide;
  awaySide: AuctionSide;
  windowOpen: boolean;
  /** Goals at the break, home first. */
  score: readonly [home: number, away: number];
  onView: () => void;
}) {
  const human = !isAiDevice(getDeviceId());
  const [home, away] = score;
  const inFlight = useRef(new Set<string>());

  useEffect(() => {
    if (!human || !roomHasAiOpponent(room) || !windowOpen) {
      inFlight.current.clear();
      return;
    }
    const sides: AuctionSide[] = [homeSide, awaySide];
    const run = async () => {
      for (const side of sides) {
        const dev = aiDeviceForSide(room, side);
        if (!dev) continue;
        const key = `${room.generation}:${matchKey}:${side}`;
        if (inFlight.current.has(key)) continue;
        inFlight.current.add(key);
        const seed = seedFrom(`${room.id}:${room.generation}:${matchKey}:${side}:ht`);
        const mood = aiHalftimeMood(seed, side === homeSide ? home - away : away - home);
        try {
          await halftimeChooseAs(
            dev,
            room.id,
            room.generation,
            matchKey,
            homeSide,
            awaySide,
            mood,
          );
        } catch {
          saveHalftimeLocalChoice(room.id, room.generation, matchKey, side, mood);
          inFlight.current.delete(key);
        }
        onView();
      }
    };
    void run();
    const id = setInterval(() => void run(), 600);
    return () => clearInterval(id);
  }, [human, room, matchKey, homeSide, awaySide, windowOpen, home, away, onView]);
}

export function refreshHalftimeView(
  roomId: string,
  generation: number,
  matchKey: string,
  homeSide: AuctionSide,
  awaySide: AuctionSide,
) {
  return halftimeSnapshot(roomId, generation, matchKey, homeSide, awaySide);
}