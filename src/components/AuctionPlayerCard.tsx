import { useState } from "react";
import { ClubBadge } from "@/components/ClubBadge";
import { asset } from "@/lib/asset";
import { Flag } from "@/components/Flag";
import {
  AUCTION_CARD_LAYOUT,
  AUCTION_PORTRAIT_CLIP,
  PORTRAIT_FOCUS,
  auctionCardStatRows,
  auctionCardSurname,
  auctionPlayerNow,
  boxStyle,
  portraitImageStyle,
  type AuctionPlayer,
  type AuctionTier,
} from "@/game/auction";

const CARD_BG: Record<AuctionTier, string> = {
  legendary: "/assets/auction/cards/legendary.png",
  excellent: "/assets/auction/cards/excellent.png",
  good: "/assets/auction/cards/good.png",
  average: "/assets/auction/cards/average.png",
};

const SIZE = {
  md: "w-[152px]",
  lg: "w-[168px] sm:w-[208px]",
} as const;

/** Text colours, and the plate behind "Retired" (it covers the shield printed on the red card). */
const TIER_INK: Record<
  AuctionTier,
  { ovr: string; pos: string; name: string; stat: string; plate: string; shadow: string }
> = {
  legendary: {
    ovr: "text-[#5c4314]",
    pos: "text-[#6d5019]",
    name: "text-[#4a350e]",
    stat: "text-[#4a350e]",
    plate: "border-[#a98a45] bg-[#f3eee2]",
    shadow: "",
  },
  excellent: {
    ovr: "text-[#f0d78a]",
    pos: "text-[#f0d78a]",
    name: "text-[#f3dd96]",
    stat: "text-[#f3e6bf]",
    plate: "border-[#6fc3d6] bg-[#10283a]",
    shadow: "drop-shadow-[0_1px_2px_rgba(0,0,0,0.65)]",
  },
  good: {
    ovr: "text-[#f0d78a]",
    pos: "text-[#f0d78a]",
    name: "text-[#f6e2a4]",
    stat: "text-[#f8e9c0]",
    plate: "border-[#d9b566] bg-[#4a0808]",
    shadow: "drop-shadow-[0_1px_2px_rgba(0,0,0,0.55)]",
  },
  average: {
    ovr: "text-[#ffffff]",
    pos: "text-[#ffffff]",
    name: "text-[#1f242b]",
    stat: "text-[#ffffff]",
    plate: "border-[#e2e5e8] bg-[#33383d]",
    shadow: "drop-shadow-[0_1px_1px_rgba(0,0,0,0.45)]",
  },
};

/**
 * Everything on the card is sized in cqw (1% of the card's width), so rating, photo and
 * stats keep their places on the printed template at any size.
 */
export function AuctionPlayerCard({
  player,
  size = "md",
}: {
  player: AuctionPlayer;
  size?: keyof typeof SIZE;
}) {
  const [failedSrc, setFailedSrc] = useState<string | null>(null);
  const layout = AUCTION_CARD_LAYOUT[player.tier];
  const ink = TIER_INK[player.tier];
  const surname = auctionCardSurname(player.name);
  const now = auctionPlayerNow(player);
  const focus = PORTRAIT_FOCUS[player.careerProfileId];
  const stats = auctionCardStatRows(player);

  return (
    <div
      className={`relative aspect-[746/1055] shrink-0 self-start select-none font-display [container-type:inline-size] ${SIZE[size]}`}
    >
      <img
        src={asset(CARD_BG[player.tier])}
        alt=""
        draggable={false}
        className="pointer-events-none absolute inset-0 h-full w-full"
      />

      <div
        className={`absolute flex flex-col items-center justify-between font-bold leading-none ${ink.shadow}`}
        style={boxStyle(layout.rating)}
      >
        <span className={`text-[17cqw] leading-[0.8] tabular-nums ${ink.ovr}`}>{player.ovr}</span>
        <span className={`text-[8cqw] leading-[0.8] ${ink.pos}`}>
          {player.positions[0] ?? player.slotGroup}
        </span>
      </div>

      <div className="absolute overflow-hidden" style={boxStyle(layout.flag)}>
        <Flag nation={player.nation} className="h-full w-full object-cover" />
      </div>

      <div
        className="absolute flex items-center justify-center"
        style={boxStyle(layout.crest)}
        title={now.club ? `Plays for ${now.label}` : now.label}
      >
        {now.club ? (
          <ClubBadge club={now.club} size="14.5cqw" />
        ) : (
          <span
            className={`w-full border-y py-[1.4cqw] text-center text-[6.6cqw] font-bold uppercase leading-[0.95] ${ink.plate} ${ink.stat}`}
          >
            {now.label}
          </span>
        )}
      </div>

      <div
        className="absolute overflow-hidden"
        style={{ ...boxStyle(layout.portrait), clipPath: AUCTION_PORTRAIT_CLIP }}
      >
        {focus && failedSrc !== player.portraitAsset ? (
          <img
            src={asset(player.portraitAsset)}
            alt=""
            onError={() => setFailedSrc(player.portraitAsset)}
            className="absolute max-w-none"
            style={portraitImageStyle(focus)}
            draggable={false}
          />
        ) : null}
      </div>

      <div
        className={`absolute flex items-center justify-center text-center font-bold uppercase leading-none tracking-[0.04em] ${
          surname.length > 11 ? "text-[6.4cqw]" : "text-[8.4cqw]"
        } ${ink.name} ${ink.shadow}`}
        style={boxStyle(layout.ribbon)}
        title={player.name}
      >
        {surname}
      </div>

      <dl
        className={`absolute grid grid-flow-col grid-cols-2 grid-rows-3 ${ink.stat} ${ink.shadow}`}
        style={boxStyle(layout.stats)}
      >
        {stats.map((s, i) => (
          <div
            key={s.label}
            className={`flex items-center justify-center gap-[2.6cqw] ${i >= 3 ? "border-l border-current/35" : ""}`}
          >
            <dd className="order-1 text-[10cqw] font-bold leading-none tabular-nums">{s.value}</dd>
            <dt className="order-2 text-[7.6cqw] font-semibold leading-none">{s.label}</dt>
          </div>
        ))}
      </dl>
    </div>
  );
}
