/**
 * A football drawn from its real geometry (a truncated icosahedron): twelve dark
 * pentagons joined by seams, rotated in 3D and projected. Shared by the animated
 * goal on the home screen and the static <Football /> icon.
 */

export type Vec3 = [number, number, number];
/** Row-major 3x3 rotation matrix. */
export type Mat3 = [number, number, number, number, number, number, number, number, number];

export const BALL_INK = "#14251c";
export const BALL_WHITE = "#fbfaf4";

const normalize = ([x, y, z]: Vec3): Vec3 => {
  const l = Math.hypot(x, y, z);
  return [x / l, y / l, z / l];
};
const mix = (a: Vec3, b: Vec3, t: number): Vec3 =>
  normalize([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t]);
const dot = (a: Vec3, b: Vec3) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
const cross = (a: Vec3, b: Vec3): Vec3 => [
  a[1] * b[2] - a[2] * b[1],
  a[2] * b[0] - a[0] * b[2],
  a[0] * b[1] - a[1] * b[0],
];

const PHI = (1 + Math.sqrt(5)) / 2;
const CORNERS: Vec3[] = [-1, 1]
  .flatMap((a) => [-PHI, PHI].flatMap((b): Vec3[] => [[0, a, b], [a, b, 0], [b, 0, a]]))
  .map(normalize);

const neighbours = (i: number) =>
  CORNERS.map((_, j) => j).filter((j) => j !== i && dot(CORNERS[i], CORNERS[j]) > 0.4);

/** Pentagon outlines, each edge split so it curves with the ball. */
const PENTAGONS: Vec3[][] = CORNERS.map((c, i) => {
  const ux = normalize(cross(c, Math.abs(c[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0]));
  const uy = cross(c, ux);
  const pts = neighbours(i)
    .map((j) => mix(c, CORNERS[j], 0.34))
    .sort((a, b) => Math.atan2(dot(a, uy), dot(a, ux)) - Math.atan2(dot(b, uy), dot(b, ux)));
  return pts.flatMap((p, k) => [0, 0.33, 0.66].map((t) => mix(p, pts[(k + 1) % pts.length], t)));
});

const SEAMS: Vec3[][] = CORNERS.flatMap((c, i) =>
  neighbours(i)
    .filter((j) => j > i)
    .map((j) => [0.34, 0.45, 0.55, 0.66].map((t) => mix(c, CORNERS[j], t))),
);

const apply = (m: Mat3, [x, y, z]: Vec3): Vec3 => [
  m[0] * x + m[1] * y + m[2] * z,
  m[3] * x + m[4] * y + m[5] * z,
  m[6] * x + m[7] * y + m[8] * z,
];

/** Rotate `m` by `angle` about the unit `axis`. */
export function rotate(m: Mat3, axis: Vec3, angle: number): Mat3 {
  const [x, y, z] = axis;
  const c = Math.cos(angle);
  const s = Math.sin(angle);
  const t = 1 - c;
  const r: Mat3 = [
    t * x * x + c, t * x * y - s * z, t * x * z + s * y,
    t * x * y + s * z, t * y * y + c, t * y * z - s * x,
    t * x * z - s * y, t * y * z + s * x, t * z * z + c,
  ];
  const out = [] as number[];
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < 3; j++)
      out.push(r[i * 3] * m[j] + r[i * 3 + 1] * m[j + 3] + r[i * 3 + 2] * m[j + 6]);
  return out as Mat3;
}

export const REST_ROTATION: Mat3 = rotate(
  rotate([1, 0, 0, 0, 1, 0, 0, 0, 1], [1, 0, 0], 0.42),
  [0, 1, 0],
  0.3,
);

/** Visible panels on a unit ball. Points past the horizon are pinned to the rim. */
export function ballShapes(m: Mat3) {
  const rim = ([x, y, z]: Vec3): [number, number] => {
    if (z >= 0) return [x, y];
    const l = Math.hypot(x, y) || 1;
    return [x / l, y / l];
  };
  const panels = PENTAGONS.map((p) => p.map((v) => apply(m, v)))
    .filter((p) => p.some((v) => v[2] > 0))
    .map((p) => p.map(rim));
  const seams = SEAMS.map((s) => s.map((v) => apply(m, v)))
    .filter((s) => s.every((v) => v[2] > 0))
    .map((s) => s.map(rim));
  return { panels, seams };
}

