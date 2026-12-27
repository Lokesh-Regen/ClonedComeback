import { Crest } from "@/components/Crest";
import type { Squad } from "@/game/engine";
import { auctionClubCores } from "@/game/auction/chemistry";
import { UCL_CLUB_BY_ID } from "@/game/ucl/data";

/** Club cores strip for Auction XI (in-position players only). */
export function AuctionClubCores({ squad }: { squad: Squad }) {
  const { active, potential } = auctionClubCores(squad);
  const shown = [...active, ...potential].slice(0, 8);
  const hidden = active.length + potential.length - shown.length;

  return (
    <div className="glass-card rounded-xl p-3">
      <p className="text-[9px] uppercase tracking-[0.3em] text-gold-soft/70">Club Cores</p>
      {shown.length === 0 ? (
        <p className="mt-2 text-[10px] text-muted-foreground/60">Link clubs in position</p>
      ) : (
        <div className="mt-1.5 space-y-[3px]">
          {shown.map((c) => {
            const club = UCL_CLUB_BY_ID[c.clubId];
            return (
              <div key={c.clubId} className="flex items-center gap-1.5 text-[11px] leading-tight">
                <Crest src={club?.crestAsset ?? ""} alt={club?.displayName ?? c.clubId} size={13} />
                <span className="min-w-0 flex-1 truncate text-foreground/85">
                  {club?.displayName ?? c.clubId}
                </span>
                <span className="shrink-0 text-gold">×{c.count}</span>
              </div>
            );
          })}
          {hidden > 0 && <p className="text-[9px] text-muted-foreground">+{hidden} more</p>}
        </div>
      )}
    </div>
  );
}
