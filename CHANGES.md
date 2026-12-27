# The Comeback: what changed (27 December 2026)

## How to use this copy

1. Copy these files over your own project folder. Work on a new branch so you can review the diff first.
2. Keep your own `.env`. It is not included here, and neither is `node_modules`.
3. Run `npm install`, then `npm run dev`.

No packages or database migrations were added.

## New look

- New colours, fonts and an animated goal on the home page.
- Game pages show a stadium at night, so the team sheet is the only pitch on screen.

## Auction XI cards

- Photos fill the frame; rating and position sit above the flag.
- The badge under the flag is the player's current club. No club shows "Retired" or "Free agent".
- Career clubs for all 110 players were checked against Wikipedia on 27 December 2026. This changes some chemistry links.
- Six FIFA-style stats on each card. They are estimates for display only and do not affect matches.
- Correct photos for Emiliano Martínez, Frank Lampard and David Beckham, plus 56 new club badges.
- Messi is 93 overall in the auction (was 92). Classic and UCL ratings are unchanged.

## Live 2D match

- Every match plays on a small pitch, with slow motion for goals, saves, misses and red cards.
- Nickname goal calls are in `src/game/goalCalls.ts`; timing is in `src/game/matchFilm.ts`.
- It only replays the simulated result. The simulation itself is unchanged.

## Please check

- **Existing bug, not fixed:** in two-player matches outside the auction, a penalty scored live shows in the match score but is missing from the final result, so the wrong winner is possible. The result screen and saved record use the simulated score, which leaves live penalties out.
- **Image rights:** club badges are trademarks, and some are non-free images on Wikipedia. Sources are in `public/assets/clubs/ATTRIBUTION.md` and `public/assets/auction/portraits/ATTRIBUTION.md`.
- **Transfers:** current clubs (`now` in `src/game/auction/catalog.ts`) need updating after each transfer window.
- `npx tsc --noEmit` reports two errors in `src/game/auction/auction.test.ts`. They were there before these changes.
