-- Rewind 90: one row per two-player room, state kept as jsonb.
-- A new table only. Safe to run more than once, and it changes no existing data.
CREATE TABLE IF NOT EXISTS public.mp_rewinds (
  code text PRIMARY KEY CHECK (code ~ '^[A-Z0-9]{6}$'),
  state jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.mp_rewinds TO service_role;
ALTER TABLE public.mp_rewinds ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Trusted service manages rewinds" ON public.mp_rewinds;
CREATE POLICY "Trusted service manages rewinds" ON public.mp_rewinds
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Let the API see the new table straight away.
NOTIFY pgrst, 'reload schema';
