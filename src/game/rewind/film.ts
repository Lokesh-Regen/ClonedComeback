import { EVENT_MS, MINUTE_MS } from "./engine";
import type { REvent, Tick } from "./types";

/** Turns the minutes from the server into what is on screen at a given moment. */

export interface Beat {
  /** Unique within the match. */
  key: string;
  tick: number;
  event: REvent;
  minute: number;
  start: number;
  /** When the ball goes in, is saved, or the card is shown. */
  hit: number;
  end: number;
}

const HIT_MS = 1_700;
export const KICK_HIT_MS = 1_350;

export function beatsOf(tick: Tick): Beat[] {
  if (tick.phase === "shootout") {
    const end = tick.start + tick.length;
    return [{ key: `${tick.i}`, tick: tick.i, event: tick.events[0]!, minute: 120, start: tick.start, hit: tick.start + KICK_HIT_MS, end }];
  }
  let at = tick.start + MINUTE_MS;
  return tick.events.flatMap((event, n) => {
    const length = EVENT_MS[event.type as keyof typeof EVENT_MS];
    if (!length) return [];
    const start = at;
    at += length;
    return [{ key: `${tick.i}.${n}`, tick: tick.i, event, minute: tick.minute, start, hit: start + HIT_MS, end: at }];
  });
}

export type Break = "kickoff" | "half" | "extra" | "extra-half" | "shootout";

export interface Now {
  tick: Tick | null;
  beat: Beat | null;
  score: [number, number];
  pens: [number, number];
  /** Between two periods, and when play goes on (if known). */
  pause: { kind: Break; until: number | null } | null;
}

export function nowAt(ticks: Tick[], t: number): Now {
  let n = -1;
  // The match is short; the newest minute is almost always the right one.
  for (let i = ticks.length - 1; i >= 0; i--) {
    if (ticks[i]!.start <= t) {
      n = i;
      break;
    }
  }
  const tick = ticks[n] ?? null;
  const before = ticks[n - 1];
  if (!tick) {
    return { tick: null, beat: null, score: [0, 0], pens: [0, 0], pause: { kind: "kickoff", until: 0 } };
  }
  const beats = beatsOf(tick);
  const beat = beats.find((b) => t >= b.start && t < b.end) ?? null;
  // A goal counts once it is in, not when the server knows about it.
  const goal = beats.find((b) => b.event.type === "goal" || b.event.type === "kick");
  const early = goal && t < goal.hit;
  const score = early ? (before?.score ?? [0, 0]) : tick.score;
  const pens = early ? (before?.pens ?? [0, 0]) : tick.pens;
  let pause: Now["pause"] = null;
  if (t >= tick.start + tick.length) {
    const next = ticks[n + 1];
    const until = next?.start ?? null;
    if (tick.phase === "play") {
      if (tick.minute === 45) pause = { kind: "half", until };
      else if (tick.minute === 90) pause = { kind: "extra", until };
      else if (tick.minute === 105) pause = { kind: "extra-half", until };
      else if (tick.minute === 120) pause = { kind: "shootout", until };
    }
  }
  return { tick, beat, score, pens, pause };
}
