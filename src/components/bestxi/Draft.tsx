import { useEffect, useRef, useState } from "react";
import { Football } from "@/components/Football";
import { BestCard } from "@/components/bestxi/BestCard";
import { Badge, Frame, useCountdown } from "@/components/rewind/bits";
import { portraitImageStyle } from "@/game/auction/cardLayout";
import { PICKS, placeFor, type Xi } from "@/game/bestxi/draft";
import { PLAYER_BY_ID, type BestPlayer } from "@/game/bestxi/pool";
import type { BestView } from "@/game/bestxi/room";
import { KINDS, TEAMS, TEAM_BY_ID, type BestTeam } from "@/game/bestxi/teams";
import { SLOTS } from "@/game/engine";
import { asset } from "@/lib/asset";
import type { BestSend } from "@/lib/bestxi";

export type Props = {
  view: BestView;
  send: BestSend;
  serverNow: () => number;
  onLeave: () => void;
};

const NAME: Record<string, string> = {
  GK: "Goalkeeper",
  LB: "Left back",
  CB: "Centre-back",
  RB: "Right back",
  CDM: "Holding midfield",
  CM: "Midfield",
  CAM: "Midfield",
  LW: "Left wing",
  ST: "Striker",
  RW: "Right wing",
};
const spot = (slot: (typeof SLOTS)[number]) => slot.accepts[0]!;

/* ---------- the draw ---------- */

/** A drum of badges that stops on the team. */
function Reel({ team, after }: { team: BestTeam; after: number }) {
  const others = TEAMS.filter((t) => t.kind === team.kind && t.id !== team.id);
  const start = TEAMS.indexOf(team) * 3;
  const list = [...Array.from({ length: 7 }, (_, i) => others[(start + i) % others.length]!), team];
  return (
    <div className="mx-auto h-28 w-28 overflow-hidden sm:h-40 sm:w-40" aria-hidden="true">
      <div className="draw-reel" style={{ animationDuration: `${after}ms` }}>
        {list.map((t, i) => (
          <span key={i} className="grid h-28 place-items-center sm:h-40">
            <span className="scale-100 sm:scale-[1.4]">
              <Badge team={t} size={96} />
            </span>
          </span>
        ))}
      </div>
    </div>
  );
}

export function Draw({ view }: { view: BestView }) {
  const teams = view.teams!.map((id) => TEAM_BY_ID.get(id)!) as [BestTeam, BestTeam];
  const order = [view.seat, 1 - view.seat] as const;
  return (
    <Frame size="lg">
      <div className="flex min-h-[80vh] flex-col justify-center text-center">
        <p className="text-base font-semibold text-gold">{KINDS[teams[0].kind]}</p>
        <div className="mt-4 grid grid-cols-2 gap-4 sm:gap-10">
          {order.map((seat, i) => {
            const land = 1500 + i * 700;
            return (
              <div key={seat} className="min-w-0">
                <Reel team={teams[seat]} after={land} />
                <div className="animate-screen" style={{ animationDelay: `${land - 80}ms` }}>
                  <h1 className="mt-4 font-display text-4xl font-extrabold uppercase leading-[0.92] [overflow-wrap:anywhere] sm:text-7xl">
                    {teams[seat].name}
                  </h1>
                  <p className="mt-2 truncate text-base text-foreground/90">
                    {i ? view.names[seat] : "Your team"}
                  </p>
                </div>
              </div>
            );
          })}
        </div>
        <p className="mx-auto mt-10 max-w-[44ch] text-base leading-relaxed" role="status">
          Three cards at a time. Take one and he goes straight into your eleven.
        </p>
      </div>
    </Frame>
  );
}

/* ---------- the eleven so far ---------- */

