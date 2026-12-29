/** Best XI: the 25 teams a player can be asked to build. */

export type Kind = "league" | "club" | "nation";

export interface BestTeam {
  id: string;
  kind: Kind;
  name: string;
  short: string;
  /** Shirt and trim colours. */
  kit: [shirt: string, trim: string];
  /** Club crest file in public/assets/clubs. */
  crest?: string;
  /** Letters on the shield of a league, which has no crest of its own here. */
  mark?: string;
}

const club = (
  id: string,
  name: string,
  short: string,
  crest: string,
  shirt: string,
  trim: string,
): BestTeam => ({ id, kind: "club", name, short, crest, kit: [shirt, trim] });
const league = (id: string, name: string, mark: string, shirt: string, trim: string): BestTeam => ({
  id,
  kind: "league",
  name,
  short: name,
  mark,
  kit: [shirt, trim],
});
const nation = (name: string, shirt: string, trim: string): BestTeam => ({
  id: name,
  kind: "nation",
  name,
  short: name,
  kit: [shirt, trim],
});

export const TEAMS: BestTeam[] = [
  league("LL", "La Liga", "LL", "#e2412e", "#ffd23f"),
  league("PL", "Premier League", "PL", "#0b2a6b", "#5fe0d0"),
  league("BL", "Bundesliga", "BL", "#d3122a", "#ffffff"),
  league("L1", "Ligue 1", "L1", "#0a1f3c", "#d8f04a"),
  club("rma", "Real Madrid", "Real Madrid", "real_madrid", "#fbfaf4", "#c9a13b"),
  club("bar", "Barcelona", "Barcelona", "barcelona", "#a3123c", "#1c4fa0"),
  club("atm", "Atlético Madrid", "Atlético", "atletico_madrid", "#cf2032", "#ffffff"),
  club("psg", "Paris Saint-Germain", "PSG", "paris_saint_germain", "#12305c", "#e0323c"),
  club("mun", "Manchester United", "Man United", "manchester_united", "#d3161f", "#ffe100"),
  club("mci", "Manchester City", "Man City", "manchester_city", "#74b9e8", "#13294b"),
  club("ars", "Arsenal", "Arsenal", "arsenal", "#e01a22", "#ffffff"),
  club("che", "Chelsea", "Chelsea", "chelsea", "#1546a8", "#ffffff"),
  club("liv", "Liverpool", "Liverpool", "liverpool", "#c3102e", "#f6d13c"),
  club("bay", "Bayern Munich", "Bayern", "bayern_munich", "#dc0a2d", "#ffffff"),
  club("int", "Inter Milan", "Inter", "inter", "#0f57b8", "#141414"),
  club("mil", "AC Milan", "AC Milan", "ac_milan", "#c8101f", "#141414"),
  nation("Brazil", "#ffd800", "#1c3f94"),
  nation("Germany", "#fbfaf4", "#141414"),
  nation("Argentina", "#7cc3ec", "#ffffff"),
  nation("Spain", "#cf1126", "#ffc400"),
  nation("Portugal", "#a5122a", "#f4f1e6"),
  nation("Netherlands", "#f36c21", "#ffffff"),
  nation("France", "#1c2f6e", "#e0323c"),
  nation("England", "#fbfaf4", "#13294b"),
  nation("Italy", "#1b5fc1", "#ffffff"),
];

export const TEAM_BY_ID = new Map(TEAMS.map((t) => [t.id, t]));

export const KINDS: Record<Kind, string> = {
  league: "Leagues",
  club: "Clubs",
  nation: "National teams",
};
