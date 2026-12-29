import { describe, expect, it } from "vitest";
import { SLOTS } from "@/game/engine";
import {
  auctionChemistry,
  auctionLotChemPreview,
  auctionPoolStats,
  auctionStrengthOf,
  buildMatchPile,
  canBid,
  createAuctionState,
  placeBid,
  placeWonPlayer,
  resolveLotTimer,
  skipLot,
  normalizeAuctionState,
  slotAccepts,
  AUCTION_BUDGET,
  AUCTION_MASTER_POOL,
  AUCTION_PLAYER_BY_ID,
  AUCTION_PILE_PER_SLOT,
  canTakeLotOnSlot,
  takeCurrentLotOnSlot,
  toPlayer,
  advancePileToRelevantLot,
} from "./index";

describe("auction pool", () => {
  it("has 110 players: 10 per slot, tier recipe 3/3/3/1", () => {
    const stats = auctionPoolStats();
    expect(stats.total).toBe(110);
    for (const slot of SLOTS) {
      expect(stats.bySlot[slot.id]).toBe(10);
    }
    expect(stats.byTier.average).toBe(33);
    expect(stats.byTier.good).toBe(33);
    expect(stats.byTier.excellent).toBe(33);
    expect(stats.byTier.legendary).toBe(11);
  });

  it("keeps unique career profiles and OVR in 80–95", () => {
    const careers = new Set(AUCTION_MASTER_POOL.map((p) => p.careerProfileId));
    expect(careers.size).toBe(110);
    for (const p of AUCTION_MASTER_POOL) {
      expect(p.ovr).toBeGreaterThanOrEqual(80);
      expect(p.ovr).toBeLessThanOrEqual(95);
      if (p.name !== "Pelé") expect(p.clubIds.length).toBeGreaterThan(0);
    }
  });

  it("tracks elite OVR density on mirrored positions (CB / CM pairs)", () => {
    const cb = AUCTION_MASTER_POOL.filter((p) => p.slotGroup === "LCB" || p.slotGroup === "RCB");
    expect(cb.filter((p) => p.ovr >= 90).length).toBe(3); // Baresi, Beckenbauer, Ramos

    const cm = AUCTION_MASTER_POOL.filter((p) => p.slotGroup === "LCM" || p.slotGroup === "RCM");
    expect(cm.filter((p) => p.ovr >= 90).length).toBe(6); // Zidane, Cruyff, Xavi, Iniesta, Modrić, Kroos

    const outfield = AUCTION_MASTER_POOL.filter((p) => p.slotGroup !== "GK");
    expect(outfield.filter((p) => p.ovr >= 89).length).toBeGreaterThan(0);
  });
});

describe("match pile", () => {
  it("draws 3 per slot (33) and is deterministic per seed", () => {
    const a = buildMatchPile(42);
    const b = buildMatchPile(42);
    const c = buildMatchPile(99);
    expect(a).toEqual(b);
    expect(a).toHaveLength(11 * AUCTION_PILE_PER_SLOT);
    expect(a).not.toEqual(c);
    expect(new Set(a).size).toBe(a.length);
  });

  it("scales pile with player count (3→44, 4→55)", () => {
    expect(createAuctionState(1, 0, 3).pile).toHaveLength(44);
    expect(createAuctionState(1, 0, 4).pile).toHaveLength(55);
  });
});

