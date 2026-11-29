-- Additive only: lets hosts see paid reservations for the hostels they own.
-- Does not change how the payment server writes bookings.
alter table public.bookings add column if not exists hostel_id uuid references public.hostels(id) on delete set null;
alter table public.bookings alter column property_id drop not null;
create index if not exists bookings_hostel_idx on public.bookings (hostel_id);

drop policy if exists "hosts read bookings for their hostels" on public.bookings;
create policy "hosts read bookings for their hostels" on public.bookings for select
  using (exists (select 1 from public.hostels h where h.id = bookings.hostel_id and h.manager_id = auth.uid()));
