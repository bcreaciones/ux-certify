-- ============================================================
-- UX Certify — Flows & Screens Schema
-- Run in Supabase SQL Editor after 002_projects.sql
-- ============================================================

create table if not exists public.flows (
  id              uuid primary key default gen_random_uuid(),
  project_id      uuid not null references public.projects(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  name            text not null,
  open_fixes      integer not null default 0,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table if not exists public.screens (
  id           uuid primary key default gen_random_uuid(),
  flow_id      uuid not null references public.flows(id) on delete cascade,
  name         text not null default 'Pantalla',
  image_url    text,
  image_path   text,
  "order"      integer not null default 0,
  open_fixes   integer not null default 0,
  uploaded_by  uuid references auth.users(id),
  uploaded_at  timestamptz not null default now()
);

alter table public.flows disable row level security;
alter table public.screens disable row level security;

create trigger flows_updated_at
  before update on public.flows
  for each row execute procedure public.handle_updated_at();

-- Update project flow_count when a flow is added/removed
create or replace function public.sync_project_flow_count()
returns trigger language plpgsql as $$
begin
  update public.projects
  set flow_count = (
    select count(*) from public.flows where project_id = coalesce(new.project_id, old.project_id)
  )
  where id = coalesce(new.project_id, old.project_id);
  return coalesce(new, old);
end;
$$;

create trigger flows_sync_project_count
  after insert or delete on public.flows
  for each row execute procedure public.sync_project_flow_count();
