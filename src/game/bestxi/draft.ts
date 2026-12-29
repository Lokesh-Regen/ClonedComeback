import type { Pos } from "@/game/data";
import { SLOTS, type SlotId } from "@/game/engine";
import { PLAYER_BY_ID, POOLS, type BestPlayer } from "./pool";

/**
 * The draft: three cards of three different positions, take one. He goes straight into his best
 * free place. A card whose places are all taken stays on the table but cannot be picked.
 */

export type Xi = Partial<Record<SlotId, string>>;
export const CARDS = 3;
export const PICKS = SLOTS.length;

/** The free place he would take: his best position first. Null means he cannot be picked. */
export function placeFor(player: BestPlayer, xi: Xi): SlotId | null {
  for (const pos of player.positions) {
    const slot = SLOTS.find((s) => !xi[s.id] && s.accepts.includes(pos));
    if (slot) return slot.id;
  }
  return null;
}

/** Central midfielders and playmakers want the same places, so they count as one position. */
const lineOf = (p: BestPlayer): Pos => (p.positions[0] === "CAM" ? "CM" : p.positions[0]!);

/** Better players turn up more often, but every one of them can. */
const weight = (p: BestPlayer) => Math.exp((p.ovr - 88) / 3.4);

function pickOne(list: BestPlayer[], random: () => number): BestPlayer | null {
  let r = random() * list.reduce((n, p) => n + weight(p), 0);
  return list.find((p) => (r -= weight(p)) <= 0) ?? list.at(-1) ?? null;
}

/**
 * The next three cards. At least one can always be picked, usually two or three. Nobody comes
 * back while there are new faces, so passing on a legend can be goodbye.
 */
export function dealCards(teamId: string, xi: Xi, seen: string[], random: () => number): string[] {
  const pool = POOLS.get(teamId)!;
  const mine = new Set(Object.values(xi));
  const out: BestPlayer[] = [];
  const free = SLOTS.filter((s) => !xi[s.id]);
  const draw = (ok: (p: BestPlayer) => boolean) => {
    const fits = pool.filter(
      (p) => !mine.has(p.id) && ok(p) && !out.some((o) => o.id === p.id || lineOf(o) === lineOf(p)),
    );
    const fresh = fits.filter((p) => !seen.includes(p.id));
    const card = pickOne(fresh.length ? fresh : fits, random);
    if (card) out.push(card);
    return !!card;
  };
  const wanted = free.length > 2 ? 2 : 1;
  for (let i = 0; i < wanted; i++) {
    const slot = free[Math.floor(random() * free.length)]!;
    if (!draw((p) => p.positions.some((pos) => slot.accepts.includes(pos))))
      draw((p) => placeFor(p, xi) !== null);
  }
  while (out.length < CARDS && draw(() => true));
  // The sure pick must not always be the first card.
  for (let i = out.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    [out[i], out[j]] = [out[j]!, out[i]!];
  }
  return out.map((p) => p.id);
}

/** What the clock picks for somebody who does not: the best card that fits. */
export const bestCard = (cards: string[], xi: Xi): string =>
  cards
    .filter((id) => placeFor(PLAYER_BY_ID.get(id)!, xi))
    .sort((a, b) => PLAYER_BY_ID.get(b)!.ovr - PLAYER_BY_ID.get(a)!.ovr)[0]!;
