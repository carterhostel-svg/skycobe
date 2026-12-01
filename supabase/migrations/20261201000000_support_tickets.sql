-- Support requests sent from the Help & Support page. Run in the Supabase SQL editor. Safe to re-run.
create table if not exists public.support_tickets (
  id          uuid primary key default gen_random_uuid(),
  ref         text unique not null,
  user_id     uuid references auth.users on delete set null,
  name        text,
  email       text not null,
  topic       text not null,
  booking_ref text,
  message     text not null,
  status      text not null default 'open',
  created_at  timestamptz not null default now()
);
create index if not exists support_tickets_user_idx  on public.support_tickets (user_id, created_at desc);
create index if not exists support_tickets_email_idx on public.support_tickets (email, created_at desc);

alter table public.support_tickets enable row level security;

-- People can read their own requests; every write goes through the server (service role).
drop policy if exists "own tickets read" on public.support_tickets;
create policy "own tickets read" on public.support_tickets for select using (auth.uid() = user_id);

grant select on public.support_tickets to authenticated;
grant all on public.support_tickets to service_role;
