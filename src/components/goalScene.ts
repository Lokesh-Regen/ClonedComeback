import {
  REST_ROTATION,
  drawBall,
  prefersReducedMotion,
  rotate,
  stepPaper,
  throwPaper,
  type Mat3,
  type Paper,
  type Vec3,
} from "@/lib/football";

/**
 * The home-screen goal. World units are metres: x across the goal, y up, z out from
 * the goal line towards the player. `back` sits behind the title (pitch, net, balls in
 * the net), `front` above it (posts, balls in flight, paper).
 */

export type ShotOutcome = "goal" | "over" | "wide" | "post";

const HALF = 3.66;
const CAMERA = 18;
const SPOT = 11;
const FLIGHT = 0.62;
const NET_TOP = -0.9;
const NET_BOTTOM = -2.1;
const MAX_BALLS = 9;

interface Ball {
  mode: "spot" | "flight" | "loose";
  p: Vec3;
  v: Vec3;
  m: Mat3;
  axis: Vec3;
  spin: number;
  t: number;
  aim: [number, number];
  bend: number;
  outcome: ShotOutcome;
  inNet: boolean;
  life: number;
  still: boolean;
}

export function createGoalScene(opts: {
  root: HTMLElement;
  back: HTMLCanvasElement;
  front: HTMLCanvasElement;
  mouth: HTMLElement;
  spot: HTMLElement;
  onOutcome: (o: ShotOutcome) => void;
}) {
  const { root, back, front, mouth, spot, onOutcome } = opts;
  const bctx = back.getContext("2d")!;
  const fctx = front.getContext("2d")!;
  const ground = document.createElement("canvas");
  const reduced = prefersReducedMotion();

  let W = 0, H = 0, dpr = 1;
  let cx = 0, gy = 0, s0 = 1, goalH = 2.44, camH = 1, horizon = 0, ballR = 0.14;
  let cols = 40, rows = 15;
  let d = new Float32Array(0);
  let vel = new Float32Array(0);
  let netEnergy = 0;
  let balls: Ball[] = [];
  let papers: Paper[] = [];
  let respawn = -1;
  let raf = 0;
  let last = 0;

  const scaleAt = (z: number) => (s0 * CAMERA) / (CAMERA - z);
  const project = (x: number, y: number, z: number): [number, number] => {
    const s = scaleAt(z);
    return [cx + x * s, horizon + (camH - y) * s];
  };

  const newBall = (): Ball => ({
    mode: "spot", p: [0, ballR, SPOT], v: [0, 0, 0], m: REST_ROTATION, axis: [1, 0, 0],
    spin: 0, t: 0, aim: [0, 0], bend: 0, outcome: "goal", inNet: false, life: 0, still: true,
  });

  function layout() {
    const r = root.getBoundingClientRect();
    const g = mouth.getBoundingClientRect();
    const sp = spot.getBoundingClientRect();
    if (!g.width || !g.height) return;
    W = r.width;
    H = r.height;
    dpr = Math.min(2, window.devicePixelRatio || 1);
    for (const c of [back, front, ground]) {
      c.width = Math.round(W * dpr);
      c.height = Math.round(H * dpr);
    }
    cx = g.left - r.left + g.width / 2;
    gy = g.bottom - r.top;
    s0 = g.width / (HALF * 2);
    goalH = g.height / s0;
    // Camera height is whatever puts the penalty spot on its marker.
    const drop = Math.max(30, sp.top + sp.height / 2 - r.top - gy);
    camH = drop / (s0 * (CAMERA / (CAMERA - SPOT) - 1));
    horizon = gy - camH * s0;
    ballR = Math.max(0.13, 21 / scaleAt(SPOT));
    cols = Math.max(20, Math.round(g.width / 21));
    rows = Math.max(9, Math.round(g.height / 21));
    d = new Float32Array((cols + 1) * (rows + 1));
    vel = new Float32Array(d.length);
    netEnergy = 0;
    if (!balls.length) balls = [newBall()];
    for (const b of balls) if (b.mode === "spot") b.p = [0, ballR, SPOT];
    paintGround();
    draw(0);
  }

  function paintGround() {
    const c = ground.getContext("2d")!;
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    c.clearRect(0, 0, W, H);
    const yAt = (z: number) => project(0, 0, z)[1];

    // Advertising boards behind the goal, then the grass in mown bands.
    const [, boardTop] = project(0, 0.85, -5);
    const boardBottom = yAt(-5);
    c.fillStyle = "#103f8c";
    c.fillRect(0, boardTop, W, boardBottom - boardTop);
    c.fillStyle = "#fbfaf4";
    c.fillRect(0, boardTop, W, Math.max(1.5, s0 * 0.03));

    const letters = (boardBottom - boardTop) * 0.62;
    c.font = `800 ${letters}px "Saira Extra Condensed", sans-serif`;
    c.textBaseline = "middle";
    c.fillStyle = "rgba(251,250,244,0.42)";
    const slogan = "OVERTURN THE IMPOSSIBLE";
    const step = c.measureText(slogan).width + letters * 1.6;
    for (let x = cx - step / 2 - Math.ceil(cx / step) * step; x < W; x += step) {
      c.fillText(slogan, x + letters * 0.8, (boardTop + boardBottom) / 2 + letters * 0.06);
      c.fillStyle = "#ff9a3d";
      c.fillRect(x - letters * 0.12, boardTop, letters * 0.24, boardBottom - boardTop);
      c.fillStyle = "rgba(251,250,244,0.42)";
    }

    const band = 2.2;
    const nearest = CAMERA - (camH * s0 * CAMERA) / Math.max(1, H - horizon);
    for (let z = -5, i = 0; z < nearest; z += band, i++) {
      const y1 = yAt(z);
      const y2 = Math.min(H, z + band >= CAMERA - 0.3 ? H : yAt(z + band));
      c.fillStyle = i % 2 ? "#23803f" : "#2b9149";
      c.fillRect(0, y1, W, y2 - y1 + 1);
    }
    const fade = c.createLinearGradient(0, boardBottom, 0, H);
    fade.addColorStop(0, "rgba(4,36,22,0.5)");
    fade.addColorStop(0.35, "rgba(4,36,22,0.06)");
    fade.addColorStop(1, "rgba(4,36,22,0.42)");
    c.fillStyle = fade;
    c.fillRect(0, boardBottom, W, H - boardBottom);

    const chalk = (pts: [number, number][], wide: number) => {
      c.beginPath();
      pts.forEach(([x, z], i) => {
        const [px, py] = project(x, 0, z);
        if (i) c.lineTo(px, py);
        else c.moveTo(px, py);
      });
      c.lineWidth = wide;
      c.stroke();
    };
    c.strokeStyle = "rgba(251,250,244,0.85)";
    chalk([[-60, 0], [60, 0]], Math.max(2, s0 * 0.035));
    chalk([[-9.16, 0], [-9.16, 5.5], [9.16, 5.5], [9.16, 0]], Math.max(2, s0 * 0.04));
    const [sx, sy] = project(0, 0, SPOT);
    c.beginPath();
    c.ellipse(sx, sy, ballR * scaleAt(SPOT) * 0.8, ballR * scaleAt(SPOT) * 0.22, 0, 0, Math.PI * 2);
    c.fillStyle = "rgba(251,250,244,0.9)";
    c.fill();
  }

  /* ---------- net ---------- */

  const at = (i: number, j: number) => j * (cols + 1) + i;

  function hitNet(x: number, y: number, power: number) {
    const ci = ((x + HALF) / (HALF * 2)) * cols;
    const cj = (1 - y / goalH) * rows;
    const spread = cols * 0.055;
    for (let j = 1; j < rows; j++)
      for (let i = 1; i < cols; i++) {
        const q = ((i - ci) ** 2 + (j - cj) ** 2) / (2 * spread * spread);
        vel[at(i, j)] += power * Math.exp(-q);
      }
    netEnergy = 1;
  }

  function stepNet(dt: number) {
    if (netEnergy < 0.0004) return;
    const sub = dt / 3;
    let peak = 0;
    for (let n = 0; n < 3; n++) {
      for (let j = 1; j < rows; j++)
        for (let i = 1; i < cols; i++) {
          const k = at(i, j);
          const lap = d[k - 1] + d[k + 1] + d[k - cols - 1] + d[k + cols + 1] - 4 * d[k];
          vel[k] += (lap * 520 - d[k] * 45 - vel[k] * 3.4) * sub;
        }
      for (let k = 0; k < d.length; k++) {
        d[k] += vel[k] * sub;
        peak = Math.max(peak, Math.abs(d[k]), Math.abs(vel[k]) * 0.05);
      }
    }
    netEnergy = peak;
    if (peak < 0.0004) d.fill(0);
  }

  function drawNet(c: CanvasRenderingContext2D) {
    // Strands gather towards the ball, but never far enough to cross each other.
    const cell = (HALF * 2) / cols;
    const pull = (slope: number) => cell * 1.5 * Math.tanh((slope * 0.3) / cell);
    const px = new Float32Array(d.length);
    const py = new Float32Array(d.length);
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const k = at(i, j);
        const v = j / rows;
        const inner = i > 0 && i < cols && j > 0 && j < rows;
        const gx = inner ? pull(d[k + 1] - d[k - 1]) : 0;
        const gyy = inner ? pull(d[k + cols + 1] - d[k - cols - 1]) : 0;
        const [x, y] = project(
          -HALF + (i / cols) * HALF * 2 + gx,
          goalH * (1 - v) - gyy,
          NET_TOP + (NET_BOTTOM - NET_TOP) * v - d[k] * 1.6,
        );
        px[k] = x;
        py[k] = y;
      }
    c.beginPath();
    for (let j = 0; j <= rows; j++)
      for (let i = 0; i <= cols; i++) {
        const k = at(i, j);
        if (i) c.lineTo(px[k], py[k]);
        else c.moveTo(px[k], py[k]);
      }
    for (let i = 0; i <= cols; i++)
      for (let j = 0; j <= rows; j++) {
        const k = at(i, j);
        if (j) c.lineTo(px[k], py[k]);
        else c.moveTo(px[k], py[k]);
      }
    // Side panels and roof, strung from the frame to the back net.
    for (const side of [0, cols]) {
      const x = side ? HALF : -HALF;
      for (let j = 0; j <= rows; j++) {
        const [fx, fy] = project(x, goalH * (1 - j / rows), 0);
        c.moveTo(fx, fy);
        c.lineTo(px[at(side, j)], py[at(side, j)]);
      }
      for (const t of [0.25, 0.5, 0.75]) {
        const [tx, ty] = project(x, goalH, NET_TOP * t);
        const [bx, by] = project(x, 0, NET_BOTTOM * t);
        c.moveTo(tx, ty);
        c.lineTo(bx, by);
      }
    }
    for (let i = 0; i <= cols; i++) {
      const [fx, fy] = project(-HALF + (i / cols) * HALF * 2, goalH, 0);
      c.moveTo(fx, fy);
      c.lineTo(px[at(i, 0)], py[at(i, 0)]);
    }
    c.strokeStyle = "rgba(251,250,244,0.36)";
    c.lineWidth = 1;
    c.stroke();
  }

  function drawFrame(c: CanvasRenderingContext2D) {
    const t = Math.max(7, s0 * 0.12);
    const [lx, by] = project(-HALF, 0, 0);
    const [rx, ty] = project(HALF, goalH, 0);
    c.lineJoin = "round";
    c.strokeStyle = "#fbfaf4";
    c.lineWidth = t;
    c.beginPath();
    c.moveTo(lx - t / 2, by);
    c.lineTo(lx - t / 2, ty - t / 2);
    c.lineTo(rx + t / 2, ty - t / 2);
    c.lineTo(rx + t / 2, by);
    c.stroke();
    // Shaded inner edge, so the posts read as round.
    c.strokeStyle = "rgba(12,50,60,0.3)";
    c.lineWidth = t * 0.26;
    c.beginPath();
    c.moveTo(lx - t * 0.13, by);
    c.lineTo(lx - t * 0.13, ty - t * 0.13);
    c.lineTo(rx + t * 0.87, ty - t * 0.13);
    c.lineTo(rx + t * 0.87, by);
    c.stroke();
  }

  /* ---------- balls ---------- */

  function judge(x: number, y: number): ShotOutcome {
    const slack = ballR + 0.05;
    const ax = Math.abs(x);
    if (ax < HALF - ballR && y < goalH - ballR) return "goal";
    if (ax < HALF + slack && y < goalH + slack) return "post";
    return y >= goalH + slack ? "over" : "wide";
  }

  /** Aim in canvas pixels; omit for a shot into a random corner. */
  function shoot(target?: { x: number; y: number }) {
    if (!W) return;
    let x: number, y: number;
    if (target) {
      x = (target.x - cx) / s0;
      y = Math.max(ballR, (gy - target.y) / s0);
    } else {
      x = (Math.random() < 0.5 ? -1 : 1) * HALF * (0.6 + Math.random() * 0.3);
      y = goalH * (0.25 + Math.random() * 0.6);
    }
    const outcome = judge(x, y);
    if (reduced) {
      if (outcome === "goal")
        balls.push({ ...newBall(), mode: "loose", inNet: true, p: [x, ballR, -1.2] });
      trim();
      onOutcome(outcome);
      draw(0);
      return;
    }
    let b = balls.find((q) => q.mode === "spot");
    if (!b) {
      b = newBall();
      balls.push(b);
    }
    b.mode = "flight";
    b.still = false;
    b.t = 0;
    b.aim = [x, y];
    b.outcome = outcome;
    b.bend = (x === 0 ? 1 : -Math.sign(x)) * -0.7;
    b.axis = [0.9, -Math.sign(x) * 0.436, 0];
    b.spin = 17;
    respawn = 0.45;
    trim();
    start();
  }

  function trim() {
    while (balls.length > MAX_BALLS) {
      const k = balls.findIndex((b) => b.mode === "loose");
      if (k < 0) break;
      balls.splice(k, 1);
    }
  }

  function stepBall(b: Ball, dt: number) {
    if (b.still) return;
    b.t += dt;
    b.m = rotate(b.m, b.axis, b.spin * dt);
    if (b.mode === "flight") {
      const [ax, ay] = b.aim;
      const u = b.t / FLIGHT;
      const line = Math.min(1, u);
      b.p = [
        ax * u + b.bend * Math.sin(Math.PI * line),
        ballR + (ay - ballR) * u + 0.35 * Math.sin(Math.PI * line),
        SPOT * (1 - u),
      ];
      const speed = SPOT / FLIGHT;
      if (b.outcome === "post" && u >= 1) {
        b.mode = "loose";
        b.v = [-Math.sign(ax) * 2.5, 1.5, 7];
        b.life = 1.3;
        onOutcome("post");
      } else if (b.outcome === "goal" && u >= 1) {
        b.p[0] = Math.max(-HALF + ballR, Math.min(HALF - ballR, b.p[0]));
        b.p[1] = Math.max(ballR, Math.min(goalH - ballR, b.p[1]));
        const wall = NET_TOP + (NET_BOTTOM - NET_TOP) * (1 - b.p[1] / goalH);
        if (b.p[2] <= wall + ballR) {
          b.mode = "loose";
          b.inNet = true;
          b.p[2] = wall;
          b.v = [-b.p[0] * 0.15, 0.4, 0.9];
          b.spin = 4;
          hitNet(b.p[0], b.p[1], 20);
          onOutcome("goal");
        }
      } else if (u >= 1 && b.life === 0) {
        b.mode = "loose";
        b.v = [ax / FLIGHT, (ay - ballR) / FLIGHT, -speed];
        b.life = 0.8;
        onOutcome(b.outcome);
      }
      return;
    }
    b.v[1] -= 9.8 * dt;
    for (let i = 0; i < 3; i++) b.p[i] += b.v[i] * dt;
    if (b.p[1] < ballR) {
      b.p[1] = ballR;
      b.v = [b.v[0] * 0.75, Math.abs(b.v[1]) > 0.7 ? -b.v[1] * 0.5 : 0, b.v[2] * 0.75];
      b.spin *= 0.7;
    }
    if (b.inNet) {
      if (b.p[2] > -0.5) b.v[2] = -Math.abs(b.v[2]) * 0.4;
      if (b.p[1] <= ballR + 0.001 && Math.hypot(b.v[0], b.v[1], b.v[2]) < 0.05) b.still = true;
    } else {
      b.life -= dt;
    }
  }

  function paintBall(c: CanvasRenderingContext2D, b: Ball) {
    const s = scaleAt(b.p[2]);
    const [x, y] = project(b.p[0], b.p[1], b.p[2]);
    const [gx, gyy] = project(b.p[0], 0, b.p[2]);
    const r = ballR * s;
    c.globalAlpha = b.inNet || b.mode !== "loose" ? 1 : Math.max(0, Math.min(1, b.life * 3));
    if (b.p[2] > -5) {
      const lift = Math.max(0.25, 1 - b.p[1] / 4);
      c.fillStyle = `rgba(3,28,16,${0.42 * lift})`;
      c.beginPath();
      c.ellipse(gx, gyy, r * (1.15 + (1 - lift)), r * 0.3, 0, 0, Math.PI * 2);
      c.fill();
    }
    drawBall(c, x, y, r, b.m);
    c.globalAlpha = 1;
  }

  /* ---------- loop ---------- */

  function draw(dt: number) {
    if (!W) return;
    bctx.setTransform(1, 0, 0, 1, 0, 0);
    bctx.clearRect(0, 0, back.width, back.height);
    bctx.drawImage(ground, 0, 0);
    bctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    fctx.clearRect(0, 0, W, H);
    const far = [...balls].sort((a, b) => a.p[2] - b.p[2]);
    for (const b of far) if (b.p[2] < 0) paintBall(bctx, b);
    drawNet(bctx);
    drawFrame(fctx);
    for (const b of far) if (b.p[2] >= 0) paintBall(fctx, b);
    if (papers.length) papers = stepPaper(fctx, papers, dt, H);
  }

  function tick(now: number) {
    const dt = Math.min(0.032, (now - last) / 1000);
    last = now;
    if (respawn > 0) {
      respawn -= dt;
      if (respawn <= 0 && !balls.some((b) => b.mode === "spot")) balls.push(newBall());
    }
    for (const b of balls) stepBall(b, dt);
    balls = balls.filter((b) => b.mode !== "loose" || b.inNet || b.life > 0);
    stepNet(dt);
    draw(dt);
    const busy =
      respawn > 0 || netEnergy >= 0.0004 || papers.length > 0 || balls.some((b) => !b.still);
    raf = busy ? requestAnimationFrame(tick) : 0;
  }

  function start() {
    if (raf) return;
    last = performance.now();
    raf = requestAnimationFrame(tick);
  }

  const ro = new ResizeObserver(layout);
  ro.observe(root);
  ro.observe(mouth);
  layout();
  // The boards are lettered in the display face, so repaint once it has loaded.
  void document.fonts?.load('800 40px "Saira Extra Condensed"').then(() => {
    paintGround();
    draw(0);
  });

  return {
    shoot,
    celebrate() {
      if (reduced) return;
      papers = throwPaper(W, Math.min(H, window.innerHeight), W < 600 ? 80 : 150);
      start();
    },
    destroy() {
      cancelAnimationFrame(raf);
      ro.disconnect();
    },
  };
}
