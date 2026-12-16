-- Sfraa store-readiness migration. Run in Supabase SQL editor (project owner).
-- 1) Disable login for seeded demo/content-author accounts (old shared
--    password was public in the GitHub repo). Content stays visible.
update users set password_hash = 'DISABLED', is_admin = false
where email like '%@sfraa.demo';
delete from sessions where user_id in (select id from users where email like '%@sfraa.demo');

-- 2) UGC moderation: reports + blocks (Apple Guideline 1.2 / Google UGC policy)
create table if not exists content_reports (
  id uuid primary key default gen_random_uuid(),
  reporter_id uuid not null references users(id) on delete cascade,
  target_type text not null check (target_type in ('experience','comment','story','user')),
  target_id text not null,
  reason text not null,
  details text,
  status text not null default 'open' check (status in ('open','reviewed','actioned','dismissed')),
  created_at timestamptz not null default now()
);
create table if not exists user_blocks (
  blocker_id uuid not null references users(id) on delete cascade,
  blocked_id uuid not null references users(id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (blocker_id, blocked_id)
);
alter table content_reports enable row level security;
alter table user_blocks enable row level security;
-- API uses the service-role key server-side; no public policies needed.

-- 3) Account-deletion requests from the public web form
create table if not exists deletion_requests (
  id uuid primary key default gen_random_uuid(),
  email text not null,
  reason text,
  status text not null default 'pending' check (status in ('pending','done','rejected')),
  created_at timestamptz not null default now()
);
alter table deletion_requests enable row level security;
