import { auctionCardSurname } from "@/game/auction/cardLayout";
import { goalCall } from "@/game/goalCalls";
import { nowAt, type Beat } from "@/game/rewind/film";
import type { SeenSheet } from "@/game/rewind/room";
import { MINUTE_MS } from "@/game/rewind/engine";
import { SHAPES } from "@/game/rewind/tactics";
import type { Defence, Pattern, REvent, RTeam, Side, Tick } from "@/game/rewind/types";
import { REST_ROTATION, drawBall, prefersReducedMotion, rotate, type Mat3 } from "@/lib/football";
import {
  CHALK,
  GOAL_HALF,
  H,
  INK,
  MARGIN,
  W,
  clamp,
  drawFx,
  drawGrass,
  easeInOut,
  easeOut,
  lerp,
  noise,
  rand,
} from "@/components/pitchArt";

/**
 * Rewind 90 from above. The dots act out the plans: a high press swarms the ball, a low block
 * drops into two lines, short passing links midfielders, a counter runs behind, long balls fly
 * and wing play stretches the pitch. The player's own team always attacks to the right.
 */

type P = { x: number; y: number };
export interface RewindInput {
  /** Milliseconds since kick-off. */
  clock: () => number;
  ticks: Tick[];
  /** Team sheets by tick number, filled for every tick received. */
  sheets: Map<number, [SeenSheet, SeenSheet]>;
  teams: [RTeam, RTeam];
  me: Side;
}

const isKeeper = (i: number) => i % 11 === 0;

/** Black or white, whichever reads on this shirt. */
export function inkOn(hex: string) {
  const [r, g, b] = [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16));
  return r! * 0.299 + g! * 0.587 + b! * 0.114 > 140 ? INK : CHALK;
}

/** Where a player stands, seen from his own goal, without and with the ball. */
function stand(
  slot: { x: number; y: number; role: string },
  has: boolean,
  u: number,
  ball: P,
  defence: Defence,
  pattern: Pattern,
  tick: number,
): P {
  const y0 = 4 + (slot.y / 100) * 60;
  if (slot.role === "GK") {
    const out = has ? 9 : defence === "press" ? 12 : 4;
    return { x: out, y: 34 + clamp((ball.y - 34) * 0.14, -3.4, 3.4) };
  }
  const front = slot.x > 55;
  if (has) {
    const push = clamp((ball.x - 45) * 0.42, -12, 22);
    let x = 10 + slot.x * 0.78 + push;
    let y = y0;
    if (pattern === "wing") {
      y = 34 + (y0 - 34) * 1.14;
      if (front && Math.abs(y0 - 34) < 14) x += 8 * u;
    } else if (pattern === "build") {
      y = lerp(y0, ball.y, 0.2);
    } else if (pattern === "break") {
      x += front ? 6 + u * 24 : slot.x > 40 ? u * 14 : 0;
    } else if (pattern === "long") {
      x += front ? 13 : -4;
    } else {
      x += 5;
    }
    return { x: clamp(x + noise(tick * 0.6 + slot.y) * 1.6, 5, 98), y: clamp(y, 2.5, H - 2.5) };
  }
  const side = clamp((ball.y - 34) * 0.32, -10, 10);
  if (defence === "press") {
    return {
      x: clamp(22 + slot.x * 0.66 + (ball.x - 60) * 0.34, 10, 90),
      y: clamp(34 + (y0 - 34) * 0.86 + side, 3, H - 3),
    };
  }
  if (defence === "low") {
    return {
      x: clamp(6 + slot.x * 0.42 + (ball.x - 40) * 0.1, 7, 56),
      y: clamp(34 + (y0 - 34) * 0.7 + side, 5, H - 5),
    };
  }
  return {
    x: clamp(12 + slot.x * 0.54 + (ball.x - 50) * 0.26, 8, 74),
    y: clamp(34 + (y0 - 34) * 0.82 + side, 4, H - 4),
  };
}

