-- =============================================================================
-- SKYCOBE — COMPLETE DATABASE SETUP (safe to run more than once)
-- Supabase → SQL Editor → New query → paste ALL of this → Run
-- Creates: profiles (+ signup trigger), storage buckets, property_reviews,
--          bookings, payments, notifications (+ live updates)
-- =============================================================================

BEGIN;

-- 0. Profiles table (created first so everything below can rely on it)
CREATE TABLE IF NOT EXISTS public.profiles (
  id uuid REFERENCES auth.users ON DELETE CASCADE NOT NULL PRIMARY KEY,
  email text,
  full_name text,
  first_name text,
  last_name text,
  phone text,
  role text DEFAULT 'student',
  account_type text DEFAULT 'student',
  owner_type text,
  university text,
  student_id text,
  level text,
  bio text,
  avatar_url text,
  cover_url text,
  verified boolean DEFAULT false,
  onboarding_completed boolean DEFAULT false,
  created_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL
);
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS student_id text;

-- 1. Ensure required columns exist on public.profiles
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS bio text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS avatar_url text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS cover_url text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS role text DEFAULT 'student';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS account_type text DEFAULT 'student';
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS owner_type text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS onboarding_completed boolean DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS phone text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS university text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS level text;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS verified boolean DEFAULT false;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS created_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL;
ALTER TABLE public.profiles ADD COLUMN IF NOT EXISTS updated_at timestamp with time zone DEFAULT timezone('utc'::text, now()) NOT NULL;

-- 2. Enable Row Level Security and configure safe policies
ALTER TABLE public.profiles ENABLE ROW LEVEL SECURITY;

DROP POLICY IF EXISTS "Public profiles are viewable by everyone" ON public.profiles;
CREATE POLICY "Public profiles are viewable by everyone"
ON public.profiles FOR SELECT
USING (true);

DROP POLICY IF EXISTS "Users can insert their own profile" ON public.profiles;
CREATE POLICY "Users can insert their own profile"
ON public.profiles FOR INSERT
TO authenticated
WITH CHECK (auth.uid() = id);

DROP POLICY IF EXISTS "Users can update their own profile" ON public.profiles;
CREATE POLICY "Users can update their own profile"
ON public.profiles FOR UPDATE
TO authenticated
USING (auth.uid() = id);

-- Permissions
GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON TABLE public.profiles TO postgres, service_role;
GRANT SELECT, INSERT, UPDATE ON TABLE public.profiles TO authenticated;
GRANT SELECT ON TABLE public.profiles TO anon;

-- 3. Bulletproof Trigger Function to create profile on sign up without errors
CREATE OR REPLACE FUNCTION public.handle_new_user()
RETURNS trigger 
LANGUAGE plpgsql 
SECURITY DEFINER
SET search_path = public, auth
AS $$
DECLARE
  v_first_name text;
  v_last_name text;
  v_full_name text;
  v_avatar_url text;
  v_role text;
  v_onboarding_done boolean;
BEGIN
  -- Extract full name safely from Google OAuth or standard email/password metadata
  v_full_name := COALESCE(
    new.raw_user_meta_data->>'full_name',
    new.raw_user_meta_data->>'name',
    CONCAT_WS(' ', new.raw_user_meta_data->>'first_name', new.raw_user_meta_data->>'last_name'),
    CONCAT_WS(' ', new.raw_user_meta_data->>'given_name', new.raw_user_meta_data->>'family_name')
  );

  v_first_name := COALESCE(
    new.raw_user_meta_data->>'first_name',
    new.raw_user_meta_data->>'given_name',
    split_part(v_full_name, ' ', 1)
  );

  v_last_name := COALESCE(
    new.raw_user_meta_data->>'last_name',
    new.raw_user_meta_data->>'family_name',
    CASE 
      WHEN position(' ' in v_full_name) > 0 
      THEN substring(v_full_name from position(' ' in v_full_name) + 1)
      ELSE NULL 
    END
  );

  -- Avatar URL
  v_avatar_url := COALESCE(
    new.raw_user_meta_data->>'avatar_url',
    new.raw_user_meta_data->>'picture'
  );

  -- Role: prioritizes role, account_type or defaults to 'student'
  v_role := COALESCE(
    new.raw_user_meta_data->>'role',
    new.raw_user_meta_data->>'account_type',
    'student'
  );

  v_onboarding_done := COALESCE(
    (new.raw_user_meta_data->>'onboarding_completed')::boolean,
    false
  );

  INSERT INTO public.profiles (
    id,
    email,
    full_name,
    first_name,
    last_name,
    phone,
    role,
    account_type,
    onboarding_completed,
    university,
    level,
    avatar_url,
    created_at,
    updated_at
  )
  VALUES (
    new.id,
    new.email,
    v_full_name,
    v_first_name,
    v_last_name,
    new.raw_user_meta_data->>'phone',
    v_role,
    v_role,
    v_onboarding_done,
    new.raw_user_meta_data->>'university',
    new.raw_user_meta_data->>'level',
    v_avatar_url,
    now(),
    now()
  )
  ON CONFLICT (id) DO UPDATE SET
    full_name            = COALESCE(EXCLUDED.full_name, profiles.full_name),
    first_name           = COALESCE(EXCLUDED.first_name, profiles.first_name),
    last_name            = COALESCE(EXCLUDED.last_name, profiles.last_name),
    email                = COALESCE(EXCLUDED.email, profiles.email),
    avatar_url           = COALESCE(EXCLUDED.avatar_url, profiles.avatar_url),
    role                 = COALESCE(EXCLUDED.role, profiles.role),
    account_type         = COALESCE(EXCLUDED.account_type, profiles.account_type),
    onboarding_completed = COALESCE(EXCLUDED.onboarding_completed, profiles.onboarding_completed),
    updated_at           = now();

  RETURN new;
