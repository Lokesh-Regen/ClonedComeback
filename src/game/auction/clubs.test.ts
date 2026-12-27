import { describe, expect, it } from "vitest";
import {
  AUCTION_MASTER_POOL,
  PORTRAIT_FOCUS,
  auctionClub,
  auctionPlayerNow,
  portraitImageStyle,
} from "./index";

const byName = (name: string) => AUCTION_MASTER_POOL.find((p) => p.name === name)!;

describe("auction clubs", () => {
  it("knows every club, and lists the current one in the career", () => {
    for (const p of AUCTION_MASTER_POOL) {
      expect(p.careerClubIds.length, p.name).toBeGreaterThan(0);
      expect(new Set(p.careerClubIds).size, p.name).toBe(p.careerClubIds.length);
      for (const id of p.careerClubIds) expect(auctionClub(id), `${p.name}: ${id}`).not.toBeNull();
      if (p.now !== "retired" && p.now !== "free agent") expect(p.careerClubIds, p.name).toContain(p.now);
    }
  });

  it("shows the current club, or says why there is none", () => {
    expect(byName("Sergio Busquets").careerClubIds).toEqual(["barcelona", "inter_miami"]);
    expect(auctionPlayerNow(byName("Sergio Busquets"))).toEqual({ club: null, label: "Retired" });
    expect(auctionPlayerNow(byName("Leon Goretzka")).label).toBe("Aston Villa");
  });
});

describe("portrait framing", () => {
  it("covers the whole photo window for every player", () => {
    for (const p of AUCTION_MASTER_POOL) {
      const focus = PORTRAIT_FOCUS[p.careerProfileId];
      expect(focus, p.name).toBeDefined();
      const s = portraitImageStyle(focus!);
      const [left, top, width, height] = [s.left, s.top, s.width, s.height].map(parseFloat) as [number, number, number, number];
      expect(left, p.name).toBeLessThanOrEqual(0);
      expect(top, p.name).toBeLessThanOrEqual(0);
      expect(left + width, p.name).toBeGreaterThanOrEqual(99.9);
      expect(top + height, p.name).toBeGreaterThanOrEqual(99.9);
    }
  });
});
