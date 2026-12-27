import { useState } from "react";
import { Flag } from "@/components/Flag";
import { Crest } from "@/components/Crest";
import { UCL_CLUB_BY_ID } from "@/game/ucl/data";
import {
  AUCTION_CARD_LAYOUT,
  AUCTION_PORTRAIT_CLIP,
  auctionCardSurname,
  boxStyle,
  type AuctionPlayer,
  type AuctionTier,
} from "@/game/auction";

const CARD_BG: Record<AuctionTier, string> = {
  legendary: "/assets/auction/cards/legendary.png",
  excellent: "/assets/auction/cards/excellent.png",
  good: "/assets/auction/cards/good.png",
  average: "/assets/auction/cards/average.png",
};

const SIZE_PX = {
  sm: { w: 92, h: 128 },
  md: { w: 128, h: 178 },
  lg: { w: 160, h: 224 },
} as const;

const TIER_INK: Record<
  AuctionTier,
  { ovr: string; pos: string; name: string; shadow: string }
> = {
  legendary: {
    ovr: "text-[#7a5a1c]",
    pos: "text-[#8a6824]",
    name: "text-[#5c4314]",
    shadow: "drop-shadow-[0_1px_0_rgba(255,255,255,0.35)]",
  },
  excellent: {
    ovr: "text-[#f0d78a]",
    pos: "text-[#e4c56a]",
    name: "text-[#f3dd96]",
    shadow: "drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]",
  },
  good: {
    ovr: "text-[#f0d78a]",
    pos: "text-[#e4c56a]",
    name: "text-[#f6e2a4]",
    shadow: "drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]",
  },
  average: {
    ovr: "text-[#f2f4f7]",
    pos: "text-[#d5dbe3]",
    name: "text-[#1f242b]",
    shadow: "drop-shadow-[0_1px_1px_rgba(0,0,0,0.35)]",
  },
};

export function AuctionPlayerCard({
  player,
  size = "md",
  showClubCrest = true,
}: {
  player: AuctionPlayer;
  size?: keyof typeof SIZE_PX;
  showClubCrest?: boolean;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const { w, h } = SIZE_PX[size];
  const layout = AUCTION_CARD_LAYOUT[player.tier];
  const ink = TIER_INK[player.tier];
  const pos = player.positions[0] ?? player.slotGroup;
  const surname = auctionCardSurname(player.name);
  const primaryClubId = player.clubIds[0];
  const primaryClub = primaryClubId ? UCL_CLUB_BY_ID[primaryClubId] : null;
  const footerClubs = player.clubIds
    .map((id) => UCL_CLUB_BY_ID[id])
    .filter((club): club is NonNullable<typeof club> => Boolean(club?.crestAsset))
    .slice(0, 5);

  const ovrSize = size === "lg" ? "text-[1.85rem]" : size === "md" ? "text-[1.35rem]" : "text-[1.05rem]";
  const posSize = size === "lg" ? "text-[0.72rem]" : size === "md" ? "text-[0.58rem]" : "text-[0.48rem]";
  const nameSize =
    surname.length > 12
      ? size === "lg"
        ? "text-[0.62rem]"
        : size === "md"
          ? "text-[0.5rem]"
          : "text-[0.4rem]"
      : size === "lg"
        ? "text-[0.78rem]"
        : size === "md"
          ? "text-[0.6rem]"
          : "text-[0.48rem]";
  const flagPx = size === "lg" ? 28 : size === "md" ? 20 : 14;
  const crestPx = size === "lg" ? 32 : size === "md" ? 22 : 16;
  const footerCrestPx = size === "lg" ? 22 : size === "md" ? 16 : 12;

  return (
    <div
      className="relative shrink-0 select-none overflow-hidden"
      style={{ width: w, height: h }}
    >
      <img
        src={CARD_BG[player.tier]}
        alt=""
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full object-fill"
      />

      <div
        className={`absolute z-20 flex flex-col items-start justify-start leading-none ${ink.ovr} ${ink.shadow}`}
        style={boxStyle(layout.rating)}
      >
        <span className={`font-display font-bold tabular-nums leading-none ${ovrSize}`}>
          {player.ovr}
        </span>
        <span className={`mt-[0.12rem] font-display font-bold uppercase tracking-[0.08em] ${posSize} ${ink.pos}`}>
          {pos}
        </span>
      </div>

      <div
        className="absolute z-20 overflow-hidden rounded-[2px]"
        style={boxStyle(layout.flag)}
      >
        <Flag
          nation={player.nation}
          size={flagPx}
          className="h-full w-full rounded-[2px] object-cover ring-0"
        />
      </div>

      {showClubCrest && primaryClub?.crestAsset ? (
        <div
          className="absolute z-20 flex items-center justify-center"
          style={boxStyle(layout.crest)}
        >
          <Crest src={primaryClub.crestAsset} alt="" size={crestPx} />
        </div>
      ) : null}

      <div
        className="absolute z-10 overflow-hidden"
        style={{
          ...boxStyle(layout.portrait),
          clipPath: AUCTION_PORTRAIT_CLIP,
          WebkitClipPath: AUCTION_PORTRAIT_CLIP,
        }}
      >
        {!imgFailed ? (
          <img
            src={player.portraitAsset}
            alt=""
            loading="lazy"
            onError={() => setImgFailed(true)}
            className="h-full w-full object-cover object-[50%_12%]"
            draggable={false}
          />
        ) : (
          <div className="flex h-full w-full items-center justify-center">
            <Flag nation={player.nation} size={flagPx} />
          </div>
        )}
      </div>

      <div
        className={`absolute z-20 flex items-center justify-center px-[4%] text-center font-display font-bold uppercase tracking-[0.14em] ${nameSize} ${ink.name} ${ink.shadow}`}
        style={boxStyle(layout.ribbon)}
        title={player.name}
      >
        <span className="line-clamp-1 w-full">{surname}</span>
      </div>

      {footerClubs.length > 0 ? (
        <div
          className="absolute z-20 flex items-center justify-center gap-[3%] overflow-hidden px-[2%]"
          style={boxStyle(layout.footer)}
        >
          {footerClubs.map((club) => (
            <Crest
              key={club.clubId}
              src={club.crestAsset}
              alt={club.displayName}
              size={footerCrestPx}
            />
          ))}
        </div>
      ) : null}
    </div>
  );
}
