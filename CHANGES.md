# The Comeback: what changed (29 December 2026)

## How to use this copy

1. Copy these files over your own project folder. Work on a new branch so you can review the diff first.
2. Keep your own `.env`. It is not included here, and neither is `node_modules`.
3. Run `npm install`, then `npm run dev`.

4. **Before you deploy, update the database once.** Open the Supabase SQL editor and run the contents of `drizzle/migrations/0005_auction_seats.sql`. It adds five columns to `mp_rooms` and changes no existing data. Without it, two-player rooms still work, but three- and four-player rooms refuse to open and say why.
   For the new Rewind 90 mode, also run `drizzle/migrations/0006_rewind.sql` once. It adds one table, `mp_rewinds`, and touches nothing else. Without it, only Rewind 90 fails to open rooms.
   For the new Best XI mode, run `drizzle/migrations/0008_bestxi.sql` once. It adds one table, `mp_bestxi`. For half-time in online auctions, run `0007_mp_halftime.sql` if you have not yet.
5. Deploy as usual. Players only see these changes after that.

No packages were added.

## New mode: Best XI

- `/bestxi`, linked beside Rewind 90 on the home page and in the versus menu. Two players.
- The site draws a team for each player, always of the same kind: two leagues, two clubs or two countries. The host can also fix the kind.
- 25 teams: 4 leagues, 12 clubs and 9 countries, with 966 players from every generation. A player of several clubs is in each of them.
- Both draft at once on a split screen. Three cards of different positions, one tap, and he is in the eleven. A card whose position is taken says "Cannot pick". At least one card can always be picked. After 25 seconds the best card that fits is picked.
- There is no chemistry. What counts is each player's own ability and how the plan suits those eleven players; the planning screen shows a number for every plan.
- Club teams, countries and leagues each have their own card. Club cards show that club's badge; the others show the player's club today or "Retired".
- Rules are in `src/game/bestxi/`, screens in `src/components/bestxi/`. Players and ratings are one line each in `src/game/bestxi/players.ts`. Ratings and the six stats are our estimates.
- Who plays where today (`src/game/bestxi/now.ts`) comes from Wikipedia, December 2026.
- Photos are freely licensed, mostly from Wikimedia Commons; credits are in `public/assets/bestxi/players/ATTRIBUTION.md`. Players without a free photo get a neutral figure (`NO_PHOTO` in `pool.ts`); add a picture and remove the name to replace it.

## Smarter AI managers

- They now value each lot by what it adds to their own team, keep enough money for the positions still open, look at what is left in the auction, and push up the price of players a rival needs.
- Each manager has a style: some pay for stars, some for chemistry or value.
- Tested over many simulated auctions: they beat the old AI in 78% of matches.

## Half-time fix

- After half-time the match could jump by up to 7.5 seconds, because the second film chose other slow-motion moments than the first. Both halves now meet exactly at 45'.
- The game also stopped asking the server for half-time picks once they were in, and no longer rebuilds the match when nothing changed.

## Multiplayer AI & half-time (Dec 28 evening)

- **Play with AI:** per empty lobby seat **Add AI** (host only, before start). Auction AI bids on team strength/chemistry with budget reserves; draft AI optimises rating + chem.
- **Auction half-time:** broadcast uses first-half events only until picks lock, then re-simulates the second half (no preview spoiler / skip).
- **Auction AI:** bids only on the visible lot when it fits an empty position; places players in-position (prefers authored `slotGroup`), with stronger budget reserves.

## Auction XI engine (Dec 28)

- Match simulation for Auction only: card-stat team rating, 15-minute blocks, SHO vs REF chances, auction penalties, half-time picks (`diagnostics.auction`). See [docs/AUCTION_XI_SIM_UPGRADE.md](docs/AUCTION_XI_SIM_UPGRADE.md). Run `drizzle/migrations/0007_mp_halftime.sql` in Supabase for online half-time sync.

## New mode: Rewind 90

