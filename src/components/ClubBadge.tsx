import { Crest } from "@/components/Crest";
import { asset } from "@/lib/asset";
import type { AuctionClub } from "@/game/auction";

/** A club's crest, or a plain shield in its colours when we have no artwork for it. */
export function ClubBadge({
  club,
  size,
  glow = false,
}: {
  club: AuctionClub;
  size: number | string;
  glow?: boolean;
}) {
  if (club.crestAsset && typeof size === "number") {
    return <Crest src={club.crestAsset} alt={club.displayName} size={size} glow={glow} />;
  }
  if (club.crestAsset) {
    return (
      <img
        src={asset(club.crestAsset)}
        alt={club.displayName}
        draggable={false}
        // The pale edge keeps dark or red crests readable on dark and red cards.
        className="object-contain [filter:drop-shadow(0_0_0.5cqw_#fff)_drop-shadow(0_0_0.5cqw_rgba(255,255,255,0.7))]"
        style={{ width: size, height: size }}
      />
    );
  }
  const [background, ink] = club.colors;
  return (
    <svg
      viewBox="0 0 24 24"
      role="img"
      aria-label={club.displayName}
      className="shrink-0"
      style={{ width: size, height: size }}
    >
      <path
        d="M12 1 21.5 3.2V12.4C21.5 17.6 17.4 21 12 23.2 6.6 21 2.5 17.6 2.5 12.4V3.2Z"
        fill={background}
        stroke={ink}
        strokeWidth="1.2"
        strokeLinejoin="round"
      />
      <text
        x="12"
        y="14.6"
        textAnchor="middle"
        fill={ink}
        fontSize="9.5"
        fontWeight="800"
        className="font-display"
      >
        {club.code}
      </text>
    </svg>
  );
}
