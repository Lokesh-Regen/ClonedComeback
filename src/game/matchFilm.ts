import { SLOTS, type MatchEvent, type SlotId, type Squad } from "./engine";

/**
 * Turns a finished match into a film: quick play between events, slow motion on the big moments.
 * Presentation only. It reads events and never decides anything, and it is a pure function of
 * them, so both devices in a head-to-head play the same film.
 */

/** Film milliseconds per match minute in open play (90 minutes = 9 seconds, plus the moments). */
export const MS_PER_MINUTE = 100;
/** Saves, misses and the like that get slow motion in one match. Goals and red cards always do. */
const MAX_CHANCES = 6;
/** Beyond this many goals, celebrations get shorter so a 6-5 does not drag. */
const LONG_CELEBRATIONS = 5;

export interface FilmTeam {
  name: string;
  /** Absent for the unnamed visitors in single-player. */
  squad?: Squad;
}

export type MomentType = "goal" | "save" | "post" | "wide" | "red" | "pen-award";
export type ShotStyle = "open" | "header" | "dribble" | "long" | "free-kick" | "penalty";
export type FilmSide = "us" | "them";

export interface Moment {
  type: MomentType;
  style: ShotStyle;
  /** The team shooting; for a red card, the team losing a player. */
  side: FilmSide;
  /** Index into SLOTS of the shooter, or of the player sent off. */
  actor: number;
  actorName?: string;
  helper: number;
  helperName?: string;
  keeperName?: string;
  seed: number;
}

export interface Beat {
  index: number;
  minute: number;
  start: number;
  /** When the ball lands or the card goes up. The score and the feed wait for this. */
  hit: number;
  end: number;
  moment: Moment;
}

export interface Film {
  beats: Beat[];
  /** Film time at which each event becomes public. */
  reveal: number[];
  /** Bookings, shown above the player without stopping play. */
  yellows: { at: number; side: FilmSide; actor: number }[];
  /** Quick stretches of play between the moments. */
  runs: { start: number; end: number; from: number; to: number }[];
  end: number;
  total: number;
}

const GOALS = new Set(["goal", "pen-goal", "free-kick", "long-range", "own-goal"]);
export const isGoalEvent = (e: MatchEvent) => GOALS.has(e.kind);

const hash = (a: number, b: number) => {
  let h = Math.imul(a + 11, 374761393) ^ Math.imul(b + 7, 668265263);
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
};

const TIMES: Record<MomentType, [hit: number, after: number]> = {
  goal: [1900, 3000],
  save: [1700, 1300],
  post: [1700, 1200],
  wide: [1600, 900],
  red: [900, 2100],
  "pen-award": [1700, 1300],
};

function momentType(e: MatchEvent): MomentType | null {
  if (isGoalEvent(e)) return "goal";
  if (e.kind === "save" || e.kind === "pen-miss") return "save";
  if (e.kind === "post") return "post";
  if (e.kind === "red" || e.kind === "second-yellow") return "red";
  if (e.kind === "pen-award") return "pen-award";
  if (e.kind === "info" && e.icon === "↗️") return "wide";
  return null;
}

/** How much a chance deserves slow motion; 0 stays in quick play. */
function chanceWeight(e: MatchEvent): number {
  if (e.kind === "post") return 4;
  if (e.kind === "save") return e.text.includes("gathers") ? 0 : 3;
  return momentType(e) === "wide" ? 1 : 0;
}

const isPenalty = (e: MatchEvent) =>
  e.kind === "pen-award" || e.kind === "pen-goal" || e.kind === "pen-miss";

const FRONT: SlotId[] = ["ST", "LW", "RW", "LCM", "RCM"];
const slotIndex = (id: SlotId) => SLOTS.findIndex((s) => s.id === id);
const other = (s: FilmSide): FilmSide => (s === "us" ? "them" : "us");

function shotStyle(e: MatchEvent, seed: number): ShotStyle {
  if (isPenalty(e)) return "penalty";
  if (e.kind === "free-kick") return "free-kick";
  if (e.kind === "long-range") return "long";
  if (/header|heads it/.test(e.text)) return "header";
  if (/darting run|One-on-one/.test(e.text)) return "dribble";
  if (isGoalEvent(e)) return "open";
  return (["open", "header", "long"] as const)[Math.floor(seed * 3)]!;
}

