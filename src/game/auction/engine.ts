import { SLOTS, type SlotId, type Squad } from "@/game/engine";
import { slotAccepts } from "./chemistry";
import { buildMatchPile } from "./pile";
import { AUCTION_PLAYER_BY_ID } from "./pool";
import {
  ALL_AUCTION_SIDES,
  auctionSeats,
  emptySideRecord,
  normalizeAuctionState,
  pilePerSlotForCount,
  playerCountOf,
  type AuctionPlayerCount,
  type AuctionSide,
} from "./seats";
import {
  AUCTION_BUDGET,
  AUCTION_LOT_MS,
  AUCTION_MIN_INCREMENT,
  toPlayer,
  type AuctionState,
} from "./types";

function seats(state: AuctionState): AuctionSide[] {
  return auctionSeats(playerCountOf(state));
}

function cloneState(state: AuctionState): AuctionState {
  const base = normalizeAuctionState(state);
  const next: AuctionState = {
    ...base,
    rev: (base.rev ?? 0) + 1,
    pile: [...base.pile],
    squads: emptySideRecord(() => ({})),
    owned: emptySideRecord(() => []),
    budgets: { ...base.budgets },
    skips: { ...base.skips },
    unplaced: { ...base.unplaced },
  };
  for (const side of ALL_AUCTION_SIDES) {
    next.squads[side] = { ...base.squads[side] };
    next.owned[side] = [...base.owned[side]];
  }
  return next;
}

/** Compact fingerprint for client sync — skip React updates when unchanged. */
export function auctionSyncSignature(s: AuctionState): string {
  const ids = (side: AuctionSide) =>
    SLOTS.map((sl) => s.squads[side][sl.id]?.id ?? "").join(",");
  const parts = [
    s.phase,
    String(s.playerCount ?? 2),
    s.pile.join("."),
    s.highBid,
    s.highBidder ?? "",
    s.lotEndsAt,
    String(s.unbidStreak),
  ];
  for (const side of ALL_AUCTION_SIDES) {
    parts.push(
      String(s.skips[side]),
      s.unplaced[side] ?? "",
      String(s.budgets[side]),
      ids(side),
    );
  }
  return parts.join("|");
}

function emptySquad(): Squad {
  return {};
}

function nowMs(at?: number) {
  return at ?? Date.now();
}

function currentLot(state: AuctionState): string | null {
  return state.pile[0] ?? null;
}

function openSlots(squad: Squad): SlotId[] {
  return SLOTS.filter((s) => !squad[s.id]).map((s) => s.id);
}

function lotFitsAnyOpenSlot(lotId: string, open: SlotId[]): boolean {
  const ap = AUCTION_PLAYER_BY_ID[lotId];
  if (!ap || !open.length) return false;
  return open.some((slot) => slotAccepts(slot, ap));
}

/** One XI complete; the other still drafting from the pile. */
function soloFinisherSide(state: AuctionState): AuctionSide | null {
  if (eitherNeedsPlace(state)) return null;
  const active = seats(state);
  const open = active.filter((side) => !xiFull(state.squads[side]));
  if (open.length !== 1) return null;
  if (active.filter((side) => xiFull(state.squads[side])).length !== active.length - 1) {
    return null;
  }
  return open[0]!;
}

/** Rotate pile head until a lot can fill an open in-position slot (solo finish only). */
export function advancePileToRelevantLot(state: AuctionState): void {
  const side = soloFinisherSide(state);
  if (!side || !state.pile.length) return;
  const open = openSlots(state.squads[side]);
  if (!open.length) return;
  if (!state.pile.some((id) => lotFitsAnyOpenSlot(id, open))) return;

  const n = state.pile.length;
  let spun = 0;
  while (spun < n && !lotFitsAnyOpenSlot(state.pile[0]!, open)) {
    rotateLotToBack(state, false);
    spun += 1;
  }
}

function xiFull(squad: Squad): boolean {
  return openSlots(squad).length === 0;
}

