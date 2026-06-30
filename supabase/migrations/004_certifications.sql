-- ============================================================
-- UX Certify — Certifications, Cert Screens & Fixes
-- Run in Supabase SQL Editor after 003_flows.sql
-- ============================================================

create table if not exists public.certifications (
  id              uuid primary key default gen_random_uuid(),
  flow_id         uuid not null references public.flows(id) on delete cascade,
  project_id      uuid not null references public.projects(id) on delete cascade,
  organization_id uuid not null references public.organizations(id) on delete cascade,
  version         text not null default 'v1.0',
  status          text not null default 'draft'
                    check (status in ('draft', 'in_review', 'certified', 'shared')),
  reviewer_id     uuid references auth.users(id),
  created_by      uuid references auth.users(id),
  certified_at    timestamptz,
  created_at      timestamptz not null default now(),
  updated_at      timestamptz not null default now()
);

create table if not exists public.cert_screens (
  id               uuid primary key default gen_random_uuid(),
  certification_id uuid not null references public.certifications(id) on delete cascade,
  name             text not null default 'Pantalla',
  image_url        text,
  image_path       text,
  "order"          integer not null default 0,
  uploaded_by      uuid references auth.users(id),
  uploaded_at      timestamptz not null default now()
);

create table if not exists public.fixes (
  id               uuid primary key default gen_random_uuid(),
  certification_id uuid not null references public.certifications(id) on delete cascade,
  cert_screen_id   uuid references public.cert_screens(id) on delete set null,
  pin_number       integer not null default 1,
  x                float,
  y                float,
  title            text not null,
  description      text,
  severity         text not null default 'medium'
                     check (severity in ('low', 'medium', 'high')),
  status           text not null default 'open'
                     check (status in ('open', 'resolved')),
  author_id        uuid references auth.users(id),
  created_at       timestamptz not null default now(),
  resolved_at      timestamptz
);

alter table public.certifications disable row level security;
alter table public.cert_screens    disable row level security;
alter table public.fixes           disable row level security;

create trigger certifications_updated_at
  before update on public.certifications
  for each row execute procedure public.handle_updated_at();

-- Keep project cert_count in sync
create or replace function public.sync_project_cert_count()
returns trigger language plpgsql as $$
begin
  update public.projects
  set cert_count = (
    select count(*) from public.certifications where project_id = coalesce(new.project_id, old.project_id)
  )
  where id = coalesce(new.project_id, old.project_id);
  return coalesce(new, old);
end;
$$;

create trigger certs_sync_project_count
  after insert or delete on public.certifications
  for each row execute procedure public.sync_project_cert_count();
