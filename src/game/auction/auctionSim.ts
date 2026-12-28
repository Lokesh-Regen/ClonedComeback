import type { Player } from "@/game/data";
import {
  type Contribution,
  type EventKind,
  type ScorerLine,
  type SlotId,
  type Squad,
} from "@/game/engine";
import { simulationGoalLine } from "@/game/goalCalls";
import type { Side, SimulationDiagnostics, VersusEvent, VersusResult } from "@/game/versus";

function seedFrom(str: string | number): number {
  const s = typeof str === "number" ? String(str) : str;
  let h = 2166136261 >>> 0;
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return h >>> 0;
}
import {
  auctionKeeperRefFromSquad,
  auctionShoStat,
  isRealKeeperInSlot,
} from "./cardStats";
import { AUCTION_PLAYER_BY_ID } from "./pool";
import {
  AUCTION_BIG_CHANCE_BASE_OPEN,
  AUCTION_BIG_CHANCE_BASE_WITH_GK,
  AUCTION_BLOCK_MINUTES,
  AUCTION_EMERGENCY_KEEPER_REF,
  AUCTION_EXTRA_BLOCKS,
  AUCTION_HT_ATTACK_OPP,
  AUCTION_HT_ATTACK_OWN,
  AUCTION_HT_DEFEND_OPP,
  AUCTION_HT_DEFEND_OWN,
  AUCTION_LOW_CHANCE_CONV_OPEN,
  AUCTION_LOW_CHANCE_CONV_WITH_GK,
  AUCTION_NORMAL_BLOCKS,
  AUCTION_PEN_CONV_MAX,
  AUCTION_PEN_CONV_MIN,
  AUCTION_PEN_REF_WEIGHT,
  AUCTION_PEN_SHO_WEIGHT,
  AUCTION_RED_OPP_CHANCE_BONUS,
  AUCTION_REF_BASE,
  AUCTION_SHO_BASE,
  AUCTION_SHO_REF_ADJ_MAX,
  AUCTION_SHO_REF_COEF,
  AUCTION_TRAIL_FROM_MIN,
  AUCTION_TRAIL_OPP_BONUS,
  AUCTION_TRAIL_OWN_BONUS,
  type AuctionHalftimeMood,
} from "./simConstants";