EXCEPTION
  WHEN others THEN
    -- Prevent signup failure even if profile insert encounters an edge case
    RAISE WARNING 'handle_new_user exception for user %: %', new.id, SQLERRM;
    RETURN new;
END;
$$;

-- Ensure auth trigger is attached
DROP TRIGGER IF EXISTS on_auth_user_created ON auth.users;
CREATE TRIGGER on_auth_user_created
  AFTER INSERT ON auth.users
  FOR EACH ROW EXECUTE FUNCTION public.handle_new_user();

-- 4. Configure Storage Buckets for Profile & Hostel Media
INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'profile-media',
    'profile-media',
    true,
    10485760, -- 10MB
    ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif']
)
ON CONFLICT (id) DO UPDATE SET public = true;

INSERT INTO storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
VALUES (
    'property-media',
    'property-media',
    true,
    15728640, -- 15MB
    ARRAY['image/jpeg', 'image/jpg', 'image/png', 'image/webp', 'image/gif', 'video/mp4']
)
ON CONFLICT (id) DO UPDATE SET public = true;

INSERT INTO storage.buckets (id, name, public)
VALUES ('hostel-media', 'hostel-media', true)
ON CONFLICT (id) DO UPDATE SET public = true;

-- 5. Storage RLS policies
DROP POLICY IF EXISTS "Public can view profile-media" ON storage.objects;
CREATE POLICY "Public can view profile-media"
ON storage.objects FOR SELECT
USING (bucket_id IN ('profile-media', 'property-media', 'hostel-media'));

DROP POLICY IF EXISTS "Authenticated users can upload media" ON storage.objects;
CREATE POLICY "Authenticated users can upload media"
ON storage.objects FOR INSERT
TO authenticated
WITH CHECK (bucket_id IN ('profile-media', 'property-media', 'hostel-media'));

DROP POLICY IF EXISTS "Users can update media" ON storage.objects;
CREATE POLICY "Users can update media"
ON storage.objects FOR UPDATE
TO authenticated
USING (bucket_id IN ('profile-media', 'property-media', 'hostel-media'));

DROP POLICY IF EXISTS "Users can delete media" ON storage.objects;
CREATE POLICY "Users can delete media"
ON storage.objects FOR DELETE
TO authenticated
USING (bucket_id IN ('profile-media', 'property-media', 'hostel-media'));


-- 6. Property reviews (does NOT delete existing reviews)
CREATE TABLE IF NOT EXISTS public.property_reviews (
  id uuid DEFAULT gen_random_uuid() PRIMARY KEY,
  property_id text NOT NULL,
  user_id uuid REFERENCES public.profiles(id) ON DELETE CASCADE NOT NULL,
  rating smallint NOT NULL CHECK (rating >= 1 AND rating <= 5),
  title text NOT NULL,
  content text NOT NULL,
  is_verified_tenant boolean DEFAULT false,
  disclosure_status text DEFAULT 'standard',
  disclosure_text text,
  aspects jsonb DEFAULT '{}'::jsonb,
  helpful_count integer DEFAULT 0,
  unhelpful_count integer DEFAULT 0,
  reviewer_profile_visible boolean DEFAULT true,
  created_at timestamptz DEFAULT timezone('utc'::text, now()) NOT NULL
);
ALTER TABLE public.property_reviews ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public read access on property reviews" ON public.property_reviews;
CREATE POLICY "Allow public read access on property reviews" ON public.property_reviews FOR SELECT USING (true);
DROP POLICY IF EXISTS "Allow authenticated users to insert reviews" ON public.property_reviews;
CREATE POLICY "Allow authenticated users to insert reviews" ON public.property_reviews FOR INSERT TO authenticated WITH CHECK (auth.uid() = user_id);
DROP POLICY IF EXISTS "Allow users to update own reviews" ON public.property_reviews;
CREATE POLICY "Allow users to update own reviews" ON public.property_reviews FOR UPDATE TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Allow users to delete own reviews" ON public.property_reviews;
CREATE POLICY "Allow users to delete own reviews" ON public.property_reviews FOR DELETE TO authenticated USING (auth.uid() = user_id);
DROP POLICY IF EXISTS "Allow users to update helpful counts" ON public.property_reviews;
CREATE POLICY "Allow users to update helpful counts" ON public.property_reviews FOR UPDATE TO authenticated USING (true) WITH CHECK (true);

-- 7. Bookings, payments, notifications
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

-- 8. Live notifications (ignore if already enabled)
DO $$ BEGIN
  ALTER PUBLICATION supabase_realtime ADD TABLE public.notifications;
EXCEPTION WHEN duplicate_object THEN NULL;
END $$;

COMMIT;
