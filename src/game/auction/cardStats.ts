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

type Six = readonly [number, number, number, number, number, number];

/**
 * Hand-set card stats at each player's peak: pace, shooting, passing, dribbling, defending, physical.
 * Goalkeepers use the same six places for diving, handling, kicking, reflexes, speed, positioning.
 * Display only: the match engine reads `ovr`, never these.
 */
export const CARD_STATS: Record<string, Six> = {
  // Goalkeepers
  gianluigi_buffon: [91, 92, 76, 91, 52, 95],
  manuel_neuer: [89, 88, 92, 90, 60, 92],
  iker_casillas: [92, 84, 71, 94, 55, 88],
  petr_cech: [86, 88, 77, 86, 48, 88],
  peter_schmeichel: [86, 84, 82, 88, 54, 86],
  emiliano_martinez: [82, 81, 82, 84, 51, 83],
  hugo_lloris: [85, 78, 66, 87, 62, 81],
  thibaut_courtois: [86, 90, 76, 89, 46, 89],
  alisson: [85, 84, 86, 88, 55, 88],
  marc_andre_ter_stegen: [83, 82, 88, 86, 47, 81],
  // Left-backs
  paolo_maldini: [86, 56, 79, 80, 95, 87],
  roberto_carlos: [93, 86, 83, 84, 83, 86],
  ashley_cole: [87, 63, 79, 81, 87, 79],
  marcelo: [83, 74, 85, 90, 80, 77],
  andrew_robertson: [84, 62, 83, 81, 81, 78],
  luke_shaw: [79, 60, 80, 80, 80, 78],
  jordi_alba: [91, 69, 83, 84, 80, 73],
  patrice_evra: [86, 60, 77, 80, 85, 83],
  ferland_mendy: [92, 62, 77, 81, 82, 85],
  nacho_monreal: [72, 58, 76, 75, 82, 76],
  // Centre-backs
  franco_baresi: [77, 48, 77, 74, 95, 83],
  leonardo_bonucci: [63, 58, 76, 69, 89, 80],
  fabio_cannavaro: [80, 48, 66, 71, 94, 86],
  virgil_van_dijk: [81, 60, 72, 73, 91, 87],
  john_terry: [56, 59, 67, 62, 91, 88],
  harry_maguire: [52, 54, 67, 65, 81, 86],
  joel_matip: [66, 45, 66, 69, 85, 80],
  matthijs_de_ligt: [71, 62, 66, 69, 86, 85],
  sergio_ramos: [76, 70, 76, 74, 90, 85],
  eric_dier: [57, 62, 71, 66, 81, 80],
  franz_beckenbauer: [79, 72, 87, 84, 92, 81],
  alessandro_nesta: [78, 42, 70, 72, 93, 83],
  rio_ferdinand: [81, 48, 72, 73, 90, 84],
  gerard_pique: [64, 62, 77, 72, 89, 80],
  raphael_varane: [84, 49, 65, 66, 87, 82],
  gary_cahill: [63, 49, 59, 58, 86, 82],
  antonio_rudiger: [82, 53, 70, 68, 85, 86],
  thiago_silva: [66, 55, 76, 73, 89, 79],
  john_stones: [71, 50, 78, 77, 85, 78],
  victor_lindelof: [70, 45, 72, 70, 82, 77],
  // Right-backs
  cafu: [90, 68, 84, 86, 86, 88],
  dani_alves: [87, 73, 88, 89, 82, 77],
  javier_zanetti: [85, 65, 81, 84, 88, 88],
  trent_alexander_arnold: [76, 69, 90, 80, 78, 71],
  kyle_walker: [92, 63, 77, 78, 82, 83],
  gary_neville: [72, 48, 78, 70, 85, 78],
  cesar_azpilicueta: [73, 56, 76, 74, 86, 78],
  joao_cancelo: [85, 73, 86, 86, 80, 74],
  reece_james: [80, 68, 84, 82, 82, 82],
  kieran_trippier: [71, 67, 86, 78, 80, 73],
  // Defensive midfielders
  claude_makelele: [76, 56, 77, 79, 90, 85],
  sergio_busquets: [45, 62, 84, 80, 87, 79],
  n_golo_kante: [78, 66, 77, 82, 88, 82],
  casemiro: [64, 73, 76, 73, 88, 90],
  roy_keane: [72, 72, 82, 79, 86, 91],
  fabinho: [66, 69, 78, 77, 85, 83],
  rodri: [62, 78, 86, 82, 87, 85],
  declan_rice: [72, 70, 82, 79, 85, 84],
  javi_martinez: [66, 66, 75, 74, 85, 85],
  oriol_romeu: [48, 60, 74, 71, 80, 83],
  // Centre midfielders
  zinedine_zidane: [80, 87, 94, 95, 72, 86],
  xavi: [72, 74, 95, 90, 69, 67],
  luka_modric: [76, 76, 90, 91, 72, 68],
  paul_scholes: [68, 87, 91, 82, 66, 78],
  arturo_vidal: [76, 80, 80, 79, 84, 87],
  jordan_henderson: [67, 72, 84, 76, 79, 83],
  jorginho: [54, 65, 82, 80, 73, 69],
  andres_iniesta: [76, 73, 90, 94, 62, 60],
  ilkay_gundogan: [64, 78, 86, 85, 73, 72],
  granit_xhaka: [50, 72, 82, 73, 72, 80],
  johan_cruyff: [91, 90, 91, 94, 45, 73],
  toni_kroos: [55, 82, 93, 82, 71, 69],
  kevin_de_bruyne: [74, 87, 93, 87, 64, 78],
  frank_lampard: [73, 90, 87, 83, 70, 83],
  steven_gerrard: [77, 88, 89, 82, 78, 86],
  james_milner: [68, 73, 81, 77, 77, 83],
  ivan_rakitic: [66, 83, 86, 82, 73, 74],
  bastian_schweinsteiger: [67, 80, 86, 81, 80, 82],
  leon_goretzka: [78, 82, 81, 82, 80, 86],
  moussa_sissoko: [82, 67, 72, 76, 76, 88],
  // Left wingers
  diego_maradona: [92, 91, 92, 97, 40, 75],
  ronaldinho: [91, 88, 90, 95, 41, 80],
  franck_ribery: [89, 80, 86, 92, 41, 67],
  ryan_giggs: [89, 79, 86, 90, 49, 69],
  eden_hazard: [89, 82, 84, 92, 41, 67],
  lorenzo_insigne: [88, 78, 82, 89, 41, 45],
  jack_grealish: [77, 76, 83, 87, 48, 70],
  neymar: [92, 85, 83, 94, 40, 60],
  sadio_mane: [94, 83, 77, 88, 44, 75],
  christian_pulisic: [87, 76, 76, 85, 41, 58],
  // Right wingers
  lionel_messi: [92, 93, 93, 97, 40, 67],
  cristiano_ronaldo: [94, 93, 82, 91, 41, 80],
  mohamed_salah: [93, 87, 81, 89, 45, 75],
  david_beckham: [74, 86, 94, 82, 56, 74],
  arjen_robben: [92, 86, 82, 92, 40, 65],
  jesus_navas: [84, 66, 80, 81, 73, 64],
  riyad_mahrez: [81, 80, 82, 90, 40, 60],
  ousmane_dembele: [93, 84, 85, 93, 50, 63],
  bukayo_saka: [85, 82, 81, 87, 60, 70],
  pedro: [85, 80, 78, 84, 48, 62],
  // Strikers
  pele: [94, 95, 90, 95, 56, 77],
  ronaldo_nazario: [96, 93, 79, 95, 43, 78],
  karim_benzema: [79, 88, 83, 87, 40, 78],
  didier_drogba: [84, 88, 74, 79, 46, 92],
  kylian_mbappe: [97, 89, 80, 92, 40, 77],
  jamie_vardy: [91, 84, 68, 77, 53, 74],
  olivier_giroud: [47, 83, 71, 73, 42, 82],
  robert_lewandowski: [78, 91, 78, 86, 44, 83],
  harry_kane: [70, 91, 81, 82, 47, 83],
  anthony_martial: [87, 80, 74, 85, 41, 72],
};

