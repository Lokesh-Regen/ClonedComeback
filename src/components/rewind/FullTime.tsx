import { useState, type ReactNode } from "react";
import { TickerTape } from "@/components/Football";
import { Badge, Frame, surname } from "@/components/rewind/bits";
import { ending } from "@/game/rewind/butterfly";
import { MATCH_BY_ID, shortName } from "@/game/rewind/matches";
import type { FullTime as Result, RewindView } from "@/game/rewind/room";
import { ATTACKS, DEFENCES, MOODS, sameTactics } from "@/game/rewind/tactics";
import type { RMatch, Side, Tactics, TeamStats } from "@/game/rewind/types";
import type { Send } from "@/lib/rewind";

const planText = (t: Tactics) =>
  [t.shape, ATTACKS[t.attack].label, DEFENCES[t.defence].label, MOODS[t.mood].label].join(", ");

const STATS: [keyof TeamStats, string][] = [
  ["possession", "Possession %"],
  ["shots", "Shots"],
  ["onTarget", "On target"],
  ["xg", "Expected goals"],
  ["passes", "Passes"],
  ["steals", "Balls won high"],
  ["breaks", "Counter attacks"],
  ["crosses", "Crosses"],
  ["longBalls", "Long balls"],
];

function Card({
  who,
  what,
  lead,
  delay,
}: {
  who: string;
  what: string;
  lead?: boolean;
  delay: number;
}) {
  return (
    <li
      className={`animate-screen rounded-lg border border-border bg-panel p-4 ${lead ? "sm:col-span-2" : ""}`}
      style={{ animationDelay: `${delay}ms` }}
    >
      <p
        className={`font-display font-extrabold leading-none text-gold ${lead ? "text-4xl" : "text-2xl"}`}
      >
        {who}
      </p>
      <p className={`mt-1.5 leading-relaxed ${lead ? "text-lg" : "text-[15px]"}`}>{what}</p>
    </li>
  );
}

function Block({ title, children }: { title: string; children: ReactNode }) {
  return (
    <section className="mt-10">
      <h2 className="mb-3 font-display text-3xl font-bold">{title}</h2>
      {children}
    </section>
  );
}

type ReportProps = { match: RMatch; r: Result; me: Side; foeName: string };

export function Scoreline({ match, r, me }: ReportProps) {
  const foe = (1 - me) as Side;
  const scorers = (side: Side) =>
    r.lines[side]
      .filter((l) => l.goals)
      .map((l) => `${surname(match.teams[side].squad[l.id]!)}${l.goals > 1 ? ` ${l.goals}` : ""}`)
      .join(", ");
  const order: [Side, Side] = [me, foe];
  return (
    <div className="mt-6 flex items-center gap-3 rounded-xl border border-border bg-panel p-4 sm:gap-6 sm:p-6">
      {order.map((side, i) => (
        <div
          key={side}
          className={`flex min-w-0 flex-1 flex-col gap-2 ${i ? "order-3 items-end text-right" : ""}`}
        >
          <Badge team={match.teams[side]} size={48} />
          <p className="w-full truncate font-display text-2xl font-extrabold uppercase leading-none sm:text-4xl">
            {shortName(match.teams[side])}
          </p>
          <p className="text-[13px] text-muted-foreground">{scorers(side) || "No goals"}</p>
        </div>
      ))}
      <div className="order-2 shrink-0 text-center">
        <p className="font-display text-6xl font-extrabold leading-none tabular-nums sm:text-8xl">
          {r.score[me]}
          <span className="px-1 text-muted-foreground">:</span>
          {r.score[foe]}
        </p>
        {(r.pens || r.minutes > 90) && (
          <p className="mt-1 text-sm font-semibold text-gold">
            {r.pens ? `${r.pens[me]}:${r.pens[foe]} on penalties` : "After extra time"}
          </p>
        )}
      </div>
    </div>
  );
}

