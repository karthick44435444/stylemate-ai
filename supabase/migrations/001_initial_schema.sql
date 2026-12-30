-- =============================================================================
-- STYLEMATE AI — Initial Database Schema & Row Level Security Migration
-- Run this in Supabase SQL Editor or via `supabase db push`
-- =============================================================================

create extension if not exists "pgcrypto";

-- -----------------------------------------------------------------------------
-- 1. PROFILES
-- -----------------------------------------------------------------------------
create table if not exists public.profiles (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  name text not null default '',
  account_type text not null default 'personal' check (account_type in ('personal', 'business')),
  avatar_url text,
  face_photo_url text,
  full_body_photo_url text,
  side_photo_url text,
  photo_consent boolean not null default false,
  consent_updated_at timestamptz,
  height numeric,
  weight numeric,
  measurements_json jsonb not null default '{}'::jsonb,
  style_preferences text[] not null default array[]::text[],
  onboarding_completed boolean not null default false,
  notifications_enabled boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 2. WORKSPACES & MEMBERSHIP
-- -----------------------------------------------------------------------------
create table if not exists public.workspaces (
  id uuid primary key default gen_random_uuid(),
  owner_id uuid not null references auth.users(id) on delete cascade,
  name text not null,
  workspace_type text not null default 'personal' check (workspace_type in ('personal', 'business')),
  description text,
  slug text unique,
  created_at timestamptz not null default now()
);

create table if not exists public.workspace_members (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'member' check (role in ('owner', 'admin', 'member')),
  created_at timestamptz not null default now(),
  unique (workspace_id, user_id)
);

-- Helper function to check workspace membership
create or replace function public.is_workspace_member(ws_id uuid)
returns boolean
language sql
security definer
stable
as $$
  select exists (
    select 1 from public.workspace_members wm
    where wm.workspace_id = ws_id and wm.user_id = auth.uid()
  ) or exists (
    select 1 from public.workspaces w
    where w.id = ws_id and w.owner_id = auth.uid()
  );
$$;

-- -----------------------------------------------------------------------------
-- 3. WARDROBE ITEMS (Personal & Business Inventory)
-- -----------------------------------------------------------------------------
create table if not exists public.wardrobe_items (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  category text not null check (category in (
    'Shirts', 'T-shirts', 'Pants', 'Jeans', 'Track Pants', 'Shorts',
    'Jackets', 'Hoodies', 'Shoes', 'Sneakers', 'Watches', 'Caps',
    'Sunglasses', 'Accessories'
  )),
  subcategory text,
  original_image_url text not null,
  processed_image_url text,
  transparent_image_url text,
  colour text,
  secondary_colours text[] not null default array[]::text[],
  pattern text,
  material text,
  style text,
  fit text,
  season text,
  occasion text,
  gender_category text,
  description text,
  price numeric(10, 2),
  sizes text[] not null default array[]::text[],
  stock_quantity integer,
  collection_name text,
  metadata_json jsonb not null default '{}'::jsonb,
  favourite boolean not null default false,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 4. OUTFITS
-- -----------------------------------------------------------------------------
create table if not exists public.outfits (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workspace_id uuid not null references public.workspaces(id) on delete cascade,
  name text not null,
  occasion text,
  description text,
  product_ids uuid[] not null default array[]::uuid[],
  generated_image_url text,
  colour_explanation text,
  styling_explanation text,
  favourite boolean not null default false,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 5. TRY-ON JOBS
-- -----------------------------------------------------------------------------
create table if not exists public.try_on_jobs (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  profile_id uuid references public.profiles(id) on delete set null,
  outfit_id uuid references public.outfits(id) on delete set null,
  workspace_id uuid references public.workspaces(id) on delete set null,
  provider text not null,
  status text not null default 'pending' check (status in ('pending', 'processing', 'succeeded', 'failed')),
  input_data jsonb not null default '{}'::jsonb,
  output_image_url text,
  error_message text,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 6. UPLOADS
-- -----------------------------------------------------------------------------
create table if not exists public.uploads (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  workspace_id uuid references public.workspaces(id) on delete set null,
  original_url text not null,
  processed_url text,
  status text not null default 'pending' check (status in ('pending', 'analyzing', 'segmenting', 'completed', 'failed')),
  error_message text,
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 7. SUBSCRIPTIONS & AI USAGE
-- -----------------------------------------------------------------------------
create table if not exists public.subscriptions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null unique references auth.users(id) on delete cascade,
  plan text not null default 'FREE' check (plan in ('FREE', 'STARTER', 'PRO', 'PREMIUM', 'BUSINESS')),
  status text not null default 'active' check (status in ('active', 'trialing', 'past_due', 'canceled')),
  credits integer not null default 10,
  monthly_credits integer not null default 10,
  renewal_date timestamptz,
  stripe_customer_id text,
  stripe_subscription_id text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists public.ai_usage (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  provider text not null,
  operation text not null,
  credits_used integer not null default 0,
  cost_estimate numeric(10, 4) not null default 0,
  status text not null check (status in ('succeeded', 'failed')),
  created_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 8. FEATURE FLAGS & SYSTEM SETTINGS (Admin-configurable)
-- -----------------------------------------------------------------------------
create table if not exists public.system_settings (
  key text primary key,
  value jsonb not null default '{}'::jsonb,
  updated_at timestamptz not null default now()
);

-- -----------------------------------------------------------------------------
-- 9. INDEXES
-- -----------------------------------------------------------------------------
create index if not exists idx_wardrobe_user on public.wardrobe_items(user_id);
create index if not exists idx_wardrobe_workspace on public.wardrobe_items(workspace_id);
create index if not exists idx_wardrobe_category on public.wardrobe_items(workspace_id, category);
create index if not exists idx_wardrobe_favourite on public.wardrobe_items(user_id, favourite);
create index if not exists idx_outfits_user on public.outfits(user_id);
create index if not exists idx_outfits_workspace on public.outfits(workspace_id);
create index if not exists idx_try_on_user on public.try_on_jobs(user_id, created_at desc);
create index if not exists idx_uploads_user on public.uploads(user_id, created_at desc);
create index if not exists idx_ai_usage_user on public.ai_usage(user_id, created_at desc);
create index if not exists idx_workspace_members_user on public.workspace_members(user_id);

-- -----------------------------------------------------------------------------
-- 10. AUTO-PROVISION TRIGGER FOR NEW USERS
-- -----------------------------------------------------------------------------
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
declare
  new_ws_id uuid;
begin
  insert into public.profiles (user_id, name)
  values (new.id, coalesce(new.raw_user_meta_data->>'name', split_part(new.email, '@', 1)));

  insert into public.workspaces (owner_id, name, workspace_type)
  values (new.id, 'My Personal Wardrobe', 'personal')
  returning id into new_ws_id;

  insert into public.workspace_members (workspace_id, user_id, role)
  values (new_ws_id, new.id, 'owner');

  insert into public.subscriptions (user_id, plan, status, credits, monthly_credits, renewal_date)
  values (new.id, 'FREE', 'active', 10, 10, now() + interval '30 days');

  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_user();

-- -----------------------------------------------------------------------------
-- 11. ROW LEVEL SECURITY (RLS)
-- -----------------------------------------------------------------------------
alter table public.profiles enable row level security;
alter table public.workspaces enable row level security;
alter table public.workspace_members enable row level security;
alter table public.wardrobe_items enable row level security;
alter table public.outfits enable row level security;
alter table public.try_on_jobs enable row level security;
alter table public.uploads enable row level security;
alter table public.subscriptions enable row level security;
alter table public.ai_usage enable row level security;
alter table public.system_settings enable row level security;

-- Profiles: private to owner
create policy "profiles_select_own" on public.profiles for select using (auth.uid() = user_id);
create policy "profiles_insert_own" on public.profiles for insert with check (auth.uid() = user_id);
create policy "profiles_update_own" on public.profiles for update using (auth.uid() = user_id);
create policy "profiles_delete_own" on public.profiles for delete using (auth.uid() = user_id);

-- Workspaces: visible to members / owner
create policy "workspaces_select_member" on public.workspaces for select using (public.is_workspace_member(id));
create policy "workspaces_insert_owner" on public.workspaces for insert with check (auth.uid() = owner_id);
create policy "workspaces_update_owner" on public.workspaces for update using (auth.uid() = owner_id);
create policy "workspaces_delete_owner" on public.workspaces for delete using (auth.uid() = owner_id);

-- Workspace members
create policy "wm_select_member" on public.workspace_members for select using (public.is_workspace_member(workspace_id));
create policy "wm_insert_owner" on public.workspace_members for insert with check (
  exists (select 1 from public.workspaces w where w.id = workspace_id and w.owner_id = auth.uid())
);
create policy "wm_delete_owner" on public.workspace_members for delete using (
  exists (select 1 from public.workspaces w where w.id = workspace_id and w.owner_id = auth.uid())
);

-- Wardrobe items: isolated by workspace membership
create policy "wardrobe_select_member" on public.wardrobe_items for select using (public.is_workspace_member(workspace_id));
create policy "wardrobe_insert_member" on public.wardrobe_items for insert with check (
  auth.uid() = user_id and public.is_workspace_member(workspace_id)
);
create policy "wardrobe_update_member" on public.wardrobe_items for update using (public.is_workspace_member(workspace_id));
create policy "wardrobe_delete_member" on public.wardrobe_items for delete using (public.is_workspace_member(workspace_id));

-- Outfits: isolated by workspace membership
create policy "outfits_select_member" on public.outfits for select using (public.is_workspace_member(workspace_id));
create policy "outfits_insert_member" on public.outfits for insert with check (
  auth.uid() = user_id and public.is_workspace_member(workspace_id)
);
create policy "outfits_update_member" on public.outfits for update using (public.is_workspace_member(workspace_id));
create policy "outfits_delete_member" on public.outfits for delete using (public.is_workspace_member(workspace_id));

-- Try-on jobs: strictly owner
create policy "tryon_select_own" on public.try_on_jobs for select using (auth.uid() = user_id);
create policy "tryon_insert_own" on public.try_on_jobs for insert with check (auth.uid() = user_id);
create policy "tryon_update_own" on public.try_on_jobs for update using (auth.uid() = user_id);
create policy "tryon_delete_own" on public.try_on_jobs for delete using (auth.uid() = user_id);

-- Uploads: strictly owner
create policy "uploads_select_own" on public.uploads for select using (auth.uid() = user_id);
create policy "uploads_insert_own" on public.uploads for insert with check (auth.uid() = user_id);
create policy "uploads_update_own" on public.uploads for update using (auth.uid() = user_id);
create policy "uploads_delete_own" on public.uploads for delete using (auth.uid() = user_id);

-- Subscriptions: owner can read; mutations happen server-side with service role
create policy "subs_select_own" on public.subscriptions for select using (auth.uid() = user_id);

-- AI usage: owner can read
create policy "usage_select_own" on public.ai_usage for select using (auth.uid() = user_id);

-- System settings: read-only for authenticated users (mutations via service role)
create policy "settings_select_auth" on public.system_settings for select using (auth.role() = 'authenticated');

-- -----------------------------------------------------------------------------
-- 12. PRIVATE STORAGE BUCKETS & POLICIES
-- -----------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values
  ('wardrobe-images', 'wardrobe-images', false),
  ('profile-photos', 'profile-photos', false),
  ('tryon-results', 'tryon-results', false)
on conflict (id) do nothing;

create policy "storage_wardrobe_owner" on storage.objects for all
  using (bucket_id = 'wardrobe-images' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'wardrobe-images' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "storage_profile_owner" on storage.objects for all
  using (bucket_id = 'profile-photos' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'profile-photos' and (storage.foldername(name))[1] = auth.uid()::text);

create policy "storage_tryon_owner" on storage.objects for all
  using (bucket_id = 'tryon-results' and (storage.foldername(name))[1] = auth.uid()::text)
  with check (bucket_id = 'tryon-results' and (storage.foldername(name))[1] = auth.uid()::text);
