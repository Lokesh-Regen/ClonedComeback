import { useEffect, useRef } from "react";
import {
  BALL_INK,
  BALL_WHITE,
  REST_ROTATION,
  ballShapes,
  prefersReducedMotion,
  stepPaper,
  throwPaper,
} from "@/lib/football";

const { panels, seams } = ballShapes(REST_ROTATION);
const path = (pts: [number, number][]) =>
  pts.map(([x, y], i) => `${i ? "L" : "M"}${(x * 10).toFixed(2)} ${(y * 10).toFixed(2)}`).join("");
const PANELS = panels.map((p) => `${path(p)}Z`).join("");
const SEAM_LINES = seams.map(path).join("");

/** Static football icon. Spin it by rotating the wrapper. */
export function Football({ size = 20, className = "" }: { size?: number; className?: string }) {
  return (
    <svg
      viewBox="-10.5 -10.5 21 21"
      width={size}
      height={size}
      aria-hidden="true"
      className={`shrink-0 ${className}`}
    >
      <circle r="10" fill={BALL_WHITE} />
      <path d={PANELS} fill={BALL_INK} />
      <path d={SEAM_LINES} fill="none" stroke={BALL_INK} strokeWidth="0.6" />
    </svg>
  );
}

/** Draft progress: the ball rolls up the touchline and reaches the goal on the last pick. */
export function DraftProgress({ round, total = 11 }: { round: number; total?: number }) {
  const pct = Math.min(1, round / total) * 100;
  return (
    <div
      role="progressbar"
      aria-label="Draft progress"
      aria-valuemin={0}
      aria-valuemax={total}
      aria-valuenow={round}
      className="relative h-9 overflow-hidden pr-12"
    >
      <div className="absolute inset-x-0 bottom-0 h-0.5 bg-foreground/80" />
      <svg viewBox="0 0 44 34" className="absolute bottom-0 right-0 h-[34px] w-11" aria-hidden="true">
        <path
          d="M8 10H40M8 17H40M8 24H40M14 4V34M21 4V34M28 4V34M35 4V34"
          stroke="currentColor"
          strokeOpacity="0.35"
        />
        <path d="M3 34V3H42V34" fill="none" stroke="currentColor" strokeWidth="3" />
      </svg>
      <div
        className="draft-ball pointer-events-none absolute bottom-0.5 left-0 w-[calc(100%-2.5rem)]"
        style={{ transform: `translateX(${pct}%)` }}
      >
        <div className="draft-ball w-fit" style={{ transform: `rotate(${pct * 10.8}deg)` }}>
          <Football size={22} />
        </div>
      </div>
    </div>
  );
}

/** One burst of ticker tape from both sides of the screen. */
export function TickerTape() {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const canvas = ref.current;
    const ctx = canvas?.getContext("2d");
    if (!canvas || !ctx || prefersReducedMotion()) return;
    const w = (canvas.width = window.innerWidth);
    const h = (canvas.height = window.innerHeight);
    let papers = throwPaper(w, h, w < 600 ? 80 : 150);
    let last = performance.now();
    let raf = requestAnimationFrame(function tick(now) {
      ctx.clearRect(0, 0, w, h);
      papers = stepPaper(ctx, papers, Math.min(0.033, (now - last) / 1000), h);
      last = now;
      if (papers.length) raf = requestAnimationFrame(tick);
    });
    return () => cancelAnimationFrame(raf);
  }, []);
  return (
    <canvas ref={ref} aria-hidden="true" className="pointer-events-none fixed inset-0 z-40 h-full w-full" />
  );
}
