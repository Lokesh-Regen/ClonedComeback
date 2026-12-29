import { CARD_STATS } from "@/game/auction/cardStats";
import { PORTRAIT_FOCUS, type PortraitFocus } from "@/game/auction/portraitFocus";
import type { Pos } from "@/game/data";
import { ROWS } from "./players";
import { TEAMS } from "./teams";

export type Six = readonly [number, number, number, number, number, number];

export interface BestPlayer {
  id: string;
  name: string;
  /** What fits on a card ribbon or under a shirt. */
  short: string;
  nation: string;
  /** Best position first. */
  positions: Pos[];
  ovr: number;
  /** Pace, shooting, passing, dribbling, defending, physical; see players.ts for goalkeepers. */
  six: Six;
  /** The letters the match engine reads: see rewind/types.ts. */
  traits: string;
  portrait: { src: string; focus: PortraitFocus };
}

const slug = (name: string) =>
  name
    .normalize("NFD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "_")
    .replace(/^_|_$/g, "");

/** Pictures in public/assets/bestxi/players are all cut to the card's window around the head. */
const CUT: PortraitFocus = [1.383, 0.5, 0.13, 0.65];

/** No freely licensed photo found. Add {id}.webp and take the name out to show one. */
const NO_PHOTO = new Set(
  "alain_roche gary_pallister karlheinz_forster ron_harris mark_lawrenson riccardo_ferri jorge_costa chendo tomas_renones hugo_ibarra jocelyn_angloma stefan_effenberg milinko_pantic pablo_barrios peter_doherty alan_hudson joao_alves dennis_tueart david_rocastle jose_augusto fernando_chalana giuseppe_signori kiko_narvaez kerry_dixon anthony_yeboah fernando_gomes alen_boksic".split(
    " ",
  ),
);

/** Two Brazilians and an Italian share a name; everyone else is known by his own. */
const idOf = (name: string, nation: string) =>
  name === "Jorginho" && nation === "Brazil" ? "jorginho_brazil" : slug(name);

/** Names whose last word is not what people call them. */
const SHORT: Record<string, string> = {
  "Carlos Alberto": "Carlos Alberto",
  "Roberto Carlos": "Roberto Carlos",
  "Dani Alves": "Dani Alves",
  "Djalma Santos": "Djalma Santos",
  "Nílton Santos": "Nílton Santos",
  "Júlio César": "Júlio César",
  "Gabriel Jesus": "G. Jesus",
  "Gabriel Magalhães": "Gabriel",
  "Diego Ribas": "Diego",
  "Simão Sabrosa": "Simão",
  "Stephan El Shaarawy": "El Shaarawy",
  "Tiago Mendes": "Tiago",
  "Miguel Monteiro": "Miguel",
  "Luis Suárez Miramontes": "Luisito Suárez",
  "Thiago Alcântara": "Thiago",
  "Diego Costa": "Diego Costa",
  "Douglas Costa": "Douglas Costa",
  "Paulo Sousa": "Paulo Sousa",
  "Manuel Rui Costa": "Rui Costa",
  "João Domingos Pinto": "João Pinto",
  "Cristian González": "Kily González",
  "Son Heung-min": "Son",
  "Park Ji-sung": "Park",
  "Kim Min-jae": "Kim",
  "Cha Bum-kun": "Cha",
  "Zé Roberto": "Zé Roberto",
  "Luis Enrique": "Luis Enrique",
  "Ronaldo Nazário": "Ronaldo",
  "Cristiano Ronaldo": "Cristiano",
  "Vinícius Júnior": "Vini Jr.",
  "Ademir de Menezes": "Ademir",
  "Alexis Mac Allister": "Mac Allister",
  "João Pedro": "João Pedro",
  "Mauro Silva": "Mauro Silva",
  "Thiago Silva": "Thiago Silva",
  "David Silva": "David Silva",
  "Bernardo Silva": "Bernardo",
  "Gilberto Silva": "Gilberto Silva",
  "Luis Fernández": "L. Fernández",
  "Marcos Alonso": "M. Alonso",
  "Xabi Alonso": "Xabi Alonso",
  "João Alves": "João Alves",
  "Bruno Alves": "Bruno Alves",
  "Bruno Fernandes": "B. Fernandes",
  "João Neves": "João Neves",
  "João Félix": "João Félix",
  "Diogo Costa": "Diogo Costa",
  "Jorge Costa": "Jorge Costa",
  "David Luiz": "David Luiz",
  "Filipe Luís": "Filipe Luís",
  "Adelardo Rodríguez": "Adelardo",
  "Kiko Narváez": "Kiko",
  "Peter Thompson": "P. Thompson",
  "Javier Zanetti": "Zanetti",
  "Pedro Neto": "Pedro Neto",
  "José Augusto": "José Augusto",
  "Luís Fabiano": "Luís Fabiano",
  "Toninho Cerezo": "Cerezo",
  "Juninho Pernambucano": "Juninho",
  "Jair da Costa": "Jair",
  "Abedi Pele": "Abedi Pele",
  "Amancio Amaro": "Amancio",
  "Kylian Mbappé": "Mbappé",
  "Marc-André ter Stegen": "ter Stegen",
  "Edwin van der Sar": "van der Sar",
  "Rafael van der Vaart": "van der Vaart",
  "Gregory van der Wiel": "van der Wiel",
  "Micky van de Ven": "van de Ven",
  "René van de Kerkhof": "van de Kerkhof",
  "Alfredo Di Stéfano": "Di Stéfano",
  "Marcos Llorente": "Llorente",
  "Claudio López": "C. López",
  "Lisandro López": "Lisandro",
  "Lisandro Martínez": "Lisandro M.",
  "Lautaro Martínez": "Lautaro",
  "Emiliano Martínez": "E. Martínez",
};
const PARTICLES = /^(van|de|da|di|del|la|le|von|dos|das|ter|st)$/i;
function shortOf(name: string) {
  if (SHORT[name]) return SHORT[name];
  const parts = name.split(" ");
  const last = parts.at(-1)!;
  return parts.length > 2 && PARTICLES.test(parts.at(-2)!) ? `${parts.at(-2)} ${last}` : last;
}

function traitsOf([pac, sho, pas, dri, def]: Six, keeper: boolean, extras: string) {
  if (keeper) return "";
  return (
    (sho >= 87 ? "f" : "") +
    (pac >= 87 ? "p" : "") +
    (pas >= 86 ? "c" : "") +
    (dri >= 88 ? "b" : "") +
    (def >= 86 ? "d" : "") +
    extras
  );
}

const parsed = ROWS.trim()
  .split("\n")
  .map((line) => {
    const [name, nation, pos, ovr, teams, stats, extras] = line.split("|") as [
      string,
      string,
      string,
      string,
      string,
      string,
      string,
    ];
    const id = idOf(name, nation);
    const positions = pos.split("/") as Pos[];
    const six = (stats ? stats.split(" ").map(Number) : CARD_STATS[id]) as unknown as Six;
    const focus = stats ? undefined : PORTRAIT_FOCUS[id];
    const player: BestPlayer = {
      id,
      name,
      short: shortOf(name),
      nation,
      positions,
      ovr: Number(ovr),
      six,
      traits: traitsOf(six, positions[0] === "GK", extras.trim()),
      portrait: focus
        ? { src: `/assets/auction/portraits/${id}.jpg`, focus }
        : { src: `/assets/bestxi/players/${NO_PHOTO.has(id) ? "none" : id}.webp`, focus: CUT },
    };
    const tags = teams.split(" ").filter(Boolean);
    return { player, teams: tags.includes("-n") ? tags : [...tags, nation] };
  });

export const PLAYERS: BestPlayer[] = parsed.map((r) => r.player);
export const PLAYER_BY_ID = new Map(PLAYERS.map((p) => [p.id, p]));

/** Everyone who can be drawn for a team. A player of several clubs is in each of them. */
export const POOLS = new Map(
  TEAMS.map((team) => [
    team.id,
    parsed.filter((r) => r.teams.includes(team.id)).map((r) => r.player),
  ]),
);