function mulberry32(seed: number) {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const GOAL_TEXT = [
  (n: string) => `${n} sweeps it home — clinical.`,
  (n: string) => `${n} finds the bottom corner.`,
  (n: string) => `A darting run and ${n} finishes with ice in his veins.`,
  (n: string) => `${n} rises highest and buries the header.`,
  (n: string) => `Tap-in for ${n} after a scramble in the six-yard box.`,
];

const outfield = (squad: Squad) =>
  (Object.entries(squad) as [SlotId, Player][]).filter(([id]) => id !== "GK");

function weightedPick(
  entries: [SlotId, Player][],
  weight: (id: SlotId, p: Player) => number,
  rnd: () => number,
): Player | null {
  if (!entries.length) return null;
  const ws = entries.map(([id, p]) => Math.max(0.05, weight(id, p)));
  const total = ws.reduce((a, b) => a + b, 0);
  let r = rnd() * total;
  for (let i = 0; i < entries.length; i++) {
    r -= ws[i];
    if (r <= 0) return entries[i][1];
  }
  return entries[entries.length - 1][1];
}

const poisson = (lambda: number, rnd: () => number) => {
  const l = Math.exp(-lambda);
  let k = 0;
  let p = 1;
  do {
    k++;
    p *= rnd();
  } while (p > l);
  return k - 1;
};

const clamp = (v: number, lo: number, hi: number) => Math.max(lo, Math.min(hi, v));

function shoRefAdj(sho: number, ref: number, scale: number): number {
  const raw =
    AUCTION_SHO_REF_COEF * (sho - AUCTION_SHO_BASE) - AUCTION_SHO_REF_COEF * (ref - AUCTION_REF_BASE);
  return clamp(raw * scale, -AUCTION_SHO_REF_ADJ_MAX, AUCTION_SHO_REF_ADJ_MAX);
}

function keeperRef(squads: Record<Side, Squad>, defSide: Side, available: Record<Side, Set<string>>): number {
  const gk = squads[defSide].GK;
  if (!gk || !available[defSide].has(gk.id)) return AUCTION_EMERGENCY_KEEPER_REF;
  const ap = AUCTION_PLAYER_BY_ID[gk.id];
  if (!ap) return AUCTION_EMERGENCY_KEEPER_REF;
  return isRealKeeperInSlot(ap, "GK")
    ? auctionKeeperRefFromSquad(ap, "GK")
    : AUCTION_EMERGENCY_KEEPER_REF;
}

function moodOwn(m: AuctionHalftimeMood): number {
  if (m === "attack") return AUCTION_HT_ATTACK_OWN;
  if (m === "defend") return AUCTION_HT_DEFEND_OWN;
  return 1;
}

function moodOpp(m: AuctionHalftimeMood): number {
  if (m === "attack") return AUCTION_HT_ATTACK_OPP;
  if (m === "defend") return AUCTION_HT_DEFEND_OPP;
  return 1;
}

export interface AuctionSimulationOptions {
  strengthValues: { home: number; away: number };
  goalRateMultiplier?: number;
  allowDraw?: boolean;
  halftime: { home: AuctionHalftimeMood; away: AuctionHalftimeMood };
}

export function simulateAuctionVersus(
  home: Squad,
  away: Squad,
  seed: number,
  auction: AuctionSimulationOptions,
  diagnostics?: SimulationDiagnostics,
): VersusResult {
  const interactive = Boolean(diagnostics?.interactivePenalties);
  const goalMul = auction.goalRateMultiplier ?? 1;
  const scoreHome = 120 + 80 * auction.strengthValues.home;
  const scoreAway = 120 + 80 * auction.strengthValues.away;
  const diff = scoreHome - scoreAway;
  const lambdaClamp = (v: number) => Math.max(0.25, Math.min(4.6 * goalMul, v));
  const baseLambdas: Record<Side, number> = {
    home: lambdaClamp(0.85 * Math.exp(diff / 55) * goalMul),
    away: lambdaClamp(0.85 * Math.exp(-diff / 55) * goalMul),
  };
  const basePressure: Record<Side, number> = {
    home: Math.max(1.5, Math.min(12 * goalMul, 5 * Math.exp(diff / 60) * goalMul)),
    away: Math.max(1.5, Math.min(12 * goalMul, 5 * Math.exp(-diff / 60) * goalMul)),
  };

  const squads: Record<Side, Squad> = { home, away };
  const goals: Record<Side, Record<string, number[]>> = { home: {}, away: {} };
  const contributions: Record<string, Contribution> = {};
  const available: Record<Side, Set<string>> = { home: new Set(), away: new Set() };
  const booked: Record<Side, Set<string>> = { home: new Set(), away: new Set() };
  const allPlayers: Player[] = [];

  (["home", "away"] as Side[]).forEach((s) => {
    (Object.values(squads[s]) as Player[]).forEach((p) => {
      contributions[p.id] = { goals: 0, assists: 0, yellow: 0, red: false, saves: 0 };
      available[s].add(p.id);
      allPlayers.push(p);
    });
  });

  let home_ = 0;
  let away_ = 0;
  const xg: Record<Side, number> = { home: 0, away: 0 };
  const events: VersusEvent[] = [];
  const add = (
    minute: number,
    kind: EventKind,
    icon: string,
    side: Side | "neutral",
    text: string,
    playerId?: string,
  ) => events.push({ minute, kind, icon, side, text, home: home_, away: away_, playerId });

  const other = (s: Side): Side => (s === "home" ? "away" : "home");
  const htr = auction.halftime;

  const pickScorer = (s: Side, rnd: () => number) =>
    weightedPick(
      outfield(squads[s]).filter(([, p]) => available[s].has(p.id)),
      (id, p) => {
        const attack = ["ST", "LW", "RW"].includes(id)
          ? 5
          : ["LCM", "RCM"].includes(id)
            ? 2.2
            : id === "CDM"
              ? 1
              : 0.7;
        return attack * (p.ovr - 60);
      },
      rnd,
    );

  const pickAssist = (s: Side, scorerId: string, rnd: () => number) =>
    weightedPick(
      outfield(squads[s]).filter(([, p]) => available[s].has(p.id) && p.id !== scorerId),
      (id, p) => {
        const creative = ["LW", "RW"].includes(id)
          ? 4
          : ["LCM", "RCM"].includes(id)
            ? 3.5
            : id === "ST"
              ? 2
              : id === "CDM"
                ? 1.2
                : 1;
        return creative * (p.ovr - 60);
      },
      rnd,
    );

  const pickFouler = (s: Side, rnd: () => number) =>
    weightedPick(
      outfield(squads[s]).filter(([, p]) => available[s].has(p.id)),
      (id, p) => {
        const base = id === "CDM" ? 4 : ["LCM", "RCM"].includes(id) ? 3 : id.includes("B") ? 3 : 1;
        return base * (booked[s].has(p.id) ? 1.25 : 1) * (1 + (90 - p.ovr) / 90);
      },
      rnd,
    );

  const scoreGoal = (s: Side, m: number, rnd: () => number, selected?: Player | null) => {
    const p = selected === undefined ? pickScorer(s, rnd) : selected;
    if (!p) return;
    if (s === "home") home_++;
    else away_++;
    contributions[p.id].goals++;
    (goals[s][p.name] ??= []).push(m);
    const assist = rnd() < 0.6 ? pickAssist(s, p.id, rnd) : null;
    if (assist) contributions[assist.id].assists++;
    const style = rnd();
    if (style < 0.08)
      add(m, "pen-goal", "⚽", s, `${p.name} sends the keeper the wrong way from the spot.`, p.id);
    else if (style < 0.15)
      add(m, "free-kick", "🎯", s, `${p.name} curls a free kick over the wall and in!`, p.id);
    else if (style < 0.24)
      add(m, "long-range", "💥", s, `${p.name} lets fly from 25 yards — unstoppable!`, p.id);
    else {
      const body = simulationGoalLine(p.name, rnd, () =>
        GOAL_TEXT[Math.floor(rnd() * GOAL_TEXT.length)](p.name),
      );
      add(
        m,
        "goal",
        "⚽",
        s,
        body + (assist ? ` Assist: ${assist.name}.` : ""),
        p.id,
      );
    }
  };

  let redsShown = 0;
  let redForNextBlock: Record<Side, boolean> = { home: false, away: false };

  const runBlock = (blockIndex: number, from: number, to: number, extra: boolean) => {
    const rnd = mulberry32(seedFrom(`${seed}:block:${blockIndex}`));
    const straightRedAllowed = rnd() < 0.02;
    const span = to - from;
    const blockFraction = AUCTION_BLOCK_MINUTES / 90;
    const htSecondHalf = blockIndex >= 3 && !extra;
    const htExtra = extra;

    let homeMul = 1;
    let awayMul = 1;
    if (htSecondHalf || htExtra) {
      homeMul = moodOwn(htr.home) * moodOpp(htr.away);
      awayMul = moodOwn(htr.away) * moodOpp(htr.home);
    }
    if (redForNextBlock.home) {
      awayMul *= AUCTION_RED_OPP_CHANCE_BONUS;
    }
    if (redForNextBlock.away) {
      homeMul *= AUCTION_RED_OPP_CHANCE_BONUS;
    }
    if (from >= AUCTION_TRAIL_FROM_MIN || (from < AUCTION_TRAIL_FROM_MIN && to > AUCTION_TRAIL_FROM_MIN)) {
      const atTrail = Math.max(from, AUCTION_TRAIL_FROM_MIN);
      if (atTrail < to) {
        if (home_ < away_) {
          homeMul *= AUCTION_TRAIL_OWN_BONUS;
          awayMul *= AUCTION_TRAIL_OPP_BONUS;
        } else if (away_ < home_) {
          awayMul *= AUCTION_TRAIL_OWN_BONUS;
          homeMul *= AUCTION_TRAIL_OPP_BONUS;
        }
      }
    }

    const timeline: {
      m: number;
      who: Side | "card-home" | "card-away" | "shot-home" | "shot-away";
    }[] = [];
    const minutes = (n: number) =>
      Array.from({ length: n }, () => from + 1 + Math.floor(rnd() * Math.max(1, span)));

    redForNextBlock = { home: false, away: false };

    (["home", "away"] as Side[]).forEach((s) => {
      const men = available[s].size;
      const penalty = 1 - (11 - men) * 0.18;
      const sideMul = s === "home" ? homeMul : awayMul;
      const lam = baseLambdas[s] * blockFraction * penalty * sideMul;
      const pres = basePressure[s] * blockFraction * penalty * sideMul;
      minutes(poisson(lam, rnd)).forEach((m) => timeline.push({ m, who: s }));
      minutes(poisson(pres, rnd)).forEach((m) =>
        timeline.push({ m, who: s === "home" ? "shot-home" : "shot-away" }),
      );
      const cardRate = (rnd() < 0.75 ? 1 + Math.floor(rnd() * 2) : 0) * blockFraction;
      minutes(poisson(cardRate, rnd)).forEach((m) =>
        timeline.push({ m, who: s === "home" ? "card-home" : "card-away" }),
      );
    });
    timeline.sort((a, b) => a.m - b.m);

    for (const t of timeline) {
      if (t.who === "home" || t.who === "away") {
        const s = t.who;
        const shooter = pickScorer(s, rnd);
        const ref = keeperRef(squads, other(s), available);
        const gkPlayer = squads[other(s)].GK;
        const hasGk = Boolean(gkPlayer && available[other(s)].has(gkPlayer.id));
        const baseConv = hasGk ? AUCTION_BIG_CHANCE_BASE_WITH_GK : AUCTION_BIG_CHANCE_BASE_OPEN;
        const sho = shooter ? auctionShoStat(AUCTION_PLAYER_BY_ID[shooter.id]!) : AUCTION_SHO_BASE;
        const conversion = clamp(baseConv + shoRefAdj(sho, ref, 1), 0.12, 0.92);
        xg[s] += baseConv;
        const roll = rnd();
        diagnostics?.onOpportunity?.({
          minute: t.m,
          side: s,
          bigChance: true,
          xg: baseConv,
          conversion,
          goal: roll < conversion && Boolean(shooter),
          saved: roll >= conversion && hasGk,
        });
        if (roll < conversion) scoreGoal(s, t.m, rnd, shooter);
        else if (hasGk && gkPlayer) {
          contributions[gkPlayer.id].saves++;
          add(t.m, "save", "🧤", other(s), `${gkPlayer.name} keeps it out.`, gkPlayer.id);
        } else add(t.m, "post", "🪵", s, "Off the post — inches away.");
      } else if (t.who === "shot-home" || t.who === "shot-away") {
        const s: Side = t.who === "shot-home" ? "home" : "away";
        const shooter = pickScorer(s, rnd);
        const gkPlayer = squads[other(s)].GK;
        const hasGk = Boolean(gkPlayer && available[other(s)].has(gkPlayer.id));
        const baseConv = hasGk ? AUCTION_LOW_CHANCE_CONV_WITH_GK : AUCTION_LOW_CHANCE_CONV_OPEN;
        const ref = keeperRef(squads, other(s), available);
        const sho = shooter ? auctionShoStat(AUCTION_PLAYER_BY_ID[shooter.id]!) : AUCTION_SHO_BASE;
        const scale = baseConv / AUCTION_BIG_CHANCE_BASE_WITH_GK;
        const conversion = clamp(baseConv + shoRefAdj(sho, ref, scale), 0.02, 0.35);
        xg[s] += baseConv;
        const roll = rnd();
        if (roll < conversion) scoreGoal(s, t.m, rnd, shooter);
        else if (hasGk && gkPlayer && roll < 0.45) {
          contributions[gkPlayer.id].saves++;
          add(t.m, "save", "🧤", other(s), `${gkPlayer.name} gathers a low strike.`, gkPlayer.id);
        } else if (roll < 0.7) add(t.m, "info", "🛡️", s, `Shot blocked on the edge of the box.`);
        else add(t.m, "info", "↗️", s, `Effort drifts wide of the post.`);
      } else {
        const s: Side = t.who === "card-home" ? "home" : "away";
        const p = pickFouler(s, rnd);
        if (!p) continue;
        const straightRed = straightRedAllowed && redsShown === 0 && rnd() < 0.3;
        if (straightRed) {
          available[s].delete(p.id);
          contributions[p.id].red = true;
          redsShown++;
          redForNextBlock[s] = true;
          add(
            t.m,
            "red",
            "🟥",
            s,
            `Straight red for ${p.name} — a reckless lunge. Down to ten.`,
            p.id,
          );
        } else if (booked[s].has(p.id) && rnd() < (redsShown === 0 ? 0.05 : 0.01)) {
          available[s].delete(p.id);
          booked[s].delete(p.id);
          contributions[p.id].yellow++;
          contributions[p.id].red = true;
          redsShown++;
          redForNextBlock[s] = true;
          add(t.m, "second-yellow", "🟨🟥", s, `Second yellow for ${p.name} — sent off.`, p.id);
        } else if (booked[s].has(p.id)) {
          add(t.m, "info", "😬", s, `${p.name} escapes a second yellow — a final warning.`, p.id);
        } else {
          booked[s].add(p.id);
          contributions[p.id].yellow++;
          add(
            t.m,
            "yellow",
            "🟨",
            s,
            `${p.name} goes into the book for a cynical challenge.`,
            p.id,
          );
        }
      }
    }
  };

  for (let i = 0; i < AUCTION_NORMAL_BLOCKS; i++) {
    const from = i * AUCTION_BLOCK_MINUTES;
    const to = from + AUCTION_BLOCK_MINUTES;
    runBlock(i, from, to, false);
    if (i === 2) add(45, "info", "⏱️", "neutral", "Half time.");
  }
  add(90, "info", "⏱️", "neutral", "Full time.");

  let extraTime = false;
  const mustDecide = !auction.allowDraw;
  if (mustDecide && home_ === away_) {
    extraTime = true;
    add(90, "info", "🕐", "neutral", "All level — we go to extra time.");
    for (let i = 0; i < AUCTION_EXTRA_BLOCKS; i++) {
      const from = 90 + i * AUCTION_BLOCK_MINUTES;
      const to = from + AUCTION_BLOCK_MINUTES;
      runBlock(AUCTION_NORMAL_BLOCKS + i, from, to, true);
    }
    add(120, "info", "⏱️", "neutral", "End of extra time.");
  }

  let shootout: VersusResult["shootout"];
  let needsInteractiveShootout = false;
  if (mustDecide && home_ === away_) {
    if (interactive) {
      needsInteractiveShootout = true;
      add(120, "info", "🎯", "neutral", "Still level — penalties decide it.");
    } else {
      const penRnd = mulberry32(seedFrom(`${seed}:shootout`));
      add(120, "info", "🎯", "neutral", "It all comes down to penalties.");
      const conv = (taker: Player | undefined, gk: Player | undefined) => {
        const apT = taker ? AUCTION_PLAYER_BY_ID[taker.id] : undefined;
        const apG = gk ? AUCTION_PLAYER_BY_ID[gk.id] : undefined;
        const sho = apT ? auctionShoStat(apT) : AUCTION_SHO_BASE;
        const ref = apG
          ? isRealKeeperInSlot(apG, "GK")
            ? auctionKeeperRefFromSquad(apG, "GK")
            : AUCTION_EMERGENCY_KEEPER_REF
          : AUCTION_REF_BASE;
        const p = clamp(
          0.75 + AUCTION_PEN_SHO_WEIGHT * (sho - AUCTION_SHO_BASE) - AUCTION_PEN_REF_WEIGHT * (ref - AUCTION_REF_BASE),
          AUCTION_PEN_CONV_MIN,
          AUCTION_PEN_CONV_MAX,
        );
        return p;
      };
      const pickTaker = (s: Side) => {
        const entries = outfield(squads[s]).filter(([, p]) => available[s].has(p.id));
        return weightedPick(entries, (_, p) => auctionShoStat(AUCTION_PLAYER_BY_ID[p.id]!) - 50, penRnd);
      };
      let h = 0;
      let a = 0;
      const hgk = squads.home.GK;
      const agk = squads.away.GK;
      for (let i = 0; i < 5; i++) {
        const ht = pickTaker("home");
        if (penRnd() < conv(ht ?? undefined, agk)) h++;
        const at = pickTaker("away");
        if (penRnd() < conv(at ?? undefined, hgk)) a++;
      }
      while (h === a) {
        if (penRnd() < conv(pickTaker("home") ?? undefined, agk)) h++;
        if (penRnd() < conv(pickTaker("away") ?? undefined, hgk)) a++;
      }
      shootout = { home: h, away: a, winner: h > a ? "home" : "away" };
      if (hgk) contributions[hgk.id].saves += Math.max(0, 5 - a);
      if (agk) contributions[agk.id].saves += Math.max(0, 5 - h);
    }
  }

  const decidedWinner: Side | null = shootout
    ? shootout.winner
    : home_ === away_
      ? null
      : home_ > away_
        ? "home"
        : "away";
  const winner: Side = decidedWinner ?? "home";

  const score = (c: Contribution, p: Player) =>
    c.goals * 10 + c.assists * 6 + c.saves * 2.5 - c.yellow - (c.red ? 12 : 0) + p.ovr / 20;
  const motm =
    allPlayers.slice().sort((a, b) => {
      const bonus = (id: string) =>
        decidedWinner && Object.values(squads[decidedWinner]).some((p) => p?.id === id) ? 3 : 0;
      return score(contributions[b.id], b) + bonus(b.id) - (score(contributions[a.id], a) + bonus(a.id));
    })[0] ?? allPlayers[0];

  const toLines = (rec: Record<string, number[]>): ScorerLine[] =>
    Object.entries(rec)
      .map(([name, minutes]) => ({ name, minutes: minutes.slice().sort((a, b) => a - b) }))
      .sort((a, b) => a.minutes[0] - b.minutes[0]);

  return {
    events,
    home: home_,
    away: away_,
    homeXg: xg.home,
    awayXg: xg.away,
    extraTime,
    shootout,
    ...(needsInteractiveShootout ? { needsInteractiveShootout: true as const } : {}),
    winner,
    contributions,
    homeScorers: toLines(goals.home),
    awayScorers: toLines(goals.away),
    motm,
  };
}