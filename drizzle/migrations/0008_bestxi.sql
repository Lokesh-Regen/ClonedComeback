-- Best XI: one row per two-player room, state kept as jsonb.
-- A new table only. Safe to run more than once, and it changes no existing data.
CREATE TABLE IF NOT EXISTS public.mp_bestxi (
  code text PRIMARY KEY CHECK (code ~ '^[A-Z0-9]{6}$'),
  state jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now()
);

GRANT ALL ON public.mp_bestxi TO service_role;
ALTER TABLE public.mp_bestxi ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Trusted service manages best xi rooms" ON public.mp_bestxi;
CREATE POLICY "Trusted service manages best xi rooms" ON public.mp_bestxi
  FOR ALL TO service_role USING (true) WITH CHECK (true);

-- Let the API see the new table straight away.
NOTIFY pgrst, 'reload schema';
