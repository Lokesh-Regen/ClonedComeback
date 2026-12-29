import { useEffect, type MutableRefObject } from "react";
import type { MatchEvent } from "@/game/engine";
import { buildFilm, filmMsAtMinute, type FilmTeam } from "@/game/matchFilm";

/**
 * Where the second half starts in the whole match's film. The first half alone may have shown
 * different chances in slow motion, so its own 45' is not always the same moment: carrying on
 * from there made play jump by several seconds.
 */
export const secondHalfStartMs = (events: MatchEvent[], us: FilmTeam, them: FilmTeam) =>
  filmMsAtMinute(buildFilm(events, 90, us, them), 45);

/** Keeps the old list when nothing changed, so the film is not built again. */
export const keepSame =
  <T>(next: T[]) =>
  (prev: T[]): T[] =>
    prev.length === next.length && JSON.stringify(prev) === JSON.stringify(next) ? prev : next;

/** While the HT picker is open, keep the head-to-head film from advancing past 45′. */
export function useVersusHalftimePause(
  htHold: boolean,
  htFilmMs: number,
  start: number,
  heldMs: MutableRefObject<number>,
) {
  useEffect(() => {
    if (!htHold) return;
    const sync = () => {
      const raw = Date.now() - start - heldMs.current;
      if (raw > htFilmMs) heldMs.current += raw - htFilmMs;
    };
    sync();
    const id = setInterval(sync, 50);
    return () => clearInterval(id);
  }, [htHold, htFilmMs, start, heldMs]);
}

/** Cup matches use a shared phase clock; slip accumulates wall time while HT is open. */
export function useCupHalftimeSlip(htHold: boolean, slipMs: MutableRefObject<number>) {
  useEffect(() => {
    if (!htHold) return;
    let last = Date.now();
    const id = setInterval(() => {
      const now = Date.now();
      slipMs.current += now - last;
      last = now;
    }, 50);
    return () => clearInterval(id);
  }, [htHold, slipMs]);
}
