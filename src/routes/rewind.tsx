import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useCallback, useEffect, useRef, useState } from "react";
import { Football } from "@/components/Football";
import { FullTime } from "@/components/rewind/FullTime";
import { Live } from "@/components/rewind/Live";
import { CoinToss, Lobby, PickTeam, Tactical } from "@/components/rewind/Prepare";
import { Frame } from "@/components/rewind/bits";
import { MATCHES } from "@/game/rewind/matches";
import { CODE_RE, TACTICS_MS } from "@/game/rewind/room";
import { getDisplayName, setDisplayName, validateDisplayName } from "@/lib/multiplayer";
import { createRewind, joinRewind, useRewindRoom } from "@/lib/rewind";

const TITLE = "Rewind 90: replay the greatest matches";
const TEXT = "Two players, one famous final, secret tactics. Change the ending and see what else changes.";

export const Route = createFileRoute("/rewind")({
  validateSearch: (s: Record<string, unknown>): { room?: string } => {
    const room = String(s.room ?? "").toUpperCase();
    return CODE_RE.test(room) ? { room } : {};
  },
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

/** Rooms this tab has already joined, so a reload goes straight back in. */
const JOINED = "rewind.joined";

function Rewind() {
  const { room: linked } = Route.useSearch();
  const navigate = useNavigate({ from: "/rewind" });
  const [joined, setJoined] = useState<string | null>(null);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    if (linked && sessionStorage.getItem(JOINED) === linked) setJoined(linked);
    setReady(true);
  }, [linked]);

  const enter = (code: string) => {
    sessionStorage.setItem(JOINED, code);
    setJoined(code);
    void navigate({ search: { room: code }, replace: true });
  };
  const leave = useCallback(() => {
    sessionStorage.removeItem(JOINED);
    setJoined(null);
    void navigate({ search: {}, replace: true });
  }, [navigate]);

  if (!ready) return <Frame>{null}</Frame>;
  return joined ? <Room key={joined} code={joined} onLeave={leave} /> : <Door linked={linked} onEnter={enter} />;
}

function Door({ linked, onEnter }: { linked?: string; onEnter: (code: string) => void }) {
  const [name, setName] = useState(getDisplayName);
  const [code, setCode] = useState(linked ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const go = async (join: boolean) => {
    const problem = validateDisplayName(name);
    if (problem) return setError(problem);
    if (join && !CODE_RE.test(code)) return setError("The room code has six letters or numbers.");
    setError(null);
    setBusy(true);
    setDisplayName(name);
    const res = join ? { code, ...(await joinRewind(code, name.trim())) } : await createRewind(name.trim());
    setBusy(false);
    if (res.error || !res.code) return setError(res.error ?? "That did not work. Please try again.");
    onEnter(res.code);
  };
  const field =
    "mt-1.5 min-h-12 w-full rounded-md border border-input bg-card px-4 text-base text-foreground outline-none focus-visible:ring-2 focus-visible:ring-ring";

  return (
    <Frame>
      <form
        className="animate-screen"
        onSubmit={(e) => {
          e.preventDefault();
          void go(!!linked);
        }}
      >
        <h1 className="flex items-center gap-3 font-display text-7xl font-extrabold uppercase leading-[0.85] sm:text-8xl">
          Rewind 90
        </h1>
        <p className="mt-4 text-lg leading-relaxed">
          You and a friend replay one of {MATCHES.length} famous finals and semi-finals. Pick a side, plan in secret, change the ending.
        </p>

        <label className="mt-8 block text-[13px] font-semibold text-muted-foreground" htmlFor="name">Your name</label>
        <input id="name" value={name} maxLength={16} autoComplete="nickname" onChange={(e) => setName(e.target.value)} className={field} />

        {linked ? (
          <button disabled={busy} className="btn-gold mt-5 min-h-14 w-full rounded-md font-display text-2xl font-extrabold uppercase disabled:opacity-60">
            Join room {linked}
          </button>
        ) : (
          <button disabled={busy} className="btn-gold mt-5 min-h-14 w-full rounded-md font-display text-2xl font-extrabold uppercase disabled:opacity-60">
            Create a room
          </button>
        )}
        {error && <p role="alert" className="mt-3 text-sm text-destructive">{error}</p>}

        {!linked && (
          <div className="mt-8 border-t border-border pt-6">
            <label className="block text-[13px] font-semibold text-muted-foreground" htmlFor="code">Or join with a code</label>
            <div className="flex items-end gap-2">
              <input
                id="code"
                value={code}
                maxLength={6}
                autoCapitalize="characters"
                autoComplete="off"
                onChange={(e) => setCode(e.target.value.toUpperCase())}
                className={`${field} font-display text-2xl font-bold uppercase tracking-[0.12em]`}
              />
              <button type="button" disabled={busy || code.length < 6} onClick={() => void go(true)} className="btn-ghost-gold min-h-12 rounded-md px-6 text-sm font-semibold disabled:opacity-50">
                Join
              </button>
            </div>
          </div>
        )}
        <p className="mt-8 flex gap-6 text-sm">
          <Link to="/" className="inline-flex min-h-11 items-center text-muted-foreground underline underline-offset-4">Home</Link>
          <Link to="/versus" className="inline-flex min-h-11 items-center text-muted-foreground underline underline-offset-4">Draft modes</Link>
        </p>
      </form>
    </Frame>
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
  const tossing = view?.phase === "tactics" && view.toss && view.deadline !== null && view.deadline - serverNow() > TACTICS_MS;
  useEffect(() => {
    if (!tossing) return;
    const timer = setTimeout(() => tick((n) => n + 1), view!.deadline! - TACTICS_MS - serverNow() + 30);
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

  if (gone) {
    return (
      <Frame>
        <h1 className="font-display text-5xl font-extrabold uppercase leading-none">That room is gone</h1>
        <p role="alert" className="mt-3 text-base">{gone}</p>
        <button onClick={onLeave} className="btn-gold mt-6 min-h-12 rounded-md px-6 text-base font-bold">Back to Rewind 90</button>
      </Frame>
    );
  }
  if (!view) {
    return (
      <Frame>
        <p role="status" className="flex items-center gap-3 text-base">
          <Football size={22} /> {offline ? "Connection problem. Trying again…" : "Opening the room…"}
        </p>
      </Frame>
    );
  }
  const props = { view, send, serverNow, onLeave };
  if (view.phase === "lobby") return <Lobby {...props} />;
  if (view.phase === "pick") return <PickTeam {...props} />;
  if (view.phase === "tactics") return tossing ? <CoinToss view={view} /> : <Tactical key={round} {...props} />;
  if (view.phase === "done" && seenEnd === round && view.result) return <FullTime view={view} send={send} onLeave={onLeave} />;
  return (
    <Live key={round} view={view} film={film} send={send} serverNow={serverNow} ended={view.phase === "done"} onEnd={openEnd} offline={offline} />
  );
}
