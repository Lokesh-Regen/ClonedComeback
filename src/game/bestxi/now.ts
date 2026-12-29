import { AUCTION_MASTER_POOL, auctionClub, type AuctionClub } from "@/game/auction";

/** Where the active players are in December 2026, club by club. Everyone else has retired. */
const NOW: Record<string, string> = {
  ac_milan: "adrien_rabiot christian_pulisic fikayo_tomori goncalo_ramos luka_modric mike_maignan",
  ajax: "daley_blind marc_andre_ter_stegen",
  al_ahli: "edouard_mendy",
  al_duhail: "marco_verratti",
  al_ettifaq: "douglas_costa mario_balotelli",
  al_gharafa: "ismael_bennacer",
  al_hilal: "gabriel_martinelli ollie_watkins theo_hernandez",
  al_ittihad: "georginio_wijnaldum",
  al_kharaitiyat: "presnel_kimpembe",
  al_nassr: "cristiano_ronaldo joao_felix kingsley_coman sadio_mane",
  al_qadsiah: "tijjani_reijnders",
  al_sadd: "marcelo_brozovic roberto_firmino",
  al_shabab: "thomas_partey yannick_carrasco",
  al_shamal: "riyad_mahrez",
  arsenal:
    "ben_white bruno_guimaraes bukayo_saka david_raya declan_rice eberechi_eze gabriel_magalhaes jurrien_timber kai_havertz martin_degaard martin_zubimendi mikel_merino riccardo_calafiori viktor_gyokeres william_saliba",
  aston_villa: "leon_goretzka",
  athletic_club: "aymeric_laporte nico_williams unai_simon",
  atletico_madrid:
    "alejandro_grimaldo cristian_romero giuliano_simeone jan_oblak julian_alvarez koke marcos_llorente pablo_barrios robin_le_normand",
  atletico_nacional: "james_rodriguez",
  barcelona:
    "alejandro_balde anthony_gordon dani_olmo frenkie_de_jong gabriel_jesus gavi joan_garcia joao_cancelo jules_kounde lamine_yamal pau_cubarsi pedri raphinha rodri",
  bayern_munich:
    "aleksandar_pavlovic alphonso_davies dayot_upamecano harry_kane jamal_musiala jonathan_tah joshua_kimmich kim_min_jae konrad_laimer luis_diaz manuel_neuer michael_olise serge_gnabry",
  benfica: "joao_palhinha",
  besiktas: "leandro_trossard",
  boca_juniors: "leandro_paredes",
  botafogo_pb: "nene",
  braga: "joao_moutinho",
  brighton: "bart_verbruggen",
  burnley: "jamie_vardy kyle_walker",
  celta_vigo: "iago_aspas marcos_alonso",
  cerezo_osaka: "shinji_kagawa",
  chelsea:
    "cole_palmer emiliano_martinez estevao joao_pedro jordan_henderson moises_caicedo pedro_neto reece_james",
  chicago_fire: "robert_lewandowski",
  club_brugge: "yann_sommer",
  colo_colo: "arturo_vidal",
  corinthians: "memphis_depay",
  crystal_palace: "ben_chilwell",
  deportivo_la_coruna: "jose_maria_gimenez pierre_emerick_aubameyang",
  eintracht_frankfurt: "mario_gotze",
  everton: "jack_grealish jordan_pickford",
  fenerbahce: "ederson milan_skriniar n_golo_kante nathan_ake romelu_lukaku",
  fiorentina: "david_de_gea",
  flamengo: "jorginho saul_niguez",
  fluminense: "thiago_silva",
  galatasaray: "ilkay_gundogan leroy_sane rafael_leao",
  genoa: "stephan_el_shaarawy",
  getafe: "dani_carvajal",
  go_ahead_eagles: "jasper_cillessen",
  inter:
    "alessandro_bastoni benjamin_pavard federico_dimarco hakan_calhanoglu henrikh_mkhitaryan john_stones lautaro_martinez manuel_akanji marcus_thuram nicolo_barella",
  inter_miami: "casemiro lionel_messi luis_suarez rodrigo_de_paul",
  la_galaxy: "marco_reus",
  leganes: "alvaro_morata",
  lille: "olivier_giroud",
  liverpool:
    "alexander_isak alexis_mac_allister alisson bradley_barcola cody_gakpo dominik_szoboszlai federico_chiesa florian_wirtz hugo_ekitike jeremie_frimpong milos_kerkez ronald_araujo ryan_gravenberch virgil_van_dijk",
  los_angeles_fc: "son_heung_min",
  lyon: "nicolas_tagliafico",
  manchester_city:
    "antoine_semenyo enzo_fernandez erling_haaland gianluigi_donnarumma jeremy_doku josko_gvardiol marc_guehi mateo_kovacic phil_foden rayan_cherki ruben_dias",
  manchester_united:
    "bruno_fernandes bryan_mbeumo diogo_dalot harry_maguire lisandro_martinez luke_shaw marcus_rashford mason_mount matthijs_de_ligt",
  montreal: "alexis_sanchez",
  napoli: "giovanni_di_lorenzo kevin_de_bruyne",
  neom: "alexandre_lacazette",
  orlando_city: "antoine_griezmann",
  pafos: "david_luiz",
  palm_city: "william_carvalho",
  panathinaikos: "stefan_de_vrij",
  paris_saint_germain:
    "achraf_hakimi desire_doue fabian_ruiz joao_neves khvicha_kvaratskhelia lucas_hernandez marquinhos nuno_mendes ousmane_dembele vitinha willian_pacho",
  porto: "diogo_costa",
  psv: "ivan_perisic",
  ravenna: "ronaldinho",
  rb_leipzig: "christopher_nkunku",
  real_betis: "hector_bellerin isco",
  real_madrid:
    "antonio_rudiger arda_guler aurelien_tchouameni bernardo_silva denzel_dumfries eder_militao eduardo_camavinga federico_valverde ferland_mendy ibrahima_konate jude_bellingham kylian_mbappe marc_cucurella rodrygo thibaut_courtois trent_alexander_arnold vinicius_junior",
  real_sociedad: "mikel_oyarzabal",
  river_plate: "angel_correa nicolas_otamendi",
  roma: "nahuel_molina",
  rosario_central: "angel_di_maria",
  royal_antwerp: "oleksandr_zinchenko",
  sampdoria: "lorenzo_insigne",
  san_jose_earthquakes: "timo_werner",
  santos: "neymar philippe_coutinho",
  sao_paulo: "lucas_moura",
  sassuolo: "nemanja_matic",
  schalke_04: "edin_dzeko",
  sporting_cp: "goncalo_inacio",
  st_lucia: "mathieu_valbuena",
  sunderland: "granit_xhaka thomas_meunier",
  tottenham_hotspur: "andrew_robertson micky_van_de_ven omar_marmoush sandro_tonali xavi_simons",
  trabzonspor: "fabinho mohamed_salah stefan_savic",
  udinese: "david_alaba",
  unam: "keylor_navas",
  vancouver_whitecaps: "thomas_muller",
  villarreal: "gerard_moreno",
  wolverhampton_wanderers: "kieran_trippier",
};

