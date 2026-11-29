-- Bookings, payments and notifications (Paystack + Resend). Run in Supabase SQL editor.
create table if not exists public.bookings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  property_id int not null, property_name text, property_loc text, property_img text,
  room_type text, semester text, student_name text, student_id text, student_phone text,
  total_amount numeric not null, status text not null default 'Pending Payment',
  booking_ref text unique, check_in_date text default '28 Aug 2026',
  created_at timestamptz not null default now()
);
create table if not exists public.payments (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  booking_id uuid references public.bookings on delete set null,
  reference text unique not null, amount numeric not null, currency text default 'GHS',
  status text not null default 'pending', channel text, paid_at timestamptz,
  created_at timestamptz not null default now()
);
create table if not exists public.notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users on delete cascade,
  type text not null default 'system', title text not null, message text not null,
  is_read boolean not null default false, created_at timestamptz not null default now()
);
create index if not exists notifications_user_idx on public.notifications (user_id, created_at desc);

alter table public.bookings enable row level security;
alter table public.payments enable row level security;
alter table public.notifications enable row level security;

-- Users can only READ their own bookings/payments. All writes go through the server (service role).
drop policy if exists "own bookings read" on public.bookings;
create policy "own bookings read" on public.bookings for select using (auth.uid() = user_id);
drop policy if exists "own payments read" on public.payments;
create policy "own payments read" on public.payments for select using (auth.uid() = user_id);
drop policy if exists "own notifications read" on public.notifications;
create policy "own notifications read" on public.notifications for select using (auth.uid() = user_id);
drop policy if exists "own notifications mark read" on public.notifications;
create policy "own notifications mark read" on public.notifications for update using (auth.uid() = user_id) with check (auth.uid() = user_id);
drop policy if exists "own notifications delete" on public.notifications;
create policy "own notifications delete" on public.notifications for delete using (auth.uid() = user_id);
