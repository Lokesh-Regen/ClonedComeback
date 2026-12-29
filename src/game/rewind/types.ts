/** Rewind 90: two players replay a famous match with their own tactics. */

export type Side = 0 | 1;
export type RPos =
  | "GK" | "RB" | "RWB" | "CB" | "LB" | "LWB"
  | "DM" | "CM" | "AM" | "RM" | "LM"
  | "RW" | "LW" | "ST";

export type Shape =
  | "4-3-3" | "4-2-3-1" | "4-4-2" | "4-1-4-1" | "4-3-1-2"
  | "3-5-2" | "3-4-3" | "3-4-2-1" | "5-3-2" | "5-4-1";
/** With the ball. */
export type Attack = "short" | "counter" | "direct" | "wing";
/** Without the ball. */
export type Defence = "press" | "mid" | "low";
/** 0 careful, 1 balanced, 2 all-out. */
export type Mood = 0 | 1 | 2;

export interface Tactics {
  shape: Shape;
  attack: Attack;
  defence: Defence;
  mood: Mood;
}

export interface RawTeam extends Tactics {
  name: string;
  short?: string;
  /** Club crest file name. National teams use their flag instead. */
  crest?: string;
  /** Letters on a plain shield, for a league. */
  mark?: string;
  boss: string;
  /** Shirt and trim colours. */
  kit: [shirt: string, trim: string];
  plan: string;
  /**
   * "number name POS/POS rating traits; ..." The traits:
   * p pace, c creator, f finisher, h aerial, d ball-winner, b dribbler, k set pieces, e engine.
   */
  xi: string;
  bench: string;
}

export interface RawMatch {
  id: string;
  cup: string;
  round: string;
  date: string;
  place: string;
  result: string;
  /** Who really won. */
  winner: Side;
  story: string;
  teams: [RawTeam, RawTeam];
}

export interface RPlayer {
  /** Index in the team's squad; the first eleven started. */
  id: number;
  no: number;
  name: string;
  pos: RPos[];
  /** What the players see, on the familiar scale. */
  rating: number;
  /** The same thing on the engine's wider scale. See level.ts. */
  form: number;
  traits: string;
  /** Best XI only: the name on the shirt, the six card stats and the card's picture. */
  label?: string;
  six?: readonly number[];
  portrait?: { src: string; focus: readonly [number, number, number, number] };
}

export interface RTeam extends Omit<RawTeam, "xi" | "bench"> {
  squad: RPlayer[];
}

export interface RMatch extends Omit<RawMatch, "teams"> {
  teams: [RTeam, RTeam];
}

/** What a player locks in before kick-off. `xi` is a squad index per formation slot. */
export interface Setup extends Tactics {
  xi: number[];
}

/** Something a player did during the match. It counts from the start of tick `at`. */
export type Command =
  | { side: Side; at: number; kind: "sub"; out: number; in: number }
  | ({ side: Side; at: number; kind: "tactics" } & Tactics);

export type ShotStyle = "close" | "header" | "long" | "free-kick" | "penalty";
export type EventType = "goal" | "save" | "post" | "wide" | "yellow" | "red" | "sub" | "kick";

export interface REvent {
  type: EventType;
  side: Side;
  /** Squad index. */
  who: number;
  /** The assist, or the player who came on. */
  other?: number;
  style?: ShotStyle;
  /** Shoot-out kicks only. */
  scored?: boolean;
  /** 0..1, places the shot on the pitch. */
  seed: number;
}

/** How a spell of play looks. The live view acts these out. */
export type Pattern = "build" | "break" | "long" | "wing" | "steal";

export interface Tick {
  /** Position in the match: 1.. for minutes, then shoot-out kicks. */
  i: number;
  phase: "play" | "shootout";
  minute: number;
  /** Milliseconds after kick-off, and how long it lasts. */
  start: number;
  length: number;
  /** A pause before this tick: half-time and so on. */
  breakBefore: number;
  side: Side;
  pattern: Pattern;
  /** -1..1: how far up the pitch play is. 1 is the attack of team 0. */
  lean: number;
  events: REvent[];
  score: [number, number];
  pens: [number, number];
}

export interface OnPitch {
  /** Squad index per slot, -1 where a player was sent off. */
  xi: number[];
  shape: Shape;
  defence: Defence;
  attack: Attack;
  mood: Mood;
}

export interface TeamStats {
  possession: number;
  passes: number;
  shots: number;
  onTarget: number;
  xg: number;
  steals: number;
  breaks: number;
  crosses: number;
  longBalls: number;
}

export interface PlayerLine {
  id: number;
  minutes: number;
  goals: number;
  assists: number;
  saves: number;
  on?: number;
  off?: number;
  red?: boolean;
  yellow?: boolean;
  /** Mark out of ten for this replay. */
  mark: number;
}

export interface Simulation {
  ticks: Tick[];
  /** Team sheets as they were when each tick started, same order as `ticks`. */
  sheets: [OnPitch, OnPitch][];
  /** Energy 0..100 by squad index when each tick started. */
  energy: [number[], number[]][];
  /** Who has left the pitch for good, per tick. */
  subsUsed: [number, number][];
  end: number;
  score: [number, number];
  pens: [number, number] | null;
  winner: Side;
  minutes: number;
  stats: [TeamStats, TeamStats];
  lines: [PlayerLine[], PlayerLine[]];
  best: { side: Side; id: number };
}
