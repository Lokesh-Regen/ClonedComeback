-- Auction XI: allow mode + persist auction state (jsonb).
ALTER TABLE public.mp_rooms DROP CONSTRAINT IF EXISTS mp_rooms_mode_check;
ALTER TABLE public.mp_rooms
  ADD CONSTRAINT mp_rooms_mode_check CHECK (mode IN ('classic', 'ucl', 'auction'));

CREATE TABLE IF NOT EXISTS public.mp_auctions (
  room_id uuid NOT NULL REFERENCES public.mp_rooms(id) ON DELETE CASCADE,
  generation integer NOT NULL,
  state jsonb NOT NULL,
  updated_at timestamptz NOT NULL DEFAULT now(),
  PRIMARY KEY (room_id, generation)
);

GRANT ALL ON public.mp_auctions TO service_role;
ALTER TABLE public.mp_auctions ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Trusted service manages auctions" ON public.mp_auctions;
CREATE POLICY "Trusted service manages auctions" ON public.mp_auctions
  FOR ALL TO service_role USING (true) WITH CHECK (true);

DROP FUNCTION IF EXISTS public.mp_create_room(uuid, text, text, text);

CREATE OR REPLACE FUNCTION public.mp_create_room(
  _device uuid,
  _name text,
  _code text,
  _mode text DEFAULT 'classic'
)
RETURNS json
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_code text := upper(trim(_code));
  v_name text := trim(_name);
  v_mode text := coalesce(_mode, 'classic');
  v_room public.mp_rooms%ROWTYPE;
BEGIN
  IF v_mode NOT IN ('classic', 'ucl', 'auction') THEN
    v_mode := 'classic';
  END IF;
  IF v_code !~ '^[A-Z0-9]{6}$' THEN
    RETURN json_build_object('status', 'error', 'message', 'Unable to create room. Please try again.');
  END IF;
  IF EXISTS (SELECT 1 FROM public.mp_rooms r WHERE r.code = v_code AND r.status <> 'closed') THEN
    RETURN json_build_object('status', 'taken', 'message', 'Unable to create room. Please try again.');
  END IF;
  INSERT INTO public.mp_rooms (code, host_device, host_name, mode)
  VALUES (v_code, _device, left(v_name, 16), v_mode)
  RETURNING * INTO v_room;
  RETURN json_build_object('status', 'ok', 'room', row_to_json(v_room));
END;
$$;

REVOKE EXECUTE ON FUNCTION public.mp_create_room(uuid, text, text, text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.mp_create_room(uuid, text, text, text) TO service_role;
