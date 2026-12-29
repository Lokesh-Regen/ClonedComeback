import type { Attack, Defence, RPlayer, RPos } from "./types";

/**
 * How well a plan suits the eleven who have to play it, from their own card stats. Best XI has no
 * chemistry, so this is where the manager earns his money: Haaland and De Bruyne want the ball
 * early, Xavi and Iniesta want it all day. Rewind 90 players carry no card stats and skip this.
 */
export interface OnField {
  p: RPlayer;
  role: RPos;
}
const [PAC, SHO, PAS, DRI, DEF, PHY] = [0, 1, 2, 3, 4, 5] as const;
const MID: RPos[] = ["DM", "CM", "AM", "RM", "LM"];
const FRONT: RPos[] = ["ST", "RW", "LW", "AM", "RM", "LM"];
const WIDE: RPos[] = ["RW", "LW", "RM", "LM", "RWB", "LWB", "RB", "LB"];
const BACK: RPos[] = ["CB", "RB", "LB", "RWB", "LWB"];

const mean = (list: number[]) => (list.length ? list.reduce((a, b) => a + b, 0) / list.length : 60);

/** Raw scores for all seven choices, on the card scale. */
export function rawSuit(on: OnField[]) {
  const of = (roles: RPos[], ...stats: number[]) =>
    mean(on.filter((x) => roles.includes(x.role)).map((x) => mean(stats.map((s) => x.p.six![s]!))));
  const share = (roles: RPos[], trait: string) =>
    mean(
      on.filter((x) => roles.includes(x.role)).map((x) => (x.p.traits.includes(trait) ? 96 : 70)),
    );
  const keeper = on.find((x) => x.role === "GK" && x.p.pos[0] === "GK")?.p.six ?? [
    60, 60, 60, 60, 50, 60,
  ];
  return {
    short:
      of(MID, PAS, DRI) * 0.5 +
      of(FRONT, PAS, DRI) * 0.25 +
      of(BACK, PAS) * 0.15 +
      keeper[2]! * 0.1,
    counter: of(FRONT, PAC) * 0.5 + of(FRONT, SHO, DRI) * 0.3 + of(MID, PAS) * 0.2,
    direct:
      of(["ST"], PHY, SHO) * 0.3 +
      share(["ST"], "h") * 0.25 +
      of(["CB", "DM", "CM"], PAS) * 0.3 +
      of(FRONT, SHO) * 0.15,
    wing:
      of(WIDE, PAC) * 0.3 +
      of(WIDE, PAS, DRI) * 0.4 +
      share(["ST"], "h") * 0.15 +
      of(["ST"], SHO) * 0.15,
    press:
      of([...MID, ...FRONT], PAC, PHY) * 0.45 +
      of(MID, DEF) * 0.15 +
      share([...MID, ...BACK, ...FRONT], "e") * 0.2 +
      of(["CB"], PAC) * 0.2,
    mid: of(MID, DEF, PHY) * 0.45 + of(BACK, DEF) * 0.4 + of(MID, PAS) * 0.15,
    low: of(BACK, DEF) * 0.5 + of(["CB"], PHY) * 0.2 + share(["CB"], "h") * 0.1 + keeper[5]! * 0.2,
  } satisfies Record<Attack | Defence, number>;
}

/** Average and spread over thousands of drafted teams, so 80 is an ordinary fit for every plan. */
export const USUAL_SUIT: Record<Attack | Defence, [mean: number, spread: number]> = {
  short: [84.3, 1.9],
  counter: [87.9, 2.3],
  direct: [82.4, 4],
  wing: [84.5, 2.6],
  press: [76.2, 2.5],
  mid: [81.8, 2.8],
  low: [87.8, 1.8],
};

export type Suit = Record<Attack | Defence, number>;

/** 50 to 99 for every choice. 80 is ordinary, 90 is made for it. */
export function suitOf(on: OnField[]): Suit {
  const raw = rawSuit(on);
  return Object.fromEntries(
    Object.entries(raw).map(([key, v]) => {
      const [middle, spread] = USUAL_SUIT[key as keyof Suit];
      return [key, Math.round(Math.min(99, Math.max(50, 80 + ((v - middle) / spread) * 8)))];
    }),
  ) as Suit;
}
