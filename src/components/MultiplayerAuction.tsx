import { memo, useCallback, useEffect, useMemo, useRef, useState } from "react";
import { AuctionPlayerCard } from "@/components/AuctionPlayerCard";
import { Crest } from "@/components/Crest";
import { Pitch } from "@/components/Pitch";
import { Shell, Stat } from "@/components/GameUI";
import {
  AUCTION_NATION_LINK_PREFIX,
  AUCTION_PLAYER_BY_ID,
  auctionLotChemPreview,
  auctionStrengthOf,
  auctionSyncSignature,
  auctionView,
  auctionSeats,
  isPeleIconChem,
  playerCountOf,
  type AuctionPlayer,
  type AuctionSide,
  type AuctionState,
} from "@/game/auction";
import { auctionSeatNames } from "@/lib/auctionRoom";
import { Flag } from "@/components/Flag";
import { SLOTS, type SlotId, type Squad } from "@/game/engine";
import { UCL_CLUB_BY_ID } from "@/game/ucl/data";
import {
  auctionBid,
  auctionPlace,
  auctionSkip,
  auctionTakeLot,
  fetchAuctionSnapshot,
  type Room,
} from "@/lib/multiplayer";

function posLabel(p: AuctionPlayer) {
  return p.positions.join("/");
}

