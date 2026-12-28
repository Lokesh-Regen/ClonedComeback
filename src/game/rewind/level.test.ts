import { expect, it } from "vitest";
import { STARS } from "./level";
import { MATCHES } from "./matches";

const players = MATCHES.flatMap((m) => m.teams.flatMap((t) => t.squad));

it("knows every star by the name used in the squads", () => {
  const names = new Set(players.map((p) => p.name));
  expect(Object.keys(STARS).filter((n) => !names.has(n))).toEqual([]);
});

it("shows ratings on a realistic scale that agrees with the engine", () => {
  for (const p of players) {
    expect(p.rating, p.name).toBeGreaterThanOrEqual(72);
    expect(p.rating, p.name).toBeLessThanOrEqual(97);
  }
  for (const { squad } of MATCHES.flatMap((m) => m.teams)) {
    for (const a of squad) for (const b of squad) if (a.rating > b.rating) expect(a.form).toBeGreaterThan(b.form - 0.01);
  }
});