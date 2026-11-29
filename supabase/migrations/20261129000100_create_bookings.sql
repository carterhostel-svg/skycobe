-- Student reservations, readable/updatable by the host who owns the hostel.
CREATE TABLE IF NOT EXISTS public.bookings (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  hostel_id uuid NOT NULL REFERENCES public.hostels(id) ON DELETE CASCADE,
  student_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  booking_ref text NOT NULL,
  room_type text,
  semester text,
  check_in_date text,
  total_price numeric DEFAULT 0,
  deposit_paid numeric DEFAULT 0,
  student_name text,
  student_id_number text,
  student_phone text,
  status text NOT NULL DEFAULT 'Confirmed' CHECK (status IN ('Confirmed', 'Pending Review', 'Checked In')),
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS bookings_hostel_idx ON public.bookings (hostel_id);
CREATE INDEX IF NOT EXISTS bookings_student_idx ON public.bookings (student_id);

ALTER TABLE public.bookings ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Students read own bookings" ON public.bookings FOR SELECT
  USING (student_id = auth.uid());

CREATE POLICY "Hosts read bookings for their hostels" ON public.bookings FOR SELECT
  USING (EXISTS (SELECT 1 FROM public.hostels h WHERE h.id = bookings.hostel_id AND h.manager_id = auth.uid()));

CREATE POLICY "Students create own bookings" ON public.bookings FOR INSERT
  WITH CHECK (student_id = auth.uid());

CREATE POLICY "Hosts update bookings for their hostels" ON public.bookings FOR UPDATE
  USING (EXISTS (SELECT 1 FROM public.hostels h WHERE h.id = bookings.hostel_id AND h.manager_id = auth.uid()));

CREATE POLICY "Students delete own bookings" ON public.bookings FOR DELETE
  USING (student_id = auth.uid());
