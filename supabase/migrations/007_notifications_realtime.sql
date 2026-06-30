-- ============================================================
-- UX Certify — Notifications: bidirectional types + Realtime
-- Run in Supabase SQL Editor after 006_fix_status_rejected.sql
-- ============================================================

-- 1. Allow the new notification type (design → dev QA hand-off)
alter table public.notifications
  drop constraint if exists notifications_type_check;
alter table public.notifications
  add constraint notifications_type_check
    check (type in ('recert_request', 'qa_to_dev'));

-- 2. Enable Supabase Realtime on the notifications table so clients
--    receive INSERT/UPDATE events without polling. Wrapped so re-running
--    the migration is safe if the table is already in the publication.
do $$
begin
  alter publication supabase_realtime add table public.notifications;
exception
  when duplicate_object then null;
end $$;

-- 3. Realtime delivers the full row on UPDATE only when REPLICA IDENTITY
--    is FULL (otherwise only the primary key is sent for changed columns).
alter table public.notifications replica identity full;
