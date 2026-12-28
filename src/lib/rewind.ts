import { useCallback, useEffect, useRef, useState } from "react";
import type { Action, LiveTick, RewindView, SeenSheet } from "@/game/rewind/room";
import { generateRoomCode, getDeviceId } from "@/lib/multiplayer";
import { rewindCreateServer, rewindServer, type RewindReply } from "@/lib/rewind.functions";

const OFFLINE = "Connection problem. Trying again…";

export async function createRewind(name: string): Promise<{ code?: string; error?: string }> {
  try {
    for (let i = 0; i < 8; i++) {
      const res = await rewindCreateServer({ data: { device: getDeviceId(), name, code: generateRoomCode() } });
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

export interface Film {
  round: number;
  ticks: LiveTick[];
  sheets: Map<number, [SeenSheet, SeenSheet]>;
}

const emptyFilm = (round: number): Film => ({ round, ticks: [], sheets: new Map() });

/** Keeps one room in step with the server and collects the match minute by minute. */
export function useRewindRoom(code: string) {
  const [view, setView] = useState<RewindView | null>(null);
  const [gone, setGone] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const film = useRef<Film>(emptyFilm(-1));
  /** Server clock minus this device's clock, from the quickest answer so far. */
  const clock = useRef({ offset: 0, trip: Infinity });
  const sent = useRef(0);
  const shown = useRef(0);

  const absorb = useCallback((reply: RewindReply, ticket: number, from: number) => {
    const trip = Date.now() - from;
    if (trip <= clock.current.trip * 1.2 || clock.current.trip === Infinity) {
      clock.current = { offset: reply.now - (from + trip / 2), trip: Math.min(trip, clock.current.trip) };
    }
    const v = reply.view;
    // A slow old answer must not overwrite a newer one.
    if (!v || ticket < shown.current) return;
    shown.current = ticket;
    if (v.round !== film.current.round) film.current = emptyFilm(v.round);
    const f = film.current;
    for (const tick of v.ticks) {
      if (tick.i !== f.ticks.length + 1) continue;
      const sheets = tick.sheets ?? f.sheets.get(tick.i - 1);
      if (!sheets) break;
      f.sheets.set(tick.i, sheets);
      f.ticks.push(tick);
    }
    setView(v);
  }, []);

  const send = useCallback(
    async (action?: Action): Promise<string | undefined> => {
      const ticket = ++sent.current;
      const from = Date.now();
      const { round, ticks } = film.current;
      try {
        const reply = await rewindServer({
          data: { code, device: getDeviceId(), since: ticks.length, ...(action ? { action, round: Math.max(0, round) } : {}) },
        });
        setOffline(false);
        if (!reply.view && reply.error && !action) setGone(reply.error);
        absorb(reply, ticket, from);
        return reply.error;
      } catch {
        setOffline(true);
        return OFFLINE;
      }
    },
    [code, absorb],
  );

  const phase = view?.phase;
  useEffect(() => {
    if (gone) return;
    let stop = false;
    let timer: ReturnType<typeof setTimeout>;
    const every = phase === "live" ? 650 : 1000;
    const loop = async () => {
      await send();
      if (!stop) timer = setTimeout(loop, every);
    };
    timer = setTimeout(loop, phase ? every : 0);
    return () => {
      stop = true;
      clearTimeout(timer);
    };
  }, [send, phase, gone]);

  const serverNow = useCallback(() => Date.now() + clock.current.offset, []);
  return { view, gone, offline, film, send, serverNow };
}

export type Send = ReturnType<typeof useRewindRoom>["send"];
