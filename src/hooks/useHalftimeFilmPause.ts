import { useEffect, type MutableRefObject } from "react";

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