/** The pitch on its side. The two halves of the screen face each other. */
function Pitch({
  team,
  xi,
  flip,
  last,
}: {
  team: BestTeam;
  xi: Xi;
  flip: boolean;
  last: string | null;
}) {
  return (
    <div className="draft-pitch relative aspect-square w-full overflow-hidden rounded-xl border border-border sm:aspect-[16/10]">
      <svg
        viewBox="0 0 105 68"
        preserveAspectRatio="none"
        className={`absolute inset-0 h-full w-full ${flip ? "-scale-x-100" : ""}`}
        aria-hidden="true"
      >
        <g fill="none" stroke="#fbfaf4" strokeOpacity="0.4" strokeWidth="0.4">
          <path d="M2 2H103V66H2ZM2 14H18V54H2M2 25H7V43H2M88 2V66" />
          <circle cx="88" cy="34" r="9" />
        </g>
      </svg>
      <ul>
        {SLOTS.map((slot) => {
          const player = xi[slot.id] ? PLAYER_BY_ID.get(xi[slot.id]!) : undefined;
          const x = 8 + ((92 - slot.y) / 77) * 82;
          return (
            <li
              key={slot.id}
              className="absolute flex w-[24%] -translate-x-1/2 -translate-y-1/2 flex-col items-center sm:w-[21%]"
              style={{
                left: `${flip ? 100 - x : x}%`,
                top: `${flip ? 100 - (7 + slot.x * 0.84) : 7 + slot.x * 0.84}%`,
              }}
            >
              {player ? (
                <span
                  key={player.id}
                  className={`flex w-full flex-col items-center ${player.id === last ? "animate-pop" : ""}`}
                >
                  <span className="relative">
                    <Face player={player} team={team} />
                    <span className="absolute -right-3 -top-1 rounded bg-[#0a1610] px-1 font-display text-[15px] font-extrabold leading-tight tabular-nums text-gold">
                      {player.ovr}
                    </span>
                  </span>
                  <span className="mt-0.5 max-w-full truncate rounded bg-[#0a1610]/85 px-1 text-[12px] font-semibold leading-[1.35] text-[#fbfaf4]">
                    {player.short}
                  </span>
                </span>
              ) : (
                <span className="grid h-9 w-9 place-items-center rounded-full border-2 border-dashed border-[#fbfaf4]/60 text-[12px] font-bold text-[#fbfaf4] sm:h-11 sm:w-11">
                  {spot(slot)}
                </span>
              )}
            </li>
          );
        })}
      </ul>
    </div>
  );
}

function Face({ player, team }: { player: BestPlayer; team: BestTeam }) {
  return (
    <span
      className="relative block h-9 w-9 overflow-hidden rounded-full border-2 sm:h-11 sm:w-11"
      style={{ borderColor: team.kit[1], background: team.kit[0] }}
    >
      <span className="absolute inset-x-0 top-0 aspect-[1/1.383]">
        <img
          src={asset(player.portrait.src)}
          alt=""
          draggable={false}
          className="absolute max-w-none"
          style={portraitImageStyle(player.portrait.focus)}
        />
      </span>
    </span>
  );
}

/* ---------- one half of the screen ---------- */

const taken = (p: BestPlayer) => {
  const spots = [...new Set(p.positions.map((x) => (x === "CAM" ? "CM" : x)))];
  return `${spots.join(" and ")} ${spots.length > 1 ? "are" : "is"} taken`;
};

