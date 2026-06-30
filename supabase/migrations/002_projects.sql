-- ============================================================
-- UX Certify — Projects Schema
-- Run in Supabase SQL Editor after 001_initial_schema.sql
-- ============================================================

create table if not exists public.projects (
  id                uuid primary key default gen_random_uuid(),
  organization_id   uuid not null references public.organizations(id) on delete cascade,
  owner_id          uuid not null references auth.users(id),
  name              text not null,
  description       text,
  status            text not null default 'active'
                      check (status in ('active', 'archived')),
  flow_count        integer not null default 0,
  cert_count        integer not null default 0,
  open_fixes        integer not null default 0,
  last_certified_at timestamptz,
  created_at        timestamptz not null default now(),
  updated_at        timestamptz not null default now()
);

alter table public.projects disable row level security;

create trigger projects_updated_at
  before update on public.projects
  for each row execute procedure public.handle_updated_at();
