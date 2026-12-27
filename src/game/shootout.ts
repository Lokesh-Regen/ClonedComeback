/**
 * Interactive head-to-head penalty shootout. Pure rules shared by the server
 * (authoritative resolution) and tests. No ratings or randomness: a kick is a
 * GOAL when shot and save directions differ, SAVED when they match.
 */
import type { SlotId, Squad } from "./engine";

export type Dir = "L" | "C" | "R";
export type ShootSide = "host" | "guest";
export const DIRS: Dir[] = ["L", "C", "R"];
/** Regulation kicks per team (sudden death continues with full order cycling). */
export const REGULATION_PER_TEAM = 5;
export const ORDER_LEN = 11;

const DEFAULT_SLOT_ORDER: SlotId[] = [
  "ST",
  "LW",
  "RW",
  "LCM",
  "RCM",
  "CDM",
  "LB",
  "LCB",
  "RCB",
  "RB",
  "GK",
];

export interface Kick {
  index: number;
  side: ShootSide;
  taker: string;
  shot: Dir;
  save: Dir;
  goal: boolean;
}

export interface ShootoutState {
  first: ShootSide;
  takers: { host: string[] | null; guest: string[] | null };
  kicks: Kick[];
  /** Private, never sent to the opponent. Only the current kick. */
  pending: { host?: Dir; guest?: Dir };
}

export const other = (s: ShootSide): ShootSide => (s === "host" ? "guest" : "host");
export const isGoal = (shot: Dir, save: Dir) => shot !== save;
export const kickerSide = (index: number, first: ShootSide): ShootSide =>
  index % 2 === 0 ? first : other(first);

/** Slot in each team's locked penalty order (cycles after 11). */
export const takerSlot = (index: number) => Math.floor(index / 2) % ORDER_LEN;

export function defaultPenaltyOrder(squad: Squad): string[] {
  const ids: string[] = [];
  for (const slot of DEFAULT_SLOT_ORDER) {
    const p = squad[slot];
    if (p) ids.push(p.id);
  }
  for (const p of Object.values(squad)) {
    if (p && !ids.includes(p.id)) ids.push(p.id);
  }
  return ids.slice(0, ORDER_LEN);
}

export function tally(kicks: Kick[]) {
  const t = { host: 0, guest: 0, hostTaken: 0, guestTaken: 0 };
  for (const k of kicks) {
    if (k.side === "host") {
      t.hostTaken++;
      if (k.goal) t.host++;
    } else {
      t.guestTaken++;
      if (k.goal) t.guest++;
    }
  }
  return t;
}

export function winnerOf(kicks: Kick[]): ShootSide | null {
  const t = tally(kicks);
  if (t.hostTaken <= REGULATION_PER_TEAM && t.guestTaken <= REGULATION_PER_TEAM) {
    const leftH = REGULATION_PER_TEAM - t.hostTaken;
    const leftG = REGULATION_PER_TEAM - t.guestTaken;
    if (t.host > t.guest + leftG) return "host";
    if (t.guest > t.host + leftH) return "guest";
    if (leftH > 0 || leftG > 0) return null;
  }
  if (t.hostTaken === t.guestTaken && t.host !== t.guest) return t.host > t.guest ? "host" : "guest";
  return null;
}

export function validTakers(ids: unknown, squadIds: string[]): string[] | null {
  if (!Array.isArray(ids) || ids.length !== ORDER_LEN) return null;
  const set = new Set(ids);
  if (set.size !== ORDER_LEN || !ids.every((id) => typeof id === "string" && squadIds.includes(id)))
    return null;
  return ids as string[];
}

export type SubmitResult =
  | { ok: true; state: ShootoutState; resolved: Kick | null }
  | { ok: false; error: string };

export function submitChoice(
  state: ShootoutState,
  side: ShootSide,
  dir: Dir,
  kickIndex: number,
): SubmitResult {
  if (!DIRS.includes(dir)) return { ok: false, error: "Invalid direction." };
  if (!state.takers.host || !state.takers.guest) return { ok: false, error: "Takers not locked." };
  if (winnerOf(state.kicks)) return { ok: false, error: "Shootout is over." };
  if (kickIndex !== state.kicks.length) return { ok: false, error: "Stale kick." };
  if (state.pending[side]) return { ok: false, error: "Already locked in." };
  const pending = { ...state.pending, [side]: dir };
  if (!pending.host || !pending.guest)
    return { ok: true, state: { ...state, pending }, resolved: null };
  const kicker = kickerSide(kickIndex, state.first);
  const shot = pending[kicker]!;
  const save = pending[other(kicker)]!;
  const order = state.takers[kicker]!;
  const kick: Kick = {
    index: kickIndex,
    side: kicker,
    taker: order[takerSlot(kickIndex)]!,
    shot,
    save,
    goal: isGoal(shot, save),
  };
  return { ok: true, state: { ...state, kicks: [...state.kicks, kick], pending: {} }, resolved: kick };
}

export function resolvePendingKick(state: ShootoutState): Kick | null {
  if (!state.pending.host || !state.pending.guest) return null;
  const kickIndex = state.kicks.length;
  const kicker = kickerSide(kickIndex, state.first);
  const shot = state.pending[kicker]!;
  const save = state.pending[other(kicker)]!;
  const order = state.takers[kicker]!;
  return {
    index: kickIndex,
    side: kicker,
    taker: order[takerSlot(kickIndex)]!,
    shot,
    save,
    goal: isGoal(shot, save),
  };
}

/** What one manager may see. Never contains the opponent's pending choice. */
export interface ShootoutView {
  first: ShootSide;
  me: ShootSide;
  myTakers: string[] | null;
  oppTakersLocked: boolean;
  takers: { host: string[]; guest: string[] } | null;
  kicks: Kick[];
  nextIndex: number;
  kicker: ShootSide;
  myChoice: Dir | null;
  oppLocked: boolean;
  score: { host: number; guest: number };
  winner: ShootSide | null;
}

export function viewFor(state: ShootoutState, me: ShootSide): ShootoutView {
  const t = tally(state.kicks);
  const both = state.takers.host && state.takers.guest;
  return {
    first: state.first,
    me,
    myTakers: state.takers[me],
    oppTakersLocked: Boolean(state.takers[other(me)]),
    takers: both ? { host: state.takers.host!, guest: state.takers.guest! } : null,
    kicks: state.kicks,
    nextIndex: state.kicks.length,
    kicker: kickerSide(state.kicks.length, state.first),
    myChoice: state.pending[me] ?? null,
    oppLocked: Boolean(state.pending[other(me)]),
    score: { host: t.host, guest: t.guest },
    winner: winnerOf(state.kicks),
  };
}