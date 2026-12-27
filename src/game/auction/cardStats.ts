import type { SlotId } from "@/game/engine";
import type { AuctionPlayer } from "./types";

export type AuctionCardFaceStats = {
  pac: number;
  sho: number;
  pas: number;
  dri: number;
  def: number;
  phy: number;
};

/** Outfield stat skew by authored pool slot (sums ~0). */
const SLOT_SKEW: Record<SlotId, AuctionCardFaceStats> = {
  GK: { pac: -14, sho: -22, pas: -6, dri: -14, def: -10, phy: 2 },
  LB: { pac: 5, sho: -6, pas: 3, dri: 2, def: 4, phy: 1 },
  LCB: { pac: -6, sho: -8, pas: -2, dri: -4, def: 10, phy: 6 },
  RCB: { pac: -6, sho: -8, pas: -2, dri: -4, def: 10, phy: 6 },
  RB: { pac: 5, sho: -6, pas: 3, dri: 2, def: 4, phy: 1 },
  CDM: { pac: -1, sho: -4, pas: 4, dri: 0, def: 8, phy: 5 },
  LCM: { pac: 0, sho: 1, pas: 7, dri: 4, def: -2, phy: 0 },
  RCM: { pac: 0, sho: 1, pas: 7, dri: 4, def: -2, phy: 0 },
  LW: { pac: 5, sho: 3, pas: 2, dri: 8, def: -8, phy: -2 },
  RW: { pac: 5, sho: 3, pas: 2, dri: 8, def: -8, phy: -2 },
  ST: { pac: 2, sho: 10, pas: -2, dri: 4, def: -10, phy: 4 },
};

function clampStat(n: number): number {
  return Math.max(40, Math.min(99, Math.round(n)));
}

/** Six face stats that fit the player’s role; overall (`ovr`) stays on the card as authored. */
export function auctionCardFaceStats(player: AuctionPlayer): AuctionCardFaceStats {
  const skew = SLOT_SKEW[player.slotGroup];
  const ovr = player.ovr;
  let stats: AuctionCardFaceStats = {
    pac: clampStat(ovr + skew.pac),
    sho: clampStat(ovr + skew.sho),
    pas: clampStat(ovr + skew.pas),
    dri: clampStat(ovr + skew.dri),
    def: clampStat(ovr + skew.def),
    phy: clampStat(ovr + skew.phy),
  };
  // ST/LW/RW refinements from multi-position forwards
  if (player.positions.includes("ST") && player.slotGroup !== "ST") {
    stats.sho = clampStat(stats.sho + 2);
  }
  if (player.positions.includes("GK")) {
    stats = {
      pac: clampStat(ovr - 18),
      sho: clampStat(ovr - 28),
      pas: clampStat(ovr - 8),
      dri: clampStat(ovr - 18),
      def: clampStat(ovr - 12),
      phy: clampStat(ovr + 4),
    };
  }
  return stats;
}