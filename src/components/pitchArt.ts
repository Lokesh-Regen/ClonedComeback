import type { GoalFx } from "@/game/goalCalls";

/** Drawing shared by the live match views. Units are metres: a 105 x 68 pitch. */

export const W = 105;
export const H = 68;
export const MARGIN = 4.5;
export const SCENE_RATIO = (W + MARGIN * 2) / (H + MARGIN * 2);
export const GOAL_HALF = 3.66;
export const INK = "#14251c";
export const CHALK = "#fbfaf4";

export const clamp = (v: number, a = 0, b = 1) => Math.min(b, Math.max(a, v));
export const lerp = (a: number, b: number, t: number) => a + (b - a) * t;
export const easeOut = (t: number) => 1 - (1 - t) ** 3;
export const easeInOut = (t: number) => (t < 0.5 ? 4 * t ** 3 : 1 - (-2 * t + 2) ** 3 / 2);

export const rand = (n: number) => {
  const s = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return s - Math.floor(s);
};
/** Smooth noise in -1..1. */
export const noise = (x: number) => {
  const i = Math.floor(x);
  const t = x - i;
  return lerp(rand(i), rand(i + 1), t * t * (3 - 2 * t)) * 2 - 1;
};

export function drawGrass(ctx: CanvasRenderingContext2D, px: number) {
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

/** Celebration effects, a function of seconds since the ball went in. */
export function drawFx(
  ctx: CanvasRenderingContext2D,
  width: number,
  height: number,
  fx: GoalFx,
  s: number,
  at: { x: number; y: number },
  dir: number,
) {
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
