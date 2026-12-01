-- Hosts decide their own extra fees (e.g. generator & water deposit). Stored as [{ "label": "...", "amount": 350 }].
alter table public.hostels add column if not exists utility_fees jsonb not null default '[]'::jsonb;

-- Booking extras: student's gender (for room allocation) and the host's share of the total.
alter table public.bookings add column if not exists gender text check (gender in ('male', 'female'));
alter table public.bookings add column if not exists host_amount numeric;