export function drawBall(ctx: CanvasRenderingContext2D, x: number, y: number, r: number, m: Mat3) {
  const { panels, seams } = ballShapes(m);
  ctx.save();
  ctx.translate(x, y);
  ctx.beginPath();
  ctx.arc(0, 0, r, 0, Math.PI * 2);
  ctx.fillStyle = BALL_WHITE;
  ctx.fill();
  ctx.clip();
  ctx.beginPath();
  for (const p of panels) {
    p.forEach(([px, py], i) => (i ? ctx.lineTo(px * r, py * r) : ctx.moveTo(px * r, py * r)));
    ctx.closePath();
  }
  ctx.fillStyle = BALL_INK;
  ctx.fill();
  ctx.beginPath();
  for (const s of seams)
    s.forEach(([px, py], i) => (i ? ctx.lineTo(px * r, py * r) : ctx.moveTo(px * r, py * r)));
  ctx.strokeStyle = BALL_INK;
  ctx.lineWidth = Math.max(0.6, r * 0.045);
  ctx.stroke();
  const shade = ctx.createRadialGradient(-r * 0.35, -r * 0.45, r * 0.2, 0, 0, r * 1.05);
  shade.addColorStop(0, "rgba(255,255,255,0.12)");
  shade.addColorStop(0.55, "rgba(10,30,20,0.05)");
  shade.addColorStop(1, "rgba(10,30,20,0.5)");
  ctx.fillStyle = shade;
  ctx.fillRect(-r, -r, r * 2, r * 2);
  ctx.restore();
}

/* ---------- ticker tape ---------- */

export interface Paper {
  x: number; y: number; vx: number; vy: number;
  w: number; h: number; a: number; va: number; flip: number; vf: number;
  color: string;
}

const PAPER = ["#ff9a3d", "#fbfaf4", "#ffd23f", "#4bb8ff"];

export function throwPaper(width: number, height: number, count = 130): Paper[] {
  return Array.from({ length: count }, (_, i) => {
    const left = i % 2 === 0;
    return {
      x: left ? -10 : width + 10,
      y: height * (0.35 + Math.random() * 0.3),
      vx: (left ? 1 : -1) * width * (0.15 + Math.random() * 0.75),
      vy: -height * (0.45 + Math.random() * 0.75),
      w: 6 + Math.random() * 7,
      h: 9 + Math.random() * 10,
      a: Math.random() * 6,
      va: (Math.random() - 0.5) * 8,
      flip: Math.random() * 6,
      vf: 5 + Math.random() * 9,
      color: PAPER[i % PAPER.length],
    };
  });
}

/** Advances and draws the paper; returns the pieces still on screen. */
export function stepPaper(
  ctx: CanvasRenderingContext2D,
  papers: Paper[],
  dt: number,
  height: number,
): Paper[] {
  for (const p of papers) {
    p.vx *= 1 - 1.3 * dt;
    p.vy += height * 1.25 * dt;
    p.vy = Math.min(p.vy, height * 0.34);
    p.x += p.vx * dt + Math.sin(p.flip) * 0.6;
    p.y += p.vy * dt;
    p.a += p.va * dt;
    p.flip += p.vf * dt;
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(p.a);
    ctx.scale(1, Math.cos(p.flip));
    ctx.fillStyle = p.color;
    ctx.fillRect(-p.w / 2, -p.h / 2, p.w, p.h);
    ctx.restore();
  }
  return papers.filter((p) => p.y < height + 20);
}

/* ---------- motion preference ---------- */

const MOTION_KEY = "comeback.motion";

/** Follows the device setting until the player uses the switch on the home screen. */
export function prefersReducedMotion() {
  if (typeof window === "undefined") return false;
  try {
    const saved = window.localStorage.getItem(MOTION_KEY);
    if (saved) return saved === "off";
  } catch {
    /* storage blocked: use the device setting */
  }
  return window.matchMedia("(prefers-reduced-motion: reduce)").matches;
}

/** Mirrors the preference onto <html> for the stylesheet. */
export function applyMotionPreference() {
  document.documentElement.dataset.motion = prefersReducedMotion() ? "off" : "on";
}

export function setMotion(on: boolean) {
  try {
    window.localStorage.setItem(MOTION_KEY, on ? "on" : "off");
  } catch {
    /* storage blocked: the switch cannot be remembered */
  }
  applyMotionPreference();
}
