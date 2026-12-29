import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AuctionPlayerCard } from "@/components/AuctionPlayerCard";
import { ClubBadge } from "@/components/ClubBadge";
import { Pitch } from "@/components/Pitch";
import { Shell, Stat } from "@/components/GameUI";
import {
  AUCTION_PLAYER_BY_ID,
  auctionClub,
  auctionLotChemPreview,
  auctionStrengthOf,
  auctionSyncSignature,
  auctionView,
  auctionSeats,
  isPeleIconChem,
  placeWonPlayer,
  playerCountOf,
  raiseBid,
  skipLot,
  takeCurrentLotOnSlot,
  type AuctionAction,
  type AuctionPlayer,
  type AuctionSide,
  type AuctionState,
} from "@/game/auction";
import { auctionSeatNames } from "@/lib/auctionRoom";
import { SLOTS, type SlotId, type Squad } from "@/game/engine";
import {
  auctionBid,
  auctionBidAs,
  auctionPlace,
  auctionPlaceAs,
  auctionSkip,
  auctionSkipAs,
  auctionTakeLot,
  auctionTakeLotAs,
  fetchAuctionSnapshot,
  getDeviceId,
  type AuctionUpdate,
  type Room,
} from "@/lib/multiplayer";
import { aiAuctionCommand, aiAuctionRoomSeed } from "@/game/ai/auctionMove";
import { aiDeviceForSide, roomHasAiOpponent } from "@/lib/aiOpponent";

const RAISES = [1, 5, 10] as const;
type Raise = (typeof RAISES)[number];
type Move = { move: AuctionAction; send: () => Promise<AuctionUpdate> };

function posLabel(p: AuctionPlayer) {
  return p.positions.join("/");
}

const LotTimerText = memo(function LotTimerText({
  lotEndsAt,
  clock,
}: {
  lotEndsAt: number;
  clock: () => number;
}) {
  const read = () => Math.max(0, Math.ceil((lotEndsAt - clock()) / 1000));
  const [secondsLeft, setSecondsLeft] = useState(read);
  useEffect(() => {
    const tick = () => setSecondsLeft(read());
    tick();
    const id = window.setInterval(tick, 200);
    return () => window.clearInterval(id);
  }, [lotEndsAt, clock]);
  return (
    <p className="font-display text-5xl font-bold tabular-nums text-gold">{secondsLeft}</p>
  );
});

