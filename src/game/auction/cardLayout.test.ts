import { describe, expect, it } from "vitest";
import { auctionCardSurname } from "./cardLayout";

describe("auctionCardSurname", () => {
  it("uses the last token for ordinary names", () => {
    expect(auctionCardSurname("Cristiano Ronaldo")).toBe("Ronaldo");
    expect(auctionCardSurname("Lionel Messi")).toBe("Messi");
  });

  it("keeps single-word names", () => {
    expect(auctionCardSurname("Pelé")).toBe("Pelé");
    expect(auctionCardSurname("Neymar")).toBe("Neymar");
    expect(auctionCardSurname("Rodri")).toBe("Rodri");
  });

  it("keeps surname particles", () => {
    expect(auctionCardSurname("Virgil van Dijk")).toBe("van Dijk");
    expect(auctionCardSurname("Matthijs de Ligt")).toBe("de Ligt");
    expect(auctionCardSurname("Marc-André ter Stegen")).toBe("ter Stegen");
    expect(auctionCardSurname("Kevin De Bruyne")).toBe("De Bruyne");
  });

  it("keeps hyphenated surnames", () => {
    expect(auctionCardSurname("Trent Alexander-Arnold")).toBe("Alexander-Arnold");
  });
});