function bothFull(state: AuctionState): boolean {
  return seats(state).every((side) => xiFull(state.squads[side]));
}

function eitherNeedsPlace(state: AuctionState): boolean {
  return seats(state).some((side) => Boolean(state.unplaced[side]));
}

/** New lot only — clear per-lot skip locks. */
function resetLotTimer(state: AuctionState, at: number) {
  state.lotEndsAt = at + AUCTION_LOT_MS;
  for (const side of ALL_AUCTION_SIDES) state.skips[side] = false;
}

/** Bid raised the stakes — extend timer but keep skip locks for this lot. */
function bumpLotTimer(state: AuctionState, at: number) {
  state.lotEndsAt = at + AUCTION_LOT_MS;
}

/** Both skipped, or the only bidding side skipped while the other XI is complete. */
function shouldRecycleLot(state: AuctionState): boolean {
  const open = seats(state).filter((side) => !xiFull(state.squads[side]));
  if (!open.length) return false;
  if (open.length === 1) return state.skips[open[0]!] ?? false;
  return open.every((side) => state.skips[side]);
}

function startNextLot(state: AuctionState, at: number) {
  if (bothFull(state)) {
    state.phase = "complete";
    state.pile = [];
    return;
  }
  if (!state.pile.length) {
    autoFill(state);
    state.phase = "complete";
    return;
  }
  // Full cycle of unbid/skips with no awards → auto-fill remaining slots.
  if (state.unbidStreak >= state.pile.length) {
    autoFill(state);
    state.phase = "complete";
    return;
  }
  state.phase = "bidding";
  state.highBid = 0;
  state.highBidder = null;
  resetLotTimer(state, at);
  advancePileToRelevantLot(state);
}

function rotateLotToBack(state: AuctionState, countUnbidStreak: boolean) {
  if (!state.pile.length) return;
  const [lot, ...rest] = state.pile;
  state.pile = [...rest, lot];
  if (countUnbidStreak) state.unbidStreak += 1;
}

function moveLotToBack(state: AuctionState) {
  rotateLotToBack(state, true);
}

function awardLot(state: AuctionState, side: AuctionSide, at: number) {
  const lot = currentLot(state);
  if (!lot) return;
  const bid = state.highBid;
  if (bid > state.budgets[side]) return;
  state.budgets[side] -= bid;
  state.owned[side].push(lot);
  state.unplaced[side] = lot;
  state.pile = state.pile.slice(1);
  state.highBid = 0;
  state.highBidder = null;
  for (const side of ALL_AUCTION_SIDES) state.skips[side] = false;
  state.unbidStreak = 0;
  state.phase = "placing";
  state.lotEndsAt = at + AUCTION_LOT_MS;
}

/**
 * Auto-fill empty slots with the lowest-rated remaining pile/unowned player
 * who can play that SlotId. Host then guest, slot order.
 */
export function autoFill(state: AuctionState) {
  const remaining = new Set(state.pile);
  for (const side of seats(state)) {
    for (const id of state.owned[side]) remaining.delete(id);
  }
  // Also include any pile leftovers
  for (const id of state.pile) remaining.add(id);

  const available = () =>
    [...remaining]
      .map((id) => AUCTION_PLAYER_BY_ID[id])
      .filter(Boolean)
      .sort((a, b) => a.ovr - b.ovr || a.id.localeCompare(b.id));

  for (const side of seats(state)) {
    for (const slot of SLOTS) {
      if (state.squads[side][slot.id]) continue;
      const pick = available().find((p) => slotAccepts(slot.id, p));
      if (!pick) continue;
      remaining.delete(pick.id);
      state.owned[side].push(pick.id);
      state.squads[side] = { ...state.squads[side], [slot.id]: toPlayer(pick) };
    }
  }
  state.pile = [];
  for (const side of ALL_AUCTION_SIDES) state.unplaced[side] = null;
}

