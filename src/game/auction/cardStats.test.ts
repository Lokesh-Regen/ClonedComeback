import { describe, expect, it } from "vitest";
import { AUCTION_MASTER_POOL, auctionCardFaceStats } from "./index";

describe("auctionCardFaceStats", () => {
  it("keeps six face stats in range while ovr stays on the player row", () => {
    for (const p of AUCTION_MASTER_POOL) {
      const f = auctionCardFaceStats(p);
      for (const v of Object.values(f)) {
        expect(v).toBeGreaterThanOrEqual(40);
        expect(v).toBeLessThanOrEqual(99);
      }
    }
  });

  it("gives strikers higher shooting than centre-backs at the same ovr", () => {
    const st = AUCTION_MASTER_POOL.find((p) => p.slotGroup === "ST" && p.ovr >= 88)!;
    const cb = AUCTION_MASTER_POOL.find((p) => p.slotGroup === "LCB" && p.ovr >= 88)!;
    expect(auctionCardFaceStats(st).sho).toBeGreaterThan(auctionCardFaceStats(cb).sho);
    expect(auctionCardFaceStats(cb).def).toBeGreaterThan(auctionCardFaceStats(st).def);
  });
});