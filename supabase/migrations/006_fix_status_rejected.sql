-- Drop old status constraint and add all valid statuses
alter table public.fixes
  drop constraint if exists fixes_status_check;

alter table public.fixes
  add constraint fixes_status_check
    check (status in ('open', 'resolved', 'pending', 'verified', 'new', 'rejected', 'confirmed'));