export function createAuctionState(
  seed: number,
  at?: number,
  playerCount: AuctionPlayerCount = 2,
): AuctionState {
  const t = nowMs(at);
  const pile = buildMatchPile(seed, pilePerSlotForCount(playerCount));
  const state: AuctionState = normalizeAuctionState({
    seed,
    playerCount,
    pile,
    owned: emptySideRecord(() => []),
    squads: emptySideRecord(() => emptySquad()),
    budgets: emptySideRecord(() => AUCTION_BUDGET),
    highBid: 0,
    highBidder: null,
    skips: emptySideRecord(() => false),
    lotEndsAt: t + AUCTION_LOT_MS,
    unplaced: emptySideRecord(() => null),
    phase: "bidding",
    unbidStreak: 0,
  });
  return state;
}

export function activeLotId(state: AuctionState): string | null {
  if (state.phase !== "bidding" && state.phase !== "recycle") return null;
  return currentLot(state);
}

/** Opponent finished XI; this side fills remaining slots from the live lot (€0). */
export function canTakeLotOnSlot(state: AuctionState, side: AuctionSide): boolean {
  if (state.phase !== "bidding" && state.phase !== "recycle") return false;
  if (eitherNeedsPlace(state)) return false;
  if (xiFull(state.squads[side])) return false;
  const others = seats(state).filter((s) => s !== side);
  if (!others.every((s) => xiFull(state.squads[s]))) return false;
  return Boolean(currentLot(state));
}

/** True if this side may place a bid right now. */
export function canBid(state: AuctionState, side: AuctionSide): boolean {
  if (state.phase !== "bidding" && state.phase !== "recycle") return false;
  if (eitherNeedsPlace(state)) return false;
  if (xiFull(state.squads[side])) return false;
  // Solo finish: take/skip only — no bidding against an empty chair.
  if (canTakeLotOnSlot(state, side)) return false;
  if (!currentLot(state)) return false;
  if (state.skips[side]) return false;
  return true;
}

/** Every side still building an XI, other than the high bidder, has skipped this lot. */
function rivalsOut(state: AuctionState): boolean {
  return seats(state).every(
    (s) => s === state.highBidder || xiFull(state.squads[s]) || state.skips[s],
  );
}

/**
 * True if Skip does something for this side: pass on the lot, or, once everyone else is out of
 * the bidding, press again to end the countdown.
 */
export function canSkip(state: AuctionState, side: AuctionSide): boolean {
  if (state.phase !== "bidding" && state.phase !== "recycle") return false;
  if (eitherNeedsPlace(state) || !currentLot(state)) return false;
  if (xiFull(state.squads[side]) || state.highBidder === side) return false;
  return !state.skips[side] || (state.highBid > 0 && rivalsOut(state));
}

/**
 * Place a bid. `amount` is absolute bid in €m (must be ≥ highBid + 1 and ≤ budget).
 * Resets the 5s timer.
 */
export function placeBid(
  state: AuctionState,
  side: AuctionSide,
  amount: number,
  at?: number,
): { ok: true; state: AuctionState } | { ok: false; error: string } {
  const t = nowMs(at);
  if (!canBid(state, side)) return { ok: false, error: "You cannot bid right now." };
  const min = state.highBid + AUCTION_MIN_INCREMENT;
  if (!Number.isFinite(amount) || amount < min) {
    return { ok: false, error: `Bid must be at least €${min}m.` };
  }
  if (amount > state.budgets[side]) {
    return { ok: false, error: "Not enough budget." };
  }
  // Cannot bid above what you'd have left meaningfully — budget check is enough.
  const next = cloneState(state);
  next.highBid = Math.floor(amount);
  next.highBidder = side;
  bumpLotTimer(next, t);
  return { ok: true, state: next };
}

/** A bid this far above what the bidder saw needs a second look before we top it for them. */
const MAX_UNSEEN_RISE = 5;

/**
 * The +€1m, +€5m and +€10m buttons: that much more than the bid that stands right now, which may
 * have moved since the button was drawn.
 */
