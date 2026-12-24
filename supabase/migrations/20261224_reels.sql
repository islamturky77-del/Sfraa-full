-- Sfraa Reels v1. DO NOT APPLY without Islam's explicit DB approval.
create table if not exists reels(
 id uuid primary key default gen_random_uuid(),
 author_id uuid not null references users(id) on delete cascade,
 video_url text not null, poster_url text, caption text not null,
 country_code text not null, category text, tags text[] not null default '{}',
 status text not null default 'pending' check(status in('pending','approved','rejected')),
 duration_seconds numeric, views_count int not null default 0, likes_count int not null default 0, comments_count int not null default 0,
 created_at timestamptz not null default now(), updated_at timestamptz not null default now());
create index if not exists idx_reels_feed on reels(status,created_at desc);
create index if not exists idx_reels_country_cat on reels(country_code,category);
create table if not exists reel_likes(user_id uuid references users(id) on delete cascade,reel_id uuid references reels(id) on delete cascade,created_at timestamptz default now(),primary key(user_id,reel_id));
create table if not exists reel_saves(user_id uuid references users(id) on delete cascade,reel_id uuid references reels(id) on delete cascade,created_at timestamptz default now(),primary key(user_id,reel_id));
create table if not exists reel_comments(id uuid primary key default gen_random_uuid(),reel_id uuid references reels(id) on delete cascade,author_id uuid references users(id) on delete cascade,body text not null,created_at timestamptz default now());
create table if not exists reel_interactions(
 id uuid primary key default gen_random_uuid(),user_id uuid references users(id) on delete cascade,
 reel_id uuid references reels(id) on delete set null,experience_id uuid references experiences(id) on delete set null,
 country_code text,category text,action text not null,watch_seconds numeric default 0,completion numeric default 0,
 created_at timestamptz default now());
create index if not exists idx_reel_interactions_user on reel_interactions(user_id,created_at desc);
alter table reels enable row level security;alter table reel_likes enable row level security;
alter table reel_saves enable row level security;alter table reel_comments enable row level security;
alter table reel_interactions enable row level security;
grant select,insert,update,delete on reels,reel_likes,reel_saves,reel_comments,reel_interactions to service_role;
revoke all on reels,reel_likes,reel_saves,reel_comments,reel_interactions from anon,authenticated;

create table if not exists reel_watch_rewards(
 id uuid primary key default gen_random_uuid(),user_id uuid references users(id) on delete cascade,
 reel_id uuid references reels(id) on delete cascade,watch_date date not null,points int not null default 10,
 completion numeric not null,created_at timestamptz default now(),unique(user_id,reel_id,watch_date));
alter table reel_watch_rewards enable row level security;
grant select,insert,update,delete on reel_watch_rewards to service_role;
revoke all on reel_watch_rewards from anon,authenticated;
-- Calibration: 10 pts/completed reel, cap 10/day =100/day, max ~3000/month.

-- Quick editor metadata fallback (filters/text/travel stickers/trim) when client export is unavailable.
alter table reels add column if not exists edit_metadata jsonb;
