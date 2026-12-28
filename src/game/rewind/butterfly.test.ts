import { describe, expect, it } from "vitest";
import { surname } from "@/components/rewind/bits";
import { STORIES, ending } from "./butterfly";
import { simulate } from "./engine";
import { MATCHES } from "./matches";
import { realSetup } from "./tactics";

describe("butterfly effect", () => {
  it("has a story for both winners of every match", () => {
    expect(Object.keys(STORIES).sort()).toEqual(MATCHES.map((m) => m.id).sort());
    for (const pair of Object.values(STORIES)) {
      for (const s of pair) {
        expect(s.cards.length).toBeGreaterThanOrEqual(4);
        expect(new Set(s.cards.map((c) => c[0])).size).toBe(s.cards.length);
      }
    }
  });

  it("never shows the same person twice in tonight's cards", () => {
    for (const match of MATCHES) {
      for (let seed = 1; seed <= 12; seed++) {
        const setups = [realSetup(match.teams[0]), realSetup(match.teams[1])] as const;
        const sim = simulate(match, [...setups] as never, [], seed * 7919);
        const end = ending(match, { ...sim, start: setups, finish: setups } as never);
        expect(end.tonight.length).toBeGreaterThan(0);
        expect(new Set(end.tonight.map((c) => c.who)).size).toBe(end.tonight.length);
      }
    }
  });

  it("gives every player in a squad a different label", () => {
    for (const team of MATCHES.flatMap((m) => m.teams)) {
      const names = team.squad.map(surname);
      expect(names.filter((n, i) => names.indexOf(n) !== i), team.name).toEqual([]);
    }
  });
});