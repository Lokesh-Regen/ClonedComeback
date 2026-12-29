import { Link } from "@tanstack/react-router";
import { useCallback, useEffect, useState, type ReactNode } from "react";
import { Football } from "@/components/Football";
import { Frame } from "@/components/rewind/bits";
import { CODE_RE } from "@/game/rewind/room";
import { getDisplayName, setDisplayName, validateDisplayName } from "@/lib/multiplayer";

/** The way in and out of a two-player room, the same for Rewind 90 and Best XI. */

export const roomSearch = (s: Record<string, unknown>): { room?: string } => {
  const room = String(s.room ?? "").toUpperCase();
  return CODE_RE.test(room) ? { room } : {};
};

/** Remembers the room this tab has joined, so a reload goes straight back in. */
export function useJoinedRoom(
  key: string,
  linked: string | undefined,
  show: (code?: string) => void,
) {
  const [joined, setJoined] = useState<string | null>(null);
  const [ready, setReady] = useState(false);
  useEffect(() => {
    if (linked && sessionStorage.getItem(key) === linked) setJoined(linked);
    setReady(true);
  }, [key, linked]);
  const enter = (code: string) => {
    sessionStorage.setItem(key, code);
    setJoined(code);
    show(code);
  };
  const leave = useCallback(() => {
    sessionStorage.removeItem(key);
    setJoined(null);
    show();
  }, [key, show]);
  return { joined, ready, enter, leave };
}

/** Opening, or gone for good. */
export function RoomStatus({
  gone,
  offline,
  back,
  onLeave,
}: {
  gone?: string | null;
  offline: boolean;
  back: string;
  onLeave: () => void;
}) {
  if (gone) {
    return (
      <Frame>
        <h1 className="font-display text-5xl font-extrabold uppercase leading-none">
          That room is gone
        </h1>
        <p role="alert" className="mt-3 text-base">
          {gone}
        </p>
        <button
          onClick={onLeave}
          className="btn-gold mt-6 min-h-12 rounded-md px-6 text-base font-bold"
        >
          Back to {back}
        </button>
      </Frame>
    );
  }
  return (
    <Frame>
      <p role="status" className="flex items-center gap-3 text-base">
        <Football size={22} /> {offline ? "Connection problem. Trying again…" : "Opening the room…"}
      </p>
    </Frame>
  );
}

/** Waiting for a friend: the code, the link and who is here. The host's choices come as children. */
export function RoomLobby({
  title,
  invite,
  code,
  seat,
  names,
  startLabel,
  start,
  onLeave,
  children,
}: {
  title: string;
  invite: string;
  code: string;
  seat: number;
  names: readonly (string | null)[];
  startLabel: string;
  start: () => Promise<string | undefined>;
  onLeave: () => void;
  children: (setError: (e?: string) => void) => ReactNode;
}) {
  const [copied, setCopied] = useState(false);
  const [error, setError] = useState<string>();
  const [busy, setBusy] = useState(false);
  const full = names[1] !== null;
  const link = `${window.location.origin}${window.location.pathname}?room=${code}`;

  const copy = async () => {
    await navigator.clipboard.writeText(link).catch(() => undefined);
    setCopied(true);
  };
  const share = async () => {
    if (!navigator.share) return copy();
    await navigator
      .share({ title, text: `${invite} Room ${code}`, url: link })
      .catch(() => undefined);
  };
  return (
    <Frame>
      <div className="animate-screen">
        <h1 className="font-display text-5xl font-extrabold uppercase leading-none">{title}</h1>
        <p className="mt-6 text-[13px] font-semibold text-muted-foreground">Room code</p>
        <p className="font-display text-6xl font-extrabold leading-none tracking-[0.12em] text-gold">
          {code}
        </p>
        <div className="mt-5 grid grid-cols-2 gap-3">
          <button
            onClick={() => void copy()}
            className="btn-ghost-gold min-h-12 rounded-md text-sm font-semibold"
          >
            {copied ? "Link copied" : "Copy the link"}
          </button>
          <button
            onClick={() => void share()}
            className="btn-ghost-gold min-h-12 rounded-md text-sm font-semibold"
          >
            Share
          </button>
        </div>

        <ul className="mt-8 divide-y divide-border rounded-lg border border-border bg-panel">
          {[0, 1].map((i) => (
            <li key={i} className="flex min-h-14 items-center justify-between px-4">
              <span
                className={`font-display text-2xl font-bold ${names[i] ? "" : "text-muted-foreground"}`}
              >
                {names[i] ?? "Waiting for player 2"}
              </span>
              {i === seat && <span className="text-[13px] text-muted-foreground">You</span>}
            </li>
          ))}
        </ul>

        {seat === 0 ? (
          <>
            {children(setError)}
            <button
              disabled={!full || busy}
              onClick={() => {
                setBusy(true);
                void start().then((e) => {
                  setError(e);
                  setBusy(false);
                });
              }}
              className="btn-gold mt-4 min-h-14 w-full rounded-md font-display text-2xl font-extrabold uppercase disabled:opacity-40"
            >
              {full ? startLabel : "Waiting for player 2"}
            </button>
          </>
        ) : (
          <p className="mt-6 text-sm text-foreground/90">{names[0]} starts the match.</p>
        )}
        {error && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {error}
          </p>
        )}
        <button
          onClick={onLeave}
          className="mt-6 min-h-11 text-sm text-muted-foreground underline underline-offset-4"
        >
          Leave room
        </button>
      </div>
    </Frame>
  );
}

