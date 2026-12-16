-- Sfraa phase 8: in-app notifications center.
-- Run in the Supabase SQL editor (project owner). Idempotent: safe to run
-- whether or not the table already exists.
--
-- NOTE: `notifications` is already defined in supabase/schema.sql, so a
-- database built from that schema needs nothing here. This migration exists
-- for a live database built before the table was added, and to add the
-- dedupe index for derived notifications. The app code degrades gracefully
-- (empty center, no failures) until this is applied.

create table if not exists notifications (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  kind text not null,
  title text not null,
  body text,
  ref_id uuid,
  is_read boolean not null default false,
  created_at timestamptz not null default now()
);

create index if not exists idx_notifications_user_id on notifications (user_id);
create index if not exists idx_notifications_user_created on notifications (user_id, created_at desc);
-- Unread badge / mark-read lookups.
create index if not exists idx_notifications_user_unread
  on notifications (user_id) where is_read = false;

-- Derived notifications are materialized lazily (weekly challenge, new
-- experience in a followed country) and must exist at most once per user.
-- Remove any duplicates first so the unique index can be created.
delete from notifications n
using notifications keep
where n.kind in ('weekly_challenge', 'country_experience')
  and n.ref_id is not null
  and keep.user_id = n.user_id
  and keep.kind = n.kind
  and keep.ref_id = n.ref_id
  and (keep.created_at < n.created_at
       or (keep.created_at = n.created_at and keep.id < n.id));

create unique index if not exists idx_notifications_derived_unique
  on notifications (user_id, kind, ref_id)
  where kind in ('weekly_challenge', 'country_experience') and ref_id is not null;

-- Same access model as the rest of the schema: RLS on, no public policies;
-- all app access goes through server routes with the service_role key.
alter table notifications enable row level security;
grant select, insert, update, delete on notifications to anon, authenticated, service_role;
