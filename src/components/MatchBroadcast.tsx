import { useEffect, useMemo, useRef, useState, type CSSProperties, type ReactNode } from "react";
import { SCENE_RATIO, createMatchScene } from "@/components/matchScene";
import { AUCTION_MASTER_POOL } from "@/game/auction";
import { portraitImageStyle } from "@/game/auction/cardLayout";
import { PORTRAIT_FOCUS } from "@/game/auction/portraitFocus";
import { asset } from "@/lib/asset";
import type { MatchEvent } from "@/game/engine";
import { goalCall, saveCall } from "@/game/goalCalls";
import {
  beatAt,
  minuteAt,
  revealedAt,
  type Beat,
  type Film,
  type FilmTeam,
} from "@/game/matchFilm";

export const PORTRAITS = new Map(
  AUCTION_MASTER_POOL.flatMap((p) => {
    const focus = PORTRAIT_FOCUS[p.careerProfileId];
    return focus ? [[p.name, { src: p.portraitAsset, focus }] as const] : [];
  }),
);

/** Re-renders only when the minute, the feed or the moment on screen changes, never per frame. */
export function useFilmState(film: Film, clock: () => number) {
  const latest = useRef({ film, clock });
  latest.current = { film, clock };
  const read = () => {
    const { film: f, clock: c } = latest.current;
    const t = c();
    const beat = beatAt(f, t);
    return {
      minute: minuteAt(f, t),
      revealed: revealedAt(f, t),
      call: beat && t >= beat.hit ? beat : null,
      ended: t >= f.end,
    };
  };
  const [state, setState] = useState(read);
  useEffect(() => {
    const timer = setInterval(() => {
      const next = read();
      setState((s) =>
        s.minute === next.minute &&
        s.revealed === next.revealed &&
        s.call?.index === next.call?.index &&
        s.ended === next.ended
          ? s
          : next,
      );
    }, 50);
    return () => clearInterval(timer);
  }, []);
  return state;
}

function callText(beat: Beat, us: FilmTeam, them: FilmTeam) {
  const { moment: m, minute } = beat;
  const team = m.side === "us" ? us : them;
  const shooter = m.actorName ?? team.name;
  switch (m.type) {
    case "goal": {
      const call = goalCall(m.actorName);
      const assist = m.helperName ? `. Assist: ${m.helperName}` : "";
      return {
        title: call.title,
        sub: call.special ? `${m.actorName}, ${minute}'${assist}` : `${team.name}, ${minute}'${assist}`,
      };
    }
    case "save":
      return {
        title: saveCall(m.keeperName),
        sub: `${m.keeperName ?? "The keeper"} denies ${shooter}, ${minute}'`,
      };
    case "post":
      return { title: "Off the post!", sub: `${shooter} hits the woodwork, ${minute}'` };
    case "wide":
      return { title: "Missed chance!", sub: `${shooter} drags it wide, ${minute}'` };
    case "red":
      return { title: "Red card!", sub: `${shooter} is sent off, ${minute}'` };
    default:
      return { title: "Penalty!", sub: `${team.name}, ${minute}'` };
  }
}

function MomentCall({ beat, us, them }: { beat: Beat; us: FilmTeam; them: FilmTeam }) {
  const { title, sub } = callText(beat, us, them);
  const m = beat.moment;
  const goal = m.type === "goal";
  const face = PORTRAITS.get((m.type === "save" ? m.keeperName : m.actorName) ?? "");
  const siu = goal && m.actorName === "Cristiano Ronaldo";
  const tone = m.type === "red" ? "red" : m.type === "save" ? (m.side === "us" ? "them" : "us") : m.side;
  // Long calls get smaller letters so every one fits on one or two lines.
  const size = title.length <= 9 ? 13.5 : title.length <= 15 ? 10.5 : title.length <= 22 ? 8 : 6.6;
  return (
    <div
      aria-hidden="true"
      className={`moment-call ${goal ? "moment-call-goal" : ""}`}
      data-tone={tone}
      style={{ "--call-size": `${goal ? size : Math.min(size, 7.5)}cqw` } as CSSProperties}
    >
      {face ? (
        <span className="moment-face">
          <img src={asset(face.src)} alt="" style={portraitImageStyle(face.focus)} />
        </span>
      ) : null}
      <span className="moment-words">
        <span className="moment-title">
          {siu
            ? [...title].map((c, i) => (
                <span key={i} className="siu-letter" style={{ animationDelay: `${i * 55}ms` }}>
                  {c}
                </span>
              ))
            : title}
        </span>
        <span className="moment-sub">{sub}</span>
      </span>
    </div>
  );
}

