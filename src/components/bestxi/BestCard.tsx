import { CARD_BG, CardFace, TIER_INK, type CardInk } from "@/components/AuctionPlayerCard";
import { KEEPER_LABELS, OUTFIELD_LABELS, auctionClub } from "@/game/auction";
import { clubNow, noClub } from "@/game/bestxi/now";
import type { BestPlayer } from "@/game/bestxi/pool";
import type { BestTeam, Kind } from "@/game/bestxi/teams";

const ART: Record<Kind, string> = {
  club: "/assets/bestxi/cards/club.webp",
  nation: "/assets/bestxi/cards/nation.webp",
  league: CARD_BG.legendary,
};
const INK: Record<Kind, CardInk> = {
  club: TIER_INK.excellent,
  league: TIER_INK.legendary,
  nation: {
    ovr: "text-[#fffdf4]",
    pos: "text-[#fffdf4]",
    name: "text-[#ffeeb8]",
    stat: "text-[#fff6dc]",
    plate: "border-[#c9a13b] bg-[#14296a]",
    shadow: "drop-shadow-[0_1px_2px_rgba(8,18,60,0.95)]",
  },
};

/** One Best XI card. Club cards carry that club's badge, the others his club today. */
export function BestCard({
  player,
  team,
  className = "w-full",
}: {
  player: BestPlayer;
  team: BestTeam;
  className?: string;
}) {
  const keeper = player.positions[0] === "GK";
  const labels = keeper ? KEEPER_LABELS : OUTFIELD_LABELS;
  return (
    <CardFace
      art={ART[team.kind]}
      ink={INK[team.kind]}
      rating={player.ovr}
      position={player.positions[0]!}
      nation={player.nation}
      club={team.crest ? auctionClub(team.crest) : clubNow(player.id)}
      noClub={noClub(player.id)}
      portrait={player.portrait}
      name={player.short}
      fullName={player.name}
      stats={player.six.map((value, i) => ({ label: labels[i]!, value }))}
      className={className}
    />
  );
}