/** The spot, run and target of one chance. */
function shotPlan(e: REvent, dir: 1 | -1) {
  const at = (x: number, y: number): P => (dir === 1 ? { x, y } : { x: W - x, y: H - y });
  const spread = (e.seed - 0.5) * 2;
  const side = spread >= 0 ? 1 : -1;
  const spot =
    e.style === "penalty"
      ? at(94, 34)
      : e.style === "free-kick"
        ? at(81, 34 + spread * 12)
        : e.style === "long"
          ? at(78, 34 + spread * 11)
          : e.style === "header"
            ? at(98, 34 + spread * 4)
            : at(92.5, 34 + spread * 9);
  const helper = e.style === "header" ? at(95, 34 - side * 27) : at(79, 34 - side * 17);
  const corner = -side * (GOAL_HALF - 1);
  const kind =
    e.type === "kick"
      ? e.scored
        ? "goal"
        : e.seed > 0.24 && e.seed < 0.76
          ? "save"
          : "wide"
      : e.type;
  const aim =
    kind === "post"
      ? at(W, 34 - side * GOAL_HALF)
      : kind === "wide"
        ? at(W + 3.4, 34 - side * (GOAL_HALF + 3))
        : kind === "save"
          ? at(W - 1.6, 34 + corner * 0.8)
          : at(W + 1.7, 34 + corner);
  const after = kind === "post" ? at(90, 34 + side * 7) : at(94, 34 + corner * 2.6);
  return {
    at,
    spot,
    helper,
    aim,
    after,
    corner,
    side,
    kind,
    party: at(W - 7, dir === 1 ? 9 : H - 9),
  };
}