- `/rewind`, linked from the home page and the versus menu. Two players replay one of 39 famous finals and semi-finals from 2000 to 2026.
- Both pick a team; if they want the same one, a coin decides. Tactics and line-ups stay on the server until full time, so neither player can see the other's plan.
- The match is simulated on the server from formation, style, line-up, tiredness and substitutions. Five changes each.
- The weaker team gets part of the rating gap back, so both sides can win.
- Rules are in `src/game/rewind/`, screens in `src/components/rewind/`, the "butterfly effect" stories in `src/game/rewind/butterfly.ts`.
- Player ratings for the 2026 finals, Inter v Barcelona 2025 and Liverpool v Barcelona 2019 start from published match ratings. The others are estimates from what each player did in the match. `src/game/rewind/level.ts` turns that into the rating on screen and keeps stars at star level on a quiet night.
- Classic, UCL and auction rules are unchanged. The pitch drawing they use moved to `src/components/pitchArt.ts`.

## Auction for 3 and 4 players

- Three- and four-player rooms now really hold three and four people online. Before, only the local version did.
- **3 players:** a league. Everyone plays everyone once, so two matches each. Win 3 points, draw 1. Order: points, goal difference, goals scored, the match between the two teams, then better chances created (xG).
- **4 players:** a random draw, two semi-finals and a final. Level matches go to extra time and penalties.
- Everyone watches every match at the same moment, including players who are out. Reloading and joining with the same code brings you back to the current match.
- At the end the host can start a new auction with the same players.
- These games are not saved to the Hall of Rivals, which only knows one-against-one.
- The rules are in `src/game/auction/cup.ts`, the screens in `src/components/AuctionCup.tsx`.

## Auction fixes

- **Bids got lost or needed a second tap.** Every player's routine refresh also saved the auction, so it could overwrite a bid made a moment earlier. Now only real changes are saved, and never over a newer state. A bid shows at once, and tops the price that stands when it arrives.
- **Skip works again after a new bid.** If you skipped and someone then bids, press Skip again to end the countdown. With more than two players it ends when all the others have skipped.
- The highest bidder can no longer skip out of their own bid.
- The number of lots is gone from the menu and the lobby.

## Old pictures on phones

- Phones were told to keep every picture for a year, so they went on showing the old Lampard photo and the old silver card. Picture addresses now carry a version that changes with the files (`src/lib/asset.ts`, `vite.config.ts`), and pages are always checked for a newer version (`src/server.ts`).

## New look

- New colours, fonts and an animated goal on the home page.
- Game pages show a stadium at night, so the team sheet is the only pitch on screen.

## Auction XI cards

- Photos fill the frame; rating and position sit above the flag.
- The badge under the flag is the player's current club. No club shows "Retired" or "Free agent".
- Career clubs for all 110 players were checked against Wikipedia on 27 December 2026. This changes some chemistry links.
- Six FIFA-style stats on each card. They are estimates for display only and do not affect matches.
- Correct photos for Emiliano Martínez, Frank Lampard and David Beckham, plus 56 new club badges.
- Messi and Cristiano Ronaldo are both 93 overall in the auction. Classic and UCL ratings are unchanged.

## Live 2D match

- Every match plays on a small pitch, with slow motion for goals, saves, misses and red cards.
- Nickname goal calls are in `src/game/goalCalls.ts`; timing is in `src/game/matchFilm.ts`.
- It only replays the simulated result. The simulation itself is unchanged.

## Please check

- **Existing bug, not fixed:** in two-player matches outside the auction, a penalty scored live shows in the match score but is missing from the final result, so the wrong winner is possible. The result screen and saved record use the simulated score, which leaves live penalties out.
- **Image rights:** club badges are trademarks, and some are non-free images on Wikipedia. Sources are in `public/assets/clubs/ATTRIBUTION.md` and `public/assets/auction/portraits/ATTRIBUTION.md`.
- **Transfers:** current clubs (`now` in `src/game/auction/catalog.ts`) need updating after each transfer window.
- `npx tsc --noEmit` reports two errors in `src/game/auction/auction.test.ts`. They were there before these changes.