describe("bidding", () => {
  it("requires +1 over high bid and rejects ties", () => {
    let state = createAuctionState(1, 1_000_000);
    const host = placeBid(state, "host", 1, 1_000_000);
    expect(host.ok).toBe(true);
    if (!host.ok) return;
    state = host.state;
    const tie = placeBid(state, "guest", 1, 1_000_100);
    expect(tie.ok).toBe(false);
    const raise = placeBid(state, "guest", 2, 1_000_100);
    expect(raise.ok).toBe(true);
    if (!raise.ok) return;
    expect(raise.state.highBid).toBe(2);
    expect(raise.state.highBidder).toBe("guest");
    expect(raise.state.lotEndsAt).toBe(1_000_100 + 10_000);
  });

  it("double skip sends lot to back of pile", () => {
    let state = createAuctionState(7, 1_000_000);
    const first = state.pile[0];
    const s1 = skipLot(state, "host", 1_000_000);
    expect(s1.ok).toBe(true);
    if (!s1.ok) return;
    state = s1.state;
    expect(state.skips.host).toBe(true);
    const s2 = skipLot(state, "guest", 1_000_050);
    expect(s2.ok).toBe(true);
    if (!s2.ok) return;
    state = s2.state;
    expect(state.pile[0]).not.toBe(first);
    expect(state.pile[state.pile.length - 1]).toBe(first);
    expect(state.highBid).toBe(0);
  });

  it("timer award → place on pitch (OOP allowed)", () => {
    let state = createAuctionState(3, 1_000_000);
    const lot = state.pile[0];
    const bid = placeBid(state, "host", 10, 1_000_000);
    expect(bid.ok).toBe(true);
    if (!bid.ok) return;
    state = resolveLotTimer(bid.state, bid.state.lotEndsAt);
    expect(state.phase).toBe("placing");
    expect(state.unplaced.host).toBe(lot);
    expect(state.budgets.host).toBe(AUCTION_BUDGET - 10);
    expect(canBid(state, "guest")).toBe(false);

    // Place into ST regardless of natural position
    const placed = placeWonPlayer(state, "host", "ST", state.lotEndsAt);
    expect(placed.ok).toBe(true);
    if (!placed.ok) return;
    state = placed.state;
    expect(state.squads.host.ST?.id).toBe(lot);
    expect(state.unplaced.host).toBeNull();
    expect(state.phase).toBe("bidding");
  });

  it("allows spending entire budget on one player", () => {
    const state = createAuctionState(5, 1_000_000);
    const allIn = placeBid(state, "host", 100, 1_000_000);
    expect(allIn.ok).toBe(true);
  });

  it("skip with opponent leading awards immediately", () => {
    let state = createAuctionState(8, 1_000_000);
    const lot = state.pile[0];
    const bid = placeBid(state, "host", 5, 1_000_000);
    expect(bid.ok).toBe(true);
    if (!bid.ok) return;
    state = bid.state;
    const skip = skipLot(state, "guest", 1_000_100);
    expect(skip.ok).toBe(true);
    if (!skip.ok) return;
    expect(skip.state.phase).toBe("placing");
    expect(skip.state.unplaced.host).toBe(lot);
    expect(skip.state.budgets.host).toBe(AUCTION_BUDGET - 5);
  });

  it("skip locks out further bids on the same lot", () => {
    let state = createAuctionState(9, 1_000_000);
    const skip = skipLot(state, "host", 1_000_000);
    expect(skip.ok).toBe(true);
    if (!skip.ok) return;
    state = skip.state;
    expect(canBid(state, "host")).toBe(false);
    const bid = placeBid(state, "host", 1, 1_000_010);
    expect(bid.ok).toBe(false);
  });

  it("single skip advances when opponent XI is already full", () => {
    let state = createAuctionState(11, 1_000_000);
    const first = state.pile[0];
    for (const { id } of SLOTS) {
      const p = AUCTION_MASTER_POOL.find((x) => x.slotGroup === id);
      if (p) state.squads.host = { ...state.squads.host, [id]: toPlayer(p) };
    }
    expect(xiFullProxy(state.squads.host)).toBe(true);
    const s = skipLot(state, "guest", 1_000_000);
    expect(s.ok).toBe(true);
    if (!s.ok) return;
    expect(s.state.pile[0]).not.toBe(first);
  });

  it("solo finish cycles pile to lots that fit remaining open positions", () => {
    const gk = AUCTION_MASTER_POOL.find((p) => p.slotGroup === "GK")!;
    const st = AUCTION_MASTER_POOL.find((p) => p.slotGroup === "ST" && p.name === "Harry Kane")!;
    let state = createAuctionState(21, 1_000_000);
    for (const { id } of SLOTS) {
      const p = AUCTION_MASTER_POOL.find((x) => x.slotGroup === id);
      if (p) state.squads.host = { ...state.squads.host, [id]: toPlayer(p) };
    }
    for (const { id } of SLOTS) {
      if (id === "ST") continue;
      const p = AUCTION_MASTER_POOL.find((x) => x.slotGroup === id);
      if (p) state.squads.guest = { ...state.squads.guest, [id]: toPlayer(p) };
    }
    state.pile = [gk.id, st.id, ...state.pile.filter((id) => id !== gk.id && id !== st.id)];
    advancePileToRelevantLot(state);
    expect(state.pile[0]).toBe(st.id);
    const skip = skipLot(state, "guest", 1_000_100);
    expect(skip.ok).toBe(true);
    if (!skip.ok) return;
    state = skip.state;
    expect(lotFitsProxy(state, "guest")).toBe(true);
  });

  it("solo finish takes current lot onto a slot for €0", () => {
    let state = createAuctionState(13, 1_000_000);
    const lot = state.pile[0];
    const budgetBefore = state.budgets.guest;
    for (const { id } of SLOTS) {
      const p = AUCTION_MASTER_POOL.find((x) => x.slotGroup === id);
      if (p) state.squads.host = { ...state.squads.host, [id]: toPlayer(p) };
    }
    expect(canTakeLotOnSlot(state, "guest")).toBe(true);
    expect(canBid(state, "guest")).toBe(false);
    const taken = takeCurrentLotOnSlot(state, "guest", "ST", 1_000_000);
    expect(taken.ok).toBe(true);
    if (!taken.ok) return;
    state = taken.state;
    expect(state.squads.guest.ST?.id).toBe(lot);
    expect(state.budgets.guest).toBe(budgetBefore);
    expect(state.owned.guest).toContain(lot);
    expect(state.pile[0]).not.toBe(lot);
  });
});

