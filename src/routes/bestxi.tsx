import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { RoomDoor, RoomLobby, RoomStatus, roomSearch, useJoinedRoom } from "@/components/RoomDoor";
import { DraftBoard, Draw, type Props } from "@/components/bestxi/Draft";
import { Plan } from "@/components/bestxi/Plan";
import { Result } from "@/components/bestxi/Result";
import { Live } from "@/components/rewind/Live";
import { Frame } from "@/components/rewind/bits";
import { PLAYERS } from "@/game/bestxi/pool";
import { bestMatch, onField } from "@/game/bestxi/match";
import { KINDS, type Kind } from "@/game/bestxi/teams";
import { suitOf } from "@/game/rewind/suit";
import { createBest, joinBest, useBestRoom } from "@/lib/bestxi";

const TITLE = "Best XI: legends of every club and country";
const TEXT =
  "Two players, two random teams. Build the best eleven of all time, three cards at a time, and play it out.";

export const Route = createFileRoute("/bestxi")({
  validateSearch: roomSearch,
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: TEXT },
      { property: "og:title", content: TITLE },
      { property: "og:description", content: TEXT },
      { property: "og:type", content: "website" },
      { name: "twitter:card", content: "summary_large_image" },
    ],
  }),
  component: BestXi,
});

function BestXi() {
  const { room: linked } = Route.useSearch();
  const navigate = useNavigate({ from: "/bestxi" });
  const show = useCallback(
    (room?: string) => void navigate({ search: room ? { room } : {}, replace: true }),
    [navigate],
  );
  const { joined, ready, enter, leave } = useJoinedRoom("bestxi.joined", linked, show);

  if (!ready) return <Frame>{null}</Frame>;
  if (joined) return <Room key={joined} code={joined} onLeave={leave} />;
  return (
    <RoomDoor
      title="Best XI"
      text={`You and a friend each get a random team, club against club or country against country. Build its best eleven from ${PLAYERS.length} players of all time, then play.`}
      linked={linked}
      create={createBest}
      join={joinBest}
      onEnter={enter}
    />
  );
}

function Lobby({ view, send, onLeave }: Props) {
  const kinds: [Kind | null, string][] = [
    [null, "Surprise us"],
    ["club", KINDS.club],
    ["nation", KINDS.nation],
    ["league", KINDS.league],
  ];
  return (
    <RoomLobby
      title="Best XI"
      invite="Build a better eleven than mine."
      code={view.code}
      seat={view.seat}
      names={view.names}
      startLabel="Draw the teams"
      start={() => send({ type: "deal" })}
      onLeave={onLeave}
    >
      {(setError) => (
        <div role="group" aria-label="Teams" className="mt-6">
          <p className="mb-1.5 text-[13px] font-semibold text-muted-foreground">Teams</p>
          <div className="grid grid-cols-2 gap-1 rounded-lg border border-border bg-background/50 p-1">
            {kinds.map(([kind, label]) => (
              <button
                key={label}
                type="button"
                aria-pressed={view.kind === kind}
                onClick={() => void send({ type: "kind", kind }).then(setError)}
                className={`min-h-11 rounded-md px-2 text-sm font-bold transition-[background-color,color,scale] duration-150 active:scale-[0.97] ${
                  view.kind === kind
                    ? "bg-gold text-primary-foreground"
                    : "text-foreground/85 hover:bg-secondary"
                }`}
              >
                {label}
              </button>
            ))}
          </div>
        </div>
      )}
    </RoomLobby>
  );
}

function Room({ code, onLeave }: { code: string; onLeave: () => void }) {
  const { view, gone, offline, film, send, serverNow } = useBestRoom(code);
  /** The round whose full-time screen has been opened. */
  const [seenEnd, setSeenEnd] = useState(-1);
  const [, tick] = useState(0);
  const round = view?.round ?? 0;
  const roundRef = useRef(round);
  roundRef.current = round;
  const openEnd = useCallback(() => setSeenEnd(roundRef.current), []);

  // The draw is over when the first cards may be taken.
  const drawing = view?.stage === "draft" && view.deadline !== null && view.deadline > serverNow();
  useEffect(() => {
    if (!drawing) return;
    const timer = setTimeout(() => tick((n) => n + 1), view!.deadline! - serverNow() + 30);
    return () => clearTimeout(timer);
  }, [drawing, view?.deadline, serverNow]);

  // Arriving after the whistle: go straight to the result.
  const first = useRef(true);
  useEffect(() => {
    if (!view) return;
    if (first.current && view.phase === "done") setSeenEnd(view.round);
    first.current = false;
    window.scrollTo({ top: 0 });
  }, [view?.phase, view?.round, seenEnd]);

  const full = view?.stage === "tactics" || view?.stage === "live";
  const match = useMemo(
    () => (full ? bestMatch(view!.teams!, [view!.drafts![0].xi, view!.drafts![1].xi]) : null),
    [full, round],
  );

  if (gone || !view)
    return <RoomStatus gone={gone} offline={offline} back="Best XI" onLeave={onLeave} />;
  const props = { view, send, serverNow, onLeave };
  if (view.stage === "lobby") return <Lobby {...props} />;
  if (view.stage === "draft")
    return drawing ? <Draw key={round} view={view} /> : <DraftBoard key={round} {...props} />;
  if (view.stage === "tactics") return <Plan key={round} match={match!} {...props} />;
  if (view.phase === "done" && seenEnd === round && view.result)
    return <Result view={view} match={match!} send={send} onLeave={onLeave} />;
  return (
    <Live
      key={round}
      match={match!}
      view={view}
      film={film}
      send={send}
      serverNow={serverNow}
      ended={view.phase === "done"}
      onEnd={openEnd}
      offline={offline}
      suit={(t, xi) => suitOf(onField(match!.teams[view.seat].squad, t.shape, xi))}
    />
  );
}
