import { useMemo } from "react";
import { Pitch } from "@/components/Pitch";
import { Section, Stat } from "@/components/GameUI";
import type { AuctionSide } from "@/game/auction";
import { auctionStrengthOf } from "@/game/auction";
import type { Squad } from "@/game/engine";

export function ManagerLineup({
  managerName,
  squad,
  you,
}: {
  managerName: string;
  squad: Squad;
  you?: boolean;
}) {
  const strength = useMemo(() => auctionStrengthOf(squad), [squad]);
  return (
    <div className="space-y-3">
      <p className="text-sm font-semibold text-foreground">
        {managerName}
        {you ? <span className="ml-1.5 text-gold">(you)</span> : null}
      </p>
      <Pitch squad={squad} auction />
      <div className="grid grid-cols-2 gap-3">
        <Stat label="Team Rating" value={strength.rating} />
        <Stat label="Chemistry" value={strength.chem} />
      </div>
    </div>
  );
}

/** Every auction manager's completed XI (pre-kickoff reveal). */
export function AuctionManagerLineups({
  names,
  squads,
  sides,
  me,
  sectionTitle = "All managers",
}: {
  names: Record<AuctionSide, string>;
  squads: Record<AuctionSide, Squad>;
  sides: AuctionSide[];
  me?: AuctionSide;
  sectionTitle?: string;
}) {
  const ordered = useMemo(() => {
    const rest = sides.filter((s) => s !== me);
    return me ? [me, ...rest] : sides;
  }, [sides, me]);

  return (
    <Section title={sectionTitle}>
      <div className="space-y-8">
        {ordered.map((side) => (
          <ManagerLineup
            key={side}
            managerName={names[side]}
            squad={squads[side]}
            you={side === me}
          />
        ))}
      </div>
    </Section>
  );
}