function Half({ view, seat, send, serverNow }: Omit<Props, "onLeave"> & { seat: 0 | 1 }) {
  const mine = seat === view.seat;
  const team = TEAM_BY_ID.get(view.teams![seat])!;
  const { xi, cards, last, deadline } = view.drafts![seat];
  const [chosen, setChosen] = useState<string | null>(null);
  const [error, setError] = useState<string>();
  const left = useCountdown(cards.length ? deadline : null, serverNow);
  const names = Object.values(xi).map((id) => PLAYER_BY_ID.get(id)!);
  const rating = names.length ? names.reduce((n, p) => n + p.ovr, 0) / names.length : 0;
  const table = cards.join();
  const shown = useRef(table);
  useEffect(() => {
    if (shown.current === table) return;
    shown.current = table;
    setChosen(null);
    setError(undefined);
  }, [table]);

  const take = (id: string) => {
    if (chosen) return;
    setChosen(id);
    void send({ type: "take", id }).then((e) => {
      setError(e);
      if (e) setChosen(null);
    });
  };

  return (
    <section aria-label={mine ? "Your team" : `${view.names[seat]}'s team`} className="min-w-0">
      <header className="flex items-center gap-3">
        <Badge team={team} size={44} />
        <div className="min-w-0 flex-1">
          <h2 className="truncate font-display text-3xl font-extrabold uppercase leading-none">
            {team.short}
          </h2>
          <p className="mt-1 truncate text-[13px] text-muted-foreground">
            {mine ? "You" : view.names[seat]}, {names.length} of {PICKS}
            {rating ? `, rated ${rating.toFixed(0)}` : ""}
          </p>
        </div>
        {left !== null && (
          <span
            className={`font-display text-4xl font-bold tabular-nums ${left <= 5 ? "text-destructive" : ""}`}
            aria-label={`${left} seconds left`}
          >
            {left}
          </span>
        )}
      </header>

      {cards.length ? (
        <ul
          className={`mt-3 grid grid-cols-3 gap-2 ${mine ? "sm:gap-3" : "px-8 sm:px-0"} sm:gap-3 lg:px-6`}
        >
          {cards.map((id) => {
            const p = PLAYER_BY_ID.get(id)!;
            const slot = placeFor(p, xi);
            const goes = slot && NAME[spot(SLOTS.find((s) => s.id === slot)!)]!;
            const face = (
              <span
                className={`block transition-opacity duration-150 ${slot ? (chosen && chosen !== id ? "opacity-50" : "") : "opacity-45 grayscale"}`}
              >
                <BestCard player={p} team={team} />
              </span>
            );
            return (
              <li key={`${names.length}-${id}`} className="animate-fade-fast min-w-0">
                {mine ? (
                  <button
                    type="button"
                    disabled={!slot || !!chosen}
                    onClick={() => take(id)}
                    aria-label={`${p.name}, ${p.positions.join(" or ")}, rated ${p.ovr}. ${goes ? `Take him at ${goes.toLowerCase()}` : `Cannot pick: ${taken(p)}`}`}
                    className="draft-card relative block w-full rounded-lg text-center disabled:cursor-not-allowed"
                  >
                    {face}
                    {!slot && <Blocked />}
                    <span
                      className={`mt-1 block min-h-9 text-[13px] font-semibold leading-tight ${slot ? "text-foreground" : "text-muted-foreground"}`}
                    >
                      {goes ?? taken(p)}
                    </span>
                  </button>
                ) : (
                  <div className="relative">
                    {face}
                    {!slot && <Blocked />}
                    <span className="mt-1 hidden min-h-9 text-center text-[13px] leading-tight text-muted-foreground lg:block">
                      {goes ?? taken(p)}
                    </span>
                  </div>
                )}
              </li>
            );
          })}
        </ul>
      ) : (
        <div className="mt-3 grid min-h-32 place-items-center rounded-xl border border-border bg-panel p-5 text-center lg:min-h-64">
          <div>
            <p className="font-display text-4xl font-extrabold uppercase leading-none">
              {mine ? "Your eleven is ready" : `${view.names[seat]} is ready`}
            </p>
            {mine && (
              <p role="status" className="mt-3 flex items-center justify-center gap-2 text-base">
                <Football size={18} /> Waiting for {view.names[1 - seat]}
              </p>
            )}
          </div>
        </div>
      )}
      {error && (
        <p role="alert" className="mt-1 text-center text-sm text-destructive">
          {error}
        </p>
      )}
      <div className="mt-3">
        <Pitch team={team} xi={xi} flip={!mine} last={last} />
      </div>
    </section>
  );
}

function Blocked() {
  return (
    <span className="absolute inset-x-0 top-[34%] mx-auto w-fit -rotate-6 rounded bg-destructive px-2 py-1 font-display text-[17px] font-extrabold uppercase leading-none text-destructive-foreground sm:text-xl">
      Cannot pick
    </span>
  );
}

export function DraftBoard(props: Props) {
  const { view, onLeave } = props;
  const foe = (1 - view.seat) as 0 | 1;
  return (
    <Frame size="full">
      <h1 className="sr-only">Best XI: build your team</h1>
      <div className="grid gap-8 lg:grid-cols-2 lg:gap-0 lg:divide-x lg:divide-border">
        <div className="lg:pr-6">
          <Half key={view.seat} seat={view.seat} {...props} />
        </div>
        <div className="border-t border-border pt-6 lg:border-t-0 lg:pl-6 lg:pt-0">
          <Half key={foe} seat={foe} {...props} />
        </div>
      </div>
      <p className="mt-4 flex items-center justify-between gap-4 text-[13px] text-muted-foreground">
        <span>
          {view.away
            ? `${view.names[foe]} seems to be away. The best card is picked for them.`
            : "When the clock runs out, the best card that fits is picked for you."}
        </span>
        <button onClick={onLeave} className="min-h-11 shrink-0 underline underline-offset-4">
          Leave room
        </button>
      </p>
    </Frame>
  );
}
