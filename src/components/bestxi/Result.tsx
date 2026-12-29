import { useState } from "react";
import { TickerTape } from "@/components/Football";
import { BestCard } from "@/components/bestxi/BestCard";
import { Report, Scoreline } from "@/components/rewind/FullTime";
import { Frame } from "@/components/rewind/bits";
import { PLAYERS } from "@/game/bestxi/pool";
import type { BestView } from "@/game/bestxi/room";
import { TEAM_BY_ID } from "@/game/bestxi/teams";
import type { RMatch } from "@/game/rewind/types";
import type { BestSend } from "@/lib/bestxi";

export function Result({
  view,
  match,
  send,
  onLeave,
}: {
  view: BestView;
  match: RMatch;
  send: BestSend;
  onLeave: () => void;
}) {
  const [error, setError] = useState<string>();
  const r = view.result!;
  const me = view.seat;
  const foeName = view.names[1 - me] ?? "Your opponent";
  const best = PLAYERS.find((p) => p.name === match.teams[r.best.side].squad[r.best.id]!.name)!;
  const line = r.lines[r.best.side][r.best.id]!;
  const did = [
    line.goals && `${line.goals} ${line.goals > 1 ? "goals" : "goal"}`,
    line.assists && `${line.assists} ${line.assists > 1 ? "assists" : "assist"}`,
  ]
    .filter(Boolean)
    .join(" and ");
  return (
    <Frame size="lg">
      {r.winner === me && <TickerTape />}
      <div className="animate-screen">
        <h1 className="font-display text-6xl font-extrabold uppercase leading-[0.9] sm:text-8xl">
          {r.winner === me ? "You win" : `${foeName} wins`}
        </h1>
        <Scoreline match={match} r={r} me={me} foeName={foeName} />
        <section className="mt-8 flex items-center gap-5 sm:gap-8">
          <BestCard
            player={best}
            team={TEAM_BY_ID.get(view.teams![r.best.side])!}
            className="w-36 sm:w-52"
          />
          <div className="min-w-0">
            <h2 className="font-display text-3xl font-bold leading-none sm:text-5xl">
              {best.name}
            </h2>
            <p className="mt-2 text-base leading-relaxed">
              Best on the pitch with {line.mark.toFixed(1)}
              {did ? `, ${did}` : ""}.
            </p>
          </div>
        </section>
        <Report match={match} r={r} me={me} foeName={foeName} />
        <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 pb-10">
          <button
            disabled={view.again.me}
            onClick={() => void send({ type: "again" }).then(setError)}
            className="btn-gold min-h-14 rounded-md px-8 font-display text-2xl font-extrabold uppercase disabled:opacity-50"
          >
            {view.again.me ? `Waiting for ${foeName}` : "Draw new teams"}
          </button>
          <button
            onClick={onLeave}
            className="min-h-11 text-sm text-muted-foreground underline underline-offset-4"
          >
            Leave room
          </button>
          {view.again.them && !view.again.me && (
            <p className="w-full text-sm">{foeName} wants another one.</p>
          )}
          {error && (
            <p role="alert" className="w-full text-sm text-destructive">
              {error}
            </p>
          )}
        </div>
      </div>
    </Frame>
  );
}
