import { describe, expect, it } from "vitest";
import { MATCH_BY_ID } from "./matches";
import {
  KICKOFF_MS, PICK_MS, TACTICS_MS, TOSS_MS, act, advance, joinRoom, newRoom, simulateRoom, viewFor,
  type Action, type RewindRoom,
} from "./room";
import type { Setup } from "./types";

const ctx = (now: number, random = () => 0.3) => ({ now, random });
const must = (room: RewindRoom, seat: 0 | 1, action: Action, now: number) => {
  const r = act(room, seat, action, ctx(now));
  expect(r.error).toBeUndefined();
  return r.room;
};

function lobby() {
  const room = newRoom("ABC123", { device: "host-device", name: "Ann" }, 0);
  return joinRoom(room, { device: "guest-device", name: "Bob" }, 0).room;
}
function teams(a: 0 | 1 = 1, b: 0 | 1 = 0, match: string | null = "wc26-final") {
  let room = must(lobby(), 0, { type: "choose", matchId: match }, 0);
  room = must(room, 0, { type: "deal" }, 0);
  room = must(room, 0, { type: "pick", side: a }, 0);
  return must(room, 1, { type: "pick", side: b }, 0);
}
function live() {
  let room = teams();
  room = must(room, 0, { type: "setup", setup: room.setups[1]!, ready: true }, 1000);
  room = must(room, 1, { type: "setup", setup: room.setups[0]!, ready: true }, 1000);
  expect(room.phase).toBe("live");
  return room;
}

describe("rewind room", () => {
  it("only the host starts, and a third player is refused", () => {
    expect(act(lobby(), 1, { type: "deal" }, ctx(0)).error).toBeTruthy();
    expect(joinRoom(lobby(), { device: "x", name: "Cy" }, 0).error).toBeTruthy();
    expect(joinRoom(lobby(), { device: "guest-device", name: "Bob" }, 0).error).toBeUndefined();
  });

  it("gives both players what they asked for, or tosses a coin", () => {
    const split = teams(1, 0);
    expect(split.sides).toEqual([1, 0]);
    expect(split.toss).toBe(false);
    const clash = teams(1, 1);
    expect(clash.toss).toBe(true);
    expect(new Set(clash.sides).size).toBe(2);
  });

  it("picks for whoever is asleep", () => {
    let room = must(lobby(), 0, { type: "deal" }, 0);
    room = must(room, 1, { type: "pick", side: 0 }, 0);
    expect(advance(room, ctx(PICK_MS - 1)).phase).toBe("pick");
    const done = advance(room, ctx(PICK_MS));
    expect(done.phase).toBe("tactics");
    expect(done.sides).toEqual([1, 0]);
    expect(advance(done, ctx(PICK_MS + TOSS_MS + TACTICS_MS)).phase).toBe("live");
  });

  it("needs both votes for a different match", () => {
    let room = must(lobby(), 0, { type: "deal" }, 0);
    const first = room.matchId;
    room = must(room, 0, { type: "other" }, 0);
    expect(room.matchId).toBe(first);
    room = must(room, 1, { type: "other" }, 0);
    expect(room.matchId).not.toBe(first);
  });

  it("never tells a player the other one's plan or device before the end", () => {
    let room = teams();
    const secret: Setup = { ...room.setups[1]!, attack: "wing", defence: "low", mood: 2 };
    room = must(room, 0, { type: "setup", setup: secret, ready: true }, 1000);
    const guest = viewFor(room, 1, 0, 1000);
    expect(guest.setup).toEqual(room.setups[0]);
    expect(JSON.stringify(guest)).not.toMatch(/"wing"|host-device|guest-device/);
    expect(guest.ready).toEqual({ me: false, them: true });

    room = must(room, 1, { type: "setup", setup: room.setups[0]!, ready: true }, 2000);
    const later = viewFor(room, 1, 0, 2000 + KICKOFF_MS + 30_000);
    expect(later.ticks.length).toBeGreaterThan(5);
    expect(later.ticks[0]!.sheets![1]).not.toHaveProperty("attack");
    expect(later.ticks[0]!.sheets![1]).not.toHaveProperty("mood");
    expect(later.result).toBeNull();
  });

  it("refuses a broken line-up", () => {
    const room = teams();
    const s = room.setups[1]!;
    const twice = { ...s, xi: [...s.xi.slice(0, 10), s.xi[9]!] };
    const noKeeper = { ...s, xi: [s.xi[1]!, s.xi[0]!, ...s.xi.slice(2)] };
    for (const setup of [twice, noKeeper])
      expect(act(room, 0, { type: "setup", setup, ready: true }, ctx(0)).error).toBeTruthy();
  });

  it("lands a substitution after everything already sent", () => {
    let room = live();
    const now = room.kickoffAt! + 40_000;
    const sent = viewFor(room, 1, 0, now).ticks;
    const out = room.setups[1]!.xi[10]!;
    const bench = MATCH_BY_ID.get(room.matchId!)!.teams[1].squad[11]!;
    room = must(room, 0, { type: "sub", out, in: bench.id }, now);
    const after = viewFor(room, 0, 0, now);
    expect(after.ticks).toEqual(viewFor({ ...room, commands: [] }, 0, 0, now).ticks);
    expect(sent.map((t) => t.events)).toEqual(after.ticks.map((t) => t.events));
    expect(after.mine!.pending).toHaveLength(1);
    expect(after.mine!.xi).toContain(bench.id);
    expect(after.mine!.subs).toBe(1);
    // He is on within a few minutes of the match, and cannot be used twice.
    const at = room.commands[0]!.at;
    expect(at - sent.length).toBeLessThanOrEqual(3);
    expect(act(room, 0, { type: "sub", out: bench.id, in: out }, ctx(now + 9000)).error).toBeTruthy();
  });

  it("sends only new minutes, and the result only at the end", () => {
    const room = live();
    const sim = simulateRoom(room);
    const mid = viewFor(room, 0, 0, room.kickoffAt! + 20_000);
    const next = viewFor(room, 0, mid.ticks.length, room.kickoffAt! + 24_000);
    expect(next.ticks[0]!.i).toBe(mid.ticks.length + 1);
    const end = room.kickoffAt! + sim.end;
    expect(viewFor(room, 0, 0, end - 1).result).toBeNull();
    const done = viewFor(room, 0, 0, end);
    expect(done.phase).toBe("done");
    expect(done.result!.winner).toBe(sim.winner);
    expect(act(room, 0, { type: "again" }, ctx(end - 1)).error).toBeTruthy();
    let again = must(room, 0, { type: "again" }, end);
    again = must(again, 1, { type: "again" }, end);
    expect(again.phase).toBe("pick");
    expect(again.matchId).not.toBe(room.matchId);
    expect(again.commands).toEqual([]);
  });
});