export function createRewindScene(canvas: HTMLCanvasElement, read: () => RewindInput) {
  const ctx = canvas.getContext("2d")!;
  const still = prefersReducedMotion();
  const pos: P[] = Array.from({ length: 22 }, (_, i) =>
    i < 11 ? { x: 30, y: 6 * i + 4 } : { x: 75, y: 6 * (i - 11) + 4 },
  );
  const ball = { x: W / 2, y: H / 2, z: 0 };
  const cam = { x: W / 2, y: H / 2, z: 1 };
  let spin: Mat3 = REST_ROTATION;
  let kick: { key: string; from: P } | null = null;
  let width = 0;
  let height = 0;
  let last = performance.now();
  let raf = 0;
  let first = true;

  const resize = () => {
    const box = canvas.getBoundingClientRect();
    const dpr = Math.min(2, window.devicePixelRatio || 1);
    width = box.width;
    height = box.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  };
  const watcher = new ResizeObserver(resize);
  watcher.observe(canvas);
  resize();

  const sheetAt = (input: RewindInput, i: number) => input.sheets.get(i) ?? input.sheets.get(1);
  /** 0..10 my team, 11..21 theirs, by formation slot. */
  const base = (input: RewindInput, side: Side) => (side === input.me ? 0 : 11);
  const local = (i: number, p: P): P => (i < 11 ? p : { x: W - p.x, y: H - p.y });

  /** Who touches the ball during this minute, and at what point of it. */
  function touches(tick: Tick, input: RewindInput): { i: number; at: number; high?: boolean }[] {
    const sheets = sheetAt(input, tick.i);
    if (!sheets) return [];
    const off = base(input, tick.side);
    const mine = SHAPES[sheets[tick.side].shape]
      .map((s, k) => ({ ...s, i: off + k, on: sheets[tick.side].xi[k]! >= 0 }))
      .filter((s) => s.on);
    const foeSide = (1 - tick.side) as Side;
    const foe = SHAPES[sheets[foeSide].shape]
      .map((s, k) => ({ ...s, i: base(input, foeSide) + k, on: sheets[foeSide].xi[k]! >= 0 }))
      .filter((s) => s.on);
    const pick = (list: typeof mine, test: (s: (typeof mine)[number]) => boolean, n: number) => {
      const some = list.filter(test);
      const from = some.length ? some : list.slice(1);
      return from[Math.floor(rand(tick.i * 7 + n) * from.length)]!.i;
    };
    const mid = (s: { x: number }) => s.x > 34 && s.x < 64;
    const back = (s: { x: number }) => s.x > 10 && s.x < 40;
    const front = (s: { x: number }) => s.x >= 60;
    const wide = (s: { x: number; y: number }) => s.x > 22 && Math.abs(s.y - 50) > 27;
    switch (tick.pattern) {
      case "build":
        return [
          { i: pick(mine, back, 1), at: 0 },
          { i: pick(mine, mid, 2), at: 0.22 },
          { i: pick(mine, mid, 3), at: 0.44 },
          { i: pick(mine, wide, 4), at: 0.64 },
          { i: pick(mine, front, 5), at: 0.86 },
        ];
      case "break":
        return [
          { i: pick(mine, back, 1), at: 0 },
          { i: pick(mine, mid, 2), at: 0.2 },
          { i: pick(mine, front, 3), at: 0.55 },
        ];
      case "long":
        return [
          { i: pick(mine, (s) => s.x < 30, 1), at: 0 },
          { i: pick(mine, front, 2), at: 0.72, high: true },
        ];
      case "wing":
        return [
          { i: pick(mine, mid, 1), at: 0 },
          { i: pick(mine, (s) => wide(s) && s.x > 40, 2), at: 0.38 },
          { i: pick(mine, front, 3), at: 0.9, high: true },
        ];
      default:
        return [
          { i: pick(foe, back, 1), at: 0 },
          { i: pick(foe, (s) => s.x < 45, 4), at: 0.22 },
          { i: pick(mine, (s) => s.x > 42, 2), at: 0.5 },
          { i: pick(mine, front, 3), at: 0.85 },
        ];
    }
  }

  function step(t: number, dt: number, input: RewindInput) {
    const now = nowAt(input.ticks, t);
    const { tick, beat, pause } = now;
    const sheets = sheetAt(input, tick?.i ?? 1);
    if (!sheets) return { now, sheets: null };
    const snap = still || first;
    first = false;
    const ease = (p: P, to: P, rate: number) => {
      const k = snap ? 1 : 1 - Math.exp(-rate * dt);
      p.x += (to.x - p.x) * k;
      p.y += (to.y - p.y) * k;
    };
    const order: [Side, Side] = [input.me, (1 - input.me) as Side];
    const gone = (i: number) => sheets[order[i < 11 ? 0 : 1]].xi[i % 11]! < 0;
    const rates: number[] = pos.map(() => 5);
    let targets: P[];
    let ballTo: P | null = null;
    let lift = 0;
    let camTo = { x: W / 2, y: H / 2, z: 1 };

    const shapeFor = (has: Side | null, u: number, pattern: Pattern) =>
      order.flatMap((side, k) =>
        SHAPES[sheets[side].shape].map((slot, n) => {
          const i = k * 11 + n;
          return local(
            i,
            stand(
              slot,
              has === side,
              u,
              local(i, ball),
              sheets[side].defence,
              pattern,
              (tick?.i ?? 0) + n,
            ),
          );
        }),
      );

    if (!tick || pause) {
      // Both teams line up in their own half, ball on the spot.
      targets = order.flatMap((side, k) =>
        SHAPES[sheets[side].shape].map((s, n) =>
          local(k * 11 + n, { x: 4 + s.x * 0.58, y: 4 + (s.y / 100) * 60 }),
        ),
      );
      targets.forEach((_, i) => (rates[i] = 2.2));
      ballTo = { x: W / 2, y: H / 2 };
      kick = null;
    } else if (!beat) {
      const span = tick.phase === "shootout" ? 1 : Math.min(tick.length, MINUTE_MS);
      const u = clamp((t - tick.start) / span);
      const path = touches(tick, input);
      let k = 0;
      while (k < path.length - 1 && u >= path[k + 1]!.at) k++;
      const from = path[k];
      const to = path[k + 1];
      const holder = from ? (from.i < 11 ? order[0] : order[1]) : tick.side;
      targets = shapeFor(holder, u, tick.pattern);
      const lead = tick.side === input.me ? 1 : -1;
      const drift = tick.lean * (input.me === 0 ? 1 : -1) * 6;
      targets = targets.map((p, i) =>
        isKeeper(i) ? p : { x: clamp(p.x + drift, 3, W - 3), y: p.y },
      );
      if (from && to) {
        // The pass leaves late in the touch, so the ball is seen at the player's feet first.
        const gap = to.at - from.at;
        const q = easeInOut(clamp((u - from.at - gap * 0.25) / (gap * 0.75)));
        ballTo = {
          x: lerp(pos[from.i]!.x + lead, pos[to.i]!.x, q),
          y: lerp(pos[from.i]!.y, pos[to.i]!.y, q),
        };
        if (to.high) lift = Math.sin(Math.PI * q);
      } else if (from) ballTo = { x: pos[from.i]!.x + lead, y: pos[from.i]!.y };

      // A high press sends the three nearest men to hunt whoever has the ball.
      order.forEach((side, team) => {
        if (side === holder || sheets[side].defence === "low") return;
        const hunters = sheets[side].defence === "press" ? 3 : 1;
        [...Array(10).keys()]
          .map((n) => team * 11 + n + 1)
          .filter((i) => !gone(i))
          .sort(
            (a, b) =>
              Math.hypot(targets[a]!.x - ball.x, targets[a]!.y - ball.y) -
              Math.hypot(targets[b]!.x - ball.x, targets[b]!.y - ball.y),
          )
          .slice(0, hunters)
          .forEach((i, n) => {
            const a = n * 2.1 + tick.i;
            targets[i] = { x: ball.x + Math.cos(a) * 3, y: ball.y + Math.sin(a) * 3 };
            rates[i] = sheets[side].defence === "press" ? 6.5 : 4;
          });
      });
      if (tick.pattern === "break")
        for (let i = 0; i < 22; i++) if ((i < 11 ? order[0] : order[1]) === tick.side) rates[i] = 7;
      kick = null;
    } else {
      const e = beat.event;
      const mine = e.side === input.me;
      const dir = mine ? 1 : -1;
      const s = shotPlan(e, dir);
      const u = t - beat.start;
      const hit = beat.hit - beat.start;
      const kickAt = hit - 650;
      const done = u - hit;
      const off = base(input, e.side);
      const keeper = mine ? 11 : 0;
      const slotOf = (id: number | undefined) =>
        id === undefined ? -1 : sheets[e.side].xi.indexOf(id);
      const actor = off + Math.max(1, slotOf(e.who));
      const helper = slotOf(e.other) > 0 ? off + slotOf(e.other) : -1;
      targets = shapeFor(e.side, 1, tick.pattern);
      targets.forEach((_, i) => (rates[i] = 4.5));

      if (e.type === "red") {
        const spot = s.at(46, 34 + (e.seed - 0.5) * 30);
        const walk = clamp((u - hit - 300) / 1300);
        targets[actor] = { x: spot.x, y: lerp(spot.y, -7, walk) };
        rates[actor] = 9;
        ballTo = { x: spot.x - 4, y: spot.y + 3 };
        camTo = { x: spot.x, y: spot.y + 3, z: 1.8 };
      } else {
        const goal = s.at(W, 34);
        const set = e.style === "penalty" || e.style === "free-kick";
        if (e.type === "kick") {
          // Shoot-out: everyone waits on halfway but the taker and the keeper.
          targets = targets.map((_, i) =>
            isKeeper(i)
              ? i === keeper
                ? s.at(W - 2, 34)
                : s.at(88, 8)
              : { x: W / 2 + (i < 11 ? -3 : 3), y: 12 + ((i % 11) - 1) * 4.8 },
          );
        } else if (set) {
          targets = targets.map((p, i) => {
            const x = dir === 1 ? p.x : W - p.x;
            return !isKeeper(i) && x > 84 ? s.at(84 - (i % 4), 34 + ((i * 7) % 30) - 15) : p;
          });
          if (e.style === "free-kick") {
            const foe = mine ? 11 : 0;
            [2, 3, 6, 7].forEach((slot, n) => {
              targets[foe + slot] = {
                x: lerp(s.spot.x, goal.x, 0.4),
                y: lerp(s.spot.y, goal.y, 0.4) + (n - 1.5) * 1.9,
              };
              rates[foe + slot] = 8;
            });
          }
        } else if (helper >= 0) {
          targets[helper] = s.helper;
          rates[helper] = 8;
        }
        targets[actor] =
          set && u < kickAt
            ? { x: s.spot.x - dir * lerp(5, 1.2, easeInOut(clamp(u / kickAt))), y: s.spot.y - 0.8 }
            : s.spot;
        rates[actor] = 9;
        const p = clamp((u - kickAt) / (hit - kickAt));
        const guard =
          s.kind === "save" ? s.corner * 0.8 : s.kind === "goal" ? -s.corner * 0.7 : s.corner * 0.4;
        targets[keeper] = s.at(W - 2, 34 + guard * easeOut(p));
        rates[keeper] = 16;

        if (u < kickAt) {
          kick = null;
          const carry = { x: pos[actor]!.x + dir * 1.3, y: pos[actor]!.y };
          if (set) ballTo = s.spot;
          else if (helper < 0) ballTo = carry;
          else if (u < kickAt * 0.4) ballTo = pos[helper]!;
          else {
            const q = easeInOut(clamp((u - kickAt * 0.4) / (kickAt * 0.45)));
            ballTo = { x: lerp(pos[helper]!.x, carry.x, q), y: lerp(pos[helper]!.y, carry.y, q) };
            if (e.style === "header") lift = Math.sin(Math.PI * q);
          }
          camTo = { x: lerp(s.spot.x, goal.x, 0.25), y: lerp(s.spot.y, 34, 0.5), z: 1.45 };
        } else {
          if (kick?.key !== beat.key)
            kick = {
              key: beat.key,
              from: p < 0.3 && !set ? { x: ball.x, y: ball.y } : { ...s.spot },
            };
          if (done < 0) {
            const bend = e.style === "free-kick" ? 5 : e.style === "long" ? 2.2 : 0.8;
            ball.x = lerp(kick.from.x, s.aim.x, p);
            ball.y = lerp(kick.from.y, s.aim.y, p) + Math.sin(Math.PI * p) * bend * s.side * dir;
          } else if (s.kind === "goal" || s.kind === "wide") ballTo = s.aim;
          else {
            const q = easeOut(clamp(done / 800));
            ball.x = lerp(s.aim.x, s.after.x, q);
            ball.y = lerp(s.aim.y, s.after.y, q);
          }
          camTo = { x: lerp(kick.from.x, goal.x, 0.68), y: lerp(kick.from.y, 34, 0.7), z: 2.1 };
          if (done > 0) camTo.y += 7;
          if (e.type === "goal" && done > 350) {
            targets[actor] = s.party;
            rates[actor] = 3.4;
            for (let j = 1; j < 11; j++) {
              const i = off + j;
              if (i === actor || gone(i)) continue;
              const a = j * 2.4;
              const r = 4.2 + (j % 3) * 1.9;
              targets[i] = {
                x: clamp(pos[actor]!.x - dir * 3 + Math.cos(a) * r, 1, W - 1),
                y: clamp(pos[actor]!.y + 2 + Math.sin(a) * r, 1, H - 1),
              };
              rates[i] = 2;
            }
            if (done > 600) camTo = { x: pos[actor]!.x, y: pos[actor]!.y + 5, z: 2 };
          }
        }
      }
      if (beat.end - t < 350 && e.type !== "kick") camTo = { x: W / 2, y: H / 2, z: 1 };
    }

    for (let i = 0; i < 22; i++) ease(pos[i]!, targets[i]!, rates[i]!);
    const before = { x: ball.x, y: ball.y };
    if (ballTo) ease(ball, ballTo, beat ? 16 : 24);
    ball.z += (lift - ball.z) * (snap ? 1 : 1 - Math.exp(-18 * dt));
    const moved = Math.hypot(ball.x - before.x, ball.y - before.y);
    if (moved > 0.01 && moved < 20 && !still) {
      spin = rotate(
        spin,
        [-(ball.y - before.y) / moved, (ball.x - before.x) / moved, 0],
        moved * 0.7,
      );
    }
    if (!still) {
      const k = 1 - Math.exp(-(beat ? 4.2 : 6) * dt);
      cam.x += (camTo.x - cam.x) * k;
      cam.y += (camTo.y - cam.y) * k;
      cam.z += (camTo.z - cam.z) * k;
    }
    return { now, sheets };
  }

  function drawNets(px: number, beat: Beat | null, t: number, me: Side) {
    const e = beat?.event;
    const scored = e && t >= beat!.hit && (e.type === "goal" || (e.type === "kick" && e.scored));
    const post = e && t >= beat!.hit && e.type === "post";
    for (const s of [1, -1]) {
      const mine = e && (e.side === me ? 1 : -1) === s;
      const since = mine && scored ? (t - beat!.hit) / 1000 : 9;
      const bulge = still ? 0 : 1.9 * Math.exp(-since * 2.6) * Math.cos(since * 13);
      const rattle =
        mine && post && !still ? 0.35 * Math.exp(-(t - beat!.hit) / 180) * Math.sin(t / 14) : 0;
      ctx.save();
      ctx.translate(s === 1 ? W + rattle : -rattle, 34);
      ctx.scale(s, 1);
      const back = (y: number) => 2.6 + bulge * Math.exp(-((y - ball.y + 34) ** 2) / 5);
      ctx.strokeStyle = "rgba(251,250,244,0.5)";
      ctx.lineWidth = Math.max(0.09, 0.7 / px);
      ctx.beginPath();
      for (let n = -5; n <= 5; n++) {
        const y = (n * GOAL_HALF) / 5;
        ctx.moveTo(0, y);
        ctx.lineTo(back(y), y);
      }
      for (const f of [0.33, 0.66, 1])
        for (let n = -10; n <= 10; n++) {
          const y = (n * GOAL_HALF) / 10;
          if (n === -10) ctx.moveTo(back(y) * f, y);
          else ctx.lineTo(back(y) * f, y);
        }
      ctx.stroke();
      ctx.fillStyle = CHALK;
      for (const y of [-GOAL_HALF, GOAL_HALF]) {
        ctx.beginPath();
        ctx.arc(0, y, Math.max(0.42, 1.6 / px), 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  function draw(
    t: number,
    input: RewindInput,
    beat: Beat | null,
    tick: Tick | null,
    sheets: [SeenSheet, SeenSheet],
  ) {
    const px = (width / (W + MARGIN * 2)) * cam.z;
    const halfW = width / 2 / px;
    const halfH = height / 2 / px;
    const cx = clamp(cam.x, halfW - MARGIN, W + MARGIN - halfW);
    const cy = clamp(cam.y, halfH - MARGIN, H + MARGIN - halfH);
    const e = beat?.event;
    const landed = beat && t >= beat.hit;
    const shake =
      landed && !still && (e!.type === "goal" || e!.type === "post")
        ? 5 * Math.exp(-(t - beat.hit) / 110) * Math.sin(t / 13)
        : 0;

    ctx.save();
    ctx.translate(width / 2 + shake, height / 2);
    ctx.scale(px, px);
    ctx.translate(-cx, -cy);
    drawGrass(ctx, px);
    drawNets(px, beat, t, input.me);
    if (beat && kick?.key === beat.key && t < beat.hit + 250) {
      const g = ctx.createLinearGradient(kick.from.x, kick.from.y, ball.x + 0.01, ball.y);
      g.addColorStop(0, "rgba(251,250,244,0)");
      g.addColorStop(1, "rgba(251,250,244,0.75)");
      ctx.strokeStyle = g;
      ctx.lineWidth = 0.7;
      ctx.lineCap = "round";
      ctx.beginPath();
      ctx.moveTo(kick.from.x, kick.from.y);
      ctx.lineTo(ball.x, ball.y);
      ctx.stroke();
    }

    const actor = e ? base(input, e.side) + Math.max(1, sheets[e.side].xi.indexOf(e.who)) : -1;
    const r = Math.max(1.6, 6 / px);
    const sideOf = (i: number): Side => (i < 11 ? input.me : ((1 - input.me) as Side));
    const player = (i: number) => {
      const id = sheets[sideOf(i)].xi[i % 11]!;
      return id < 0 ? null : input.teams[sideOf(i)].squad[id]!;
    };
    // The man being sent off is no longer on the sheet, but still has to walk.
    const shown = (i: number) =>
      player(i) ?? (i === actor && e ? input.teams[e.side].squad[e.who]! : null);
    const order = pos
      .map((_, i) => i)
      .sort((a, b) => (a === actor ? 1 : b === actor ? -1 : pos[a]!.y - pos[b]!.y));
    for (const i of order) {
      const who = shown(i);
      if (!who) continue;
      const kit = input.teams[sideOf(i)].kit;
      const p = pos[i]!;
      let up = 0;
      let turn = 0;
      if (i === actor && e?.type === "goal" && t > beat!.hit + 1050 && !still) {
        const s = (t - beat!.hit - 1050) / 1000;
        if (goalCall(who.name).fx === "leap") {
          const q = clamp(s / 0.75);
          up = Math.sin(Math.PI * q) * 3.4;
          turn = easeInOut(q) * Math.PI * 2;
        } else up = Math.abs(Math.sin(s * 6.5)) * 0.9;
      }
      ctx.fillStyle = "rgba(8,24,14,0.35)";
      ctx.beginPath();
      ctx.ellipse(p.x + 0.35 + up * 0.4, p.y + 0.55 + up * 0.5, r, r * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(p.x, p.y - up);
      ctx.scale(1 + up * 0.1, 1 + up * 0.1);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = isKeeper(i) ? "#10161b" : kit[0];
      ctx.fill();
      ctx.lineWidth = Math.max(0.3, 1.5 / px);
      ctx.strokeStyle = isKeeper(i) ? kit[0] : kit[1];
      ctx.stroke();
      if (r * px > 5.5) {
        ctx.rotate(turn);
        ctx.fillStyle = isKeeper(i) ? CHALK : inkOn(kit[0]);
        ctx.font = `700 ${r * 1.25}px "Saira Extra Condensed", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(who.no), 0, r * 0.08);
      }
      ctx.restore();
    }

    // The ball. A high one is drawn bigger, away from its shadow.
    if (ball.z > 0.05) {
      ctx.fillStyle = "rgba(8,24,14,0.3)";
      ctx.beginPath();
      ctx.ellipse(ball.x + ball.z * 1.5, ball.y + ball.z * 2.4, 1, 0.75, 0, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.save();
    ctx.translate(ball.x, ball.y - ball.z * 2);
    ctx.scale(1 / px, 1 / px);
    drawBall(ctx, 0, 0, Math.max(0.95 * px, 4.2) * (1 + ball.z * 0.75), spin);
    ctx.restore();

    const label = (i: number) => {
      const who = shown(i);
      if (!who) return;
      const size = 12.5 / px;
      ctx.font = `600 ${size}px Figtree, sans-serif`;
      const text = auctionCardSurname(who.name);
      const w = ctx.measureText(text).width + size * 0.8;
      const y = pos[i]!.y + r + size * 0.35;
      ctx.fillStyle = "rgba(10,22,16,0.82)";
      ctx.beginPath();
      ctx.roundRect(pos[i]!.x - w / 2, y, w, size * 1.4, size * 0.3);
      ctx.fill();
      ctx.fillStyle = CHALK;
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(text, pos[i]!.x, y + size * 0.74);
    };
    if (e) {
      const helper =
        e.type !== "kick" && e.other !== undefined ? sheets[e.side].xi.indexOf(e.other) : -1;
      if (helper > 0 && !landed) label(base(input, e.side) + helper);
      if (e.type === "save" || e.type === "kick") label(e.side === input.me ? 11 : 0);
      label(actor);
    }

    const card = (x: number, y: number, h: number, color: string, open: number) => {
      ctx.save();
      ctx.translate(x, y);
      ctx.rotate(0.14);
      ctx.scale(open, open);
      ctx.fillStyle = color;
      ctx.strokeStyle = INK;
      ctx.lineWidth = 1 / px;
      ctx.beginPath();
      ctx.roundRect(-h * 0.35, -h / 2, h * 0.7, h, h * 0.1);
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    };
    if (e?.type === "red" && landed)
      card(
        pos[actor]!.x + 3,
        pos[actor]!.y - 5,
        4.6,
        "#e5302b",
        easeOut(clamp((t - beat!.hit) / 220)),
      );
    // A yellow card shows for its minute without stopping the match.
    for (const y of tick?.events ?? []) {
      if (y.type !== "yellow" || beat || t > tick!.start + MINUTE_MS) continue;
      const slot = sheets[y.side].xi.indexOf(y.who);
      const p = pos[base(input, y.side) + slot];
      if (slot >= 0 && p)
        card(p.x + 1.8, p.y - 3.4, 11 / px, "#ffd23f", easeOut(clamp((t - tick!.start) / 160)));
    }
    ctx.restore();

    if (!beat) return;
    const slow = clamp((t - beat.start) / 350) * clamp((beat.end - t) / 350);
    const v = ctx.createRadialGradient(
      width / 2,
      height / 2,
      height * 0.35,
      width / 2,
      height / 2,
      width * 0.68,
    );
    v.addColorStop(0, "rgba(6,14,10,0)");
    v.addColorStop(1, `rgba(6,14,10,${0.6 * slow})`);
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, width, height);
    if (e!.type === "goal" && landed && !still) {
      const p = pos[actor]!;
      const at = { x: width / 2 + (p.x - cx) * px, y: height / 2 + (p.y - cy) * px };
      drawFx(
        ctx,
        width,
        height,
        goalCall(input.teams[e!.side].squad[e!.who]!.name).fx,
        (t - beat.hit) / 1000,
        at,
        e!.side === input.me ? 1 : -1,
      );
    }
  }

  const frame = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const input = read();
    let t = input.clock();
    if (still) {
      // Reduced motion: one picture per stretch of play and one per big moment.
      const { tick, beat } = nowAt(input.ticks, t);
      if (beat) t = t >= beat.hit ? beat.hit + 1 : beat.start;
      else if (tick) t = Math.min(t, tick.start + 400);
    }
    const { now: state, sheets } = step(t, dt, input);
    if (sheets) draw(t, input, state.beat, state.tick, sheets);
    raf = requestAnimationFrame(frame);
  };
  raf = requestAnimationFrame(frame);

  return () => {
    cancelAnimationFrame(raf);
    watcher.disconnect();
  };
}