/** Clubs only met here. They get a plain shield in their colours, like others without artwork. */
const SHIELDS: Record<
  string,
  readonly [name: string, code: string, background: string, ink: string]
> = {
  palm_city: ["Palm City", "PLM", "#0b7a8a", "#ffffff"],
  club_brugge: ["Club Brugge", "BRU", "#0a5cad", "#ffffff"],
  go_ahead_eagles: ["Go Ahead Eagles", "GAE", "#d3122a", "#ffe100"],
  pafos: ["Pafos", "PAF", "#0b4fa0", "#ffffff"],
  al_kharaitiyat: ["Al Kharaitiyat", "KHA", "#0b7a3b", "#ffffff"],
  river_plate: ["River Plate", "RIV", "#ffffff", "#d3122a"],
  getafe: ["Getafe", "GET", "#0b4fa0", "#ffffff"],
  al_gharafa: ["Al-Gharafa", "GHA", "#ffd200", "#0b4fa0"],
  atletico_nacional: ["Atlético Nacional", "NAC", "#0b7a3b", "#ffffff"],
  al_duhail: ["Al Duhail", "DUH", "#c8102e", "#ffffff"],
  vancouver_whitecaps: ["Vancouver Whitecaps", "VAN", "#0b2a63", "#ffffff"],
  al_qadsiah: ["Al-Qadsiah", "QAD", "#c8102e", "#ffd200"],
  rb_leipzig: ["RB Leipzig", "RBL", "#ffffff", "#d3122a"],
  cerezo_osaka: ["Cerezo Osaka", "CER", "#d6246e", "#ffffff"],
  rosario_central: ["Rosario Central", "ROS", "#0b2a63", "#ffd200"],
  botafogo_pb: ["Botafogo-PB", "BOT", "#141414", "#ffffff"],
  besiktas: ["Beşiktaş", "BJK", "#141414", "#ffffff"],
  st_lucia: ["St. Lucia", "STL", "#0b2a63", "#ffd200"],
  orlando_city: ["Orlando City", "ORL", "#5a2a82", "#ffd200"],
  leganes: ["Leganés", "LEG", "#0b5cad", "#ffffff"],
  neom: ["Neom", "NEO", "#0b3a52", "#e0b45b"],
  san_jose_earthquakes: ["San Jose Earthquakes", "SJ", "#0b4fa0", "#ffffff"],
};

/** Still playing, but without a club at the moment. */
const FREE = new Set(
  "andre_pierre_gignac anthony_martial edinson_cavani jadon_sancho karim_benzema mauro_icardi nani paul_pogba radamel_falcao raheem_sterling raphael_guerreiro sergio_ramos willian".split(
    " ",
  ),
);

const clubOf = new Map(
  Object.entries(NOW).flatMap(([club, ids]) => ids.split(" ").map((id) => [id, club] as const)),
);
const freeInAuction = new Set<string>();
for (const p of AUCTION_MASTER_POOL) {
  if (p.now === "free agent") freeInAuction.add(p.careerProfileId);
  else if (p.now !== "retired") clubOf.set(p.careerProfileId, p.now);
}

/** What to say in the badge's place when he has no club. */
export const noClub = (id: string) =>
  FREE.has(id) || freeInAuction.has(id) ? "Free agent" : "Retired";

/** The badge for a player's card: his club today, or null when there is none to show. */
export function clubNow(id: string): AuctionClub | null {
  const club = clubOf.get(id);
  if (!club) return null;
  const shield = SHIELDS[club];
  if (!shield) return auctionClub(club);
  return {
    clubId: club,
    displayName: shield[0],
    crestAsset: "",
    code: shield[1],
    colors: [shield[2], shield[3]],
  };
}
