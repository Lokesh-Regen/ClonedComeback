-- Auction XI half-time choices (2p head-to-head and cup fixtures).

CREATE TABLE IF NOT EXISTS public.mp_halftime (
  room_id uuid NOT NULL REFERENCES public.mp_rooms(id) ON DELETE CASCADE,
  generation integer NOT NULL,
  match_key text NOT NULL DEFAULT 'h2h',
  opened_at timestamptz,
  PRIMARY KEY (room_id, generation, match_key)
);

CREATE TABLE IF NOT EXISTS public.mp_halftime_choices (
  room_id uuid NOT NULL,
  generation integer NOT NULL,
  match_key text NOT NULL DEFAULT 'h2h',
  side text NOT NULL CHECK (side IN ('host', 'guest', 'seat2', 'seat3')),
  choice text NOT NULL CHECK (choice IN ('attack', 'balanced', 'defend')),
  created_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (room_id, generation, match_key, side),
  FOREIGN KEY (room_id, generation, match_key) REFERENCES public.mp_halftime(room_id, generation, match_key) ON DELETE CASCADE
);

GRANT ALL ON public.mp_halftime TO service_role;
GRANT ALL ON public.mp_halftime_choices TO service_role;
ALTER TABLE public.mp_halftime ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.mp_halftime_choices ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Trusted service manages halftime" ON public.mp_halftime;
CREATE POLICY "Trusted service manages halftime" ON public.mp_halftime
  FOR ALL TO service_role USING (true) WITH CHECK (true);
DROP POLICY IF EXISTS "Trusted service manages halftime choices" ON public.mp_halftime_choices;
CREATE POLICY "Trusted service manages halftime choices" ON public.mp_halftime_choices
  FOR ALL TO service_role USING (true) WITH CHECK (true);