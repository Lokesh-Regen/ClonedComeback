# Auction XI simulation upgrade

Engine changes are gated behind `diagnostics.auction` on `simulateVersus` (see `src/game/auction/auctionSim.ts`). Classic, UCL, and Rewind paths are unchanged.

## Shipped in this release

- **Team rating** from card stats per **placed slot** (`auctionSlotRating` / `auctionStrengthOf`).
- **SHO vs REF** on chances; **15-minute blocks** with per-block seeds.
- **Trailing / red-card** chance modifiers (constants in `simConstants.ts`).
- **Simulated penalties** use taker SHO vs keeper REF (not nationality `teamScore`).
- Default **half-time mood: Balanced** until live pick UI sync lands.

## Half-time choice (next: 2p + cup)

- 10s pick window; Attack / Balanced / Defend (see spec in chat / plan).
- First half (blocks 0–2) must not depend on choices.
- Sync via room-scoped storage (mirroring shootout), including cup `matchIndex`.
- Cup schedule may need deferred result resolution once picks are live.

## Calibration

Run `npx tsx scripts/calibrate-auction-sim.ts` (10k samples) after tuning `simConstants.ts`.