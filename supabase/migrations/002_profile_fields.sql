-- =============================================================================
-- STYLEMATE AI — Add optional age, gender, and dob columns to profiles
-- Run in Supabase SQL Editor
-- =============================================================================

alter table public.profiles
  add column if not exists age integer,
  add column if not exists gender text,
  add column if not exists dob text;