export const OUTFIELD_LABELS = ["PAC", "SHO", "PAS", "DRI", "DEF", "PHY"] as const;
export const KEEPER_LABELS = ["DIV", "HAN", "KIC", "REF", "SPD", "POS"] as const;

function sixOf(player: AuctionPlayer): Six {
  const six = CARD_STATS[player.careerProfileId];
  if (!six) throw new Error(`No card stats for ${player.careerProfileId}`);
  return six;
}

const ATTACK_SLOTS = new Set<SlotId>(["LW", "ST", "RW"]);
const MID_SLOTS = new Set<SlotId>(["LCM", "CDM", "RCM"]);
const DEF_SLOTS = new Set<SlotId>(["LB", "LCB", "RCB", "RB"]);

/** Rating for the slot the player occupies on the pitch (not authored position). */
export function auctionSlotRating(player: AuctionPlayer, placedSlot: SlotId): number {
  const [pac, sho, pas, dri, def, phy] = sixOf(player);
  const authoredGk = player.positions.includes("GK");
  const inGkSlot = placedSlot === "GK";

  if (inGkSlot) {
    const div = pac;
    const han = sho;
    const kic = pas;
    const ref = dri;
    const pos = phy;
    if (authoredGk) return (div + han + kic + ref + pos) / 5;
    return (div + han + kic + ref + pos) / 5 - 25;
  }
  if (authoredGk && !inGkSlot) {
    return (sho + pas + dri + def) / 4 - 20;
  }
  if (ATTACK_SLOTS.has(placedSlot)) return (pac + dri + sho + pas) / 4;
  if (MID_SLOTS.has(placedSlot)) return (pas + dri + def + phy) / 4;
  if (DEF_SLOTS.has(placedSlot)) return (def + phy + pac + pas) / 4;
  return (pac + sho + pas + dri + def + phy) / 6;
}