const LotTimerText = memo(function LotTimerText({ lotEndsAt }: { lotEndsAt: number }) {
  const [secondsLeft, setSecondsLeft] = useState(() =>
    Math.max(0, Math.ceil((lotEndsAt - Date.now()) / 1000)),
  );
  useEffect(() => {
    const tick = () => setSecondsLeft(Math.max(0, Math.ceil((lotEndsAt - Date.now()) / 1000)));
    tick();
    const id = window.setInterval(tick, 1000);
    return () => window.clearInterval(id);
  }, [lotEndsAt]);
  return (
    <p className="font-display text-3xl font-bold tabular-nums text-gold">{secondsLeft}</p>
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
  canTakeLot,
  minBid,
  myBudget,
  busy,
  bidding,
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
  canTakeLot: boolean;
  minBid: number;
  myBudget: number;
  busy: boolean;
  bidding: boolean;
  onBid: (amount: number) => void;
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
        : "border-border bg-background/40";

  return (
    <div className="glass-card rounded-xl p-4">
      <div className="flex items-start justify-between gap-3">
        <p className="text-[9px] uppercase tracking-[0.3em] text-muted-foreground">
          Current lot · {pileRemaining} left
        </p>
        <div className="text-right">
          <p className="text-[9px] uppercase tracking-[0.3em] text-muted-foreground">
            {canTakeLot ? "Solo finish" : "Timer"}
          </p>
          {canTakeLot ? (
            <p className="font-display text-3xl font-bold tabular-nums text-gold">—</p>
          ) : (
            <LotTimerText lotEndsAt={lotEndsAt} />
          )}
        </div>
      </div>

      <div className="mt-4 grid grid-cols-[auto_1fr_auto] gap-3 sm:gap-4">
        <AuctionPlayerCard player={lot} size="lg" showClubCrest />
        <div className="min-w-0">
          <h2 className="font-display text-2xl font-bold leading-tight tracking-tight text-foreground sm:text-3xl">
            {lot.name}
          </h2>
          <p className="mt-2 font-display text-xl font-semibold tabular-nums text-gold">
            {lot.ovr}{" "}
            <span className="text-base font-medium tracking-[0.08em] text-foreground/90">
              {posLabel(lot)}
            </span>
          </p>
          <p className="mt-1 text-[10px] uppercase tracking-[0.25em] text-muted-foreground">
            {lot.club} · {lot.season}
          </p>

          {lot.clubIds.length > 0 ? (
            <div className="mt-3 flex flex-wrap gap-2">
              {lot.clubIds.map((clubId) => {
                const club = UCL_CLUB_BY_ID[clubId];
                const mult = chem.links.find((l) => l.clubId === clubId)?.mult ?? 1;
                return (
                  <div
                    key={clubId}
                    title={club?.displayName ?? clubId}
                    className={`flex h-9 w-9 items-center justify-center rounded-full border ${
                      mult >= 2 ? "border-gold/60 bg-gold/10" : "border-border/60 bg-background/50"
                    }`}
                  >
                    <Crest
                      src={club?.crestAsset ?? ""}
                      alt={club?.displayName ?? clubId}
                      size={22}
                      glow={mult >= 2}
                    />
                  </div>
                );
              })}
            </div>
          ) : isPeleIconChem(lot) ? (
            <div className="mt-3 flex items-center gap-2">
              <div className="flex h-9 w-9 items-center justify-center rounded-full border border-gold/50 bg-gold/10">
                <Flag nation={lot.nation} size={22} />
              </div>
              <p className="text-[10px] leading-snug text-muted-foreground">
                Icon chem — fixed <span className="text-gold">×6</span> (Pelé, no EU club pool)
              </p>
            </div>
          ) : (
            <p className="mt-3 text-[11px] text-muted-foreground/70">
              No EU top-flight crests in pool for this legend
            </p>
          )}
        </div>

        <div className="flex w-[4.5rem] flex-col items-end gap-2 sm:w-20">
          <p className="text-[9px] uppercase tracking-[0.3em] text-muted-foreground">Chem</p>
          {!chem.canPlayInPosition ? (
            <p className="text-right text-[11px] leading-snug text-muted-foreground">OOP only</p>
          ) : chem.highlight.length === 0 ? (
            <p className="text-right text-[11px] leading-snug text-muted-foreground">
              {isPeleIconChem(lot) ? "—" : "No links"}
            </p>
          ) : (
            chem.highlight.slice(0, 4).map((l) => {
              const isNation = l.clubId.startsWith(AUCTION_NATION_LINK_PREFIX);
              const nation = isNation ? l.clubId.slice(AUCTION_NATION_LINK_PREFIX.length) : null;
              return (
                <div key={l.clubId} className="flex flex-col items-end gap-0.5">
                  {isNation && nation ? <Flag nation={nation} size={16} /> : null}
                  <span className="font-display text-xl font-bold tabular-nums text-gold sm:text-2xl">
                    ×{l.mult}
                  </span>
                </div>
              );
            })
          )}
        </div>
      </div>

      {canTakeLot ? (
        <p className="mt-4 rounded-lg border border-gold/40 bg-gold/10 px-3 py-2.5 text-[12px] leading-snug text-foreground/90">
          Tap an empty position to sign this player (free), or Skip for the next lot.
        </p>
      ) : (
        <div className={`mt-4 rounded-lg border px-3 py-2.5 ${bidBoxClass}`}>
          <div className="flex flex-wrap items-center justify-between gap-2">
            <p className="text-[10px] uppercase tracking-[0.25em] text-muted-foreground">High bid</p>
            <p className="font-display text-xl font-bold tabular-nums">
              €{highBid}m
              {highBidder && (
                <span className="ml-2 text-[11px] font-medium uppercase tracking-[0.15em] text-muted-foreground">
                  · {highBidder === side ? "You" : seatNames[highBidder]}
                </span>
              )}
            </p>
          </div>
          {highBid === 0 && (
            <p className="mt-1 text-[11px] text-muted-foreground">Open at €{minBid}m</p>
          )}
        </div>
      )}

      <div className="mt-3 flex flex-wrap gap-2 text-[11px]">
        {activeSeats
          .filter((s) => skips[s])
          .map((s) => (
            <span
              key={s}
              className="rounded-md border border-border px-2 py-1 text-muted-foreground"
            >
              {s === side ? "You" : seatNames[s]} skipped
            </span>
          ))}
      </div>

      <div className={`mt-4 grid gap-2 ${canTakeLot ? "grid-cols-1" : "grid-cols-4"}`}>
        {!canTakeLot &&
          [1, 5, 10].map((inc) => {
            const amount = highBid + inc;
            const disabled = busy || !canBid || amount > myBudget;
            return (
              <button
                key={inc}
                type="button"
                disabled={disabled}
                onClick={() => onBid(amount)}
                className="btn-gold rounded-md py-3 text-[11px] font-bold uppercase disabled:opacity-40"
              >
                +€{inc}m
              </button>
            );
          })}
        <button
          type="button"
          disabled={busy || skips[side] || !bidding}
          onClick={onSkip}
          className="btn-ghost-gold rounded-md py-3 text-[11px] font-medium uppercase disabled:opacity-40"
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
  const [state, setState] = useState<AuctionState | null>(null);
  const [side, setSide] = useState<AuctionSide>("host");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const busyRef = useRef(false);
  const syncSigRef = useRef("");
  const onCompleteRef = useRef(onComplete);
  onCompleteRef.current = onComplete;

  const applyState = useCallback((next: AuctionState, nextSide: AuctionSide) => {
    const sig = auctionSyncSignature(next);
    if (sig !== syncSigRef.current) {
      syncSigRef.current = sig;
      setState(next);
    }
    setSide(nextSide);
  }, []);

  const refresh = useCallback(async () => {
    const snap = await fetchAuctionSnapshot(room.id, room.generation);
    if (!snap) return;
    applyState(snap.state, snap.side);
    if (snap.state.phase === "complete" || snap.room.status === "drafting") {
      onCompleteRef.current();
    }
  }, [room.id, room.generation, applyState]);

  useEffect(() => {
    busyRef.current = busy;
  }, [busy]);

  useEffect(() => {
    void refresh();
    const poll = setInterval(() => {
      if (busyRef.current || document.hidden) return;
      void refresh().catch(() => undefined);
    }, 1400);
    return () => clearInterval(poll);
  }, [refresh]);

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

  const run = useCallback(
    async (fn: () => Promise<{ error?: string; state?: AuctionState }>) => {
      setBusy(true);
      setError(null);
      try {
        const res = await fn();
        if (res.error) setError(res.error);
        if (res.state) {
          applyState(res.state, side);
          if (res.state.phase === "complete") onCompleteRef.current();
        } else await refresh();
      } finally {
        setBusy(false);
      }
    },
    [applyState, refresh, side],
  );

  const onSlotClick = useCallback(
    (slot: SlotId) => {
      if (unplaced) {
        void run(() => auctionPlace(room.id, room.generation, slot));
        return;
      }
      if (soloFinish) {
        void run(() => auctionTakeLot(room.id, room.generation, slot));
      }
    },
    [unplaced, soloFinish, run, room.id, room.generation],
  );

  if (!view || !state) {
    return (
      <Shell>
        <p className="text-[10px] uppercase tracking-[0.3em] text-muted-foreground">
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
            <p className="text-[9px] uppercase tracking-[0.35em] text-gold-soft/70">Auction XI</p>
            <h1 className="font-display text-2xl font-bold text-foreground">{myName}</h1>
            <p className="text-[11px] text-muted-foreground">
              {activeSeats.length} players · {view.pileRemaining} lots left
            </p>
          </div>
          <div className="text-right">
            <p className="text-[9px] uppercase tracking-[0.3em] text-muted-foreground">Budget</p>
            <p className="font-display text-2xl font-bold text-gold tabular-nums">
              €{view.myBudget}m
            </p>
          </div>
        </div>

        {unplaced ? (
          <div className="glass-card rounded-xl border border-gold/40 p-4">
            <div className="flex items-start gap-3">
              <AuctionPlayerCard player={unplaced} size="md" />
              <div className="min-w-0">
                <p className="text-[9px] uppercase tracking-[0.3em] text-gold">Place your player</p>
                <p className="mt-1 font-display text-2xl font-bold">{unplaced.name}</p>
                <p className="mt-1 font-display text-xl text-gold">
                  {unplaced.ovr}{" "}
                  <span className="text-base text-foreground/90">{posLabel(unplaced)}</span>
                </p>
                <p className="mt-1 text-[11px] text-muted-foreground">Tap an empty slot on the pitch</p>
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
            canTakeLot={soloFinish}
            minBid={view.minBid}
            myBudget={view.myBudget}
            busy={busy}
            bidding={bidding}
            onBid={(amount) => void run(() => auctionBid(room.id, room.generation, amount))}
            onSkip={() => void run(() => auctionSkip(room.id, room.generation))}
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