export function raiseBid(
  state: AuctionState,
  side: AuctionSide,
  lot: string,
  seen: number,
  raise: number,
  at?: number,
): { ok: true; state: AuctionState } | { ok: false; error: string } {
  if (activeLotId(state) !== lot) return { ok: false, error: "That player has already gone." };
  if (state.highBid > seen) {
    // The same press arriving twice must not raise your own bid.
    if (state.highBidder === side) return { ok: true, state };
    if (state.highBid - seen > MAX_UNSEEN_RISE) {
      return { ok: false, error: `The bid jumped to €${state.highBid}m. Press again to top it.` };
    }
  }
  return placeBid(state, side, state.highBid + raise, at);
}

/** Skip locks this side out of bidding on the current lot. Both skip → back of pile; lone bidder skip when opponent XI is full → next lot. */
export function skipLot(
  state: AuctionState,
  side: AuctionSide,
  at?: number,
): { ok: true; state: AuctionState } | { ok: false; error: string } {
  const t = nowMs(at);
  if (state.phase !== "bidding" && state.phase !== "recycle") {
    return { ok: false, error: "Nothing to skip." };
  }
  if (eitherNeedsPlace(state)) return { ok: false, error: "Place your player first." };
  if (!currentLot(state)) return { ok: false, error: "No active lot." };
  if (state.highBidder === side) return { ok: false, error: "You have the high bid." };
  if (xiFull(state.squads[side])) return { ok: false, error: "Your XI is complete." };
  if (!canSkip(state, side)) return { ok: true, state };

  const next = cloneState(state);
  next.skips[side] = true;

  // Nobody is left to top the high bid → award it immediately (no timer). A side that skipped
  // before the bid came in gets here by pressing Skip again.
  if (next.highBidder && next.highBid > 0) {
    if (rivalsOut(next)) awardLot(next, next.highBidder, t);
    return { ok: true, state: next };
  }

  if (shouldRecycleLot(next)) {
    moveLotToBack(next);
    startNextLot(next, t);
  }
  return { ok: true, state: next };
}

/**
 * Resolve the lot when the timer expires (or client requests tick).
 * - High bidder wins → placing phase
 * - No bid → back of pile
 */
export function resolveLotTimer(
  state: AuctionState,
  at?: number,
): AuctionState {
  const t = nowMs(at);
  if (state.phase !== "bidding" && state.phase !== "recycle") return state;
  if (eitherNeedsPlace(state)) return state;
  if (t < state.lotEndsAt) return state;

  const next = cloneState(state);

  if (next.highBidder && next.highBid > 0) {
    awardLot(next, next.highBidder, t);
    return next;
  }

  moveLotToBack(next);
  startNextLot(next, t);
  return next;
}

/**
 * Solo finish: assign the current lot to a pitch slot for €0 when the opponent’s XI is full.
 * OOP allowed (same as post-win placement).
 */
export function takeCurrentLotOnSlot(
  state: AuctionState,
  side: AuctionSide,
  slot: SlotId,
  at?: number,
): { ok: true; state: AuctionState } | { ok: false; error: string } {
  const t = nowMs(at);
  if (!canTakeLotOnSlot(state, side)) {
    return { ok: false, error: "You cannot take this lot right now." };
  }
  if (state.squads[side][slot]) return { ok: false, error: "That slot is taken." };
  const lot = currentLot(state);
  if (!lot) return { ok: false, error: "No active lot." };
  const ap = AUCTION_PLAYER_BY_ID[lot];
  if (!ap) return { ok: false, error: "Unknown player." };

  const next = cloneState(state);
  next.pile = state.pile.slice(1);
  next.highBid = 0;
  next.highBidder = null;
  next.unbidStreak = 0;
  for (const s of ALL_AUCTION_SIDES) {
    next.skips[s] = false;
    next.unplaced[s] = null;
  }
  next.owned[side] = [...next.owned[side], lot];
  next.squads[side] = { ...next.squads[side], [slot]: toPlayer(ap) };

  if (bothFull(next)) {
    next.phase = "complete";
    next.pile = [];
  } else {
    startNextLot(next, t);
  }
  return { ok: true, state: next };
}