const AuctionLotCard = memo(function AuctionLotCard({
  lot,
  squad,
  pileRemaining,
  lotEndsAt,
  highBid,
  highBidder,
  seatNames,
  side,
  activeSeats,
  skips,
  canBid,
  canSkip,
  canTakeLot,
  myBudget,
  clock,
  onBid,
  onSkip,
}: {
  lot: AuctionPlayer;
  squad: Squad;
  pileRemaining: number;
  lotEndsAt: number;
  highBid: number;
  highBidder: AuctionSide | null;
  seatNames: Record<AuctionSide, string>;
  side: AuctionSide;
  activeSeats: AuctionSide[];
  skips: Record<AuctionSide, boolean>;
  canBid: boolean;
  canSkip: boolean;
  canTakeLot: boolean;
  myBudget: number;
  clock: () => number;
  onBid: (raise: Raise) => void;
  onSkip: () => void;
}) {
  const chem = useMemo(() => auctionLotChemPreview(lot, squad), [lot, squad]);
  const leading =
    highBid > 0 && highBidder ? (highBidder === side ? "you" : "opp") : "none";

  const bidBoxClass =
    leading === "you"
      ? "border-emerald-500/70 bg-emerald-950/40"
      : leading === "opp"
        ? "border-destructive/70 bg-destructive/15"
        : "border-border bg-panel";

  return (
    <div className="glass-card rounded-xl p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-xs uppercase tracking-[0.04em] text-muted-foreground">
          Current lot · {pileRemaining} left
        </p>
        <div className="text-right">
          <p className="text-xs uppercase tracking-[0.04em] text-muted-foreground">
            {canTakeLot ? "Solo finish" : "Timer"}
          </p>
          {canTakeLot ? (
            <p className="font-display text-5xl font-bold tabular-nums text-gold">—</p>
          ) : (
            <LotTimerText lotEndsAt={lotEndsAt} clock={clock} />
          )}
        </div>
      </div>

      <div className="mt-4 flex gap-4">
        <AuctionPlayerCard player={lot} size="lg" />
        <div className="min-w-0 flex-1">
          <h2 className="font-display text-3xl font-bold leading-[0.95] text-foreground [overflow-wrap:anywhere]">
            {lot.name}
          </h2>
          <p className="mt-2 font-display text-2xl font-semibold tabular-nums text-gold">
            {lot.ovr}{" "}
            <span className="text-base font-medium tracking-[0.04em] text-foreground/90">
              {posLabel(lot)}
            </span>
          </p>
          <p className="mt-1 text-xs leading-snug text-muted-foreground">
            {lot.club}, {lot.season}
          </p>

          <p className="mt-4 text-xs text-muted-foreground">Clubs</p>
          <ul className="mt-1.5 flex flex-wrap gap-1.5">
            {lot.careerClubIds.map((clubId) => {
              const club = auctionClub(clubId);
              if (!club) return null;
              const mult = chem.links.find((l) => l.clubId === clubId)?.mult ?? 1;
              const linked = mult >= 2;
              return (
                <li
                  key={clubId}
                  title={linked ? `${club.displayName}, chemistry ×${mult}` : club.displayName}
                  className={`relative flex h-9 w-9 items-center justify-center rounded-full border ${
                    linked ? "border-gold bg-gold/15" : "border-border/60 bg-panel"
                  }`}
                >
                  <ClubBadge club={club} size={22} glow={linked} />
                  {linked ? (
                    <span className="absolute -right-1 -bottom-1 rounded-full bg-gold px-1 font-display text-xs font-bold leading-4 tabular-nums text-primary-foreground">
                      ×{mult}
                    </span>
                  ) : null}
                </li>
              );
            })}
          </ul>

          <p className="mt-3 text-xs leading-snug text-muted-foreground">
            {!chem.canPlayInPosition ? (
              "Out of position: no chemistry"
            ) : isPeleIconChem(lot) ? (
              <>
                Icon chemistry, always <span className="text-gold">×6</span>
              </>
            ) : chem.highlight.length > 0 ? (
              <>
                Best chemistry <span className="text-gold">×{chem.highlight[0]!.mult}</span>
              </>
            ) : (
              "No chemistry links yet"
            )}
          </p>
        </div>
      </div>

      {canTakeLot ? (
        <p className="mt-4 rounded-lg border border-gold/40 bg-gold/10 px-3 py-2.5 text-[12px] leading-snug text-foreground/90">
          Tap an empty position to sign this player (free), or Skip for the next lot.
        </p>
      ) : (
        <div className={`mt-4 rounded-lg border px-3 py-2.5 ${bidBoxClass}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-xs uppercase tracking-[0.04em] text-muted-foreground">High bid</p>
            <p className="font-display text-2xl font-bold tabular-nums">
              {highBid > 0 ? `€${highBid}m` : "No bids yet"}
              {highBidder && (
                <span className="ml-2 text-[13px] font-medium uppercase tracking-[0.04em] text-muted-foreground">
                  · {highBidder === side ? "You" : seatNames[highBidder]}
                </span>
              )}
            </p>
          </div>
        </div>
      )}

      {/* Keeps its height when empty, so the buttons below never move under a finger. */}
      <div className="mt-3 flex min-h-[30px] flex-wrap items-center gap-2 text-[13px]">
        {skips[side] && canSkip ? (
          <p className="font-semibold text-gold">Press Skip again to end the countdown.</p>
        ) : (
          activeSeats
            .filter((s) => skips[s])
            .map((s) => (
              <span
                key={s}
                className="rounded-md border border-border px-2 py-1 text-muted-foreground"
              >
                {s === side ? "You" : seatNames[s]} skipped
              </span>
            ))
        )}
      </div>

      <div className={`mt-4 grid gap-2 ${canTakeLot ? "grid-cols-1" : "grid-cols-4"}`}>
        {!canTakeLot &&
          RAISES.map((inc) => {
            const disabled = !canBid || highBid + inc > myBudget;
            return (
              <button
                key={inc}
                type="button"
                disabled={disabled}
                onClick={() => onBid(inc)}
                className="btn-gold rounded-md py-3 text-[13px] font-bold uppercase disabled:opacity-40"
              >
                +€{inc}m
              </button>
            );
          })}
        <button
          type="button"
          disabled={!canSkip}
          onClick={onSkip}
          className="btn-ghost-gold rounded-md py-3 text-[13px] font-medium uppercase disabled:opacity-40"
        >
          Skip
        </button>
      </div>
    </div>
  );
});

export function MultiplayerAuction({
  room,
  myName,
  onComplete,
}: {
  room: Room;
  myName: string;
  onComplete: () => void;
}) {
  const seatNames = useMemo(() => auctionSeatNames(room), [room]);
  /** What is on screen: the server's state, or our own move until the server confirms it. */
  const [state, setState] = useState<AuctionState | null>(null);
  const [side, setSide] = useState<AuctionSide>("host");
  const [error, setError] = useState<string | null>(null);
  const confirmed = useRef<AuctionState | null>(null);
  const sending = useRef(false);
  const queued = useRef<Move | null>(null);
  const offset = useRef(0);
  const clock = useCallback(() => Date.now() + offset.current, []);
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const show = useCallback((next: AuctionState) => {
    setState((shown) =>
      shown && auctionSyncSignature(shown) === auctionSyncSignature(next) ? shown : next,
    );
  }, []);

  const accept = useCallback(
    (update: AuctionUpdate) => {
      const next = update.state;
      if (!next || !update.side) return;
      // Replies can arrive out of order; never go back to an older state.
      if (confirmed.current && (next.rev ?? 0) < (confirmed.current.rev ?? 0)) return;
      confirmed.current = next;
      if (update.now) offset.current = update.now - Date.now();
      setSide(update.side);
      show(next);
      if (next.phase === "complete") onCompleteRef.current();
    },
    [show],
  );

  const refresh = useCallback(async () => {
    const update = await fetchAuctionSnapshot(room.id, room.generation);
    // Our own move is on its way: its reply is newer than this one.
    if (!sending.current) accept(update);
  }, [room.id, room.generation, accept]);

  useEffect(() => {
    void refresh();
    const now = () => {
      if (!sending.current && !document.hidden) void refresh();
    };
    const poll = setInterval(now, 1000);
    document.addEventListener("visibilitychange", now);
    return () => {
      clearInterval(poll);
      document.removeEventListener("visibilitychange", now);
    };
  }, [refresh]);

  const aiHost = room.host_device === getDeviceId() && roomHasAiOpponent(room);
  const aiStepping = useRef(false);
  useEffect(() => {
    if (!aiHost) return;
    let stop = false;
    const seed = aiAuctionRoomSeed(room.id, room.generation);
    const tick = async () => {
      if (stop || aiStepping.current || sending.current) return;
      const snap = confirmed.current;
      if (!snap) return;
      const seats = auctionSeats(playerCountOf(snap));
      for (const aiSide of seats) {
        const dev = aiDeviceForSide(room, aiSide);
        if (!dev) continue;
        const cmd = aiAuctionCommand(snap, aiSide, seed, seatNames[aiSide]);
        if (!cmd) continue;
        aiStepping.current = true;
        try {
          if (cmd.kind === "bid") {
            await auctionBidAs(dev, room.id, room.generation, {
              lot: cmd.lot,
              seen: cmd.seen,
              raise: cmd.raise,
            });
          } else if (cmd.kind === "skip") {
            await auctionSkipAs(dev, room.id, room.generation, cmd.lot);
          } else if (cmd.kind === "place") {
            await auctionPlaceAs(dev, room.id, room.generation, cmd.slot);
          } else if (cmd.kind === "take") {
            await auctionTakeLotAs(dev, room.id, room.generation, cmd.slot);
          }
          await refresh();
        } finally {
          aiStepping.current = false;
        }
        break;
      }
    };
    const id = setInterval(() => void tick(), 500);
    return () => {
      stop = true;
      clearInterval(id);
    };
  }, [aiHost, room, refresh, seatNames]);

  // Ask for the result the moment the countdown ends instead of waiting for the next poll.
  const lotEndsAt = state?.lotEndsAt;
  const counting = state?.phase === "bidding" || state?.phase === "recycle";
  useEffect(() => {
    if (!lotEndsAt || !counting) return;
    const id = setTimeout(() => void refresh(), Math.max(0, lotEndsAt - clock()) + 60);
    return () => clearTimeout(id);
  }, [lotEndsAt, counting, clock, refresh]);

  const view = useMemo(() => (state ? auctionView(state, side) : null), [state, side]);
  const activeSeats = useMemo(
    () => (state ? auctionSeats(playerCountOf(state)) : auctionSeats(room.auction_player_count ?? 2)),
    [state, room.auction_player_count],
  );
  const myStrength = useMemo(
    () => (view ? auctionStrengthOf(view.mySquad) : null),
    [view],
  );
  const unplacedId = view?.unplaced ?? null;
  const unplaced = unplacedId ? AUCTION_PLAYER_BY_ID[unplacedId] : null;
  const soloFinish = Boolean(view?.canTakeLot);
  const placeable = useMemo(() => {
    if (!view) return [];
    if (unplaced || soloFinish) {
      return SLOTS.filter((s) => !view.mySquad[s.id]).map((s) => s.id);
    }
    return [];
  }, [unplaced, soloFinish, view]);

  /** Show the move at once, send it, then settle on whatever the server says. */
  const run = useCallback(
    async (move: AuctionAction, send: () => Promise<AuctionUpdate>) => {
      if (sending.current) {
        // A press while the last one is still travelling goes next instead of getting lost.
        queued.current = { move, send };
        return;
      }
      sending.current = true;
      let lost = false;
      let next: Move | null = { move, send };
      while (next) {
        setError(null);
        const guess = confirmed.current && next.move(confirmed.current, side);
        if (guess?.ok) show(guess.state);
        const reply = await next.send();
        if (reply.error) setError(reply.error);
        if (reply.state) accept(reply);
        else if (confirmed.current) show(confirmed.current);
        lost = !reply.state;
        next = queued.current;
        queued.current = null;
      }
      sending.current = false;
      if (lost) void refresh();
    },
    [side, show, accept, refresh],
  );

  /** A nervous double tap counts once: it must not raise your own bid or skip the next player. */
  const lastPress = useRef(0);
  const doubleTap = () => {
    const now = performance.now();
    if (now - lastPress.current < 400) return true;
    lastPress.current = now;
    return false;
  };

  const lotId = view?.lot?.id;
  const onBid = useCallback(
    (raise: Raise) => {
      if (!lotId || !state || doubleTap()) return;
      const seen = state.highBid;
      void run(
        (s, me) => raiseBid(s, me, lotId, seen, raise, clock()),
        () => auctionBid(room.id, room.generation, { lot: lotId, seen, raise }),
      );
    },
    [lotId, state, run, clock, room.id, room.generation],
  );
  const onSkip = useCallback(() => {
    if (!lotId || doubleTap()) return;
    void run(
      (s, me) => skipLot(s, me, clock()),
      () => auctionSkip(room.id, room.generation, lotId),
    );
  }, [lotId, run, clock, room.id, room.generation]);

  const onSlotClick = useCallback(
    (slot: SlotId) => {
      if (unplaced) {
        void run(
          (s, me) => placeWonPlayer(s, me, slot, clock()),
          () => auctionPlace(room.id, room.generation, slot),
        );
      } else if (soloFinish) {
        void run(
          (s, me) => takeCurrentLotOnSlot(s, me, slot, clock()),
          () => auctionTakeLot(room.id, room.generation, slot),
        );
      }
    },
    [unplaced, soloFinish, run, clock, room.id, room.generation],
  );

  if (!view || !state) {
    return (
      <Shell>
        <p className="text-xs uppercase tracking-[0.04em] text-muted-foreground">
          Opening auction…
        </p>
      </Shell>
    );
  }

  const lot = view.lot;
  const bidding = view.phase === "bidding" || view.phase === "recycle";

  return (
    <Shell>
      <div className="animate-screen space-y-4">
        <div className="flex items-end justify-between gap-3">
          <div>
            <p className="text-xs uppercase tracking-[0.04em] text-gold-soft/70">Auction XI</p>
            <h1 className="font-display text-4xl font-bold text-foreground">{myName}</h1>
            <p className="text-[13px] text-muted-foreground">
              {activeSeats.length} players · {view.pileRemaining} lots left
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs uppercase tracking-[0.04em] text-muted-foreground">Budget</p>
            <p className="font-display text-4xl font-bold text-gold tabular-nums">
              €{view.myBudget}m
            </p>
          </div>
        </div>

        {unplaced ? (
          <div className="glass-card rounded-xl border border-gold/40 p-4">
            <div className="flex items-start gap-3">
              <AuctionPlayerCard player={unplaced} size="md" />
              <div className="min-w-0">
                <p className="text-xs uppercase tracking-[0.04em] text-gold">Place your player</p>
                <p className="mt-1 font-display text-4xl font-bold">{unplaced.name}</p>
                <p className="mt-1 font-display text-2xl text-gold">
                  {unplaced.ovr}{" "}
                  <span className="text-base text-foreground/90">{posLabel(unplaced)}</span>
                </p>
                <p className="mt-1 text-[13px] text-muted-foreground">Tap an empty slot on the pitch</p>
              </div>
            </div>
          </div>
        ) : lot && bidding ? (
          <AuctionLotCard
            lot={lot}
            squad={view.mySquad}
            pileRemaining={view.pileRemaining}
            lotEndsAt={view.lotEndsAt}
            highBid={view.highBid}
            highBidder={view.highBidder}
            seatNames={seatNames}
            side={side}
            activeSeats={activeSeats}
            skips={view.skips}
            canBid={view.canBid}
            canSkip={view.canSkip}
            canTakeLot={soloFinish}
            myBudget={view.myBudget}
            clock={clock}
            onBid={onBid}
            onSkip={onSkip}
          />
        ) : view.phase === "placing" ? (
          <div className="glass-card rounded-xl p-4 text-center text-sm text-muted-foreground">
            Waiting for {view.oppUnplaced ? "another player" : "placement"}…
          </div>
        ) : null}

        {error && <p className="text-center text-[12px] text-destructive">{error}</p>}

        <Pitch squad={view.mySquad} auction placeableSlots={placeable} onSlotClick={onSlotClick} />

        {myStrength && (
          <div className="grid grid-cols-2 gap-3">
            <Stat label="Rating" value={myStrength.rating} />
            <Stat label="Chem" value={myStrength.chem} />
          </div>
        )}
      </div>
    </Shell>
  );
}
