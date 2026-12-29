import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { RoomDoor, RoomStatus, roomSearch, useJoinedRoom } from "@/components/RoomDoor";
import { FullTime } from "@/components/rewind/FullTime";
import { Live } from "@/components/rewind/Live";
import { CoinToss, Lobby, PickTeam, Tactical } from "@/components/rewind/Prepare";
import { Frame } from "@/components/rewind/bits";
import { MATCH_BY_ID, MATCHES } from "@/game/rewind/matches";
import { TACTICS_MS } from "@/game/rewind/room";
import { createRewind, joinRewind, useRewindRoom } from "@/lib/rewind";

const TITLE = "Rewind 90: replay the greatest matches";
const TEXT =
  "Two players, one famous final, secret tactics. Change the ending and see what else changes.";

export const Route = createFileRoute("/rewind")({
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
  component: Rewind,
});

function Rewind() {
  const { room: linked } = Route.useSearch();
  const navigate = useNavigate({ from: "/rewind" });
  const show = useCallback(
    (room?: string) => void navigate({ search: room ? { room } : {}, replace: true }),
    [navigate],
  );
  const { joined, ready, enter, leave } = useJoinedRoom("rewind.joined", linked, show);

  if (!ready) return <Frame>{null}</Frame>;
  if (joined) return <Room key={joined} code={joined} onLeave={leave} />;
  return (
    <RoomDoor
      title="Rewind 90"
      text={`You and a friend replay one of ${MATCHES.length} famous finals and semi-finals. Pick a side, plan in secret, change the ending.`}
      linked={linked}
      create={createRewind}
      join={joinRewind}
      onEnter={enter}
    />
  );
}

function Room({ code, onLeave }: { code: string; onLeave: () => void }) {
  const { view, gone, offline, film, send, serverNow } = useRewindRoom(code);
  /** The round whose full-time screen has been opened. */
  const [seenEnd, setSeenEnd] = useState(-1);
  const [, tick] = useState(0);
  const round = view?.round ?? 0;
  const roundRef = useRef(round);
  roundRef.current = round;
  const openEnd = useCallback(() => setSeenEnd(roundRef.current), []);

  // The toss is over once the tactics clock itself is running.
  const tossing =
    view?.phase === "tactics" &&
    view.toss &&
    view.deadline !== null &&
    view.deadline - serverNow() > TACTICS_MS;
  useEffect(() => {
    if (!tossing) return;
    const timer = setTimeout(
      () => tick((n) => n + 1),
      view!.deadline! - TACTICS_MS - serverNow() + 30,
    );
    return () => clearTimeout(timer);
  }, [tossing, view?.deadline, serverNow]);

  // Arriving after the whistle: go straight to the result.
  const first = useRef(true);
  useEffect(() => {
    if (!view) return;
    if (first.current && view.phase === "done") setSeenEnd(view.round);
    first.current = false;
    window.scrollTo({ top: 0 });
  }, [view?.phase, view?.round, seenEnd]);

  if (gone || !view)
    return <RoomStatus gone={gone} offline={offline} back="Rewind 90" onLeave={onLeave} />;
  const props = { view, send, serverNow, onLeave };
  if (view.phase === "lobby") return <Lobby {...props} />;
  if (view.phase === "pick") return <PickTeam {...props} />;
  if (view.phase === "tactics")
    return tossing ? <CoinToss view={view} /> : <Tactical key={round} {...props} />;
  if (view.phase === "done" && seenEnd === round && view.result)
    return <FullTime view={view} send={send} onLeave={onLeave} />;
  return (
    <Live
      key={round}
      match={MATCH_BY_ID.get(view.matchId!)!}
      bench={{ view, send }}
      view={view}
      film={film}
      send={send}
      serverNow={serverNow}
      ended={view.phase === "done"}
      onEnd={openEnd}
      offline={offline}
    />
  );
}
