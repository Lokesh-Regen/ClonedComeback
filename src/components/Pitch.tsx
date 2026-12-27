import { useMemo } from "react";
import { SLOTS, type SlotId, type Squad } from "@/game/engine";
import { Crest } from "@/components/Crest";
import { Flag } from "@/components/Flag";
import { representedSquadCrests } from "@/game/ucl/primary";
import { auctionSquadCrests, slotAccepts } from "@/game/auction/chemistry";
import { traitOf } from "@/game/ucl/traits";

export function Pitch({
  squad,
  compact = false,
  badges,
  ucl = false,
  auction = false,
  placeableSlots,
  onSlotClick,
}: {
  squad: Squad;
  compact?: boolean;
  badges?: Record<string, string>;
  ucl?: boolean;
  /** Auction XI: in-position club crests, OOP nation flags. */
  auction?: boolean;
  /** Empty slots the user may tap to place a won player. */
  placeableSlots?: SlotId[];
  onSlotClick?: (slot: SlotId) => void;
}) {
  const squadKey = useMemo(
    () => SLOTS.map((s) => squad[s.id]?.id ?? "").join(","),
    [squad],
  );
  const crests = useMemo(() => {
    if (auction) return auctionSquadCrests(squad);
    if (ucl) return representedSquadCrests(squad);
    return {};
  }, [auction, ucl, squadKey, squad]);
  const placeSet = useMemo(() => new Set(placeableSlots ?? []), [placeableSlots]);
  return (
    <div
      className={`relative w-full overflow-hidden rounded-xl border border-border ${compact ? "aspect-[3/4]" : "aspect-[3/4] sm:aspect-[4/5]"}`}
      style={{
        background:
          "repeating-linear-gradient(180deg, oklch(0.49 0.125 149) 0 10%, oklch(0.455 0.118 149) 10% 20%)",
      }}
    >
      <svg
        viewBox="0 0 300 400"
        preserveAspectRatio="none"
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 h-full w-full"
        fill="none"
        stroke="#fbfaf4"
        strokeOpacity="0.5"
        strokeWidth="1.5"
      >
        <path d="M10 10H290V390H10ZM10 200H290M75 10V68H225V10M115 10V30H185V10M75 390V332H225V390M115 390V370H185V390" />
        <circle cx="150" cy="200" r="38" />
        <path d="M122 68A34 34 0 0 0 178 68M122 332A34 34 0 0 1 178 332" />
      </svg>
      {SLOTS.map((s) => {
        const p = squad[s.id];
        const crest = p && (ucl || auction) ? crests[p.id] : null;
        const oop = Boolean(p && auction && !slotAccepts(s.id, p));
        const canPlace = !p && placeSet.has(s.id);
        return (
          <div
            key={s.id}
            className="absolute -translate-x-1/2 -translate-y-1/2 text-center"
            style={{ left: `${s.x}%`, top: `${s.y}%`, width: compact ? "26%" : "22%" }}
          >
            <button
              type="button"
              disabled={!canPlace || !onSlotClick}
              onClick={() => onSlotClick?.(s.id)}
              className={`mx-auto flex items-center justify-center rounded-full border text-[10px] font-semibold transition-all ${
                p
                  ? oop
                    ? "border-destructive/70 bg-background"
                    : "border-gold/60 bg-background"
                  : canPlace
                    ? "border-gold bg-gold/25 shadow-[0_0_12px_oklch(0.75_0.12_85/0.35)]"
                    : "border-dashed border-white/60 bg-background/55"
              } ${compact ? "h-7 w-7" : "h-9 w-9"} ${canPlace ? "cursor-pointer" : ""}`}
            >
              {p ? (
                crest ? (
                  <Crest src={crest} alt={p.club} size={compact ? 16 : 20} />
                ) : ucl && !auction ? (
                  s.label
                ) : (
                  <Flag nation={p.nation} size={compact ? 16 : 20} />
                )
              ) : (
                s.label
              )}
            </button>
            {p && (
              <div className="mt-1 truncate text-[10px] leading-tight font-semibold text-foreground sm:text-[11px]">
                {p.name.split(" ").slice(-1)[0]}
                {ucl && traitOf(p)?.emoji}
              </div>
            )}
            {p && badges?.[p.id] && (
              <div className="text-[9px] leading-tight sm:text-[11px]">{badges[p.id]}</div>
            )}
          </div>
        );
      })}
    </div>
  );
}