/** Name, then a new room or a friend's code. */
export function RoomDoor({
  title,
  text,
  linked,
  create,
  join,
  onEnter,
}: {
  title: string;
  text: string;
  linked?: string;
  create: (name: string) => Promise<{ code?: string; error?: string }>;
  join: (code: string, name: string) => Promise<{ error?: string }>;
  onEnter: (code: string) => void;
}) {
  const [name, setName] = useState(getDisplayName);
  const [code, setCode] = useState(linked ?? "");
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const go = async (joining: boolean) => {
    const problem = validateDisplayName(name);
    if (problem) return setError(problem);
    if (joining && !CODE_RE.test(code))
      return setError("The room code has six letters or numbers.");
    setError(null);
    setBusy(true);
    setDisplayName(name);
    const res = joining ? { code, ...(await join(code, name.trim())) } : await create(name.trim());
    setBusy(false);
    if (res.error || !res.code)
      return setError(res.error ?? "That did not work. Please try again.");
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
          {title}
        </h1>
        <p className="mt-4 text-lg leading-relaxed">{text}</p>

        <label
          className="mt-8 block text-[13px] font-semibold text-muted-foreground"
          htmlFor="name"
        >
          Your name
        </label>
        <input
          id="name"
          value={name}
          maxLength={16}
          autoComplete="nickname"
          onChange={(e) => setName(e.target.value)}
          className={field}
        />

        {linked ? (
          <button
            disabled={busy}
            className="btn-gold mt-5 min-h-14 w-full rounded-md font-display text-2xl font-extrabold uppercase disabled:opacity-60"
          >
            Join room {linked}
          </button>
        ) : (
          <button
            disabled={busy}
            className="btn-gold mt-5 min-h-14 w-full rounded-md font-display text-2xl font-extrabold uppercase disabled:opacity-60"
          >
            Create a room
          </button>
        )}
        {error && (
          <p role="alert" className="mt-3 text-sm text-destructive">
            {error}
          </p>
        )}

        {!linked && (
          <div className="mt-8 border-t border-border pt-6">
            <label className="block text-[13px] font-semibold text-muted-foreground" htmlFor="code">
              Or join with a code
            </label>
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
              <button
                type="button"
                disabled={busy || code.length < 6}
                onClick={() => void go(true)}
                className="btn-ghost-gold min-h-12 rounded-md px-6 text-sm font-semibold disabled:opacity-50"
              >
                Join
              </button>
            </div>
          </div>
        )}
        <p className="mt-8 flex gap-6 text-sm">
          <Link
            to="/"
            className="inline-flex min-h-11 items-center text-muted-foreground underline underline-offset-4"
          >
            Home
          </Link>
          <Link
            to="/versus"
            className="inline-flex min-h-11 items-center text-muted-foreground underline underline-offset-4"
          >
            Draft modes
          </Link>
        </p>
      </form>
    </Frame>
  );
}
