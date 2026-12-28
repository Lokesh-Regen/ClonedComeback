# Auction XI simulation upgrade

Engine changes are gated behind `diagnostics.auction` on `simulateVersus` (see `src/game/auction/auctionSim.ts`). Classic, UCL, and Rewind paths are unchanged.

## Shipped in this release

- **Team rating** from card stats per **placed slot** (`auctionSlotRating` / `auctionStrengthOf`).
- **SHO vs REF** on chances; **15-minute blocks** with per-block seeds.
- **Trailing / red-card** chance modifiers (constants in `simConstants.ts`).
- **Simulated penalties** use taker SHO vs keeper REF (not nationality `teamScore`).
- **Half-time choice** (2p head-to-head and cup): 10s window, Attack / Balanced / Defend; synced via `mp_halftime` / local store (`0007_mp_halftime.sql`). Film pauses at 45′; second half re-simulated when both lock (or timeout → Balanced). Opponent choice hidden until lock.

## Database

Run once in Supabase: `drizzle/migrations/0007_mp_halftime.sql`.

## Calibration

Run `npx tsx scripts/calibrate-auction-sim.ts` (10k samples) after tuning `simConstants.ts`.