import { UCL_CLUB_BY_ID } from "@/game/ucl/data";
import type { AuctionPlayer } from "./types";

export type AuctionClub = {
  clubId: string;
  displayName: string;
  /** Empty when we have no artwork: ClubBadge then draws a shield with `code` in the club's colours. */
  crestAsset: string;
  code: string;
  colors: readonly [background: string, ink: string];
};

/** Clubs outside the Champions League list. Display only, they never count for chemistry. */
const EXTRA: Record<string, readonly [name: string, code: string, background: string, ink: string]> = {
  al_ahli: ["Al-Ahli", "AHL", "#0b6b45", "#ffffff"],
  al_ahli_dubai: ["Shabab Al-Ahli", "SAD", "#c8102e", "#ffffff"],
  al_ettifaq: ["Al-Ettifaq", "ETT", "#0f7a3d", "#ffffff"],
  al_hilal: ["Al-Hilal", "HIL", "#1450b4", "#ffffff"],
  al_ittihad: ["Al-Ittihad", "ITT", "#141414", "#ffd400"],
  al_mokawloon: ["Al Mokawloon", "MOK", "#f2c200", "#141414"],
  al_nassr: ["Al-Nassr", "NAS", "#ffd500", "#123a7c"],
  al_sadd: ["Al Sadd", "SAD", "#ffffff", "#141414"],
  al_shabab: ["Al-Shabab", "SHB", "#ffffff", "#141414"],
  al_shamal: ["Al-Shamal", "SHM", "#f5d000", "#0b6b45"],
  argentinos_juniors: ["Argentinos Juniors", "ARG", "#d3122a", "#ffffff"],
  athletico_paranaense: ["Athletico Paranaense", "CAP", "#c8102e", "#ffffff"],
  atletico_mineiro: ["Atlético Mineiro", "CAM", "#141414", "#ffffff"],
  avispa_fukuoka: ["Avispa Fukuoka", "AVI", "#0a2a5e", "#ffffff"],
  bahia: ["Bahia", "BAH", "#0057b8", "#ffffff"],
  banfield: ["Banfield", "BAN", "#0b7a3b", "#ffffff"],
  boca_juniors: ["Boca Juniors", "BOC", "#0b3a82", "#ffd200"],
  bordeaux: ["Bordeaux", "BOR", "#0b1f45", "#ffffff"],
  brighton: ["Brighton", "BHA", "#0057b8", "#ffffff"],
  brondby: ["Brøndby", "BIF", "#ffe100", "#0a3c8c"],
  cannes: ["Cannes", "CAN", "#d3122a", "#ffffff"],
  chicago_fire: ["Chicago Fire", "CHI", "#7ccdef", "#b3122a"],
  colo_colo: ["Colo-Colo", "COL", "#ffffff", "#141414"],
  corinthians: ["Corinthians", "COR", "#ffffff", "#141414"],
  cremonese: ["Cremonese", "CRE", "#c8102e", "#e6e6e6"],
  cruzeiro: ["Cruzeiro", "CRU", "#1237a5", "#ffffff"],
  emirates_club: ["Emirates Club", "EMI", "#0b7a3b", "#ffffff"],
  flamengo: ["Flamengo", "FLA", "#b8101f", "#ffffff"],
  fluminense: ["Fluminense", "FLU", "#7a1631", "#ffffff"],
  gremio: ["Grêmio", "GRE", "#0d80bf", "#ffffff"],
  hvidovre: ["Hvidovre", "HIF", "#c8102e", "#ffffff"],
  inter_miami: ["Inter Miami", "MIA", "#f7b5cd", "#231f20"],
  internacional: ["Internacional", "INT", "#d3122a", "#ffffff"],
  juventude: ["Juventude", "JUV", "#0b7a3b", "#ffffff"],
  la_galaxy: ["LA Galaxy", "LAG", "#00245d", "#ffd200"],
  los_angeles_aztecs: ["Los Angeles Aztecs", "AZT", "#e8641b", "#ffffff"],
  los_angeles_fc: ["Los Angeles FC", "LAF", "#141414", "#c39e6d"],
  malaga: ["Málaga", "MAL", "#2f7fd0", "#ffffff"],
  monterrey: ["Monterrey", "MTY", "#0b2a63", "#ffffff"],
  montpellier: ["Montpellier", "MHS", "#0a2a5e", "#ff7a1a"],
  montreal: ["CF Montréal", "MTL", "#0033a1", "#ffffff"],
  new_york_city: ["New York City FC", "NYC", "#6cace4", "#0b1f45"],
  new_york_cosmos: ["New York Cosmos", "COS", "#0b7a3b", "#ffffff"],
  newells_old_boys: ["Newell's Old Boys", "NOB", "#141414", "#ff4a4a"],
  palmeiras: ["Palmeiras", "PAL", "#0b6b45", "#ffffff"],
  qatar_sc: ["Qatar SC", "QSC", "#f5c400", "#141414"],
  queretaro: ["Querétaro", "QRO", "#0b2a63", "#ffffff"],
  ravenna: ["Ravenna", "RAV", "#ffd200", "#b3122a"],
  real_sociedad: ["Real Sociedad", "RSO", "#0a5cad", "#ffffff"],
  santos: ["Santos", "SAN", "#ffffff", "#141414"],
  sao_paulo: ["São Paulo", "SPF", "#ffffff", "#c8102e"],
  shanghai_shenhua: ["Shanghai Shenhua", "SHE", "#0a4aa6", "#ffffff"],
  toronto_fc: ["Toronto FC", "TOR", "#b8101f", "#ffffff"],
  trabzonspor: ["Trabzonspor", "TS", "#7a1631", "#8fd0f5"],
  unam: ["Pumas UNAM", "PUM", "#0b2a63", "#d9b45b"],
  vissel_kobe: ["Vissel Kobe", "KOB", "#8a1538", "#ffffff"],
  washington_diplomats: ["Washington Diplomats", "WAS", "#c8102e", "#ffffff"],
};

/** Badge files that are PNG, not SVG, and the one club with no badge file. */
const PNG_BADGES = new Set(["al_mokawloon", "emirates_club", "los_angeles_aztecs", "santos"]);
const NO_BADGE = new Set(["washington_diplomats"]);

function extraCrest(clubId: string): string {
  if (!EXTRA[clubId] || NO_BADGE.has(clubId)) return "";
  return `/assets/clubs/${clubId}.${PNG_BADGES.has(clubId) ? "png" : "svg"}`;
}

export function auctionClub(clubId: string): AuctionClub | null {
  const extra = EXTRA[clubId];
  const known = UCL_CLUB_BY_ID[clubId];
  if (!extra && !known) return null;
  return {
    clubId,
    displayName: known?.displayName ?? extra![0],
    crestAsset: known?.crestAsset || extraCrest(clubId),
    code: extra?.[1] ?? "",
    colors: extra ? [extra[2], extra[3]] : ["#141414", "#ffffff"],
  };
}

/** The club under the flag, or what to say instead when he has none. */
export function auctionPlayerNow(
  p: AuctionPlayer,
): { club: AuctionClub; label: string } | { club: null; label: string } {
  const club = auctionClub(p.now);
  if (club) return { club, label: club.displayName };
  return { club: null, label: p.now === "retired" ? "Retired" : "Free agent" };
}
