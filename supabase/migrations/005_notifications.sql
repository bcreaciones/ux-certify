-- ============================================================
-- UX Certify — Notifications
-- Run in Supabase SQL Editor after 004_certifications.sql
-- ============================================================

create table if not exists public.notifications (
  id               uuid primary key default gen_random_uuid(),
  organization_id  uuid not null references public.organizations(id) on delete cascade,
  type             text not null default 'recert_request'
                     check (type in ('recert_request')),
  from_user_id     uuid references auth.users(id) on delete set null,
  to_user_id       uuid references auth.users(id) on delete set null,
  certification_id uuid references public.certifications(id) on delete cascade,
  flow_id          uuid references public.flows(id) on delete cascade,
  project_id       uuid references public.projects(id) on delete cascade,
  message          text,
  read             boolean not null default false,
  created_at       timestamptz not null default now()
);

alter table public.notifications disable row level security;