export function buildFilm(
  events: MatchEvent[],
  total: number,
  us: FilmTeam,
  them: FilmTeam,
): Film {
  const teams = { us, them };
  const gone: Record<FilmSide, Set<string>> = { us: new Set(), them: new Set() };

  const chances = new Set(
    events
      .map((e, i) => ({ i, w: chanceWeight(e) }))
      .filter((c) => c.w > 0)
      .sort((a, b) => b.w - a.w || a.i - b.i)
      .slice(0, MAX_CHANCES)
      .map((c) => c.i),
  );
  // Penalties count as goals here whatever their outcome, so settling one live never re-times the past.
  const long = events.filter((e) => isGoalEvent(e) || isPenalty(e)).length <= LONG_CELEBRATIONS;

  const nameAt = (side: FilmSide, slot: number) => teams[side].squad?.[SLOTS[slot]!.id]?.name;
  const slotOf = (side: FilmSide, match: (p: { id: string; name: string }) => boolean) =>
    SLOTS.findIndex((s) => {
      const p = teams[side].squad?.[s.id];
      return p !== undefined && match(p);
    });

  const describe = (e: MatchEvent, index: number, type: MomentType): Moment => {
    const seed = hash(e.minute, index);
    let side: FilmSide = e.side === "them" ? "them" : "us";
    let named = e.playerId;
    let keeperName: string | undefined;
    if (type === "save") {
      // The event names the keeper. Head-to-head files it under the keeper's side, single-player
      // under the shooter's, so go by whose goalkeeper it is.
      const keeperSide = teams[side].squad?.GK?.id === e.playerId ? side : other(side);
      keeperName = teams[keeperSide].squad?.GK?.name;
      side = other(keeperSide);
      named = undefined;
    }
    let actor = named ? slotOf(side, (p) => p.id === named) : -1;
    if (actor < 0 && e.playerName) actor = slotOf(side, (p) => p.name === e.playerName);
    if (actor < 0) {
      const squad = teams[side].squad;
      const free = FRONT.filter((s) => !squad?.[s] || !gone[side].has(squad[s]!.id));
      const from = free.length ? free : FRONT;
      actor = slotIndex(from[Math.floor(hash(index, e.minute) * from.length)]!);
    }
    const helperNamed = /Assist: (.+)\.$/.exec(e.text)?.[1];
    let helper = helperNamed ? slotOf(side, (p) => p.name === helperNamed) : -1;
    if (helper < 0) {
      const pool = (["LW", "RW", "LCM", "RCM", "CDM"] as SlotId[]).map(slotIndex).filter((i) => i !== actor);
      helper = pool[Math.floor(hash(index + 3, e.minute) * pool.length)]!;
    }
    return {
      type,
      style: shotStyle(e, seed),
      side,
      actor,
      actorName: e.playerName ?? nameAt(side, actor),
      helper,
      helperName: helperNamed,
      keeperName,
      seed,
    };
  };

  const film: Film = { beats: [], reveal: [], yellows: [], runs: [], end: 0, total };
  let ms = 0;
  let minute = 0;
  const runTo = (to: number) => {
    if (to <= minute) return;
    const end = ms + (to - minute) * MS_PER_MINUTE;
    film.runs.push({ start: ms, end, from: minute, to });
    ms = end;
    minute = to;
  };

  events.forEach((e, index) => {
    runTo(Math.min(e.minute, total));
    const type = momentType(e);
    const slow = type !== null && (chances.has(index) || isPenalty(e) || type === "goal" || type === "red");
    if (!type || !slow) {
      film.reveal.push(ms);
      if (e.kind === "yellow" && e.side !== "neutral") {
        const actor = slotOf(e.side, (p) => p.id === e.playerId);
        if (actor >= 0) film.yellows.push({ at: ms, side: e.side, actor });
      }
      return;
    }
    const [hit, after] = TIMES[type];
    const beat: Beat = {
      index,
      minute,
      start: ms,
      hit: ms + hit,
      end: ms + hit + (type === "goal" && !long ? 1900 : after),
      moment: describe(e, index, type),
    };
    film.beats.push(beat);
    film.reveal.push(beat.hit);
    ms = beat.end;
    if (type === "red" && e.playerId) gone[beat.moment.side].add(e.playerId);
  });
  runTo(total);
  film.end = ms;
  return film;
}

export const beatAt = (film: Film, ms: number): Beat | null =>
  film.beats.find((b) => ms >= b.start && ms < b.end) ?? null;

/** Film milliseconds when the clock reaches this match minute (open-play runs). */
export function filmMsAtMinute(film: Film, target: number): number {
  if (target <= 0) return 0;
  if (target >= film.total) return film.end;
  const run = film.runs.find((r) => r.from < target && r.to >= target);
  if (run) return run.start + (target - run.from) * MS_PER_MINUTE;
  return film.end;
}

export function minuteAt(film: Film, ms: number): number {
  const beat = beatAt(film, ms);
  if (beat) return beat.minute;
  const run = film.runs.find((r) => ms >= r.start && ms < r.end);
  if (run) return Math.floor(run.from + (ms - run.start) / MS_PER_MINUTE);
  return ms >= film.end ? film.total : 0;
}

/** Events the crowd has already seen at this point of the film. */
export const revealedAt = (film: Film, ms: number): number => {
  let n = 0;
  while (n < film.reveal.length && film.reveal[n]! <= ms) n++;
  return n;
};
