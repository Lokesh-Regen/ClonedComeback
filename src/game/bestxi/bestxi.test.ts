import { clubNow, noClub } from "./now";
import { existsSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { SLOTS } from "@/game/engine";
import { flagCode } from "@/game/data";
import { rngFor } from "@/game/rewind/engine";
import { CARDS, PICKS, dealCards, placeFor, type Xi } from "./draft";
import { bestMatch, firstSetup, squadOf } from "./match";
import { PLAYERS, PLAYER_BY_ID, POOLS } from "./pool";
import {
  PICK_MS,
  PLAN_MS,
  REVEAL_MS,
  act,
  advance,
  drawTeams,
  joinRoom,
  newRoom,
  seatOf,
  simulateRoom,
  viewFor,
  type BestAction,
  type BestRoom,
} from "./room";
import { TEAMS, TEAM_BY_ID, type Kind } from "./teams";

const rnd = (seed: number) => rngFor(seed, 1);

describe("Best XI pools", () => {
  it("has the 25 teams and complete, sane player rows", () => {
    expect(TEAMS).toHaveLength(25);
    expect(PLAYER_BY_ID.size).toBe(PLAYERS.length);
    for (const p of PLAYERS) {
      expect(p.six, p.name).toHaveLength(6);
      expect(
        p.six.every((n) => n >= 20 && n <= 99),
        p.name,
      ).toBe(true);
      expect(p.ovr >= 80 && p.ovr <= 97, p.name).toBe(true);
      expect(
        p.positions.every((x) => SLOTS.some((s) => s.accepts.includes(x))),
        p.name,
      ).toBe(true);
      expect(flagCode(p.nation), p.nation).toMatch(/^[a-z]{2}(-[a-z]{3})?$/);
    }
  });

  it("has a picture for every player", () => {
    expect(
      PLAYERS.filter((p) => !existsSync(`public${p.portrait.src}`)).map((p) => p.name),
    ).toEqual([]);
  });

  it("knows who still plays, and where", () => {
    const at = (id: string) => clubNow(id)?.clubId ?? noClub(id);
    expect(["pedro_neto", "nuno_mendes", "iago_aspas", "lionel_messi"].map(at)).toEqual([
      "chelsea",
      "paris_saint_germain",
      "celta_vigo",
      "inter_miami",
    ]);
    expect(at("sergio_ramos")).toBe("Free agent");
    expect(at("pele")).toBe("Retired");
    for (const p of PLAYERS)
      if (clubNow(p.id)) expect(clubNow(p.id)!.displayName, p.name).toBeTruthy();
  });

  it("covers every position in every team, several times over", () => {
    for (const team of TEAMS) {
      const pool = POOLS.get(team.id)!;
      for (const slot of SLOTS) {
        const n = pool.filter((p) => p.positions.some((x) => slot.accepts.includes(x))).length;
        expect(n, `${team.name} ${slot.id}`).toBeGreaterThanOrEqual(slot.id === "GK" ? 2 : 3);
      }
    }
  });

  it("puts players of several clubs in each of them", () => {
    const inside = (name: string, ...teams: string[]) => {
      const p = PLAYERS.find((x) => x.name === name)!;
      for (const t of teams) expect(POOLS.get(t)!.includes(p), `${name} ${t}`).toBe(true);
    };
    inside("Ronaldo Nazário", "rma", "bar", "int", "mil", "LL", "Brazil");
    inside("Zlatan Ibrahimović", "bar", "psg", "mun", "int", "mil");
    inside("Cristiano Ronaldo", "mun", "rma", "PL", "LL", "Portugal");
    inside("Luís Figo", "bar", "rma", "int", "Portugal");
    for (const name of ["Pelé", "Neymar", "Raphinha"]) inside(name, "Brazil");
  });
});

describe("Best XI draft", () => {
  it("always deals three different positions with one that fits, and always completes the eleven", () => {
    let blocked = 0;
    for (const team of TEAMS) {
      for (let seed = 1; seed <= 60; seed++) {
        const random = rnd(seed * 977 + team.id.length);
        const xi: Xi = {};
        const seen: string[] = [];
        for (let n = 0; n < PICKS; n++) {
          const cards = dealCards(team.id, xi, seen, random).map((id) => PLAYER_BY_ID.get(id)!);
          expect(cards).toHaveLength(CARDS);
          expect(
            new Set(cards.map((c) => (c.positions[0] === "CAM" ? "CM" : c.positions[0]))).size,
          ).toBe(CARDS);
          expect(cards.some((c) => Object.values(xi).includes(c.id))).toBe(false);
          const ok = cards.filter((c) => placeFor(c, xi));
          blocked += CARDS - ok.length;
          expect(ok.length, `${team.name} pick ${n + 1}`).toBeGreaterThan(0);
          const card = ok[Math.floor(random() * ok.length)]!;
          const slot = placeFor(card, xi)!;
          expect(
            SLOTS.find((s) => s.id === slot)!.accepts.some((a) => card.positions.includes(a)),
          ).toBe(true);
          xi[slot] = card.id;
          seen.push(...cards.map((c) => c.id));
        }
        expect(new Set(Object.values(xi)).size).toBe(PICKS);
      }
    }
    expect(blocked).toBeGreaterThan(500);
  });

  it("uses the second position when the first is taken, and blocks the card when both are", () => {
    const at = (name: string) => PLAYERS.find((p) => p.name === name)!;
    expect(placeFor(at("Pelé"), {})).toBe("ST");
    expect(placeFor(at("Thierry Henry"), { ST: at("Pelé").id })).toBe("LW");
    expect(placeFor(at("Gerd Müller"), { ST: at("Pelé").id })).toBeNull();
    expect(placeFor(at("Thierry Henry"), { ST: "x", LW: "y" })).toBeNull();
  });

  it("never sets a league against a club or a nation, and never a team against itself", () => {
    const kinds = new Set<Kind>();
    for (let i = 0; i < 400; i++) {
      const [a, b] = drawTeams(null, [], rnd(i));
      expect(a).not.toBe(b);
      expect(TEAM_BY_ID.get(a)!.kind).toBe(TEAM_BY_ID.get(b)!.kind);
      kinds.add(TEAM_BY_ID.get(a)!.kind);
    }
    expect(kinds.size).toBe(3);
  });
});

describe("Best XI room", () => {
  const start = (kind: Kind | null = "club") => {
    const random = rnd(7);
    let room = joinRoom(
      newRoom("ABC123", { device: "a", name: "Ann" }, 0),
      { device: "b", name: "Bob" },
      0,
    ).room;
    const go = (seat: 0 | 1, action: BestAction, now: number) => {
      const res = act(room, seat, action, { now, random });
      room = res.room;
      return res.error;
    };
    go(0, { type: "kind", kind }, 1);
    go(0, { type: "deal" }, 1);
    return { get: () => room, go, set: (r: BestRoom) => (room = r), random };
  };

  it("plays a whole evening: draft, plans, match, rematch", () => {
    const { get, go, set, random } = start();
    expect(get().phase).toBe("draft");
    expect(go(0, { type: "take", id: get().drafts![0].cards[0]! }, 100)).toMatch(/moment/);
    let now = REVEAL_MS + 10;
    for (let i = 0; i < PICKS; i++)
      for (const seat of [0, 1] as const) {
        const d = get().drafts![seat];
        const id = d.cards.find((c) => placeFor(PLAYER_BY_ID.get(c)!, d.xi))!;
        expect(go(seat, { type: "take", id }, (now += 50))).toBeUndefined();
        expect(Object.values(get().drafts![seat].xi)).toContain(id);
      }
    expect(get().phase).toBe("tactics");
    const setup = { ...get().setups[0]!, attack: "counter" as const };
    go(0, { type: "setup", setup, ready: true }, now);
    expect(viewFor(get(), 1, 0, now).setup!.attack).toBe("short");
    expect(JSON.stringify(viewFor(get(), 1, 0, now))).not.toContain("counter");
    go(1, { type: "setup", setup: get().setups[1]!, ready: true }, now);
    expect(get().phase).toBe("live");
    const at = get().kickoffAt!;
    expect(
      go(
        1,
        { type: "tactics", tactics: { shape: "4-4-2", attack: "wing", defence: "press", mood: 2 } },
        at + 9000,
      ),
    ).toBeUndefined();
    const sim = simulateRoom(get());
    const early = viewFor(get(), 0, 0, at + 5000);
    expect(early.result).toBeNull();
    expect(early.ticks.length).toBeLessThan(sim.ticks.length);
    expect(viewFor(get(), 0, 0, at + sim.end).result!.score).toEqual(sim.score);
    go(0, { type: "again" }, at + sim.end);
    go(1, { type: "again" }, at + sim.end);
    expect(get().phase).toBe("draft");
    expect(get().round).toBe(2);
    set(advance(get(), { now: at + sim.end + 1, random }));
    expect(seatOf(get(), "b")).toBe(1);
  });

  it("refuses a blocked card, a card from the other table and a stranger", () => {
    const { get, go } = start("nation");
    const now = REVEAL_MS + 10;
    const theirs = get().drafts![1].cards.find((c) => !get().drafts![0].cards.includes(c))!;
    expect(go(0, { type: "take", id: theirs }, now)).toMatch(/gone/);
    let hit = false;
    for (let i = 0; i < PICKS && !hit; i++) {
      const d = get().drafts![0];
      const bad = d.cards.find((c) => !placeFor(PLAYER_BY_ID.get(c)!, d.xi));
      if (bad) {
        hit = true;
        expect(go(0, { type: "take", id: bad }, now)).toMatch(/taken/);
      } else go(0, { type: "take", id: d.cards[0]! }, now);
    }
    expect(joinRoom(get(), { device: "c", name: "Cat" }, now).error).toMatch(/two players/);
  });

  it("picks for somebody who runs out of time or leaves, and then kicks off by itself", () => {
    const { get, set, random } = start("league");
    let now = REVEAL_MS;
    const live = (n: number) => ({
      ...get(),
      players: get().players.map((p) => ({ ...p!, seen: n })) as BestRoom["players"],
    });
    set(advance(live(now + PICK_MS - 10), { now: now + PICK_MS - 10, random }));
    expect(Object.keys(get().drafts![0].xi)).toHaveLength(0);
    for (let i = 0; i < PICKS + 1; i++) set(advance(live((now += PICK_MS + 5)), { now, random }));
    expect(get().phase).toBe("tactics");
    set(advance(get(), { now: now + PLAN_MS + 5, random }));
    expect(get().phase).toBe("live");
    expect(simulateRoom(get()).winner).toBeTypeOf("number");
  });
});

describe("Best XI match", () => {
  it("gives two teams in the same colour different shirts", () => {
    const xi = Object.fromEntries(
      SLOTS.map((s) => [
        s.id,
        POOLS.get("liv")!.find((p) => p.positions.some((x) => s.accepts.includes(x)))!.id,
      ]),
    ) as Xi;
    const m = bestMatch(["liv", "ars"], [xi, xi]);
    expect(m.teams[0].kit[0]).not.toBe(m.teams[1].kit[0]);
    expect(squadOf(xi)).toHaveLength(11);
    expect(firstSetup(xi).xi[0]).toBe(0);
  });
});
