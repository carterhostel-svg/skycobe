-- =============================================================================
-- SKYCOBE — LATEST SQL (run AFTER COMPLETE_SETUP.sql). Safe to run more than once.
-- Adds: hostels + rooms (host listings), booking link to hostels, support tickets
-- =============================================================================
BEGIN;

-- 1. Hostels (listings created by hosts)
CREATE TABLE IF NOT EXISTS public.hostels (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  manager_id uuid REFERENCES auth.users ON DELETE CASCADE,
  name text NOT NULL,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.hostels ADD COLUMN IF NOT EXISTS description text;
ALTER TABLE public.hostels ADD COLUMN IF NOT EXISTS digital_address text;
ALTER TABLE public.hostels ADD COLUMN IF NOT EXISTS location text;
ALTER TABLE public.hostels ADD COLUMN IF NOT EXISTS amenities text[];
ALTER TABLE public.hostels ADD COLUMN IF NOT EXISTS policies text;
ALTER TABLE public.hostels ADD COLUMN IF NOT EXISTS video_url text;
ALTER TABLE public.hostels ADD COLUMN IF NOT EXISTS image_url text;
ALTER TABLE public.hostels ADD COLUMN IF NOT EXISTS image_360_url text;
ALTER TABLE public.hostels ADD COLUMN IF NOT EXISTS lat double precision;
ALTER TABLE public.hostels ADD COLUMN IF NOT EXISTS lng double precision;

-- 2. Rooms (room types inside a hostel)
CREATE TABLE IF NOT EXISTS public.rooms (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  hostel_id uuid NOT NULL REFERENCES public.hostels(id) ON DELETE CASCADE,
  room_type text NOT NULL,
  price numeric NOT NULL DEFAULT 0,
  created_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.rooms ADD COLUMN IF NOT EXISTS capacity integer DEFAULT 1;
ALTER TABLE public.rooms ADD COLUMN IF NOT EXISTS quantity integer DEFAULT 1;
ALTER TABLE public.rooms ADD COLUMN IF NOT EXISTS image_url text;
ALTER TABLE public.rooms ADD COLUMN IF NOT EXISTS pricing_tag text;
CREATE INDEX IF NOT EXISTS rooms_hostel_idx ON public.rooms (hostel_id);

-- 3. Security: everyone can read listings, only the owner can change them
ALTER TABLE public.hostels ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.rooms ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Allow public read access on hostels" ON public.hostels;
CREATE POLICY "Allow public read access on hostels" ON public.hostels FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow authenticated insert on hostels" ON public.hostels;
CREATE POLICY "Allow authenticated insert on hostels" ON public.hostels FOR INSERT TO authenticated WITH CHECK (auth.uid() = manager_id);
DROP POLICY IF EXISTS "Allow creator update on hostels" ON public.hostels;
CREATE POLICY "Allow creator update on hostels" ON public.hostels FOR UPDATE TO authenticated USING (auth.uid() = manager_id);
DROP POLICY IF EXISTS "Allow creator delete on hostels" ON public.hostels;
CREATE POLICY "Allow creator delete on hostels" ON public.hostels FOR DELETE TO authenticated USING (auth.uid() = manager_id);

DROP POLICY IF EXISTS "Allow public read access on rooms" ON public.rooms;
CREATE POLICY "Allow public read access on rooms" ON public.rooms FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow manager full access on rooms" ON public.rooms;
CREATE POLICY "Allow manager full access on rooms" ON public.rooms FOR ALL TO authenticated
  USING (hostel_id IN (SELECT id FROM public.hostels WHERE manager_id = auth.uid()))
  WITH CHECK (hostel_id IN (SELECT id FROM public.hostels WHERE manager_id = auth.uid()));

GRANT SELECT ON public.hostels, public.rooms TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON public.hostels, public.rooms TO authenticated;
GRANT ALL ON public.hostels, public.rooms TO service_role;

-- 4. Link bookings to hostels so hosts can see their reservations
ALTER TABLE public.bookings ADD COLUMN IF NOT EXISTS hostel_id uuid REFERENCES public.hostels(id) ON DELETE SET NULL;
ALTER TABLE public.bookings ALTER COLUMN property_id DROP NOT NULL;
CREATE INDEX IF NOT EXISTS bookings_hostel_idx ON public.bookings (hostel_id);

DROP POLICY IF EXISTS "hosts read bookings for their hostels" ON public.bookings;
CREATE POLICY "hosts read bookings for their hostels" ON public.bookings FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.hostels h WHERE h.id = bookings.hostel_id AND h.manager_id = auth.uid()));

-- 5. Support tickets (Help & Support form)
CREATE TABLE IF NOT EXISTS public.support_tickets (
  id          uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  ref         text UNIQUE NOT NULL,
  user_id     uuid REFERENCES auth.users ON DELETE SET NULL,
  name        text,
  email       text NOT NULL,
  topic       text NOT NULL,
  booking_ref text,
  message     text NOT NULL,
  status      text NOT NULL DEFAULT 'open',
  created_at  timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX IF NOT EXISTS support_tickets_user_idx  ON public.support_tickets (user_id, created_at DESC);
CREATE INDEX IF NOT EXISTS support_tickets_email_idx ON public.support_tickets (email, created_at DESC);
ALTER TABLE public.support_tickets ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "own tickets read" ON public.support_tickets;
CREATE POLICY "own tickets read" ON public.support_tickets FOR SELECT USING (auth.uid() = user_id);
GRANT SELECT ON public.support_tickets TO authenticated;
GRANT ALL ON public.support_tickets TO service_role;

COMMIT;
