import { useCallback, useEffect, useRef, useState } from "react";
import type { LiveTick, SeenSheet } from "@/game/rewind/room";
import { getDeviceId } from "@/lib/multiplayer";

const OFFLINE = "Connection problem. Trying again…";

export interface Film {
  round: number;
  ticks: LiveTick[];
  sheets: Map<number, [SeenSheet, SeenSheet]>;
}

const emptyFilm = (round: number): Film => ({ round, ticks: [], sheets: new Map() });

/** What every live room has in common. */
interface LiveView {
  round: number;
  phase: string;
  ticks: LiveTick[];
}
type Reply<V> = { error?: string; view?: V; now: number };
type Call<V, A> = (input: {
  data: { code: string; device: string; since: number; round?: number; action?: A };
}) => Promise<Reply<V>>;
export type SendOf<A> = (action?: A) => Promise<string | undefined>;

/** Keeps one room in step with the server and collects the match minute by minute. */
export function useLiveRoom<V extends LiveView, A>(code: string, call: Call<V, A>) {
  const [view, setView] = useState<V | null>(null);
  const [gone, setGone] = useState<string | null>(null);
  const [offline, setOffline] = useState(false);
  const film = useRef<Film>(emptyFilm(-1));
  /** Server clock minus this device's clock, from the quickest answer so far. */
  const clock = useRef({ offset: 0, trip: Infinity });
  const sent = useRef(0);
  const shown = useRef(0);

  const absorb = useCallback((reply: Reply<V>, ticket: number, from: number) => {
    const trip = Date.now() - from;
    if (trip <= clock.current.trip * 1.2 || clock.current.trip === Infinity) {
      clock.current = {
        offset: reply.now - (from + trip / 2),
        trip: Math.min(trip, clock.current.trip),
      };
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
    async (action?: A): Promise<string | undefined> => {
      const ticket = ++sent.current;
      const from = Date.now();
      const { round, ticks } = film.current;
      try {
        const reply = await call({
          data: {
            code,
            device: getDeviceId(),
            since: ticks.length,
            ...(action ? { action, round: Math.max(0, round) } : {}),
          },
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
    [code, call, absorb],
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
