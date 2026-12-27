/**
 * Curated Auction XI master pool — 110 icons (legends → modern stars).
 * `clubs` = European top-flight club ids (UCL crest assets) used for chem + lot UI.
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
  /** Optional override; default `/assets/auction/portraits/{slug}.jpg`. */
  portraitAsset?: string;
};

/** club ids: arsenal, atletico_madrid, ac_milan, barcelona, bayern_munich, borussia_dortmund, chelsea, inter, juventus, lazio, liverpool, manchester_city, manchester_united, napoli, paris_saint_germain, real_madrid, roma, sevilla, tottenham_hotspur, valencia, ajax, monaco, leicester_city, marseille, bayer_leverkusen, everton, galatasaray, porto, benfica */
export const AUCTION_CATALOG: AuctionCatalogRow[] = [
  // GK ×10
  { slot: "GK", tier: "legendary", name: "Gianluigi Buffon", nation: "Italy", positions: ["GK"], ovr: 92, club: "Juventus", season: "2016/17", clubs: ["juventus", "paris_saint_germain"] },
  { slot: "GK", tier: "excellent", name: "Manuel Neuer", nation: "Germany", positions: ["GK"], ovr: 90, club: "Bayern Munich", season: "2013/14", clubs: ["bayern_munich", "borussia_dortmund", "schalke_04"] },
  { slot: "GK", tier: "excellent", name: "Iker Casillas", nation: "Spain", positions: ["GK"], ovr: 89, club: "Real Madrid", season: "2007/08", clubs: ["real_madrid", "porto"] },
  { slot: "GK", tier: "good", name: "Petr Čech", nation: "Czech Republic", positions: ["GK"], ovr: 86, club: "Chelsea", season: "2004/05", clubs: ["chelsea", "arsenal"] },
  { slot: "GK", tier: "good", name: "Peter Schmeichel", nation: "Denmark", positions: ["GK"], ovr: 85, club: "Manchester United", season: "1998/99", clubs: ["manchester_united", "sporting_cp"] },
  { slot: "GK", tier: "average", name: "Emiliano Martínez", nation: "Argentina", positions: ["GK"], ovr: 82, club: "Aston Villa", season: "2023/24", clubs: ["aston_villa", "arsenal"] },
  { slot: "GK", tier: "average", name: "Hugo Lloris", nation: "France", positions: ["GK"], ovr: 81, club: "Tottenham Hotspur", season: "2017/18", clubs: ["tottenham_hotspur", "lyon", "nice"] },
  { slot: "GK", tier: "excellent", name: "Thibaut Courtois", nation: "Belgium", positions: ["GK"], ovr: 88, club: "Real Madrid", season: "2021/22", clubs: ["real_madrid", "chelsea", "atletico_madrid"] },
  { slot: "GK", tier: "good", name: "Alisson", nation: "Brazil", positions: ["GK"], ovr: 86, club: "Liverpool", season: "2019/20", clubs: ["liverpool", "roma"] },
  { slot: "GK", tier: "average", name: "Marc-André ter Stegen", nation: "Germany", positions: ["GK"], ovr: 82, club: "Barcelona", season: "2018/19", clubs: ["barcelona"] },

  // LB ×10
  { slot: "LB", tier: "legendary", name: "Paolo Maldini", nation: "Italy", positions: ["LB", "CB"], ovr: 92, club: "AC Milan", season: "2006/07", clubs: ["ac_milan"] },
  { slot: "LB", tier: "excellent", name: "Roberto Carlos", nation: "Brazil", positions: ["LB"], ovr: 90, club: "Real Madrid", season: "2002/03", clubs: ["real_madrid", "inter"] },
  { slot: "LB", tier: "excellent", name: "Ashley Cole", nation: "England", positions: ["LB"], ovr: 87, club: "Chelsea", season: "2009/10", clubs: ["arsenal", "chelsea", "roma"] },
  { slot: "LB", tier: "good", name: "Marcelo", nation: "Brazil", positions: ["LB"], ovr: 88, club: "Real Madrid", season: "2016/17", clubs: ["real_madrid", "flamengo"] },
  { slot: "LB", tier: "good", name: "Andrew Robertson", nation: "Scotland", positions: ["LB"], ovr: 86, club: "Liverpool", season: "2018/19", clubs: ["liverpool", "hull_city"] },
  { slot: "LB", tier: "average", name: "Luke Shaw", nation: "England", positions: ["LB"], ovr: 82, club: "Manchester United", season: "2023/24", clubs: ["manchester_united", "southampton"] },
  { slot: "LB", tier: "average", name: "Jordi Alba", nation: "Spain", positions: ["LB"], ovr: 86, club: "Barcelona", season: "2014/15", clubs: ["barcelona", "valencia"] },
  { slot: "LB", tier: "excellent", name: "Patrice Evra", nation: "France", positions: ["LB"], ovr: 86, club: "Manchester United", season: "2007/08", clubs: ["manchester_united", "juventus", "monaco", "marseille"] },
  { slot: "LB", tier: "good", name: "Ferland Mendy", nation: "France", positions: ["LB"], ovr: 84, club: "Real Madrid", season: "2021/22", clubs: ["real_madrid", "lyon"] },
  { slot: "LB", tier: "average", name: "Nacho Monreal", nation: "Spain", positions: ["LB"], ovr: 81, club: "Arsenal", season: "2014/15", clubs: ["arsenal", "real_sociedad"] },

  // LCB ×10
  { slot: "LCB", tier: "legendary", name: "Franco Baresi", nation: "Italy", positions: ["CB"], ovr: 91, club: "AC Milan", season: "1993/94", clubs: ["ac_milan"] },
  { slot: "LCB", tier: "excellent", name: "Leonardo Bonucci", nation: "Italy", positions: ["CB"], ovr: 87, club: "Juventus", season: "2016/17", clubs: ["juventus", "ac_milan", "paris_saint_germain"] },
  { slot: "LCB", tier: "excellent", name: "Fabio Cannavaro", nation: "Italy", positions: ["CB"], ovr: 88, club: "Italy", season: "2006", clubs: ["juventus", "real_madrid", "inter", "parma"] },
  { slot: "LCB", tier: "good", name: "Virgil van Dijk", nation: "Netherlands", positions: ["CB"], ovr: 89, club: "Liverpool", season: "2018/19", clubs: ["liverpool", "southampton", "celtic"] },
  { slot: "LCB", tier: "good", name: "John Terry", nation: "England", positions: ["CB"], ovr: 87, club: "Chelsea", season: "2004/05", clubs: ["chelsea", "aston_villa"] },
  { slot: "LCB", tier: "average", name: "Harry Maguire", nation: "England", positions: ["CB"], ovr: 81, club: "Manchester United", season: "2020/21", clubs: ["manchester_united", "leicester_city", "hull_city"] },
  { slot: "LCB", tier: "average", name: "Joël Matip", nation: "Cameroon", positions: ["CB"], ovr: 82, club: "Liverpool", season: "2021/22", clubs: ["liverpool", "schalke_04"] },
  { slot: "LCB", tier: "excellent", name: "Matthijs de Ligt", nation: "Netherlands", positions: ["CB"], ovr: 86, club: "Juventus", season: "2019/20", clubs: ["juventus", "bayern_munich", "ajax"] },
  { slot: "LCB", tier: "good", name: "Sergio Ramos", nation: "Spain", positions: ["CB"], ovr: 90, club: "Real Madrid", season: "2016/17", clubs: ["real_madrid", "paris_saint_germain", "sevilla"] },
  { slot: "LCB", tier: "average", name: "Eric Dier", nation: "England", positions: ["CB", "CDM"], ovr: 81, club: "Tottenham Hotspur", season: "2017/18", clubs: ["tottenham_hotspur", "sporting_cp"] },

  // RCB ×10
  { slot: "RCB", tier: "legendary", name: "Franz Beckenbauer", nation: "Germany", positions: ["CB"], ovr: 91, club: "Bayern Munich", season: "1974", clubs: ["bayern_munich", "hamburger_sv"] },
  { slot: "RCB", tier: "excellent", name: "Alessandro Nesta", nation: "Italy", positions: ["CB"], ovr: 87, club: "AC Milan", season: "2006/07", clubs: ["ac_milan", "lazio"] },
  { slot: "RCB", tier: "excellent", name: "Rio Ferdinand", nation: "England", positions: ["CB"], ovr: 88, club: "Manchester United", season: "2007/08", clubs: ["manchester_united", "leeds_united", "west_ham_united"] },
  { slot: "RCB", tier: "good", name: "Gerard Piqué", nation: "Spain", positions: ["CB"], ovr: 88, club: "Barcelona", season: "2010/11", clubs: ["barcelona", "manchester_united"] },
  { slot: "RCB", tier: "good", name: "Raphaël Varane", nation: "France", positions: ["CB"], ovr: 86, club: "Real Madrid", season: "2017/18", clubs: ["real_madrid", "manchester_united"] },
  { slot: "RCB", tier: "average", name: "Gary Cahill", nation: "England", positions: ["CB"], ovr: 82, club: "Chelsea", season: "2014/15", clubs: ["chelsea", "aston_villa", "bolton_wanderers"] },
  { slot: "RCB", tier: "average", name: "Antonio Rüdiger", nation: "Germany", positions: ["CB"], ovr: 83, club: "Real Madrid", season: "2023/24", clubs: ["real_madrid", "chelsea", "roma", "stuttgart"] },
  { slot: "RCB", tier: "excellent", name: "Thiago Silva", nation: "Brazil", positions: ["CB"], ovr: 87, club: "Chelsea", season: "2020/21", clubs: ["chelsea", "paris_saint_germain", "ac_milan"] },
  { slot: "RCB", tier: "good", name: "John Stones", nation: "England", positions: ["CB"], ovr: 85, club: "Manchester City", season: "2020/21", clubs: ["manchester_city", "everton"] },
  { slot: "RCB", tier: "average", name: "Victor Lindelöf", nation: "Sweden", positions: ["CB"], ovr: 82, club: "Manchester United", season: "2018/19", clubs: ["manchester_united", "benfica"] },

  // RB ×10
  { slot: "RB", tier: "legendary", name: "Cafu", nation: "Brazil", positions: ["RB"], ovr: 91, club: "AC Milan", season: "2006/07", clubs: ["ac_milan", "roma", "sao_paulo"] },
  { slot: "RB", tier: "excellent", name: "Dani Alves", nation: "Brazil", positions: ["RB"], ovr: 89, club: "Barcelona", season: "2010/11", clubs: ["barcelona", "juventus", "paris_saint_germain", "sevilla"] },
  { slot: "RB", tier: "excellent", name: "Javier Zanetti", nation: "Argentina", positions: ["RB"], ovr: 88, club: "Inter", season: "2009/10", clubs: ["inter"] },
  { slot: "RB", tier: "good", name: "Trent Alexander-Arnold", nation: "England", positions: ["RB"], ovr: 86, club: "Liverpool", season: "2019/20", clubs: ["liverpool"] },
  { slot: "RB", tier: "good", name: "Kyle Walker", nation: "England", positions: ["RB"], ovr: 85, club: "Manchester City", season: "2022/23", clubs: ["manchester_city", "tottenham_hotspur"] },
  { slot: "RB", tier: "average", name: "Gary Neville", nation: "England", positions: ["RB"], ovr: 82, club: "Manchester United", season: "2006/07", clubs: ["manchester_united"] },
  { slot: "RB", tier: "average", name: "César Azpilicueta", nation: "Spain", positions: ["RB", "CB"], ovr: 81, club: "Chelsea", season: "2016/17", clubs: ["chelsea", "atletico_madrid", "marseille"] },
  { slot: "RB", tier: "excellent", name: "João Cancelo", nation: "Portugal", positions: ["RB", "LB"], ovr: 87, club: "Manchester City", season: "2021/22", clubs: ["manchester_city", "bayern_munich", "juventus", "inter", "valencia", "benfica"] },
  { slot: "RB", tier: "good", name: "Reece James", nation: "England", positions: ["RB"], ovr: 85, club: "Chelsea", season: "2021/22", clubs: ["chelsea"] },
  { slot: "RB", tier: "average", name: "Kieran Trippier", nation: "England", positions: ["RB"], ovr: 82, club: "Newcastle United", season: "2022/23", clubs: ["newcastle_united", "atletico_madrid", "tottenham_hotspur", "burnley"] },

  // CDM ×10
  { slot: "CDM", tier: "legendary", name: "Claude Makélélé", nation: "France", positions: ["CDM"], ovr: 89, club: "Chelsea", season: "2004/05", clubs: ["chelsea", "real_madrid", "monaco"] },
  { slot: "CDM", tier: "excellent", name: "Sergio Busquets", nation: "Spain", positions: ["CDM"], ovr: 91, club: "Barcelona", season: "2010/11", clubs: ["barcelona", "inter"] },
  { slot: "CDM", tier: "excellent", name: "N'Golo Kanté", nation: "France", positions: ["CDM", "CM"], ovr: 84, club: "Chelsea", season: "2016/17", clubs: ["leicester_city", "chelsea", "al_ittihad"] },
  { slot: "CDM", tier: "good", name: "Casemiro", nation: "Brazil", positions: ["CDM"], ovr: 87, club: "Real Madrid", season: "2017/18", clubs: ["real_madrid", "manchester_united", "porto"] },
  { slot: "CDM", tier: "good", name: "Roy Keane", nation: "Ireland", positions: ["CDM", "CM"], ovr: 88, club: "Manchester United", season: "1998/99", clubs: ["manchester_united", "nottingham_forest"] },
  { slot: "CDM", tier: "average", name: "Fabinho", nation: "Brazil", positions: ["CDM"], ovr: 84, club: "Liverpool", season: "2019/20", clubs: ["liverpool", "monaco", "rio_ave"] },
  { slot: "CDM", tier: "average", name: "Rodri", nation: "Spain", positions: ["CDM"], ovr: 89, club: "Manchester City", season: "2022/23", clubs: ["manchester_city", "atletico_madrid", "barcelona", "villarreal"] },
  { slot: "CDM", tier: "excellent", name: "Declan Rice", nation: "England", positions: ["CDM", "CM"], ovr: 85, club: "Arsenal", season: "2023/24", clubs: ["arsenal", "west_ham_united"] },
  { slot: "CDM", tier: "good", name: "Javi Martínez", nation: "Spain", positions: ["CDM", "CB"], ovr: 85, club: "Bayern Munich", season: "2012/13", clubs: ["bayern_munich", "athletic_bilbao"] },
  { slot: "CDM", tier: "average", name: "Oriol Romeu", nation: "Spain", positions: ["CDM"], ovr: 82, club: "Girona", season: "2023/24", clubs: ["girona", "southampton", "chelsea", "valencia"] },

  // LCM ×10
  { slot: "LCM", tier: "legendary", name: "Zinedine Zidane", nation: "France", positions: ["CM", "CAM"], ovr: 91, club: "Real Madrid", season: "2002", clubs: ["real_madrid", "juventus", "bordeaux"] },
  { slot: "LCM", tier: "excellent", name: "Xavi", nation: "Spain", positions: ["CM"], ovr: 90, club: "Barcelona", season: "2010/11", clubs: ["barcelona"] },
  { slot: "LCM", tier: "excellent", name: "Luka Modrić", nation: "Croatia", positions: ["CM"], ovr: 90, club: "Real Madrid", season: "2017/18", clubs: ["real_madrid", "tottenham_hotspur", "dinamo_zagreb", "ac_milan"] },
  { slot: "LCM", tier: "good", name: "Paul Scholes", nation: "England", positions: ["CM", "CAM"], ovr: 87, club: "Manchester United", season: "2007/08", clubs: ["manchester_united"] },
  { slot: "LCM", tier: "good", name: "Arturo Vidal", nation: "Chile", positions: ["CM", "CDM"], ovr: 86, club: "Juventus", season: "2014/15", clubs: ["juventus", "bayern_munich", "barcelona", "inter"] },
  { slot: "LCM", tier: "average", name: "Jordan Henderson", nation: "England", positions: ["CM"], ovr: 83, club: "Liverpool", season: "2018/19", clubs: ["liverpool", "ajax"] },
  { slot: "LCM", tier: "average", name: "Jorginho", nation: "Italy", positions: ["CM", "CDM"], ovr: 82, club: "Chelsea", season: "2020/21", clubs: ["chelsea", "napoli", "arsenal"] },
  { slot: "LCM", tier: "excellent", name: "Andrés Iniesta", nation: "Spain", positions: ["CM"], ovr: 90, club: "Barcelona", season: "2010/11", clubs: ["barcelona"] },
  { slot: "LCM", tier: "good", name: "İlkay Gündoğan", nation: "Germany", positions: ["CM"], ovr: 85, club: "Manchester City", season: "2022/23", clubs: ["manchester_city", "borussia_dortmund"] },
  { slot: "LCM", tier: "average", name: "Granit Xhaka", nation: "Switzerland", positions: ["CM"], ovr: 82, club: "Arsenal", season: "2018/19", clubs: ["arsenal", "bayer_leverkusen", "borussia_monchengladbach"] },

  // RCM ×10
  { slot: "RCM", tier: "legendary", name: "Johan Cruyff", nation: "Netherlands", positions: ["CM", "CAM"], ovr: 91, club: "Barcelona", season: "1973", clubs: ["ajax", "barcelona", "feyenoord"] },
  { slot: "RCM", tier: "excellent", name: "Toni Kroos", nation: "Germany", positions: ["CM"], ovr: 90, club: "Real Madrid", season: "2016/17", clubs: ["real_madrid", "bayern_munich", "bayer_leverkusen"] },
  { slot: "RCM", tier: "excellent", name: "Kevin De Bruyne", nation: "Belgium", positions: ["CM", "CAM"], ovr: 89, club: "Manchester City", season: "2022/23", clubs: ["manchester_city", "chelsea", "wolfsburg", "genk"] },
  { slot: "RCM", tier: "good", name: "Frank Lampard", nation: "England", positions: ["CM"], ovr: 88, club: "Chelsea", season: "2004/05", clubs: ["chelsea", "manchester_city", "west_ham_united"] },
  { slot: "RCM", tier: "good", name: "Steven Gerrard", nation: "England", positions: ["CM"], ovr: 87, club: "Liverpool", season: "2004/05", clubs: ["liverpool", "la_galaxy"] },
  { slot: "RCM", tier: "average", name: "James Milner", nation: "England", positions: ["CM"], ovr: 82, club: "Liverpool", season: "2019/20", clubs: ["liverpool", "manchester_city", "aston_villa", "newcastle_united", "leeds_united"] },
  { slot: "RCM", tier: "average", name: "Ivan Rakitić", nation: "Croatia", positions: ["CM"], ovr: 84, club: "Barcelona", season: "2014/15", clubs: ["barcelona", "sevilla", "schalke_04"] },
  { slot: "RCM", tier: "excellent", name: "Bastian Schweinsteiger", nation: "Germany", positions: ["CM"], ovr: 85, club: "Bayern Munich", season: "2012/13", clubs: ["bayern_munich", "manchester_united"] },
  { slot: "RCM", tier: "good", name: "Leon Goretzka", nation: "Germany", positions: ["CM", "CDM"], ovr: 85, club: "Bayern Munich", season: "2020/21", clubs: ["bayern_munich", "schalke_04"] },
  { slot: "RCM", tier: "average", name: "Moussa Sissoko", nation: "France", positions: ["CM"], ovr: 81, club: "Tottenham Hotspur", season: "2017/18", clubs: ["tottenham_hotspur", "newcastle_united", "nice", "toulouse"] },

  // LW ×10
  { slot: "LW", tier: "legendary", name: "Diego Maradona", nation: "Argentina", positions: ["LW"], ovr: 92, club: "Napoli", season: "1986/87", clubs: ["napoli", "barcelona", "sevilla"] },
  { slot: "LW", tier: "excellent", name: "Ronaldinho", nation: "Brazil", positions: ["LW"], ovr: 90, club: "Barcelona", season: "2005/06", clubs: ["barcelona", "ac_milan", "paris_saint_germain"] },
  { slot: "LW", tier: "excellent", name: "Franck Ribéry", nation: "France", positions: ["LW"], ovr: 88, club: "Bayern Munich", season: "2012/13", clubs: ["bayern_munich", "marseille", "galatasaray"] },
  { slot: "LW", tier: "good", name: "Ryan Giggs", nation: "Wales", positions: ["LW"], ovr: 86, club: "Manchester United", season: "2007/08", clubs: ["manchester_united"] },
  { slot: "LW", tier: "good", name: "Eden Hazard", nation: "Belgium", positions: ["LW"], ovr: 85, club: "Chelsea", season: "2018/19", clubs: ["chelsea", "real_madrid", "lille"] },
  { slot: "LW", tier: "average", name: "Lorenzo Insigne", nation: "Italy", positions: ["LW"], ovr: 83, club: "Napoli", season: "2017/18", clubs: ["napoli", "toronto_fc"] },
  { slot: "LW", tier: "average", name: "Jack Grealish", nation: "England", positions: ["LW"], ovr: 84, club: "Manchester City", season: "2022/23", clubs: ["manchester_city", "aston_villa"] },
  { slot: "LW", tier: "excellent", name: "Neymar", nation: "Brazil", positions: ["LW"], ovr: 89, club: "Paris Saint-Germain", season: "2017/18", clubs: ["paris_saint_germain", "barcelona", "santos"] },
  { slot: "LW", tier: "good", name: "Sadio Mané", nation: "Senegal", positions: ["LW", "ST"], ovr: 86, club: "Liverpool", season: "2018/19", clubs: ["liverpool", "bayern_munich", "southampton", "rb_leipzig"] },
  { slot: "LW", tier: "average", name: "Christian Pulisic", nation: "United States", positions: ["LW", "RW"], ovr: 82, club: "Chelsea", season: "2020/21", clubs: ["chelsea", "borussia_dortmund"] },

  // RW ×10
  { slot: "RW", tier: "excellent", name: "Lionel Messi", nation: "Argentina", positions: ["RW"], ovr: 92, club: "Barcelona", season: "2011/12", clubs: ["barcelona", "paris_saint_germain", "inter_miami"] },
  { slot: "RW", tier: "legendary", name: "Cristiano Ronaldo", nation: "Portugal", positions: ["ST", "LW"], ovr: 92, club: "Real Madrid", season: "2013/14", clubs: ["manchester_united", "real_madrid", "juventus", "sporting_cp"] },
  { slot: "RW", tier: "excellent", name: "Mohamed Salah", nation: "Egypt", positions: ["RW"], ovr: 86, club: "Liverpool", season: "2018/19", clubs: ["liverpool", "roma", "chelsea", "fiorentina"] },
  { slot: "RW", tier: "good", name: "David Beckham", nation: "England", positions: ["RW"], ovr: 87, club: "Manchester United", season: "1998/99", clubs: ["manchester_united", "real_madrid", "paris_saint_germain", "ac_milan", "la_galaxy"] },
  { slot: "RW", tier: "good", name: "Arjen Robben", nation: "Netherlands", positions: ["RW"], ovr: 88, club: "Bayern Munich", season: "2012/13", clubs: ["bayern_munich", "real_madrid", "chelsea", "psv", "groningen"] },
  { slot: "RW", tier: "average", name: "Jesús Navas", nation: "Spain", positions: ["RW"], ovr: 82, club: "Sevilla", season: "2020/21", clubs: ["sevilla", "manchester_city", "monaco"] },
  { slot: "RW", tier: "average", name: "Riyad Mahrez", nation: "Algeria", positions: ["RW"], ovr: 85, club: "Manchester City", season: "2021/22", clubs: ["manchester_city", "leicester_city"] },
  { slot: "RW", tier: "excellent", name: "Ousmane Dembélé", nation: "France", positions: ["RW", "LW"], ovr: 89, club: "Barcelona", season: "2023/24", clubs: ["barcelona", "paris_saint_germain", "borussia_dortmund"] },
  { slot: "RW", tier: "good", name: "Bukayo Saka", nation: "England", positions: ["RW"], ovr: 85, club: "Arsenal", season: "2022/23", clubs: ["arsenal"] },
  { slot: "RW", tier: "average", name: "Pedro", nation: "Spain", positions: ["RW", "LW"], ovr: 81, club: "Chelsea", season: "2014/15", clubs: ["chelsea", "barcelona", "lazio", "roma"] },

  // ST ×10
  { slot: "ST", tier: "legendary", name: "Pelé", nation: "Brazil", positions: ["ST", "RW"], ovr: 92, club: "Brazil", season: "1970", clubs: [] },
  { slot: "ST", tier: "excellent", name: "Ronaldo Nazário", nation: "Brazil", positions: ["ST"], ovr: 90, club: "Brazil", season: "2002", clubs: ["barcelona", "inter", "real_madrid", "ac_milan", "psv"] },
  { slot: "ST", tier: "excellent", name: "Karim Benzema", nation: "France", positions: ["ST"], ovr: 87, club: "Real Madrid", season: "2021/22", clubs: ["real_madrid", "lyon"] },
  { slot: "ST", tier: "good", name: "Didier Drogba", nation: "Ivory Coast", positions: ["ST"], ovr: 86, club: "Chelsea", season: "2004/05", clubs: ["chelsea", "marseille", "galatasaray"] },
  { slot: "ST", tier: "good", name: "Kylian Mbappé", nation: "France", positions: ["ST", "LW"], ovr: 89, club: "Paris Saint-Germain", season: "2017/18", clubs: ["paris_saint_germain", "real_madrid", "monaco"] },
  { slot: "ST", tier: "average", name: "Jamie Vardy", nation: "England", positions: ["ST"], ovr: 84, club: "Leicester City", season: "2015/16", clubs: ["leicester_city", "fleetwood_town"] },
  { slot: "ST", tier: "average", name: "Olivier Giroud", nation: "France", positions: ["ST"], ovr: 82, club: "AC Milan", season: "2021/22", clubs: ["ac_milan", "chelsea", "arsenal", "montpellier"] },
  { slot: "ST", tier: "excellent", name: "Robert Lewandowski", nation: "Poland", positions: ["ST"], ovr: 88, club: "Bayern Munich", season: "2019/20", clubs: ["bayern_munich", "barcelona", "borussia_dortmund"] },
  { slot: "ST", tier: "good", name: "Harry Kane", nation: "England", positions: ["ST"], ovr: 88, club: "Tottenham Hotspur", season: "2017/18", clubs: ["tottenham_hotspur", "bayern_munich"] },
  { slot: "ST", tier: "average", name: "Anthony Martial", nation: "France", positions: ["ST", "LW"], ovr: 82, club: "Manchester United", season: "2015/16", clubs: ["manchester_united", "monaco"] },
];