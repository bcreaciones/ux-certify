-- ============================================================
-- UX Certify — Initial Schema
-- Run this in Supabase SQL Editor (Dashboard → SQL Editor → New query)
-- ============================================================

-- ──────────────────────────────────────────
-- ORGANIZATIONS
-- ──────────────────────────────────────────
create table if not exists public.organizations (
  id          uuid primary key default gen_random_uuid(),
  name        text not null,
  owner_id    uuid references auth.users(id) on delete set null,
  plan        text not null default 'starter'
                check (plan in ('starter', 'pro', 'enterprise')),
  created_at  timestamptz not null default now()
);

-- ──────────────────────────────────────────
-- PROFILES (extends auth.users)
-- ──────────────────────────────────────────
create table if not exists public.profiles (
  id               uuid primary key references auth.users(id) on delete cascade,
  full_name        text not null,
  role             text not null default 'viewer'
                     check (role in ('owner', 'reviewer', 'viewer')),
  organization_id  uuid references public.organizations(id) on delete cascade,
  status           text not null default 'active'
                     check (status in ('active', 'invited', 'deactivated')),
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now()
);

-- ──────────────────────────────────────────
-- RLS — Row Level Security
-- ──────────────────────────────────────────
alter table public.organizations enable row level security;
alter table public.profiles enable row level security;

-- Organizations: members can read their own org
create policy "org_select_own" on public.organizations
  for select using (
    id in (
      select organization_id from public.profiles
      where id = auth.uid()
    )
  );

-- Organizations: owners can update their org
create policy "org_update_owner" on public.organizations
  for update using (owner_id = auth.uid());

-- Organizations: allow insert during signup (service role or auth function)
create policy "org_insert_self" on public.organizations
  for insert with check (owner_id = auth.uid());

-- Profiles: users can read profiles in same org
create policy "profiles_select_same_org" on public.profiles
  for select using (
    organization_id in (
      select organization_id from public.profiles
      where id = auth.uid()
    )
  );

-- Profiles: users can update their own profile
create policy "profiles_update_own" on public.profiles
  for update using (id = auth.uid());

-- Profiles: allow insert during signup
create policy "profiles_insert_self" on public.profiles
  for insert with check (id = auth.uid());

-- ──────────────────────────────────────────
-- FUNCTION: auto-update updated_at
-- ──────────────────────────────────────────
create or replace function public.handle_updated_at()
returns trigger language plpgsql as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger profiles_updated_at
  before update on public.profiles
  for each row execute procedure public.handle_updated_at();

-- ──────────────────────────────────────────
-- HELPER VIEW: current user profile + org
-- ──────────────────────────────────────────
create or replace view public.current_user_profile as
  select
    p.id,
    p.full_name,
    p.role,
    p.status,
    p.organization_id,
    p.created_at,
    o.name  as organization_name,
    o.plan  as organization_plan,
    o.owner_id as organization_owner_id
  from public.profiles p
  join public.organizations o on o.id = p.organization_id
  where p.id = auth.uid();
