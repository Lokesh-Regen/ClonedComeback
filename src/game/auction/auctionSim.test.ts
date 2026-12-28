import { describe, expect, it } from "vitest";
import { createAuctionState } from "./engine";
import { simulateAuctionMatch, defaultAuctionHalftime } from "./simulate";
import { seedFrom } from "@/game/versus";
import type { Squad } from "@/game/engine";

const T = 1_000_000;

describe("auction simulation", () => {
  it("is deterministic for a fixed seed", () => {
    const h = createAuctionState(11, T).squads.host as Squad;
    const g = createAuctionState(12, T).squads.guest as Squad;
    const seed = seedFrom("det");
    const a = simulateAuctionMatch(h, g, seed);
    const b = simulateAuctionMatch(h, g, seed);
    expect(b).toEqual(a);
  });

  it("first half events match when second-half mood differs", () => {
    const h = createAuctionState(21, T).squads.host as Squad;
    const g = createAuctionState(22, T).squads.guest as Squad;
    const seed = seedFrom("ht");
    const balanced = simulateAuctionMatch(h, g, seed, { halftime: defaultAuctionHalftime() });
    const attack = simulateAuctionMatch(h, g, seed, {
      halftime: { home: "attack", away: "defend" },
    });
    const halfBal = balanced.events.filter((e) => e.minute <= 45);
    const halfAtk = attack.events.filter((e) => e.minute <= 45);
    expect(halfAtk).toEqual(halfBal);
  });
});