import { createAuctionState } from "../src/game/auction/engine";
import { auctionStrengthOf } from "../src/game/auction/chemistry";
import { simulateAuctionMatch } from "../src/game/auction/simulate";
import { simulateVersus } from "../src/game/versus";
import type { Squad } from "../src/game/engine";

const N = 10_000;

function xi(seed: number): Squad {
  return createAuctionState(seed, seed * 1000).squads.host as Squad;
}

function report(label: string, goals: number[], draws: number, upsets: number, reds: number) {
  const avg = goals.reduce((a, b) => a + b, 0) / goals.length;
  console.log(
    `${label}: goals/match=${(avg / 2).toFixed(3)} per side total=${avg.toFixed(3)} draw%=${((draws / N) * 100).toFixed(2)} upset%=${((upsets / N) * 100).toFixed(2)} red%=${((reds / N) * 100).toFixed(2)}`,
  );
}

let draws = 0;
let upsets = 0;
let reds = 0;
const totals: number[] = [];
for (let i = 0; i < N; i++) {
  const h = xi(i * 3 + 1);
  const g = xi(i * 3 + 2);
  const r = simulateAuctionMatch(h, g, i * 17 + 3);
  totals.push(r.home + r.away);
  if (r.home === r.away && !r.shootout) draws++;
  const hs = auctionStrengthOf(h).value;
  const gs = auctionStrengthOf(g).value;
  const fav: "home" | "away" = hs >= gs ? "home" : "away";
  if (r.winner !== fav && !(r.home === r.away && !r.shootout)) upsets++;
  if (Object.values(r.contributions).some((c) => c.red)) reds++;
}
report("auction (new)", totals, draws, upsets, reds);

draws = 0;
upsets = 0;
reds = 0;
totals.length = 0;
for (let i = 0; i < N; i++) {
  const h = xi(i * 3 + 1);
  const g = xi(i * 3 + 2);
  const hs = auctionStrengthOf(h).value;
  const gs = auctionStrengthOf(g).value;
  const r = simulateVersus(h, g, i * 17 + 3, null, {
    strengthValues: { home: hs, away: gs },
    goalRateMultiplier: 1.85,
  });
  totals.push(r.home + r.away);
  if (r.home === r.away && !r.shootout) draws++;
  const fav: "home" | "away" = hs >= gs ? "home" : "away";
  if (r.winner !== fav && !(r.home === r.away && !r.shootout)) upsets++;
  if (Object.values(r.contributions).some((c) => c.red)) reds++;
}
report("legacy strengthValues path", totals, draws, upsets, reds);