export function auctionShoStat(player: AuctionPlayer): number {
  return sixOf(player)[1];
}

/** Reflexes for keeper duel; emergency keepers get a fixed low value. */
export function auctionRefStat(player: AuctionPlayer, placedSlot: SlotId): number {
  const [pac, , , dri] = sixOf(player);
  if (placedSlot === "GK" && player.positions.includes("GK")) return dri;
  if (placedSlot === "GK") return 48;
  return dri;
}

export function auctionKeeperRefFromSquad(
  gk: AuctionPlayer | undefined,
  placedSlot: SlotId,
): number {
  if (!gk) return 0;
  if (placedSlot === "GK" && gk.positions.includes("GK")) return auctionRefStat(gk, "GK");
  return auctionRefStat(gk, "GK");
}

export function isRealKeeperInSlot(
  player: AuctionPlayer | undefined,
  slot: SlotId,
): boolean {
  return Boolean(player && slot === "GK" && player.positions.includes("GK"));
}

/** Six face stats as authored; overall (`ovr`) stays on the player row. */
export function auctionCardFaceStats(player: AuctionPlayer): AuctionCardFaceStats {
  const [pac, sho, pas, dri, def, phy] = sixOf(player);
  return { pac, sho, pas, dri, def, phy };
}

/** The same six in print order, with goalkeeper names for goalkeepers. */
export function auctionCardStatRows(player: AuctionPlayer): { label: string; value: number }[] {
  const labels = player.positions.includes("GK") ? KEEPER_LABELS : OUTFIELD_LABELS;
  return sixOf(player).map((value, i) => ({ label: labels[i]!, value }));
}
