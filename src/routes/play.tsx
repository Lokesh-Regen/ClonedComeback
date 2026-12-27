import { createFileRoute, Link } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Pitch } from "@/components/Pitch";
import type { Player, Team } from "@/game/data";
import { Flag } from "@/components/Flag";
import { DraftProgress, TickerTape } from "@/components/Football";
import { MatchBroadcast } from "@/components/MatchBroadcast";
import { buildFilm } from "@/game/matchFilm";
import { Rating, ScorerList, Section, Shell, Stat, badgeFor } from "@/components/GameUI";
import { LegendClaim } from "@/components/LegendClaim";
import { ShareResult } from "@/components/ShareResult";
import { LegendMeter } from "@/components/LegendMeter";
import { recordDraft } from "@/lib/draftAnalytics";
import {
  SLOTS,
  availableSlots,
  generateDraft,
  outcomeCopy,
  simulateMatch,
  strengthOf,
  type MatchResult,
  type SlotId,
  type Squad,
} from "@/game/engine";

export const Route = createFileRoute("/play")({
  head: () => ({
    meta: [
      { title: "The Draft — The Comeback" },
      {
        name: "description",
        content: "Pick one player from each of eleven iconic squads and chase a 5-0 comeback.",
      },
      { property: "og:title", content: "The Draft — The Comeback" },
      { property: "og:description", content: "Eleven picks. One impossible night." },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: Play,
});

type Phase = "draft" | "review" | "match" | "end";

function Play() {
  const [teams, setTeams] = useState<Team[] | null>(null);
  const [round, setRound] = useState(0);
  const [squad, setSquad] = useState<Squad>({});
  const [picking, setPicking] = useState<Player | null>(null);
  const [phase, setPhase] = useState<Phase>("draft");
  const [result, setResult] = useState<MatchResult | null>(null);
  const [gameKey, setGameKey] = useState(0);

  useEffect(() => {
    setTeams(generateDraft());
    setRound(0);
    setSquad({});
    setPicking(null);
    setPhase("draft");
    setResult(null);
  }, [gameKey]);

  const strength = useMemo(() => strengthOf(squad), [squad]);
  const usedNames = useMemo(
    () => new Set((Object.values(squad) as Player[]).map((p) => p.name)),
    [squad],
  );

  const loggedRef = useRef(false);
  useEffect(() => {
    loggedRef.current = false;
  }, [gameKey]);
  useEffect(() => {
    if (phase !== "review" || loggedRef.current || !teams) return;
    loggedRef.current = true;
    const count = (t: string) => teams.filter((x) => x.tier === t).length;
    recordDraft({
      rating: strength.rating,
      chem: strength.chem,
      legendary: count("legendary"),
      exceptional: count("exceptional"),
      verygood: count("verygood"),
      okayAverage: count("okay") + count("average"),
    });
  }, [phase, teams, strength]);

  if (!teams) {
    return <Shell><p className="text-sm text-muted-foreground">Preparing the draft…</p></Shell>;
  }

  const team = teams[round];
  const future = teams.slice(round + 1);

  const confirm = (slot: SlotId) => {
    if (!picking) return;
    const next = { ...squad, [slot]: picking };
    setSquad(next);
    setPicking(null);
    if (round === 10) setPhase("review");
    else setRound(round + 1);
  };

  if (phase === "draft") {
    return (
      <Shell>
        <div key="draft" className="animate-screen">
          <div className="mb-5 flex items-center justify-between">
            <span className="text-xs uppercase tracking-[0.04em] text-gold-soft/70">
              Round {round + 1} / 11
            </span>
            <span className="text-xs uppercase tracking-[0.04em] text-muted-foreground">
              Aggregate 0–5
            </span>
          </div>
          <DraftProgress round={round} />

          <div key={team.id} className="animate-screen mt-6">
            <h1 className="font-display text-4xl font-bold tracking-tight text-foreground">{team.club}</h1>
            <p className="text-xs uppercase tracking-[0.04em] text-gold">{team.season}</p>

            <div className="mt-5 grid gap-2">
              {team.players.map((p, i) => {
                const taken = usedNames.has(p.name);
                const fits = taken ? [] : availableSlots(p, squad, future, usedNames);
                const disabled = fits.length === 0;
                return (
                  <button
                    key={p.id}
                    disabled={disabled}
                    onClick={() => setPicking(p)}
                    style={{ animationDelay: `${i * 28}ms` }}
                    aria-disabled={disabled}
                    className={`glass-card animate-screen flex items-center gap-3 rounded-lg px-3 py-3 text-left transition-[transform,border-color,background-color] duration-150 active:scale-[0.985] ${
                      disabled
                        ? "pointer-events-none cursor-not-allowed border-border/60 opacity-60 shadow-none grayscale [&_*]:!text-muted-foreground"
                        : "hover:-translate-y-0.5 hover:border-gold/60 hover:bg-secondary/40"
                    }`}
                  >
                    <Flag nation={p.nation} />
                    <span className="min-w-0 flex-1">
                      <span className="block truncate text-sm font-medium text-foreground">{p.name}</span>
                      <span className="block text-xs uppercase tracking-[0.04em] text-muted-foreground">
                        {taken ? "Already Selected" : disabled ? "Unavailable" : `${p.positions.join(" · ")} · ${p.nation}`}
                      </span>
                    </span>
                    <Rating value={p.ovr} />
                  </button>
                );
              })}
            </div>
          </div>

          <div className="mt-8">
            <p className="mb-2 text-xs uppercase tracking-[0.04em] text-muted-foreground">Your XI</p>
            <div className="mx-auto max-w-[260px]">
              <Pitch squad={squad} compact />
            </div>
          </div>
        </div>

        {picking && (
          <div className="animate-fade-fast fixed inset-0 z-50 flex items-end justify-center bg-background/80 p-4 backdrop-blur-sm sm:items-center">
            <div className="glass-card animate-pop w-full max-w-sm rounded-xl p-6">
              <p className="text-xs uppercase tracking-[0.04em] text-gold">Select position</p>
              <div className="mt-3 flex items-center gap-3">
                <Flag nation={picking.nation} size={28} />
                <div className="min-w-0 flex-1">
                  <p className="truncate font-display text-2xl font-bold">{picking.name}</p>
                  <p className="text-[13px] text-muted-foreground">
                    {picking.club} {picking.season}
                  </p>
                </div>
                <Rating value={picking.ovr} />
              </div>
              <div className="mt-5 grid grid-cols-2 gap-2">
                {availableSlots(picking, squad, future, usedNames).map((s, i) => (
                  <button
                    key={s}
                    onClick={() => confirm(s)}
                    style={{ animationDelay: `${80 + i * 60}ms` }}
                    className="btn-gold animate-screen rounded-md py-3 font-display text-base font-bold uppercase"
                  >
                    {SLOTS.find((x) => x.id === s)!.label}
                  </button>
                ))}
              </div>
              <button
                onClick={() => setPicking(null)}
                className="mt-4 w-full text-xs uppercase tracking-[0.04em] text-muted-foreground transition-colors hover:text-gold"
              >
                Back
              </button>
            </div>
          </div>
        )}
      </Shell>
    );
  }

  if (phase === "review") {
    return (
      <Shell>
        <div key="review" className="animate-screen">
          <h1 className="text-gradient-gold font-display text-5xl font-bold">Your XI</h1>
          <p className="mt-1 text-xs uppercase tracking-[0.04em] text-muted-foreground">Second leg · 0–5 down</p>
          <div className="animate-screen mt-6" style={{ animationDelay: "120ms" }}>
            <Pitch squad={squad} />
          </div>
          <div className="animate-screen mt-6 grid grid-cols-2 gap-3" style={{ animationDelay: "300ms" }}>
            <Stat label="Team Rating" value={strength.rating} />
            <Stat label="Chemistry" value={strength.chem} />
          </div>
          <div className="animate-screen" style={{ animationDelay: "380ms" }}>
            <LegendMeter rating={strength.rating} chem={strength.chem} />
          </div>
          <div className="mt-4 space-y-2">
            {(Object.entries(squad) as [SlotId, Player][])
              .sort((a, b) => SLOTS.findIndex((s) => s.id === a[0]) - SLOTS.findIndex((s) => s.id === b[0]))
              .map(([slot, p], i) => (
                <div
                  key={slot}
                  style={{ animationDelay: `${360 + i * 45}ms` }}
                  className="animate-screen flex items-center gap-3 rounded-md border border-border/60 bg-panel px-3 py-2"
                >
                  <span className="w-10 text-xs uppercase tracking-widest text-gold">
                    {SLOTS.find((s) => s.id === slot)!.label}
                  </span>
                  <Flag nation={p.nation} size={20} />
                  <span className="min-w-0 flex-1 truncate text-sm">{p.name}</span>
                  <Rating value={p.ovr} />
                </div>
              ))}
          </div>
          <button
            onClick={() => {
              setResult(simulateMatch(squad));
              setPhase("match");
            }}
            className="btn-gold mt-8 w-full rounded-md py-4 font-display text-lg font-bold uppercase"
          >
            Simulate
          </button>
        </div>
      </Shell>
    );
  }

  if (phase === "match" && result) {
    return <MatchView key="match" result={result} squad={squad} onDone={() => setPhase("end")} />;
  }

  if (phase === "end" && result) {
    return (
      <EndScreen
        key="end"
        result={result}
        squad={squad}
        rating={strength.rating}
        chem={strength.chem}
        onAgain={() => setGameKey((k) => k + 1)}
      />
    );
  }

  return null;
}

function MatchView({
  result,
  squad,
  onDone,
}: {
  result: MatchResult;
  squad: Squad;
  onDone: () => void;
}) {
  const us = useMemo(() => ({ name: "Your XI", squad }), [squad]);
  const them = useMemo(() => ({ name: "Visitors" }), []);
  const film = useMemo(
    () => buildFilm(result.events, result.extraTime || result.shootout ? 120 : 90, us, them),
    [result, us, them],
  );
  const startRef = useRef(0);
  const [skipped, setSkipped] = useState(false);
  const clock = useCallback(() => {
    startRef.current ||= performance.now();
    return skipped ? film.end : Math.min(film.end, performance.now() - startRef.current);
  }, [film, skipped]);

  useEffect(() => {
    const left = skipped ? 0 : film.end - clock();
    const hold = skipped ? 900 : result.shootout ? 3200 : 1800;
    const timer = setTimeout(onDone, left + hold);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps -- onDone is a new function on every parent render
  }, [film, clock, skipped, result]);

  return (
    <Shell wide>
      <MatchBroadcast
        film={film}
        clock={clock}
        events={result.events}
        us={us}
        them={them}
        heading={(minute, ended) => (ended ? "Full Time" : `Second Leg · ${minute}'`)}
        subline={(a, b) => `Aggregate ${a} – ${b + 5}`}
      />
      {!skipped && (
        <button
          type="button"
          onClick={() => setSkipped(true)}
          className="btn-ghost-gold mx-auto mt-6 block rounded-md px-6 py-3 text-sm font-semibold"
        >
          Skip to full time
        </button>
      )}
    </Shell>
  );
}

const END_STEPS = 7; // title, score, motm, timeline, scorers, XI, buttons

function EndScreen({
  result,
  squad,
  rating,
  chem,
  onAgain,
}: {
  result: MatchResult;
  squad: Squad;
  rating: number;
  chem: number;
  onAgain: () => void;
}) {
  const copy = useMemo(() => outcomeCopy(result), [result]);
  const [step, setStep] = useState(0);

  useEffect(() => {
    if (step >= END_STEPS) return;
    const t = setTimeout(() => setStep((s) => s + 1), step === 0 ? 700 : 900);
    return () => clearTimeout(t);
  }, [step]);

  const skip = useCallback(() => setStep(END_STEPS), []);
  const badges = useMemo(() => {
    const map: Record<string, string> = {};
    (Object.values(squad) as Player[]).forEach((p) => {
      const b = badgeFor(result.contributions[p.id], p.id === result.motm.id);
      if (b) map[p.id] = b;
    });
    return map;
  }, [squad, result]);

  const show = (n: number) => step >= n;

  return (
    <div onClick={skip}>
      {result.won && show(1) && <TickerTape />}
      <Shell>
        <div className="animate-screen text-center">
          <p className="text-xs uppercase tracking-[0.04em] text-muted-foreground">Full Time</p>
          {show(1) && (
            <>
              <h1 className="text-gradient-gold animate-screen mt-3 font-display text-6xl font-black leading-tight">
                {copy.title}
              </h1>
              <p className="animate-screen mt-3 text-sm text-foreground/90">{copy.sub}</p>
            </>
          )}
        </div>

        {show(2) && (
          <div className="glass-card animate-screen mt-8 rounded-xl p-5 text-center">
            <p className="text-xs uppercase tracking-[0.04em] text-muted-foreground">Second Leg</p>
            <p className="font-display text-5xl font-bold">
              {result.us} – {result.them}
            </p>
            <p className="mt-3 text-xs uppercase tracking-[0.04em] text-muted-foreground">Aggregate</p>
            <p className="text-gradient-gold font-display text-4xl font-bold">
              {result.us} – {result.them + 5}
            </p>
            {result.shootout && (
              <>
                <p className="mt-3 text-xs uppercase tracking-[0.04em] text-muted-foreground">Penalties</p>
                <p className="font-display text-4xl font-bold">
                  {result.shootout.us} – {result.shootout.them}
                </p>
              </>
            )}
          </div>
        )}

        {show(3) && (
          <Section title="Man of the Match">
            <div className="animate-screen flex items-center gap-3 rounded-md border border-gold/60 bg-panel px-3 py-3">
              <Flag nation={result.motm.nation} />
              <span className="min-w-0 flex-1 truncate text-sm">
                {result.motm.name}
                <span className="block text-xs text-muted-foreground">
                  {badges[result.motm.id] || "⭐"}
                </span>
              </span>
              <Rating value={result.motm.ovr} />
            </div>
          </Section>
        )}

        {show(4) && (
          <Section title="Match Timeline">
            <div className="space-y-1.5">
              {result.events
                .filter((e) => e.kind !== "info")
                .map((e, i) => (
                  <div
                    key={i}
                    style={{ animationDelay: `${Math.min(i * 55, 900)}ms` }}
                    className="animate-event flex gap-3 text-[12px] text-foreground/80"
                  >
                    <span className="w-8 shrink-0 font-display text-gold">{e.minute}'</span>
                    <span>{e.icon}</span>
                    <span className="flex-1 leading-snug">{e.text}</span>
                  </div>
                ))}
            </div>
          </Section>
        )}

        {show(5) && (
          <Section title="Goalscorers">
            <div className="animate-screen grid gap-4 sm:grid-cols-2">
              <ScorerList title="Your XI" lines={result.ourScorers} />
              <ScorerList title="Opposition" lines={result.oppScorers} />
            </div>
          </Section>
        )}

        {show(6) && (
          <Section title="Your XI">
            <div className="animate-screen">
              <Pitch squad={squad} badges={badges} />
            </div>
            <div className="mt-4 space-y-2">
              {(Object.entries(squad) as [SlotId, Player][])
                .sort((a, b) => SLOTS.findIndex((s) => s.id === a[0]) - SLOTS.findIndex((s) => s.id === b[0]))
                .map(([slot, p], i) => (
                  <div
                    key={slot}
                    style={{ animationDelay: `${i * 60}ms` }}
                    className="animate-event flex items-center gap-3 rounded-md border border-border/60 bg-panel px-3 py-2"
                  >
                    <span className="w-10 text-xs uppercase tracking-widest text-gold">
                      {SLOTS.find((s) => s.id === slot)!.label}
                    </span>
                    <Flag nation={p.nation} size={20} />
                    <span className="min-w-0 flex-1 truncate text-sm">
                      {p.name}
                      <span className="block text-xs text-muted-foreground">{p.nation}</span>
                    </span>
                    <span className="text-[12px]">{badges[p.id]}</span>
                    <Rating value={p.ovr} />
                  </div>
                ))}
            </div>
            <div className="mt-4 grid grid-cols-2 gap-3">
              <Stat label="Team Rating" value={rating} />
              <Stat label="Chemistry" value={chem} />
            </div>
          </Section>
        )}

        {show(END_STEPS) ? (
          <div className="animate-screen mt-10 space-y-3">
            {result.won && <LegendClaim motmName={result.motm.name} motmNation={result.motm.nation} />}
            <button
              onClick={onAgain}
              className="btn-gold w-full rounded-md py-4 font-display text-lg font-bold uppercase"
            >
              Make History Again
            </button>
            <ShareResult
              result={result}
              squad={squad}
              rating={rating}
              chem={chem}
              headline={copy.title}
            />
            <Link
              to="/history"
              className="btn-ghost-gold block rounded-md py-3 text-center text-[13px] font-medium uppercase"
            >
              Football History
            </Link>
            <Link
              to="/"
              className="btn-ghost-gold block rounded-md py-3 text-center text-[13px] font-medium uppercase"
            >
              Home
            </Link>
          </div>
        ) : (
          <p className="mt-10 text-center text-xs uppercase tracking-[0.04em] text-muted-foreground">
            Tap to reveal everything
          </p>
        )}
      </Shell>
    </div>
  );
}