/** After winning, assign the player to a pitch slot (any slot, OOP allowed). */
export function placeWonPlayer(
  state: AuctionState,
  side: AuctionSide,
  slot: SlotId,
  at?: number,
): { ok: true; state: AuctionState } | { ok: false; error: string } {
  const t = nowMs(at);
  const playerId = state.unplaced[side];
  if (!playerId) return { ok: false, error: "No player to place." };
  if (state.squads[side][slot]) return { ok: false, error: "That slot is taken." };
  const ap = AUCTION_PLAYER_BY_ID[playerId];
  if (!ap) return { ok: false, error: "Unknown player." };

  const next = cloneState(state);
  next.unplaced[side] = null;
  next.squads[side] = { ...next.squads[side], [slot]: toPlayer(ap) };

  if (!eitherNeedsPlace(next)) {
    if (bothFull(next)) {
      next.phase = "complete";
    } else {
      startNextLot(next, t);
    }
  } else {
    next.phase = "placing";
  }
  return { ok: true, state: next };
}

/** Public view helpers for clients. */
export function auctionView(state: AuctionState, side: AuctionSide) {
  const lotId = activeLotId(state);
  const lot = lotId ? AUCTION_PLAYER_BY_ID[lotId] ?? null : null;
  return {
    phase: state.phase,
    lot,
    highBid: state.highBid,
    highBidder: state.highBidder,
    skips: state.skips,
    lotEndsAt: state.lotEndsAt,
    budgets: state.budgets,
    myBudget: state.budgets[side],
    mySquad: state.squads[side],
    oppSquad: state.squads[side === "host" ? "guest" : "host"] ?? {},
    unplaced: state.unplaced[side],
    oppUnplaced: seats(state).some((s) => s !== side && state.unplaced[s]),
    pileRemaining: state.pile.length,
    canBid: canBid(state, side),
    canSkip: canSkip(state, side),
    canTakeLot: canTakeLotOnSlot(state, side),
    minBid: state.highBid + AUCTION_MIN_INCREMENT,
    complete: state.phase === "complete",
  };
}

export type AuctionAction = (
  state: AuctionState,
  side: AuctionSide,
) => { ok: true; state: AuctionState } | { ok: false; error: string };

/**
 * One server step: let the clock run, apply the player's action, let the clock run again.
 * `changed` is false when there is nothing to save.
 */
export function stepAuction(
  stored: AuctionState,
  side: AuctionSide,
  act?: AuctionAction,
  at?: number,
): { state: AuctionState; changed: boolean; error?: string } {
  const t = nowMs(at);
  const before = normalizeAuctionState(stored);
  let state = ensureProgress(resolveLotTimer(before, t), t);
  let error: string | undefined;
  if (act) {
    const result = act(state, side);
    if (result.ok) state = ensureProgress(result.state, t);
    else error = result.error;
  }
  if (state.phase === "complete" && !state.completedAt) {
    state = { ...state, completedAt: t, rev: (state.rev ?? 0) + 1 };
  }
  return { state, changed: (state.rev ?? 0) !== (before.rev ?? 0), error };
}

/** Safety: if auction stalls with empty pile but open slots, autofill. */
export function ensureProgress(state: AuctionState, at?: number): AuctionState {
  state = normalizeAuctionState(state);
  const t = nowMs(at);
  if (state.phase === "complete") return state;
  if (eitherNeedsPlace(state)) return state;
  if (state.phase === "bidding" || state.phase === "recycle") {
    if (t >= state.lotEndsAt) return resolveLotTimer(state, t);
  }
  if (!state.pile.length && !bothFull(state) && !eitherNeedsPlace(state)) {
    const next = cloneState(state);
    autoFill(next);
    next.phase = "complete";
    return next;
  }
  return state;
}