/** Plans, numbers and player marks. */
export function Report({ match, r, me, foeName }: ReportProps) {
  const foe = (1 - me) as Side;
  const order: [Side, Side] = [me, foe];
  return (
    <>
      <Block title="The plans, no longer secret">
        <div className="grid gap-3 sm:grid-cols-2">
          {order.map((side) => (
            <div key={side} className="rounded-lg border border-border bg-panel p-4">
              <p className="font-semibold">{side === me ? "You" : foeName}</p>
              <p className="mt-1 text-[15px] leading-relaxed">{planText(r.start[side])}</p>
              {!sameTactics(r.start[side], r.finish[side]) && (
                <p className="mt-2 text-[15px] leading-relaxed text-muted-foreground">
                  Finished with: {planText(r.finish[side])}
                </p>
              )}
            </div>
          ))}
        </div>
      </Block>

      <Block title="The numbers">
        <table className="w-full rounded-lg bg-panel text-[15px] tabular-nums">
          <thead className="sr-only">
            <tr>
              <th>{shortName(match.teams[me])}</th>
              <th>Statistic</th>
              <th>{shortName(match.teams[foe])}</th>
            </tr>
          </thead>
          <tbody>
            {STATS.map(([key, label]) => {
              const [a, b] = [r.stats[me][key], r.stats[foe][key]];
              return (
                <tr key={key} className="border-b border-border last:border-0">
                  <td className={`w-20 px-4 py-2 ${a > b ? "font-bold text-gold" : ""}`}>{a}</td>
                  <td className="py-2 text-center text-muted-foreground">{label}</td>
                  <td className={`w-20 px-4 py-2 text-right ${b > a ? "font-bold text-gold" : ""}`}>
                    {b}
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </Block>

      <Block title="Player marks">
        <div className="grid gap-3 sm:grid-cols-2">
          {order.map((side) => (
            <ul key={side} className="rounded-lg border border-border bg-panel px-4 py-2">
              {r.lines[side]
                .filter((l) => l.minutes)
                .sort((a, b) => b.mark - a.mark)
                .map((l) => (
                  <li key={l.id} className="flex items-baseline gap-2 py-1 text-[15px]">
                    <span
                      className={`w-9 font-display text-xl font-bold tabular-nums ${l.mark >= 8 ? "text-gold" : ""}`}
                    >
                      {l.mark.toFixed(1)}
                    </span>
                    <span className="min-w-0 flex-1 truncate">
                      {match.teams[side].squad[l.id]!.name}
                    </span>
                    <span className="shrink-0 text-[13px] text-muted-foreground">
                      {[
                        l.goals ? `${l.goals} ${l.goals > 1 ? "goals" : "goal"}` : "",
                        l.assists ? `${l.assists} ${l.assists > 1 ? "assists" : "assist"}` : "",
                        l.on ? `on ${l.on}'` : "",
                        l.red ? "red card" : l.off ? `off ${l.off}'` : "",
                      ]
                        .filter(Boolean)
                        .join(", ")}
                    </span>
                  </li>
                ))}
            </ul>
          ))}
        </div>
      </Block>
    </>
  );
}

export function FullTime({
  view,
  send,
  onLeave,
}: {
  view: RewindView;
  send: Send;
  onLeave: () => void;
}) {
  const [error, setError] = useState<string>();
  const match = MATCH_BY_ID.get(view.matchId!)!;
  const r = view.result!;
  const me = view.side!;
  const won = r.winner === me;
  const end = ending(match, r);
  const foeName = view.names[1 - view.seat] ?? "Your opponent";
  const best = match.teams[r.best.side].squad[r.best.id]!;
  const report = { match, r, me, foeName };

  return (
    <Frame size="lg">
      {won && <TickerTape />}
      <div className="animate-screen">
        <h1 className="font-display text-6xl font-extrabold uppercase leading-[0.9] sm:text-8xl">
          {!won ? `${foeName} wins` : end.asItWas ? "You did it again" : "You changed history"}
        </h1>
        <Scoreline {...report} />
        <p className="mt-3 text-sm text-muted-foreground">
          In real life: {match.result}. Best on the pitch tonight: {best.name},{" "}
          {r.lines[r.best.side][r.best.id]!.mark.toFixed(1)}.
        </p>

        <section className="mt-12">
          <p className="text-sm font-semibold text-gold">
            The butterfly effect.{" "}
            {end.asItWas
              ? "The same team won, so this is what followed, more or less."
              : "None of this happened. Now it did."}
          </p>
          <h2 className="mt-1 max-w-[18ch] font-display text-5xl font-extrabold uppercase leading-[0.92] sm:text-7xl">
            {end.head}
          </h2>
          <ul className="mt-6 grid gap-3 sm:grid-cols-2">
            {end.cards.map((c, i) => (
              <Card
                key={c.who}
                {...c}
                lead={i === 0 || (i === end.cards.length - 1 && end.cards.length % 2 === 0)}
                delay={120 + i * 60}
              />
            ))}
          </ul>
          <h3 className="mt-6 font-display text-2xl font-bold">And because of tonight</h3>
          <ul className="mt-2 grid gap-3 sm:grid-cols-2">
            {end.tonight.map((c, i) => (
              <Card
                key={c.who}
                {...c}
                lead={i === 0 && end.tonight.length % 2 === 1}
                delay={420 + i * 60}
              />
            ))}
          </ul>
        </section>

        <Report {...report} />

        <div className="mt-10 flex flex-wrap items-center gap-x-6 gap-y-3 pb-10">
          <button
            disabled={view.again.me}
            onClick={() => void send({ type: "again" }).then(setError)}
            className="btn-gold min-h-14 rounded-md px-8 font-display text-2xl font-extrabold uppercase disabled:opacity-50"
          >
            {view.again.me ? `Waiting for ${foeName}` : "Rewind another match"}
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
