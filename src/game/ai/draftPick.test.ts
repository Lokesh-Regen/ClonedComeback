import { describe, expect, it } from "vitest";
import { generateDraft } from "@/game/engine";
import { aiDraftPick } from "@/game/ai/draftPick";

describe("aiDraftPick", () => {
  it("picks a legal high-rated player", () => {
    const teams = generateDraft();
    const team = teams[0]!;
    const used = new Set<string>();
    const pick = aiDraftPick(team, {}, teams.slice(1), used);
    expect(pick).not.toBeNull();
    expect(pick!.player.ovr).toBeGreaterThanOrEqual(70);
    expect(team.players.some((p) => p.id === pick!.player.id)).toBe(true);
  });
});