/** Scoreboard, live pitch and commentary feed for one match. */
export function MatchBroadcast({
  film,
  clock,
  events,
  us,
  them,
  heading,
  subline,
  pitchOverlay,
}: {
  film: Film;
  /** Current position in the film, in milliseconds. */
  clock: () => number;
  events: MatchEvent[];
  us: FilmTeam;
  them: FilmTeam;
  heading: (minute: number, ended: boolean) => string;
  subline: (us: number, them: number) => string;
  pitchOverlay?: ReactNode;
}) {
  const canvas = useRef<HTMLCanvasElement>(null);
  const { minute, revealed, call, ended } = useFilmState(film, clock);
  const input = useRef({ film, us, them, clock });
  input.current = { film, us, them, clock };

  useEffect(() => {
    if (canvas.current) return createMatchScene(canvas.current, () => input.current);
  }, []);

  const shown = useMemo(
    () => events.slice(0, revealed).filter((e) => e.kind !== "pen-award"),
    [events, revealed],
  );
  const last = shown[shown.length - 1];
  const scoreUs = last?.us ?? 0;
  const scoreThem = last?.them ?? 0;

  return (
    <div>
      <div className="glass-card rounded-xl px-5 py-3 text-center">
        <p className="text-xs uppercase tracking-[0.04em] text-muted-foreground">
          {heading(minute, ended)}
        </p>
        <p className="mt-1 font-display text-6xl font-bold tabular-nums">
          <span key={`u${scoreUs}`} className="animate-score">
            {scoreUs}
          </span>
          {" – "}
          <span key={`t${scoreThem}`} className="animate-score">
            {scoreThem}
          </span>
        </p>
        <p className="mt-1 text-xs uppercase tracking-[0.04em] text-gold-soft/80">
          {subline(scoreUs, scoreThem)}
        </p>
      </div>

      <div
        className="match-pitch mt-3"
        style={{ aspectRatio: SCENE_RATIO }}
        role="img"
        aria-label={`Live view of the match: ${us.name} in orange, ${them.name} in blue`}
      >
        <canvas ref={canvas} className="absolute inset-0 h-full w-full" />
        {pitchOverlay}
        {call && <MomentCall key={call.index} beat={call} us={us} them={them} />}
      </div>
      <div className="mt-2 flex justify-between gap-4 text-[13px] font-semibold">
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="h-3 w-3 shrink-0 rounded-full bg-[#ff9a3d]" />
          <span className="truncate">{us.name}</span>
        </span>
        <span className="flex min-w-0 items-center gap-1.5">
          <span className="truncate">{them.name}</span>
          <span className="h-3 w-3 shrink-0 rounded-full bg-[#5cc3ff]" />
        </span>
      </div>

      <div className="mt-4 space-y-2" aria-live="polite">
        {shown
          .map((e, i) => (
            <div
              key={i}
              className="animate-event flex gap-3 rounded-lg border border-border/50 bg-panel px-3 py-3"
            >
              <span className="w-9 shrink-0 font-display text-base text-gold">{e.minute}'</span>
              <span>{e.icon}</span>
              <span className="flex-1 text-[13px] leading-snug text-foreground/85">{e.text}</span>
            </div>
          ))
          .reverse()}
      </div>
    </div>
  );
}
