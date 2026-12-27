/**
 * Curated Auction XI master pool — 110 icons (legends → modern stars).
 * `clubs` = the clubs each player really played for, in career order (checked against Wikipedia,
 * 27 Dec 2026). All of them show on the lot; only European ones count for chemistry (see pool.ts).
 * Youth and reserve teams, lower-division spells and short loans are left out.
 * `now` = the club he plays for today, whose badge sits under the flag, or "retired" / "free agent".
 * Transfers date this field, so review it each window.
 *
 * OVR discipline: mirrored slots (LCB/RCB, LCM/RCM) share one talent pool in real squads,
 * so high ratings are capped across those pairs. Target ~1 legendary 90–92 per slot row;
 * excellent tops out ~88; 89+ is sparse outside GK and single-slot legendaries.
 */
import type { Pos } from "@/game/data";
import type { SlotId } from "@/game/engine";
import type { AuctionTier } from "./types";

export type AuctionCatalogRow = {
  slot: SlotId;
  tier: AuctionTier;
  name: string;
  nation: string;
  positions: Pos[];
  ovr: number;
  club: string;
  season: string;
  clubs: string[];
  now: string;
  /** Optional override; default `/assets/auction/portraits/{slug}.jpg`. */
  portraitAsset?: string;
};

/** Club ids come from UCL_CLUB_BY_ID, or AUCTION_EXTRA_CLUBS in clubs.ts. */
export const AUCTION_CATALOG: AuctionCatalogRow[] = [
  // GK ×10
  { slot: "GK", tier: "legendary", name: "Gianluigi Buffon", nation: "Italy", positions: ["GK"], ovr: 92, club: "Juventus", season: "2016/17", clubs: ["parma", "juventus", "paris_saint_germain"], now: "retired" },
  { slot: "GK", tier: "excellent", name: "Manuel Neuer", nation: "Germany", positions: ["GK"], ovr: 90, club: "Bayern Munich", season: "2013/14", clubs: ["schalke_04", "bayern_munich"], now: "bayern_munich" },
  { slot: "GK", tier: "excellent", name: "Iker Casillas", nation: "Spain", positions: ["GK"], ovr: 89, club: "Real Madrid", season: "2007/08", clubs: ["real_madrid", "porto"], now: "retired" },
  { slot: "GK", tier: "good", name: "Petr Čech", nation: "Czech Republic", positions: ["GK"], ovr: 86, club: "Chelsea", season: "2004/05", clubs: ["sparta_prague", "rennes", "chelsea", "arsenal"], now: "retired" },
  { slot: "GK", tier: "good", name: "Peter Schmeichel", nation: "Denmark", positions: ["GK"], ovr: 85, club: "Manchester United", season: "1998/99", clubs: ["hvidovre", "brondby", "manchester_united", "sporting_cp", "aston_villa", "manchester_city"], now: "retired" },
  { slot: "GK", tier: "average", name: "Emiliano Martínez", nation: "Argentina", positions: ["GK"], ovr: 82, club: "Aston Villa", season: "2023/24", clubs: ["arsenal", "aston_villa", "chelsea"], now: "chelsea" },
  { slot: "GK", tier: "average", name: "Hugo Lloris", nation: "France", positions: ["GK"], ovr: 81, club: "Tottenham Hotspur", season: "2017/18", clubs: ["nice", "lyon", "tottenham_hotspur", "los_angeles_fc"], now: "retired" },
  { slot: "GK", tier: "excellent", name: "Thibaut Courtois", nation: "Belgium", positions: ["GK"], ovr: 88, club: "Real Madrid", season: "2021/22", clubs: ["genk", "atletico_madrid", "chelsea", "real_madrid"], now: "real_madrid" },
  { slot: "GK", tier: "good", name: "Alisson", nation: "Brazil", positions: ["GK"], ovr: 86, club: "Liverpool", season: "2019/20", clubs: ["internacional", "roma", "liverpool"], now: "liverpool" },
  { slot: "GK", tier: "average", name: "Marc-André ter Stegen", nation: "Germany", positions: ["GK"], ovr: 82, club: "Barcelona", season: "2018/19", clubs: ["borussia_monchengladbach", "barcelona", "ajax"], now: "ajax" },

  // LB ×10
  { slot: "LB", tier: "legendary", name: "Paolo Maldini", nation: "Italy", positions: ["LB", "CB"], ovr: 92, club: "AC Milan", season: "2006/07", clubs: ["ac_milan"], now: "retired" },
  { slot: "LB", tier: "excellent", name: "Roberto Carlos", nation: "Brazil", positions: ["LB"], ovr: 90, club: "Real Madrid", season: "2002/03", clubs: ["palmeiras", "inter", "real_madrid", "fenerbahce", "corinthians", "anzhi_makhachkala"], now: "retired" },
  { slot: "LB", tier: "excellent", name: "Ashley Cole", nation: "England", positions: ["LB"], ovr: 87, club: "Chelsea", season: "2009/10", clubs: ["arsenal", "chelsea", "roma", "la_galaxy"], now: "retired" },
  { slot: "LB", tier: "good", name: "Marcelo", nation: "Brazil", positions: ["LB"], ovr: 88, club: "Real Madrid", season: "2016/17", clubs: ["fluminense", "real_madrid", "olympiacos"], now: "retired" },
  { slot: "LB", tier: "good", name: "Andrew Robertson", nation: "Scotland", positions: ["LB"], ovr: 86, club: "Liverpool", season: "2018/19", clubs: ["dundee_united", "hull_city", "liverpool", "tottenham_hotspur"], now: "tottenham_hotspur" },
  { slot: "LB", tier: "average", name: "Luke Shaw", nation: "England", positions: ["LB"], ovr: 82, club: "Manchester United", season: "2023/24", clubs: ["southampton", "manchester_united"], now: "manchester_united" },
  { slot: "LB", tier: "average", name: "Jordi Alba", nation: "Spain", positions: ["LB"], ovr: 86, club: "Barcelona", season: "2014/15", clubs: ["valencia", "barcelona", "inter_miami"], now: "retired" },
  { slot: "LB", tier: "excellent", name: "Patrice Evra", nation: "France", positions: ["LB"], ovr: 86, club: "Manchester United", season: "2007/08", clubs: ["nice", "monaco", "manchester_united", "juventus", "marseille", "west_ham_united"], now: "retired" },
  { slot: "LB", tier: "good", name: "Ferland Mendy", nation: "France", positions: ["LB"], ovr: 84, club: "Real Madrid", season: "2021/22", clubs: ["lyon", "real_madrid"], now: "real_madrid" },
  { slot: "LB", tier: "average", name: "Nacho Monreal", nation: "Spain", positions: ["LB"], ovr: 81, club: "Arsenal", season: "2014/15", clubs: ["osasuna", "malaga", "arsenal", "real_sociedad"], now: "retired" },

  // LCB ×10
  { slot: "LCB", tier: "legendary", name: "Franco Baresi", nation: "Italy", positions: ["CB"], ovr: 91, club: "AC Milan", season: "1993/94", clubs: ["ac_milan"], now: "retired" },
  { slot: "LCB", tier: "excellent", name: "Leonardo Bonucci", nation: "Italy", positions: ["CB"], ovr: 87, club: "Juventus", season: "2016/17", clubs: ["inter", "bari", "juventus", "ac_milan", "union_berlin", "fenerbahce"], now: "retired" },
  { slot: "LCB", tier: "excellent", name: "Fabio Cannavaro", nation: "Italy", positions: ["CB"], ovr: 88, club: "Italy", season: "2006", clubs: ["napoli", "parma", "inter", "juventus", "real_madrid", "al_ahli_dubai"], now: "retired" },
  { slot: "LCB", tier: "good", name: "Virgil van Dijk", nation: "Netherlands", positions: ["CB"], ovr: 89, club: "Liverpool", season: "2018/19", clubs: ["groningen", "celtic", "southampton", "liverpool"], now: "liverpool" },
  { slot: "LCB", tier: "good", name: "John Terry", nation: "England", positions: ["CB"], ovr: 87, club: "Chelsea", season: "2004/05", clubs: ["chelsea", "aston_villa"], now: "retired" },
  { slot: "LCB", tier: "average", name: "Harry Maguire", nation: "England", positions: ["CB"], ovr: 81, club: "Manchester United", season: "2020/21", clubs: ["hull_city", "leicester_city", "manchester_united"], now: "manchester_united" },
  { slot: "LCB", tier: "average", name: "Joël Matip", nation: "Cameroon", positions: ["CB"], ovr: 82, club: "Liverpool", season: "2021/22", clubs: ["schalke_04", "liverpool"], now: "retired" },
  { slot: "LCB", tier: "excellent", name: "Matthijs de Ligt", nation: "Netherlands", positions: ["CB"], ovr: 86, club: "Juventus", season: "2019/20", clubs: ["ajax", "juventus", "bayern_munich", "manchester_united"], now: "manchester_united" },
  { slot: "LCB", tier: "good", name: "Sergio Ramos", nation: "Spain", positions: ["CB"], ovr: 90, club: "Real Madrid", season: "2016/17", clubs: ["sevilla", "real_madrid", "paris_saint_germain", "monterrey"], now: "free agent" },
  { slot: "LCB", tier: "average", name: "Eric Dier", nation: "England", positions: ["CB", "CDM"], ovr: 81, club: "Tottenham Hotspur", season: "2017/18", clubs: ["sporting_cp", "tottenham_hotspur", "bayern_munich", "monaco"], now: "monaco" },

  // RCB ×10
  { slot: "RCB", tier: "legendary", name: "Franz Beckenbauer", nation: "Germany", positions: ["CB"], ovr: 91, club: "Bayern Munich", season: "1974", clubs: ["bayern_munich", "new_york_cosmos", "hamburg"], now: "retired" },
  { slot: "RCB", tier: "excellent", name: "Alessandro Nesta", nation: "Italy", positions: ["CB"], ovr: 87, club: "AC Milan", season: "2006/07", clubs: ["lazio", "ac_milan", "montreal"], now: "retired" },
  { slot: "RCB", tier: "excellent", name: "Rio Ferdinand", nation: "England", positions: ["CB"], ovr: 88, club: "Manchester United", season: "2007/08", clubs: ["west_ham_united", "leeds_united", "manchester_united", "queens_park_rangers"], now: "retired" },
  { slot: "RCB", tier: "good", name: "Gerard Piqué", nation: "Spain", positions: ["CB"], ovr: 88, club: "Barcelona", season: "2010/11", clubs: ["manchester_united", "real_zaragoza", "barcelona"], now: "retired" },
  { slot: "RCB", tier: "good", name: "Raphaël Varane", nation: "France", positions: ["CB"], ovr: 86, club: "Real Madrid", season: "2017/18", clubs: ["lens", "real_madrid", "manchester_united"], now: "retired" },
  { slot: "RCB", tier: "average", name: "Gary Cahill", nation: "England", positions: ["CB"], ovr: 82, club: "Chelsea", season: "2014/15", clubs: ["aston_villa", "bolton_wanderers", "chelsea", "crystal_palace", "bournemouth"], now: "retired" },
  { slot: "RCB", tier: "average", name: "Antonio Rüdiger", nation: "Germany", positions: ["CB"], ovr: 83, club: "Real Madrid", season: "2023/24", clubs: ["stuttgart", "roma", "chelsea", "real_madrid"], now: "real_madrid" },
  { slot: "RCB", tier: "excellent", name: "Thiago Silva", nation: "Brazil", positions: ["CB"], ovr: 87, club: "Chelsea", season: "2020/21", clubs: ["juventude", "fluminense", "ac_milan", "paris_saint_germain", "chelsea", "porto"], now: "fluminense" },
  { slot: "RCB", tier: "good", name: "John Stones", nation: "England", positions: ["CB"], ovr: 85, club: "Manchester City", season: "2020/21", clubs: ["everton", "manchester_city", "inter"], now: "inter" },
  { slot: "RCB", tier: "average", name: "Victor Lindelöf", nation: "Sweden", positions: ["CB"], ovr: 82, club: "Manchester United", season: "2018/19", clubs: ["benfica", "manchester_united", "aston_villa"], now: "aston_villa" },

  // RB ×10
  { slot: "RB", tier: "legendary", name: "Cafu", nation: "Brazil", positions: ["RB"], ovr: 91, club: "AC Milan", season: "2006/07", clubs: ["sao_paulo", "real_zaragoza", "palmeiras", "roma", "ac_milan"], now: "retired" },
  { slot: "RB", tier: "excellent", name: "Dani Alves", nation: "Brazil", positions: ["RB"], ovr: 89, club: "Barcelona", season: "2010/11", clubs: ["bahia", "sevilla", "barcelona", "juventus", "paris_saint_germain", "sao_paulo", "unam"], now: "retired" },
  { slot: "RB", tier: "excellent", name: "Javier Zanetti", nation: "Argentina", positions: ["RB"], ovr: 88, club: "Inter", season: "2009/10", clubs: ["banfield", "inter"], now: "retired" },
  { slot: "RB", tier: "good", name: "Trent Alexander-Arnold", nation: "England", positions: ["RB"], ovr: 86, club: "Liverpool", season: "2019/20", clubs: ["liverpool", "real_madrid"], now: "real_madrid" },
  { slot: "RB", tier: "good", name: "Kyle Walker", nation: "England", positions: ["RB"], ovr: 85, club: "Manchester City", season: "2022/23", clubs: ["tottenham_hotspur", "aston_villa", "manchester_city", "ac_milan", "burnley"], now: "burnley" },
  { slot: "RB", tier: "average", name: "Gary Neville", nation: "England", positions: ["RB"], ovr: 82, club: "Manchester United", season: "2006/07", clubs: ["manchester_united"], now: "retired" },
  { slot: "RB", tier: "average", name: "César Azpilicueta", nation: "Spain", positions: ["RB", "CB"], ovr: 81, club: "Chelsea", season: "2016/17", clubs: ["osasuna", "marseille", "chelsea", "atletico_madrid", "sevilla"], now: "retired" },
  { slot: "RB", tier: "excellent", name: "João Cancelo", nation: "Portugal", positions: ["RB", "LB"], ovr: 87, club: "Manchester City", season: "2021/22", clubs: ["benfica", "valencia", "inter", "juventus", "manchester_city", "bayern_munich", "al_hilal", "barcelona"], now: "barcelona" },
  { slot: "RB", tier: "good", name: "Reece James", nation: "England", positions: ["RB"], ovr: 85, club: "Chelsea", season: "2021/22", clubs: ["chelsea"], now: "chelsea" },
  { slot: "RB", tier: "average", name: "Kieran Trippier", nation: "England", positions: ["RB"], ovr: 82, club: "Newcastle United", season: "2022/23", clubs: ["burnley", "tottenham_hotspur", "atletico_madrid", "newcastle_united", "wolverhampton_wanderers"], now: "wolverhampton_wanderers" },

  // CDM ×10
  { slot: "CDM", tier: "legendary", name: "Claude Makélélé", nation: "France", positions: ["CDM"], ovr: 89, club: "Chelsea", season: "2004/05", clubs: ["nantes", "marseille", "celta_vigo", "real_madrid", "chelsea", "paris_saint_germain"], now: "retired" },
  { slot: "CDM", tier: "excellent", name: "Sergio Busquets", nation: "Spain", positions: ["CDM"], ovr: 91, club: "Barcelona", season: "2010/11", clubs: ["barcelona", "inter_miami"], now: "retired" },
  { slot: "CDM", tier: "excellent", name: "N'Golo Kanté", nation: "France", positions: ["CDM", "CM"], ovr: 84, club: "Chelsea", season: "2016/17", clubs: ["caen", "leicester_city", "chelsea", "al_ittihad", "fenerbahce"], now: "fenerbahce" },
  { slot: "CDM", tier: "good", name: "Casemiro", nation: "Brazil", positions: ["CDM"], ovr: 87, club: "Real Madrid", season: "2017/18", clubs: ["sao_paulo", "porto", "real_madrid", "manchester_united", "inter_miami"], now: "inter_miami" },
  { slot: "CDM", tier: "good", name: "Roy Keane", nation: "Ireland", positions: ["CDM", "CM"], ovr: 88, club: "Manchester United", season: "1998/99", clubs: ["nottingham_forest", "manchester_united", "celtic"], now: "retired" },
  { slot: "CDM", tier: "average", name: "Fabinho", nation: "Brazil", positions: ["CDM"], ovr: 84, club: "Liverpool", season: "2019/20", clubs: ["monaco", "liverpool", "al_ittihad", "trabzonspor"], now: "trabzonspor" },
  { slot: "CDM", tier: "average", name: "Rodri", nation: "Spain", positions: ["CDM"], ovr: 89, club: "Manchester City", season: "2022/23", clubs: ["villarreal", "atletico_madrid", "manchester_city", "barcelona"], now: "barcelona" },
  { slot: "CDM", tier: "excellent", name: "Declan Rice", nation: "England", positions: ["CDM", "CM"], ovr: 85, club: "Arsenal", season: "2023/24", clubs: ["west_ham_united", "arsenal"], now: "arsenal" },
  { slot: "CDM", tier: "good", name: "Javi Martínez", nation: "Spain", positions: ["CDM", "CB"], ovr: 85, club: "Bayern Munich", season: "2012/13", clubs: ["athletic_club", "bayern_munich", "qatar_sc"], now: "retired" },
  { slot: "CDM", tier: "average", name: "Oriol Romeu", nation: "Spain", positions: ["CDM"], ovr: 82, club: "Girona", season: "2022/23", clubs: ["chelsea", "valencia", "stuttgart", "southampton", "girona", "barcelona", "avispa_fukuoka"], now: "avispa_fukuoka" },

  // LCM ×10
  { slot: "LCM", tier: "legendary", name: "Zinedine Zidane", nation: "France", positions: ["CM", "CAM"], ovr: 91, club: "Real Madrid", season: "2002", clubs: ["cannes", "bordeaux", "juventus", "real_madrid"], now: "retired" },
  { slot: "LCM", tier: "excellent", name: "Xavi", nation: "Spain", positions: ["CM"], ovr: 90, club: "Barcelona", season: "2010/11", clubs: ["barcelona", "al_sadd"], now: "retired" },
  { slot: "LCM", tier: "excellent", name: "Luka Modrić", nation: "Croatia", positions: ["CM"], ovr: 90, club: "Real Madrid", season: "2017/18", clubs: ["dinamo_zagreb", "tottenham_hotspur", "real_madrid", "ac_milan"], now: "ac_milan" },
  { slot: "LCM", tier: "good", name: "Paul Scholes", nation: "England", positions: ["CM", "CAM"], ovr: 87, club: "Manchester United", season: "2007/08", clubs: ["manchester_united"], now: "retired" },
  { slot: "LCM", tier: "good", name: "Arturo Vidal", nation: "Chile", positions: ["CM", "CDM"], ovr: 86, club: "Juventus", season: "2014/15", clubs: ["colo_colo", "bayer_leverkusen", "juventus", "bayern_munich", "barcelona", "inter", "flamengo", "athletico_paranaense"], now: "colo_colo" },
  { slot: "LCM", tier: "average", name: "Jordan Henderson", nation: "England", positions: ["CM"], ovr: 83, club: "Liverpool", season: "2018/19", clubs: ["sunderland", "liverpool", "al_ettifaq", "ajax", "brentford", "chelsea"], now: "chelsea" },
  { slot: "LCM", tier: "average", name: "Jorginho", nation: "Italy", positions: ["CM", "CDM"], ovr: 82, club: "Chelsea", season: "2020/21", clubs: ["hellas_verona", "napoli", "chelsea", "arsenal", "flamengo"], now: "flamengo" },
  { slot: "LCM", tier: "excellent", name: "Andrés Iniesta", nation: "Spain", positions: ["CM"], ovr: 90, club: "Barcelona", season: "2010/11", clubs: ["barcelona", "vissel_kobe", "emirates_club"], now: "retired" },
  { slot: "LCM", tier: "good", name: "İlkay Gündoğan", nation: "Germany", positions: ["CM"], ovr: 85, club: "Manchester City", season: "2022/23", clubs: ["nurnberg", "borussia_dortmund", "manchester_city", "barcelona", "galatasaray"], now: "galatasaray" },
  { slot: "LCM", tier: "average", name: "Granit Xhaka", nation: "Switzerland", positions: ["CM"], ovr: 82, club: "Arsenal", season: "2018/19", clubs: ["basel", "borussia_monchengladbach", "arsenal", "bayer_leverkusen", "sunderland"], now: "sunderland" },

  // RCM ×10
  { slot: "RCM", tier: "legendary", name: "Johan Cruyff", nation: "Netherlands", positions: ["CM", "CAM"], ovr: 91, club: "Barcelona", season: "1973", clubs: ["ajax", "barcelona", "los_angeles_aztecs", "washington_diplomats", "feyenoord"], now: "retired" },
  { slot: "RCM", tier: "excellent", name: "Toni Kroos", nation: "Germany", positions: ["CM"], ovr: 90, club: "Real Madrid", season: "2016/17", clubs: ["bayer_leverkusen", "bayern_munich", "real_madrid"], now: "retired" },
  { slot: "RCM", tier: "excellent", name: "Kevin De Bruyne", nation: "Belgium", positions: ["CM", "CAM"], ovr: 89, club: "Manchester City", season: "2022/23", clubs: ["genk", "werder_bremen", "chelsea", "wolfsburg", "manchester_city", "napoli"], now: "napoli" },
  { slot: "RCM", tier: "good", name: "Frank Lampard", nation: "England", positions: ["CM"], ovr: 88, club: "Chelsea", season: "2004/05", clubs: ["west_ham_united", "chelsea", "manchester_city", "new_york_city"], now: "retired" },
  { slot: "RCM", tier: "good", name: "Steven Gerrard", nation: "England", positions: ["CM"], ovr: 87, club: "Liverpool", season: "2004/05", clubs: ["liverpool", "la_galaxy"], now: "retired" },
  { slot: "RCM", tier: "average", name: "James Milner", nation: "England", positions: ["CM"], ovr: 82, club: "Liverpool", season: "2019/20", clubs: ["leeds_united", "newcastle_united", "aston_villa", "manchester_city", "liverpool", "brighton"], now: "retired" },
  { slot: "RCM", tier: "average", name: "Ivan Rakitić", nation: "Croatia", positions: ["CM"], ovr: 84, club: "Barcelona", season: "2014/15", clubs: ["basel", "schalke_04", "sevilla", "barcelona", "al_shabab", "hajduk_split"], now: "retired" },
  { slot: "RCM", tier: "excellent", name: "Bastian Schweinsteiger", nation: "Germany", positions: ["CM"], ovr: 85, club: "Bayern Munich", season: "2012/13", clubs: ["bayern_munich", "manchester_united", "chicago_fire"], now: "retired" },
  { slot: "RCM", tier: "good", name: "Leon Goretzka", nation: "Germany", positions: ["CM", "CDM"], ovr: 85, club: "Bayern Munich", season: "2020/21", clubs: ["schalke_04", "bayern_munich", "aston_villa"], now: "aston_villa" },
  { slot: "RCM", tier: "average", name: "Moussa Sissoko", nation: "France", positions: ["CM"], ovr: 81, club: "Tottenham Hotspur", season: "2017/18", clubs: ["toulouse", "newcastle_united", "tottenham_hotspur", "watford", "nantes", "panathinaikos"], now: "panathinaikos" },

  // LW ×10
  { slot: "LW", tier: "legendary", name: "Diego Maradona", nation: "Argentina", positions: ["LW"], ovr: 92, club: "Napoli", season: "1986/87", clubs: ["argentinos_juniors", "boca_juniors", "barcelona", "napoli", "sevilla", "newells_old_boys"], now: "retired" },
  { slot: "LW", tier: "excellent", name: "Ronaldinho", nation: "Brazil", positions: ["LW"], ovr: 90, club: "Barcelona", season: "2005/06", clubs: ["gremio", "paris_saint_germain", "barcelona", "ac_milan", "flamengo", "atletico_mineiro", "queretaro", "fluminense", "ravenna"], now: "ravenna" },
  { slot: "LW", tier: "excellent", name: "Franck Ribéry", nation: "France", positions: ["LW"], ovr: 88, club: "Bayern Munich", season: "2012/13", clubs: ["metz", "galatasaray", "marseille", "bayern_munich", "fiorentina", "salernitana"], now: "retired" },
  { slot: "LW", tier: "good", name: "Ryan Giggs", nation: "Wales", positions: ["LW"], ovr: 86, club: "Manchester United", season: "2007/08", clubs: ["manchester_united"], now: "retired" },
  { slot: "LW", tier: "good", name: "Eden Hazard", nation: "Belgium", positions: ["LW"], ovr: 85, club: "Chelsea", season: "2018/19", clubs: ["lille", "chelsea", "real_madrid"], now: "retired" },
  { slot: "LW", tier: "average", name: "Lorenzo Insigne", nation: "Italy", positions: ["LW"], ovr: 83, club: "Napoli", season: "2017/18", clubs: ["napoli", "toronto_fc", "sampdoria"], now: "sampdoria" },
  { slot: "LW", tier: "average", name: "Jack Grealish", nation: "England", positions: ["LW"], ovr: 84, club: "Manchester City", season: "2022/23", clubs: ["aston_villa", "manchester_city", "everton"], now: "everton" },
  { slot: "LW", tier: "excellent", name: "Neymar", nation: "Brazil", positions: ["LW"], ovr: 89, club: "Paris Saint-Germain", season: "2017/18", clubs: ["santos", "barcelona", "paris_saint_germain", "al_hilal"], now: "santos" },
  { slot: "LW", tier: "good", name: "Sadio Mané", nation: "Senegal", positions: ["LW", "ST"], ovr: 86, club: "Liverpool", season: "2018/19", clubs: ["metz", "red_bull_salzburg", "southampton", "liverpool", "bayern_munich", "al_nassr"], now: "al_nassr" },
  { slot: "LW", tier: "average", name: "Christian Pulisic", nation: "United States", positions: ["LW", "RW"], ovr: 82, club: "Chelsea", season: "2020/21", clubs: ["borussia_dortmund", "chelsea", "ac_milan"], now: "ac_milan" },

  // RW ×10
  { slot: "RW", tier: "excellent", name: "Lionel Messi", nation: "Argentina", positions: ["RW"], ovr: 93, club: "Barcelona", season: "2011/12", clubs: ["barcelona", "paris_saint_germain", "inter_miami"], now: "inter_miami" },
  { slot: "RW", tier: "legendary", name: "Cristiano Ronaldo", nation: "Portugal", positions: ["ST", "LW"], ovr: 92, club: "Real Madrid", season: "2013/14", clubs: ["sporting_cp", "manchester_united", "real_madrid", "juventus", "al_nassr"], now: "al_nassr" },
  { slot: "RW", tier: "excellent", name: "Mohamed Salah", nation: "Egypt", positions: ["RW"], ovr: 86, club: "Liverpool", season: "2018/19", clubs: ["al_mokawloon", "basel", "chelsea", "fiorentina", "roma", "liverpool", "trabzonspor"], now: "trabzonspor" },
  { slot: "RW", tier: "good", name: "David Beckham", nation: "England", positions: ["RW"], ovr: 87, club: "Manchester United", season: "1998/99", clubs: ["manchester_united", "real_madrid", "la_galaxy", "ac_milan", "paris_saint_germain"], now: "retired" },
  { slot: "RW", tier: "good", name: "Arjen Robben", nation: "Netherlands", positions: ["RW"], ovr: 88, club: "Bayern Munich", season: "2012/13", clubs: ["groningen", "psv", "chelsea", "real_madrid", "bayern_munich"], now: "retired" },
  { slot: "RW", tier: "average", name: "Jesús Navas", nation: "Spain", positions: ["RW"], ovr: 82, club: "Sevilla", season: "2020/21", clubs: ["sevilla", "manchester_city"], now: "retired" },
  { slot: "RW", tier: "average", name: "Riyad Mahrez", nation: "Algeria", positions: ["RW"], ovr: 85, club: "Manchester City", season: "2021/22", clubs: ["leicester_city", "manchester_city", "al_ahli", "al_shamal"], now: "al_shamal" },
  { slot: "RW", tier: "excellent", name: "Ousmane Dembélé", nation: "France", positions: ["RW", "LW"], ovr: 89, club: "Paris Saint-Germain", season: "2023/24", clubs: ["rennes", "borussia_dortmund", "barcelona", "paris_saint_germain"], now: "paris_saint_germain" },
  { slot: "RW", tier: "good", name: "Bukayo Saka", nation: "England", positions: ["RW"], ovr: 85, club: "Arsenal", season: "2022/23", clubs: ["arsenal"], now: "arsenal" },
  { slot: "RW", tier: "average", name: "Pedro", nation: "Spain", positions: ["RW", "LW"], ovr: 81, club: "Barcelona", season: "2014/15", clubs: ["barcelona", "chelsea", "roma", "lazio"], now: "retired" },

  // ST ×10
  { slot: "ST", tier: "legendary", name: "Pelé", nation: "Brazil", positions: ["ST", "RW"], ovr: 92, club: "Brazil", season: "1970", clubs: ["santos", "new_york_cosmos"], now: "retired" },
  { slot: "ST", tier: "excellent", name: "Ronaldo Nazário", nation: "Brazil", positions: ["ST"], ovr: 90, club: "Brazil", season: "2002", clubs: ["cruzeiro", "psv", "barcelona", "inter", "real_madrid", "ac_milan", "corinthians"], now: "retired" },
  { slot: "ST", tier: "excellent", name: "Karim Benzema", nation: "France", positions: ["ST"], ovr: 87, club: "Real Madrid", season: "2021/22", clubs: ["lyon", "real_madrid", "al_ittihad", "al_hilal"], now: "free agent" },
  { slot: "ST", tier: "good", name: "Didier Drogba", nation: "Ivory Coast", positions: ["ST"], ovr: 86, club: "Chelsea", season: "2004/05", clubs: ["guingamp", "marseille", "chelsea", "shanghai_shenhua", "galatasaray", "montreal"], now: "retired" },
  { slot: "ST", tier: "good", name: "Kylian Mbappé", nation: "France", positions: ["ST", "LW"], ovr: 89, club: "Paris Saint-Germain", season: "2017/18", clubs: ["monaco", "paris_saint_germain", "real_madrid"], now: "real_madrid" },
  { slot: "ST", tier: "average", name: "Jamie Vardy", nation: "England", positions: ["ST"], ovr: 84, club: "Leicester City", season: "2015/16", clubs: ["leicester_city", "cremonese", "burnley"], now: "burnley" },
  { slot: "ST", tier: "average", name: "Olivier Giroud", nation: "France", positions: ["ST"], ovr: 82, club: "AC Milan", season: "2021/22", clubs: ["montpellier", "arsenal", "chelsea", "ac_milan", "los_angeles_fc", "lille"], now: "lille" },
  { slot: "ST", tier: "excellent", name: "Robert Lewandowski", nation: "Poland", positions: ["ST"], ovr: 88, club: "Bayern Munich", season: "2019/20", clubs: ["lech_poznan", "borussia_dortmund", "bayern_munich", "barcelona", "chicago_fire"], now: "chicago_fire" },
  { slot: "ST", tier: "good", name: "Harry Kane", nation: "England", positions: ["ST"], ovr: 88, club: "Tottenham Hotspur", season: "2017/18", clubs: ["tottenham_hotspur", "bayern_munich"], now: "bayern_munich" },
  { slot: "ST", tier: "average", name: "Anthony Martial", nation: "France", positions: ["ST", "LW"], ovr: 82, club: "Manchester United", season: "2015/16", clubs: ["lyon", "monaco", "manchester_united", "aek_athens", "monterrey"], now: "free agent" },
];