function xiFullProxy(squad: ReturnType<typeof createAuctionState>["squads"]["host"]) {
  return SLOTS.every((s) => Boolean(squad[s.id]));
}

function lotFitsProxy(state: ReturnType<typeof createAuctionState>, side: "host" | "guest") {
  const lot = state.pile[0];
  if (!lot) return false;
  const open = SLOTS.filter((s) => !state.squads[side][s.id]).map((s) => s.id);
  const ap = AUCTION_PLAYER_BY_ID[lot];
  return Boolean(ap && open.some((slot) => slotAccepts(slot, ap)));
}

describe("chemistry", () => {
  it("Pelé only: fixed ×6 icon chem without club links; others stay club-only", () => {
    const pele = AUCTION_MASTER_POOL.find((p) => p.name === "Pelé")!;
    const alisson = AUCTION_MASTER_POOL.find((p) => p.name === "Alisson")!;
    const marcelo = AUCTION_MASTER_POOL.find((p) => p.name === "Marcelo")!;
    expect(pele.clubIds.length).toBe(0);
    const squad = {
      GK: toPlayer(alisson),
      ST: toPlayer(pele),
    };
    const { connections } = auctionChemistry(squad);
    expect(connections).toBe(5);
    const preview = auctionLotChemPreview(pele, squad);
    expect(preview.highlight[0]?.mult).toBe(6);
  });

  it("does not nation-link non-Pelé players without shared clubs", () => {
    const alisson = AUCTION_MASTER_POOL.find((p) => p.name === "Alisson")!;
    const marcelo = AUCTION_MASTER_POOL.find((p) => p.name === "Marcelo")!;
    const squad = {
      GK: toPlayer(alisson),
      LB: toPlayer(marcelo),
    };
    expect(auctionChemistry(squad).connections).toBe(0);
  });

  it("OOP placement contributes 0 chemistry links for that player", () => {
    const state = createAuctionState(11, 1_000_000);
    // Build a tiny squad manually
    const gk = AUCTION_MASTER_POOL.find((p) => p.slotGroup === "GK")!;
    const st = AUCTION_MASTER_POOL.find((p) => p.slotGroup === "ST")!;
    const squad = {
      GK: { ...gk, id: gk.id, positions: gk.positions },
      // Put ST player in LB → OOP
      LB: { ...st, id: st.id, positions: st.positions },
    };
    expect(slotAccepts("LB", st)).toBe(false);
    const chem = auctionChemistry(squad);
    // Only GK is in position; alone → 0 connections
    expect(chem.connections).toBe(0);
    const strength = auctionStrengthOf(squad);
    expect(strength.rating).toBeGreaterThan(0);
    expect(strength.chem).toBe(0);
  });
});

describe("legacy persisted state", () => {
  it("normalizes 2-player JSON without seat2/seat3 and survives bid/skip", () => {
    const legacy = {
      phase: "bidding",
      pile: ["gk1", "st1"],
      highBid: 0,
      highBidder: null,
      lotEndsAt: Date.now() + 60_000,
      squads: { host: {}, guest: {} },
      owned: { host: [], guest: [] },
      budgets: { host: 100, guest: 100 },
      skips: { host: false, guest: false },
      unplaced: { host: null, guest: null },
    };
    const norm = normalizeAuctionState(legacy as unknown as Parameters<typeof normalizeAuctionState>[0]);
    expect(norm.owned.seat2).toEqual([]);
    const bid = placeBid(norm, "host", 1);
    if (!bid.ok) throw new Error(bid.error);
    const skipped = skipLot(bid.state, "guest");
    expect(skipped.ok).toBe(true);
  });
});
