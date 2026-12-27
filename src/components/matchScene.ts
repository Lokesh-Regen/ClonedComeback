import { SLOTS } from "@/game/engine";
import { goalCall, type GoalFx } from "@/game/goalCalls";
import { beatAt, type Beat, type Film, type FilmSide, type FilmTeam } from "@/game/matchFilm";
import { REST_ROTATION, drawBall, prefersReducedMotion, rotate, type Mat3 } from "@/lib/football";
import { auctionCardSurname } from "@/game/auction/cardLayout";

/**
 * The live match seen from above, drawn on one canvas. Units are metres: a 105 x 68 pitch,
 * "us" attacking to the right. Every target is a function of film time; the dots then ease
 * towards their targets, so a late or skipped frame catches up instead of breaking the scene.
 */

const W = 105;
const H = 68;
const MARGIN = 4.5;
export const SCENE_RATIO = (W + MARGIN * 2) / (H + MARGIN * 2);
const GOAL_HALF = 3.66;
const TOUCH_MS = 380;

const US = "#ff9a3d";
const THEM = "#5cc3ff";
const INK = "#14251c";
const CHALK = "#fbfaf4";
const NUMBERS = [1, 3, 4, 5, 2, 8, 6, 10, 11, 9, 7]; // in SLOTS order

type P = { x: number; y: number };
export interface SceneInput {
  film: Film;
  us: FilmTeam;
  them: FilmTeam;
  clock: () => number;
}

const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
const easeOut = (t: number) => 1 - (1 - t) ** 3;
const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

const rand = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
/** Smooth noise in -1..1. */
const noise = (x: number) => {
  const i = Math.floor(x);
  const t = x - i;
  return lerp(rand(i), rand(i + 1), t * t * (3 - 2 * t)) * 2 - 1;
};

/** Starting shape for both teams, from the same 4-3-3 the team sheet uses. */
const SHAPE: P[] = [0, 1].flatMap((team) =>
  SLOTS.map((s) => {
    const x = 4 + ((92 - s.y) / 77) * 58;
    const y = 4 + (s.x / 100) * 60;
    return team === 0 ? { x, y } : { x: W - x, y: H - y };
  }),
);
const teamOf = (i: number) => (i < 11 ? 0 : 1);
const isKeeper = (i: number) => i % 11 === 0;
const offset = (side: FilmSide) => (side === "us" ? 0 : 11);

/** Everything about a shot that stays fixed while it plays. */
function plan(beat: Beat) {
  const { moment: m } = beat;
  const dir = m.side === "us" ? 1 : -1;
  const at = (x: number, y: number): P => (dir === 1 ? { x, y } : { x: W - x, y: H - y });
  const spread = (m.seed - 0.5) * 2;
  const side = spread >= 0 ? 1 : -1;
  const spot =
    m.style === "penalty"
      ? at(94, 34)
      : m.style === "free-kick"
        ? at(82, 34 + spread * 12)
        : m.style === "long"
          ? at(79, 34 + spread * 11)
          : m.style === "header"
            ? at(98, 34 + spread * 4)
            : at(92.5, 34 + spread * 9);
  const helper = m.style === "header" ? at(97, 34 - side * 26) : at(80, 34 - side * 17);
  const corner = -side * (GOAL_HALF - 1);
  const aim =
    m.type === "post"
      ? at(W, 34 - side * GOAL_HALF)
      : m.type === "wide"
        ? at(W + 3.4, 34 - side * (GOAL_HALF + 3.4))
        : m.type === "save"
          ? at(W - 1.6, 34 + corner * 0.8)
          : at(W + 1.7, 34 + corner);
  // Celebrations run to the far corner flag, which sits above the caption band.
  const party = at(W - 7, dir === 1 ? 9 : H - 9);
  const after = m.type === "post" ? at(90, 34 + side * 6) : at(94, 34 + corner * 2.4);
  return { dir, at, spot, helper, aim, party, after, side, corner };
}

