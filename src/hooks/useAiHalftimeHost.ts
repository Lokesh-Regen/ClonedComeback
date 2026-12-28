import { useEffect, useRef } from "react";
import type { AuctionSide } from "@/game/auction";
import { aiHalftimeMood } from "@/game/ai/choices";
import { seedFrom } from "@/game/versus";
import { aiDeviceForSide, roomHasAiOpponent } from "@/lib/aiOpponent";
import { halftimeChooseAs, type Room } from "@/lib/multiplayer";

/** Host fills halftime picks for any AI side in this fixture. */
export function useAiHalftimeHost({
  isHost,
  room,
  matchKey,
  homeSide,
  awaySide,
  windowOpen,
  locked,
}: {
  isHost: boolean;
  room: Room;
  matchKey: string;
  homeSide: AuctionSide;
  awaySide: AuctionSide;
  windowOpen: boolean;
  locked: boolean;
}) {
  const sent = useRef(new Set<string>());

  useEffect(() => {
    if (!windowOpen || locked) sent.current.clear();
  }, [windowOpen, locked, matchKey, room.generation]);

  useEffect(() => {
    if (!isHost || !roomHasAiOpponent(room) || !windowOpen || locked) return;
    const sides: AuctionSide[] = [homeSide, awaySide];
    const run = () => {
      for (const side of sides) {
        const dev = aiDeviceForSide(room, side);
        if (!dev) continue;
        const key = `${matchKey}:${side}`;
        if (sent.current.has(key)) continue;
        sent.current.add(key);
        const seed = seedFrom(`${room.id}:${room.generation}:${matchKey}:${side}:ht`);
        void halftimeChooseAs(
          dev,
          room.id,
          room.generation,
          matchKey,
          homeSide,
          awaySide,
          aiHalftimeMood(seed),
        ).catch(() => sent.current.delete(key));
      }
    };
    run();
    const id = setInterval(run, 900);
    return () => clearInterval(id);
  }, [isHost, room, matchKey, homeSide, awaySide, windowOpen, locked]);
}