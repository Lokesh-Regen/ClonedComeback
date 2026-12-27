-- Auction XI for 3 and 4 players: room size and the two extra seats.
-- Safe to run more than once, and it changes no existing data.
ALTER TABLE public.mp_rooms
  ADD COLUMN IF NOT EXISTS auction_player_count integer NOT NULL DEFAULT 2,
  ADD COLUMN IF NOT EXISTS seat2_device uuid,
  ADD COLUMN IF NOT EXISTS seat2_name text,
  ADD COLUMN IF NOT EXISTS seat3_device uuid,
  ADD COLUMN IF NOT EXISTS seat3_name text;

-- Let the API see the new columns straight away.
NOTIFY pgrst, 'reload schema';