export function createMatchScene(canvas: HTMLCanvasElement, read: () => SceneInput) {
  const ctx = canvas.getContext("2d")!;
  const still = prefersReducedMotion();
  const pos: P[] = SHAPE.map((p) => ({ ...p }));
  const ball: P = { x: W / 2, y: H / 2 };
  const cam = { x: W / 2, y: H / 2, z: 1 };
  let spin: Mat3 = REST_ROTATION;
  let kick: { beat: number; from: P } | null = null;
  let width = 0;
  let height = 0;
  let last = performance.now();
  let raf = 0;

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

  /** -1..1: which way the play is leaning. It builds towards the next big moment. */
  const lean = (t: number, film: Film) => {
    const drift = noise(t / 1300 + 3) * 0.85;
    const next = film.beats.find((b) => b.start > t);
    if (!next || next.start - t > 900) return drift;
    return lerp(drift, next.moment.side === "us" ? 1 : -1, 1 - (next.start - t) / 900);
  };

  const holderAt = (k: number, film: Film, gone: Set<number>) => {
    const push = lean(k * TOUCH_MS, film);
    const team = noise(k / 4.3 + 50) + push * 0.7 > 0 ? 0 : 1;
    const wantX = W / 2 + push * 34;
    let best = team * 11 + 6;
    let score = Infinity;
    for (let j = 1; j < 11; j++) {
      const i = team * 11 + j;
      if (gone.has(i)) continue;
      const s = Math.abs(SHAPE[i]!.x + push * 14 - wantX) + rand(k * 13 + j) * 34;
      if (s < score) [score, best] = [s, i];
    }
    return best;
  };

  function step(t: number, dt: number, input: SceneInput) {
    const { film } = input;
    const beat = beatAt(film, t);
    const gone = new Set(
      film.beats
        .filter((b) => b.moment.type === "red" && b.end <= t)
        .map((b) => offset(b.moment.side) + b.moment.actor),
    );
    const push = beat ? (beat.moment.side === "us" ? 1 : -1) : lean(t, film);
    const ease = (p: P, to: P, rate: number) => {
      const k = still ? 1 : 1 - Math.exp(-rate * dt);
      p.x += (to.x - p.x) * k;
      p.y += (to.y - p.y) * k;
    };

    // Team shape: both sides slide with the play and squeeze towards the ball.
    const targets = SHAPE.map((base, i): P => {
      if (isKeeper(i)) return { x: base.x, y: 34 + clamp((ball.y - 34) * 0.12, -3, 3) };
      const wander = still ? 0 : 3;
      return {
        x: clamp(base.x + push * 15 + noise(t / 800 + i * 17) * wander, 3, W - 3),
        y: clamp(lerp(base.y, ball.y, 0.14) + noise(t / 800 + i * 31) * wander, 3, H - 3),
      };
    });
    const rates: number[] = targets.map(() => (beat ? 4.5 : 6));
    let ballTo: P | null = null;
    let camTo = { x: W / 2, y: H / 2, z: 1 };

    if (beat) {
      const m = beat.moment;
      const s = plan(beat);
      const u = t - beat.start;
      const hit = beat.hit - beat.start;
      const kickAt = hit - 850;
      const actor = offset(m.side) + m.actor;
      const helper = offset(m.side) + m.helper;
      const keeper = m.side === "us" ? 11 : 0;
      const setPiece = m.style === "penalty" || m.style === "free-kick";
      const goal = s.at(W, 34);

      if (m.type === "red") {
        const spot = s.at(46, 34 + (m.seed - 0.5) * 30);
        const walk = clamp((u - hit - 500) / 1500);
        for (let i = 0; i < 22; i++) {
          if (isKeeper(i) || gone.has(i)) continue;
          const d = Math.hypot(targets[i]!.x - spot.x, targets[i]!.y - spot.y);
          if (d < 22) {
            const a = Math.atan2(targets[i]!.y - spot.y, targets[i]!.x - spot.x);
            targets[i] = { x: spot.x + Math.cos(a) * 9, y: spot.y + Math.sin(a) * 9 };
          }
        }
        targets[actor] = { x: spot.x, y: lerp(spot.y, -7, walk) };
        rates[actor] = 9;
        ballTo = { x: spot.x - 4, y: spot.y + 3 };
        camTo = { x: spot.x, y: spot.y + (u > hit ? 3 : 0), z: 1.9 };
      } else {
        const p = clamp((u - kickAt) / (hit - kickAt));
        const done = u - hit;

        // Who goes where.
        if (setPiece) {
          for (let i = 0; i < 22; i++) {
            if (isKeeper(i)) continue;
            const inBox = m.style === "penalty";
            const x = s.dir === 1 ? targets[i]!.x : W - targets[i]!.x;
            if (inBox && x > 85) targets[i] = s.at(85 - (i % 4), 34 + ((i * 7) % 30) - 15);
          }
          if (m.style === "free-kick") {
            const defence = offset(m.side === "us" ? "them" : "us");
            [2, 3, 6, 5].forEach((slot, n) => {
              const away = { x: lerp(s.spot.x, goal.x, 0.4), y: lerp(s.spot.y, goal.y, 0.4) };
              targets[defence + slot] = { x: away.x, y: away.y + (n - 1.5) * 1.9 };
              rates[defence + slot] = 8;
            });
          }
        } else {
          targets[helper] = s.helper;
          rates[helper] = 8;
        }
        targets[actor] =
          setPiece && u < kickAt
            ? { x: s.spot.x - s.dir * lerp(5, 1.2, easeInOut(clamp(u / kickAt))), y: s.spot.y - 0.8 }
            : s.spot;
        rates[actor] = 9;

        // The keeper: beaten the wrong way for a goal, right behind it for a save.
        const guard = m.type === "save" ? s.corner * 0.8 : m.type === "goal" ? -s.corner * 0.7 : s.corner * 0.4;
        targets[keeper] = s.at(W - 2, 34 + guard * easeOut(p));
        rates[keeper] = 16;

        if (u < kickAt) {
          kick = null;
          const carry = { x: pos[actor]!.x + s.dir * 1.3, y: pos[actor]!.y };
          if (setPiece) ballTo = s.spot;
          else if (u < kickAt * 0.45) ballTo = pos[helper]!;
          else {
            const q = easeInOut(clamp((u - kickAt * 0.45) / (kickAt * 0.45)));
            ballTo = { x: lerp(pos[helper]!.x, carry.x, q), y: lerp(pos[helper]!.y, carry.y, q) };
          }
          camTo = { x: lerp(s.spot.x, goal.x, 0.25), y: lerp(s.spot.y, 34, 0.5), z: 1.45 };
        } else {
          if (kick?.beat !== beat.index) {
            // Joining halfway through a shot: start it from where it should have been hit.
            kick = { beat: beat.index, from: p < 0.3 && !setPiece ? { ...ball } : { ...s.spot } };
          }
          if (done < 0) {
            const bend = m.style === "free-kick" ? 5 : m.style === "long" ? 2.2 : 0.8;
            ball.x = lerp(kick.from.x, s.aim.x, p);
            ball.y = lerp(kick.from.y, s.aim.y, p) + Math.sin(Math.PI * p) * bend * s.side * s.dir;
          } else if (m.type === "goal" || m.type === "wide" || m.type === "pen-award") {
            ballTo = s.aim;
          } else {
            const q = easeOut(clamp(done / 800));
            ball.x = lerp(s.aim.x, s.after.x, q);
            ball.y = lerp(s.aim.y, s.after.y, q);
          }
          camTo = { x: lerp(kick.from.x, goal.x, 0.68), y: lerp(kick.from.y, 34, 0.7), z: 2.15 };

          // The caption covers the lower third, so lift the action clear of it.
          if (done > 0) camTo.y += 7;
          if (m.type === "goal" && done > 350) {
            targets[actor] = s.party;
            rates[actor] = 3.4;
            const mates = offset(m.side);
            for (let j = 1; j < 11; j++) {
              const i = mates + j;
              if (i === actor || gone.has(i)) continue;
              const a = j * 2.4;
              const r = 4.2 + (j % 3) * 1.9;
              targets[i] = {
                x: clamp(pos[actor]!.x - s.dir * 3 + Math.cos(a) * r, 1, W - 1),
                y: clamp(pos[actor]!.y + 2 + Math.sin(a) * r, 1, H - 1),
              };
              rates[i] = j < 5 ? 0.9 : 2.2;
            }
            if (done > 600) camTo = { x: pos[actor]!.x, y: pos[actor]!.y + 5, z: 2.1 };
          }
        }
      }
      if (beat.end - t < 380) camTo = { x: W / 2, y: H / 2, z: 1 };
    } else {
      kick = null;
      const k = Math.floor(t / TOUCH_MS);
      const from = pos[holderAt(k, film, gone)]!;
      const to = pos[holderAt(k + 1, film, gone)]!;
      const q = easeInOut(clamp(((t % TOUCH_MS) / TOUCH_MS - 0.35) / 0.65));
      ballTo = t >= film.end ? { x: W / 2, y: H / 2 } : { x: lerp(from.x, to.x, q), y: lerp(from.y, to.y, q) };
    }

    for (let i = 0; i < 22; i++) ease(pos[i]!, targets[i]!, rates[i]!);
    const before = { ...ball };
    if (ballTo) ease(ball, ballTo, beat ? 16 : 20);
    const moved = Math.hypot(ball.x - before.x, ball.y - before.y);
    if (moved > 0.01 && moved < 20 && !still) {
      spin = rotate(spin, [-(ball.y - before.y) / moved, (ball.x - before.x) / moved, 0], moved * 0.7);
    }
    if (!still) {
      const k = 1 - Math.exp(-(beat ? 4.2 : 6) * dt);
      cam.x += (camTo.x - cam.x) * k;
      cam.y += (camTo.y - cam.y) * k;
      cam.z += (camTo.z - cam.z) * k;
    }
    return { beat, gone };
  }

  function drawGrass(px: number) {
    ctx.fillStyle = "#1d6a3a";
    ctx.fillRect(-60, -60, W + 120, H + 120);
    const band = W / 14;
    for (let i = 0; i < 14; i++) {
      ctx.fillStyle = i % 2 ? "#227a43" : "#26844a";
      ctx.fillRect(i * band, 0, band + 0.05, H);
    }
    ctx.strokeStyle = "rgba(251,250,244,0.62)";
    ctx.lineWidth = Math.max(0.22, 1.1 / px);
    ctx.strokeRect(0, 0, W, H);
    ctx.beginPath();
    ctx.moveTo(W / 2, 0);
    ctx.lineTo(W / 2, H);
    ctx.moveTo(W / 2 + 9.15, H / 2);
    ctx.arc(W / 2, H / 2, 9.15, 0, Math.PI * 2);
    for (const s of [1, -1]) {
      const x = (v: number) => (s === 1 ? v : W - v);
      ctx.moveTo(x(0), 13.84);
      ctx.lineTo(x(16.5), 13.84);
      ctx.lineTo(x(16.5), 54.16);
      ctx.lineTo(x(0), 54.16);
      ctx.moveTo(x(0), 24.84);
      ctx.lineTo(x(5.5), 24.84);
      ctx.lineTo(x(5.5), 43.16);
      ctx.lineTo(x(0), 43.16);
      const a = 0.925;
      const from = s === 1 ? -a : Math.PI - a;
      ctx.moveTo(x(11) + 9.15 * Math.cos(from), 34 + 9.15 * Math.sin(from));
      ctx.arc(x(11), 34, 9.15, from, from + a * 2);
    }
    ctx.stroke();
  }

  /** Both nets; the one just hit bulges where the ball went in, then settles. */
  function drawGoals(px: number, beat: Beat | null, t: number) {
    const struck = beat?.moment.type === "goal" && t >= beat.hit ? beat : null;
    const post = beat?.moment.type === "post" && t >= beat.hit ? beat : null;
    for (const s of [1, -1]) {
      const mine = (struck ?? post)?.moment.side === (s === 1 ? "us" : "them");
      const since = mine && struck ? (t - struck.hit) / 1000 : 9;
      const bulge = still ? 0 : 1.9 * Math.exp(-since * 2.6) * Math.cos(since * 13);
      const rattle = mine && post && !still ? 0.35 * Math.exp(-(t - post.hit) / 180) * Math.sin(t / 14) : 0;
      ctx.save();
      ctx.translate(s === 1 ? W + rattle : -rattle, 34);
      ctx.scale(s, 1);
      const back = (y: number) => 2.6 + bulge * Math.exp(-((y - ball.y + 34) ** 2) / 5);
      ctx.strokeStyle = "rgba(251,250,244,0.5)";
      ctx.lineWidth = Math.max(0.09, 0.7 / px);
      ctx.beginPath();
      for (let y = -GOAL_HALF; y <= GOAL_HALF + 0.01; y += GOAL_HALF / 5) {
        ctx.moveTo(0, y);
        ctx.lineTo(back(y), y);
      }
      for (const f of [0.33, 0.66, 1]) {
        for (let y = -GOAL_HALF; y <= GOAL_HALF + 0.01; y += GOAL_HALF / 10) {
          if (y === -GOAL_HALF) ctx.moveTo(back(y) * f, y);
          else ctx.lineTo(back(y) * f, y);
        }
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

  function drawPlayers(px: number, beat: Beat | null, t: number, gone: Set<number>, input: SceneInput) {
    const m = beat?.moment;
    const actor = m ? offset(m.side) + m.actor : -1;
    const keeper = m && (m.type === "save" || m.type === "pen-award") ? (m.side === "us" ? 11 : 0) : -1;
    const r = Math.max(1.55, 5.4 / px);
    const order = pos.map((_, i) => i).sort((a, b) => (a === actor ? 1 : b === actor ? -1 : pos[a]!.y - pos[b]!.y));
    for (const i of order) {
      if (gone.has(i)) continue;
      const p = pos[i]!;
      let lift = 0;
      let turn = 0;
      if (i === actor && m?.type === "goal" && t > beat!.hit + 1050 && !still) {
        const s = (t - beat!.hit - 1050) / 1000;
        if (goalCall(m.actorName).fx === "leap") {
          const q = clamp(s / 0.75);
          lift = Math.sin(Math.PI * q) * 3.4;
          turn = easeInOut(q) * Math.PI * 2;
        } else lift = Math.abs(Math.sin(s * 6.5)) * 0.9;
      }
      ctx.fillStyle = "rgba(8,24,14,0.35)";
      ctx.beginPath();
      ctx.ellipse(p.x + 0.35 + lift * 0.4, p.y + 0.55 + lift * 0.5, r, r * 0.85, 0, 0, Math.PI * 2);
      ctx.fill();
      ctx.save();
      ctx.translate(p.x, p.y - lift);
      ctx.scale(1 + lift * 0.1, 1 + lift * 0.1);
      ctx.beginPath();
      ctx.arc(0, 0, r, 0, Math.PI * 2);
      ctx.fillStyle = teamOf(i) === 0 ? US : THEM;
      ctx.fill();
      ctx.lineWidth = Math.max(0.28, 1.2 / px);
      ctx.strokeStyle = isKeeper(i) ? CHALK : INK;
      ctx.stroke();
      if (r * px > 7.5) {
        ctx.rotate(turn);
        ctx.fillStyle = INK;
        ctx.font = `700 ${r * 1.25}px "Saira Extra Condensed", sans-serif`;
        ctx.textAlign = "center";
        ctx.textBaseline = "middle";
        ctx.fillText(String(NUMBERS[i % 11]), 0, r * 0.08);
      }
      ctx.restore();
    }
    // Names only for the people in the story.
    if (!m) return;
    const label = (i: number, name: string | undefined) => {
      if (!name || gone.has(i)) return;
      const size = 12.5 / px;
      ctx.font = `600 ${size}px Figtree, sans-serif`;
      const text = auctionCardSurname(name);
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
    if (keeper >= 0) label(keeper, input[teamOf(keeper) ? "them" : "us"].squad?.GK?.name);
    if (m.helperName && t < beat!.hit) label(offset(m.side) + m.helper, m.helperName);
    label(actor, m.actorName);
  }

  function drawCards(px: number, beat: Beat | null, t: number, input: SceneInput) {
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
    if (beat?.moment.type === "red") {
      const spot = plan(beat).at(46, 34 + (beat.moment.seed - 0.5) * 30);
      const ref = { x: spot.x + 5, y: spot.y - 1 };
      ctx.fillStyle = "#10161b";
      ctx.strokeStyle = CHALK;
      ctx.lineWidth = 1.2 / px;
      ctx.beginPath();
      ctx.arc(ref.x, ref.y, 1.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
      const open = still ? Number(t >= beat.hit) : easeOut(clamp((t - beat.hit) / 220));
      if (open > 0) card(ref.x, ref.y - 4.4, 4.6, "#e5302b", open);
    }
    // Yellow cards flash up in quick play without stopping the match.
    const { film } = input;
    film.yellows.forEach((y) => {
      if (t >= y.at && t < y.at + 900) {
        const p = pos[offset(y.side) + y.actor]!;
        card(p.x + 1.6, p.y - 3.4, 11 / px, "#ffd23f", easeOut(clamp((t - y.at) / 160)));
      }
    });
  }

  /** Celebration effects, a function of seconds since the ball went in. */
  function drawFx(fx: GoalFx, s: number, at: P, dir: number) {
    const fade = clamp(s / 0.2) * clamp((2.9 - s) / 0.5);
    if (fade <= 0) return;
    ctx.save();
    ctx.globalAlpha = fade;
    if (fx === "halo") {
      ctx.translate(at.x, at.y);
      ctx.rotate(s * 0.35);
      for (let i = 0; i < 12; i++) {
        ctx.rotate(Math.PI / 6);
        ctx.fillStyle = i % 2 ? "rgba(255,210,63,0.34)" : "rgba(255,240,190,0.22)";
        ctx.beginPath();
        ctx.moveTo(0, 0);
        ctx.lineTo(width, -width * 0.09);
        ctx.lineTo(width, width * 0.09);
        ctx.fill();
      }
    } else if (fx === "pearl") {
      const glow = height * (0.2 + Math.sin(s * 4) * 0.012);
      const dark = ctx.createRadialGradient(at.x, at.y, glow * 0.7, at.x, at.y, glow * 2.4);
      dark.addColorStop(0, "rgba(6,8,12,0)");
      dark.addColorStop(1, "rgba(6,8,12,0.88)");
      ctx.fillStyle = dark;
      ctx.fillRect(0, 0, width, height);
      ctx.lineWidth = 3;
      ctx.strokeStyle = "rgba(236,240,248,0.9)";
      ctx.beginPath();
      ctx.arc(at.x, at.y, glow, s * 2, s * 2 + 4.4);
      ctx.stroke();
      ctx.lineWidth = 1.5;
      ctx.strokeStyle = "rgba(255,210,63,0.9)";
      ctx.beginPath();
      ctx.arc(at.x, at.y, glow + 6, -s * 1.6, -s * 1.6 + 3.4);
      ctx.stroke();
    } else if (fx === "leap") {
      for (const delay of [1.8, 1.96]) {
        const q = clamp((s - delay) / 0.7);
        if (q <= 0 || q >= 1) continue;
        ctx.lineWidth = 7 * (1 - q);
        ctx.strokeStyle = `rgba(251,250,244,${1 - q})`;
        ctx.beginPath();
        ctx.ellipse(at.x, at.y, easeOut(q) * width * 0.42, easeOut(q) * width * 0.3, 0, 0, Math.PI * 2);
        ctx.stroke();
      }
    }
    const many = fx === "paper" || fx === "samba" || fx === "leap" ? 70 : fx === "flash" ? 26 : fx === "pearl" ? 0 : 44;
    const colors =
      fx === "samba"
        ? ["#ffdf2b", "#19b45a", "#2b62d9", CHALK]
        : fx === "leap"
          ? ["#e23b34", "#1fa35a", "#ffd23f", CHALK]
          : fx === "fire"
            ? ["#ff5a1f", "#ff9a3d", "#ffd23f"]
            : fx === "ice"
              ? ["#e8f7ff", "#a9dcff", CHALK]
              : fx === "halo"
                ? ["#ffd23f", "#fff0be"]
                : ["#ff9a3d", CHALK, "#ffd23f", "#4bb8ff"];
    for (let i = 0; i < many; i++) {
      const a = rand(i + 1);
      const b = rand(i + 101);
      const c = rand(i + 201);
      ctx.fillStyle = colors[i % colors.length]!;
      if (fx === "flash") {
        const x = ((a * 1.6 + s * (1.4 + b)) % 1.6) - 0.3;
        ctx.globalAlpha = fade * (0.25 + c * 0.45);
        ctx.fillRect((dir === 1 ? x : 1 - x) * width, b * height, width * (0.08 + c * 0.14), 1.5 + a * 2);
      } else if (fx === "fire") {
        const q = (a + s * (0.35 + b * 0.4)) % 1;
        ctx.globalAlpha = fade * (1 - q);
        ctx.beginPath();
        ctx.arc((c + Math.sin(s * 3 + i) * 0.015) * width, (1.02 - q) * height, 1.5 + b * 3.5 * (1 - q), 0, Math.PI * 2);
        ctx.fill();
      } else if (fx === "ice" || fx === "halo") {
        const q = (a + s * (0.1 + b * 0.16)) % 1;
        const x = (c + Math.sin(s * 1.4 + i) * 0.03) * width;
        const size = 1.5 + b * 3;
        ctx.save();
        ctx.translate(x, q * height);
        ctx.rotate(Math.PI / 4 + s * (a - 0.5) * 2);
        ctx.fillRect(-size, -size, size * 2, size * 2);
        ctx.restore();
      } else {
        const v = 0.55 + b * 0.6;
        const x = (i % 2 ? 1 : 0) + (i % 2 ? -1 : 1) * (1 - Math.exp(-s * 1.6)) * (0.1 + a * 0.75);
        const y = 0.75 - v * s * 1.1 + 0.62 * s * s * (0.7 + c * 0.5);
        ctx.save();
        ctx.translate(x * width, y * height);
        ctx.rotate(s * (a * 9 - 4.5));
        ctx.scale(1, Math.cos(s * (6 + c * 7)));
        ctx.fillRect(-3.2, -4.6, 6.4, 9.2);
        ctx.restore();
      }
    }
    ctx.restore();
  }

  function draw(t: number, input: SceneInput, beat: Beat | null, gone: Set<number>) {
    const fit = width / (W + MARGIN * 2);
    const px = fit * cam.z;
    // Keep the view inside the painted ground.
    const halfW = width / 2 / px;
    const halfH = height / 2 / px;
    const cx = clamp(cam.x, halfW - MARGIN, W + MARGIN - halfW);
    const cy = clamp(cam.y, halfH - MARGIN, H + MARGIN - halfH);
    let shake = 0;
    if (beat && !still && t >= beat.hit && (beat.moment.type === "goal" || beat.moment.type === "post")) {
      shake = 5 * Math.exp(-(t - beat.hit) / 110) * Math.sin(t / 13);
    }
    ctx.save();
    ctx.translate(width / 2 + shake, height / 2);
    ctx.scale(px, px);
    ctx.translate(-cx, -cy);
    drawGrass(px);
    drawGoals(px, beat, t);
    // The shot leaves a trail, so its line reads in slow motion.
    if (beat && kick?.beat === beat.index && t < beat.hit + 250) {
      const g = ctx.createLinearGradient(kick.from.x, kick.from.y, ball.x, ball.y);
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
    drawPlayers(px, beat, t, gone, input);
    // The ball's own line widths are in pixels, so draw it at pixel scale.
    ctx.save();
    ctx.translate(ball.x, ball.y);
    ctx.scale(1 / px, 1 / px);
    drawBall(ctx, 0, 0, Math.max(0.95 * px, 4.2), spin);
    ctx.restore();
    drawCards(px, beat, t, input);
    ctx.restore();

    if (!beat) return;
    // Slow motion: the edges of the picture close in.
    const slow = clamp((t - beat.start) / 350) * clamp((beat.end - t) / 350);
    const v = ctx.createRadialGradient(width / 2, height / 2, height * 0.35, width / 2, height / 2, width * 0.68);
    v.addColorStop(0, "rgba(6,14,10,0)");
    v.addColorStop(1, `rgba(6,14,10,${0.6 * slow})`);
    ctx.fillStyle = v;
    ctx.fillRect(0, 0, width, height);
    if (beat.moment.type === "goal" && t >= beat.hit && !still) {
      const p = pos[offset(beat.moment.side) + beat.moment.actor]!;
      const at = { x: width / 2 + (p.x - cx) * px, y: height / 2 + (p.y - cy) * px };
      drawFx(goalCall(beat.moment.actorName).fx, (t - beat.hit) / 1000, at, beat.moment.side === "us" ? 1 : -1);
    }
  }

  const tick = (now: number) => {
    const dt = Math.min(0.05, (now - last) / 1000);
    last = now;
    const input = read();
    let t = input.clock();
    if (still) {
      // Reduced motion: hold one picture per stretch of play and one per big moment.
      const b = beatAt(input.film, t);
      t = b ? (t >= b.hit ? b.hit + 1 : b.start) : Math.floor(t / 2000) * 2000;
    }
    const { beat, gone } = step(t, dt, input);
    draw(t, input, beat, gone);
    raf = requestAnimationFrame(tick);
  };
  raf = requestAnimationFrame(tick);

  return () => {
    cancelAnimationFrame(raf);
    watcher.disconnect();
  };
}
