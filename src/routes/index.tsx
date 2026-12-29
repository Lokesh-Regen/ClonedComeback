import { createFileRoute, Link } from "@tanstack/react-router";
import { useEffect, useRef, useState, type MouseEvent } from "react";
import stadium from "@/assets/stadium-night.jpg";
import { createGoalScene, type ShotOutcome } from "@/components/goalScene";
import { prefersReducedMotion, setMotion } from "@/lib/football";

export const Route = createFileRoute("/")({
  head: () => ({
    meta: [
      { title: "The Comeback — Overturn the Impossible" },
      {
        name: "description",
        content:
          "Five goals down after the first leg. Draft one player from eleven iconic teams and chase football's greatest comeback.",
      },
      { property: "og:title", content: "The Comeback — Overturn the Impossible" },
      {
        property: "og:description",
        content: "Five goals down after the first leg. Draft one player from eleven iconic teams and chase football's greatest comeback.",
      },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Home,
});

const DEFICIT = 5;

const MISSES: Record<Exclude<ShotOutcome, "goal">, string> = {
  over: "Over the bar. Try again.",
  wide: "Wide of the post. Try again.",
  post: "Off the woodwork. So close.",
};

function goalLine(goals: number) {
  if (goals < DEFICIT) return `${DEFICIT - goals} more to level it. Tap the goal to shoot.`;
  if (goals === DEFICIT) return "Level on aggregate. One more wins it.";
  return "That's the comeback. Now do it with your own XI.";
}

function Home() {
  const rootRef = useRef<HTMLElement>(null);
  const backRef = useRef<HTMLCanvasElement>(null);
  const frontRef = useRef<HTMLCanvasElement>(null);
  const mouthRef = useRef<HTMLButtonElement>(null);
  const spotRef = useRef<HTMLDivElement>(null);
  const titleRef = useRef<HTMLSpanElement>(null);
  const sceneRef = useRef<ReturnType<typeof createGoalScene> | null>(null);
  const goalsRef = useRef(0);
  const [goals, setGoals] = useState(0);
  // null until mounted: the server cannot know the device setting.
  const [motion, setMotionState] = useState<boolean | null>(null);
  const [line, setLine] = useState("Five goals down. Tap the goal to shoot.");

  useEffect(() => setMotionState(!prefersReducedMotion()), []);

  useEffect(() => {
    if (motion === null) return;
    const scene = createGoalScene({
      root: rootRef.current!,
      back: backRef.current!,
      front: frontRef.current!,
      mouth: mouthRef.current!,
      spot: spotRef.current!,
      onOutcome: (outcome) => {
        if (outcome !== "goal") {
          setLine(MISSES[outcome]);
          return;
        }
        goalsRef.current += 1;
        setGoals(goalsRef.current);
        setLine(goalLine(goalsRef.current));
        if (goalsRef.current === DEFICIT + 1) scene.celebrate();
        if (motion)
          titleRef.current?.animate(
            [
              { transform: "scale(1)" },
              { transform: "scale(0.972)", offset: 0.18 },
              { transform: "scale(1.008)", offset: 0.5 },
              { transform: "scale(1)" },
            ],
            { duration: 520, easing: "cubic-bezier(0.23, 1, 0.32, 1)" },
          );
      },
    });
    sceneRef.current = scene;
    // The page opens on a goal: the first one back.
    const opener = motion ? window.setTimeout(() => scene.shoot(), 650) : 0;
    return () => {
      window.clearTimeout(opener);
      scene.destroy();
    };
  }, [motion]);

  const toggleMotion = () => {
    setMotion(!motion);
    setMotionState(!motion);
  };

  const shoot = (e: MouseEvent) => {
    // Keyboard presses carry no pointer position, so they pick a corner.
    if (e.detail === 0) return sceneRef.current?.shoot();
    const r = rootRef.current!.getBoundingClientRect();
    sceneRef.current?.shoot({ x: e.clientX - r.left, y: e.clientY - r.top });
  };

  return (
    <main ref={rootRef} className="home-stage relative flex min-h-svh flex-col overflow-hidden">
      <img
        src={stadium}
        alt=""
        width={1920}
        height={1088}
        className="absolute inset-0 h-full w-full object-cover object-top"
      />
      <div className="absolute inset-0 bg-[#0a4a86] mix-blend-color" />
      <canvas ref={backRef} aria-hidden="true" className="pointer-events-none absolute inset-0 h-full w-full" />
      <canvas
        ref={frontRef}
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 z-20 h-full w-full"
      />

      {/* Anywhere above the grass is a shot; only the goal itself is the labelled button. */}
      <div onClick={shoot} className="relative flex flex-1 cursor-crosshair flex-col items-center justify-end pt-6">
        <div className="mb-6 flex items-stretch overflow-hidden rounded-md font-display font-extrabold uppercase leading-none text-[#14251c] sm:mb-8">
          <span className="flex items-center bg-foreground px-3 text-lg sm:px-4 sm:text-xl">You</span>
          <span className="flex min-w-24 items-center justify-center gap-2 bg-gold px-4 py-2 text-3xl tabular-nums sm:text-4xl">
            <span key={goals} className={goals ? "animate-score" : ""}>{goals}</span>
            <span>–</span>
            <span>{DEFICIT}</span>
          </span>
          <span className="flex items-center bg-foreground px-3 text-lg sm:px-4 sm:text-xl">Them</span>
        </div>

        <button
          ref={mouthRef}
          type="button"
          aria-label="Shoot at the goal"
          className="goal-mouth relative cursor-crosshair"
        />
        <h1 className="goal-title pointer-events-none absolute bottom-0 z-10 font-display font-black uppercase">
          <span ref={titleRef} className="block">
            The <br className="sm:hidden" />
            Comeback
          </span>
        </h1>
      </div>

      <div className="relative z-30 flex flex-col items-center px-5 pb-6 text-center">
        <div ref={spotRef} aria-hidden="true" className="pointer-events-none h-[clamp(5.5rem,17svh,10rem)] w-px" />
        <p aria-live="polite" className="min-h-6 text-base font-semibold text-foreground">
          {line}
        </p>
        <div className="mt-4 grid w-full max-w-3xl grid-cols-2 gap-3 sm:grid-cols-4">
          <Link to="/play" className="btn-gold rounded-md px-3 py-4 font-display text-xl font-extrabold uppercase">
            Make History
          </Link>
          <Link to="/versus" className="btn-chalk rounded-md px-3 py-4 font-display text-xl font-extrabold uppercase">
            Play vs Enemy
          </Link>
          <Link to="/rewind" className="btn-chalk rounded-md px-3 py-4 font-display text-xl font-extrabold uppercase">
            Rewind 90
          </Link>
          <Link to="/bestxi" className="btn-chalk rounded-md px-3 py-4 font-display text-xl font-extrabold uppercase">
            Best XI
          </Link>
        </div>
        <nav className="mt-3 flex flex-wrap justify-center gap-x-6 text-[15px] font-semibold">
          <Link to="/how-to-play" className="link-chalk py-3">How to play</Link>
          <Link to="/history" className="link-chalk py-3">Football history</Link>
          <Link to="/rivals" className="link-chalk py-3">Hall of Rivals</Link>
          <button type="button" onClick={toggleMotion} className="link-chalk py-3">
            {motion === false ? "Turn animations on" : "Turn animations off"}
          </button>
        </nav>
        <p className="mt-1 text-xs text-foreground/80">Designed by Loke</p>
      </div>
    </main>
  );
}
