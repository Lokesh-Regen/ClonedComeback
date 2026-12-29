import type { Player, Team } from "@/game/data";
import { availableSlots, strengthOf, type SlotId, type Squad, type Strength } from "@/game/engine";

function squadScore(strength: Strength): number {
  return strength.value * 1000 + strength.rating;
}

/** Greedy draft: best legal pick for team rating + chemistry (via `scoreSquad`, e.g. `auctionStrengthOf`). */
export function aiDraftPick(
  team: Team,
  squad: Squad,
  futureTeams: Team[],
  usedNames: Set<string>,
  scoreSquad: (s: Squad) => Strength = strengthOf,
): { player: Player; slot: SlotId } | null {
  const base = squadScore(scoreSquad(squad));
  let best: { player: Player; slot: SlotId; score: number } | null = null;
  for (const p of team.players) {
    if (usedNames.has(p.name)) continue;
    const slots = availableSlots(p, squad, futureTeams, usedNames);
    for (const slot of slots) {
      const score = squadScore(scoreSquad({ ...squad, [slot]: p }));
      const gain = score - base;
      if (!best || gain > best.score || (gain === best.score && p.ovr > best.player.ovr)) {
        best = { player: p, slot, score: gain };
      }
    }
  }
  return best ? { player: best.player, slot: best.slot } : null;
}
