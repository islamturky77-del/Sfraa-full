-- sfraa — Supabase schema (Postgres).
-- Run in the Supabase SQL editor (or `psql`) against the project database.
-- Idempotent where possible: CREATE TABLE IF NOT EXISTS + CREATE INDEX IF
-- NOT EXISTS, so re-running is safe. Drop/recreate is NOT attempted here.
--
-- RLS: enabled on EVERY table with NO public policies. All access goes
-- through the Next.js server using the service_role key (see
-- src/lib/supabase.ts getServerClient()), exactly like the abqari pattern.
-- The anon client can therefore read/write nothing directly; every route
-- enforces auth/ownership in application code (getSessionUser/requireUser).
--
-- Money: integer *_cents columns everywhere (never floats for money).
-- Dates: timestamptz, default now(). PKs: uuid via gen_random_uuid().
--
-- STORAGE BUCKET (cannot be created reliably by SQL): create the bucket
-- `sfraa-uploads` in the Supabase dashboard (Storage > New bucket, name
-- `sfraa-uploads`, private, free-tier 1 GB). Uploads go through the API
-- route using the service-role client; never expose the service key to
-- the browser. No bucket policies are created here.

create extension if not exists pgcrypto;

-- ---------------------------------------------------------------- users
create table if not exists users (
  id uuid primary key default gen_random_uuid(),
  email text not null unique,
  password_hash text not null,
  name text not null,
  username text not null unique,
  bio text,
  nationality char(2),
  city text,
  website text,
  role text not null default 'traveler' check (role in ('traveler', 'explorer')),
  is_admin boolean not null default false,
  is_verified boolean not null default false,
  avatar_url text,
  cover_url text,
  consult_price_cents integer not null default 0,
  referral_code text not null unique,
  referred_by uuid references users (id) on delete set null,
  points integer not null default 0,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------- sessions
create table if not exists sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  token text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------ countries
create table if not exists countries (
  code char(2) primary key,
  name_ar text not null,
  name_en text not null,
  capital_ar text,
  capital_en text,
  currency text,
  currency_symbol text,
  population bigint,
  population_year integer,
  languages text[] not null default '{}',
  region text,
  area_km2 numeric,
  calling_code text,
  lat numeric,
  lng numeric
);

-- ---------------------------------------------------------- experiences
create table if not exists experiences (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references users (id) on delete cascade,
  country_code char(2) not null references countries (code) on delete restrict,
  city text,
  title text not null,
  title_en text,
  body text not null,
  body_en text,
  tip text,
  best_time text,
  avoid text,
  trip_type text,
  season text,
  days integer,
  budget_tier text,
  economy_total numeric,
  luxury_total numeric,
  economy_plan jsonb,
  luxury_plan jsonb,
  cover_image_url text,
  images text[] not null default '{}',
  views_count integer not null default 0,
  likes_count integer not null default 0,
  rating_avg numeric not null default 0,
  rating_count integer not null default 0,
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------ experience_views
create table if not exists experience_views (
  id uuid primary key default gen_random_uuid(),
  experience_id uuid not null references experiences (id) on delete cascade,
  viewer_id uuid references users (id) on delete set null,
  viewer_hash text not null,
  viewed_on date not null default current_date,
  created_at timestamptz not null default now(),
  unique (experience_id, viewer_hash, viewed_on)
);

-- ----------------------------------------------------------------- likes
create table if not exists likes (
  user_id uuid not null references users (id) on delete cascade,
  experience_id uuid not null references experiences (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, experience_id)
);

-- ----------------------------------------------------------------- saves
create table if not exists saves (
  user_id uuid not null references users (id) on delete cascade,
  experience_id uuid not null references experiences (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, experience_id)
);

-- --------------------------------------------------------------- follows
create table if not exists follows (
  follower_id uuid not null references users (id) on delete cascade,
  following_id uuid not null references users (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (follower_id, following_id),
  check (follower_id <> following_id)
);

-- ------------------------------------------------------- country_follows
create table if not exists country_follows (
  user_id uuid not null references users (id) on delete cascade,
  country_code char(2) not null references countries (code) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, country_code)
);

-- -------------------------------------------------------------- comments
create table if not exists comments (
  id uuid primary key default gen_random_uuid(),
  experience_id uuid not null references experiences (id) on delete cascade,
  author_id uuid not null references users (id) on delete cascade,
  parent_id uuid references comments (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

-- --------------------------------------------------------------- ratings
create table if not exists ratings (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  experience_id uuid not null references experiences (id) on delete cascade,
  stars integer not null check (stars between 1 and 5),
  created_at timestamptz not null default now(),
  unique (user_id, experience_id)
);

-- ----------------------------------------------------------- places_cache
create table if not exists places_cache (
  id uuid primary key default gen_random_uuid(),
  country_code char(2) not null references countries (code) on delete cascade,
  category text not null,
  name text not null,
  name_en text,
  address text,
  lat numeric,
  lng numeric,
  rating numeric,
  tags jsonb,
  source text not null default 'seed' check (source in ('seed', 'openstreetmap')),
  cached_at timestamptz not null default now()
);

-- --------------------------------------------------------- emergency_guides
-- Emergency numbers per country, ported verbatim from the public preview
-- (EMERG, 55 countries). Static curated reference data, not live lookups.
-- Seeded by supabase/seed-parts/places_emergency_transport.sql.
create table if not exists emergency_guides (
  country_code char(2) primary key references countries (code) on delete cascade,
  police text not null,
  ambulance text not null,
  fire text not null,
  extra_label_ar text,
  extra_label_en text,
  extra_number text,
  note_ar text,
  note_en text
);

-- --------------------------------------------------------- transport_guides
-- Transport modes + warning per country, ported verbatim from the public
-- preview (TRANS, 18 countries). Prices are approximate 2025 main-city
-- values from the preview, not live fares.
-- Seeded by supabase/seed-parts/places_emergency_transport.sql.
create table if not exists transport_guides (
  country_code char(2) primary key references countries (code) on delete cascade,
  modes jsonb not null default '[]'::jsonb,
  warning_ar text,
  warning_en text
);

-- --------------------------------------------------------------- phrases
create table if not exists phrases (
  id uuid primary key default gen_random_uuid(),
  language text not null,
  phrase text not null,
  pronunciation_ar text,
  meaning_ar text,
  meaning_en text,
  category text,
  author_id uuid references users (id) on delete set null,
  votes integer not null default 0,
  is_builtin boolean not null default false,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------- phrase_votes
create table if not exists phrase_votes (
  user_id uuid not null references users (id) on delete cascade,
  phrase_id uuid not null references phrases (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (user_id, phrase_id)
);

-- --------------------------------------------------------------- stories
create table if not exists stories (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references users (id) on delete cascade,
  caption text,
  photo_url text,
  country_code char(2) references countries (code) on delete set null,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------------------- polls
create table if not exists polls (
  id uuid primary key default gen_random_uuid(),
  author_id uuid not null references users (id) on delete cascade,
  question text not null,
  question_type text,
  options text[] not null default '{}',
  status text not null default 'open' check (status in ('open', 'closed')),
  winning_option integer,
  linked_experience_id uuid references experiences (id) on delete set null,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------ poll_votes
create table if not exists poll_votes (
  user_id uuid not null references users (id) on delete cascade,
  poll_id uuid not null references polls (id) on delete cascade,
  option_index integer not null,
  created_at timestamptz not null default now(),
  primary key (user_id, poll_id)
);

-- ------------------------------------------------------------ challenges
create table if not exists challenges (
  id uuid primary key default gen_random_uuid(),
  title text not null,
  week_start date not null,
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now()
);

-- ----------------------------------------------------- challenge_entries
create table if not exists challenge_entries (
  id uuid primary key default gen_random_uuid(),
  challenge_id uuid not null references challenges (id) on delete cascade,
  traveler_id uuid not null references users (id) on delete cascade,
  experience_id uuid references experiences (id) on delete set null,
  created_at timestamptz not null default now(),
  unique (challenge_id, traveler_id)
);

-- ------------------------------------------------------ challenge_votes
create table if not exists challenge_votes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  challenge_id uuid not null references challenges (id) on delete cascade,
  entry_id uuid not null references challenge_entries (id) on delete cascade,
  created_at timestamptz not null default now(),
  unique (user_id, entry_id)
);

-- ------------------------------------------------------------ game_plays
create table if not exists game_plays (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  played_on date not null default current_date,
  country_code char(2),
  correct boolean not null default false,
  points_earned integer not null default 0,
  created_at timestamptz not null default now(),
  unique (user_id, played_on)
);

-- -------------------------------------------------------------- checkins
create table if not exists checkins (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  checked_on date not null default current_date,
  streak integer not null default 1,
  created_at timestamptz not null default now(),
  unique (user_id, checked_on)
);

-- ---------------------------------------------------------------- guides
create table if not exists guides (
  user_id uuid primary key references users (id) on delete cascade,
  city text not null,
  country_code char(2) not null references countries (code) on delete restrict,
  tour_types text[] not null default '{}',
  languages text[] not null default '{}',
  hourly_rate numeric not null default 0,
  years_residence integer not null default 0,
  max_group integer not null default 1,
  is_active boolean not null default true,
  bio text,
  created_at timestamptz not null default now()
);

-- --------------------------------------------------------- guide_bookings
create table if not exists guide_bookings (
  id uuid primary key default gen_random_uuid(),
  guide_id uuid not null references users (id) on delete cascade,
  client_id uuid not null references users (id) on delete cascade,
  tour_type text not null,
  tour_date date not null,
  start_time text not null,
  hours numeric not null default 1,
  total_cents integer not null default 0,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'completed', 'cancelled', 'declined')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------- guide_reviews
create table if not exists guide_reviews (
  id uuid primary key default gen_random_uuid(),
  booking_id uuid not null unique references guide_bookings (id) on delete cascade,
  guide_id uuid not null references users (id) on delete cascade,
  reviewer_id uuid not null references users (id) on delete cascade,
  stars integer not null check (stars between 1 and 5),
  body text,
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------- consultations
create table if not exists consultations (
  id uuid primary key default gen_random_uuid(),
  traveler_id uuid not null references users (id) on delete cascade,
  client_id uuid not null references users (id) on delete cascade,
  price_cents integer not null default 0,
  status text not null default 'active' check (status in ('active', 'expired')),
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------- consult_messages
create table if not exists consult_messages (
  id uuid primary key default gen_random_uuid(),
  consultation_id uuid not null references consultations (id) on delete cascade,
  sender_id uuid not null references users (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------ group_trips
create table if not exists group_trips (
  id uuid primary key default gen_random_uuid(),
  destination text not null,
  title text not null,
  start_date date not null,
  end_date date not null,
  days integer not null,
  price_cents integer not null,
  seats_total integer not null,
  seats_taken integer not null default 0,
  program jsonb,
  includes text[] not null default '{}',
  poster_url text,
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now()
);

-- --------------------------------------------------------- group_bookings
create table if not exists group_bookings (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references group_trips (id) on delete cascade,
  user_id uuid not null references users (id) on delete cascade,
  seats integer not null default 1,
  total_cents integer not null default 0,
  status text not null default 'pending'
    check (status in ('pending', 'confirmed', 'cancelled')),
  created_at timestamptz not null default now(),
  unique (trip_id, user_id)
);

-- -------------------------------------------------------------- souvenirs
create table if not exists souvenirs (
  id uuid primary key default gen_random_uuid(),
  seller_id uuid not null references users (id) on delete cascade,
  country_code char(2) not null references countries (code) on delete restrict,
  title text not null,
  story text,
  place_bought text,
  price_cents integer not null default 0,
  photo_url text,
  category text,
  status text not null default 'available' check (status in ('available', 'sold')),
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------ souvenir_messages
create table if not exists souvenir_messages (
  id uuid primary key default gen_random_uuid(),
  souvenir_id uuid not null references souvenirs (id) on delete cascade,
  sender_id uuid not null references users (id) on delete cascade,
  body text not null,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------ bring_trips
create table if not exists bring_trips (
  id uuid primary key default gen_random_uuid(),
  traveler_id uuid not null references users (id) on delete cascade,
  country_code char(2) not null references countries (code) on delete restrict,
  depart_date date not null,
  return_date date,
  status text not null default 'open' check (status in ('open', 'closed')),
  created_at timestamptz not null default now()
);

-- ---------------------------------------------------------- bring_requests
create table if not exists bring_requests (
  id uuid primary key default gen_random_uuid(),
  trip_id uuid not null references bring_trips (id) on delete cascade,
  requester_id uuid not null references users (id) on delete cascade,
  item_name text not null,
  category text,
  description text,
  photo_url text,
  max_budget_cents integer not null default 0,
  agreed_price_cents integer,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'declined', 'purchased', 'delivered', 'cancelled')),
  purchase_photo_url text,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------ deal_ratings
create table if not exists deal_ratings (
  id uuid primary key default gen_random_uuid(),
  deal_type text not null,
  deal_id uuid not null,
  rater_id uuid not null references users (id) on delete cascade,
  rated_id uuid references users (id) on delete set null,
  stars integer not null check (stars between 1 and 5),
  body text,
  created_at timestamptz not null default now(),
  unique (deal_type, deal_id, rater_id)
);

-- --------------------------------------------------------- earnings_ledger
create table if not exists earnings_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  kind text not null,
  amount_cents integer not null,
  ref_id uuid,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------- withdrawals
create table if not exists withdrawals (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  amount_cents integer not null,
  method text,
  status text not null default 'pending'
    check (status in ('pending', 'approved', 'paid', 'rejected')),
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------- gifts
-- Gift send records. The catalog itself lives in src/lib/money.ts (GIFTS)
-- and is NOT duplicated here; this table only records sends.
create table if not exists gifts (
  id uuid primary key default gen_random_uuid(),
  gift_key text not null,
  sender_id uuid not null references users (id) on delete cascade,
  receiver_id uuid not null references users (id) on delete cascade,
  experience_id uuid references experiences (id) on delete set null,
  amount_cents integer not null,
  message text,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------ sponsored_ads
create table if not exists sponsored_ads (
  id uuid primary key default gen_random_uuid(),
  creator_id uuid not null references users (id) on delete cascade,
  traveler_id uuid references users (id) on delete cascade,
  experience_id uuid references experiences (id) on delete cascade,
  title text not null,
  body text,
  image_url text,
  target_country_code char(2) references countries (code) on delete set null,
  price_cents integer not null default 0,
  expires_at timestamptz,
  status text not null default 'pending'
    check (status in ('pending', 'active', 'ended', 'rejected')),
  created_at timestamptz not null default now()
);

-- -------------------------------------------------------- gold_memberships
create table if not exists gold_memberships (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  starts_at timestamptz not null default now(),
  ends_at timestamptz not null,
  amount_cents integer not null default 0,
  status text not null default 'active' check (status in ('active', 'expired', 'cancelled')),
  created_at timestamptz not null default now()
);

-- --------------------------------------------------------------- referrals
create table if not exists referrals (
  id uuid primary key default gen_random_uuid(),
  referrer_id uuid not null references users (id) on delete cascade,
  referred_id uuid not null references users (id) on delete cascade,
  referral_code text not null,
  reward_cents integer not null default 0,
  created_at timestamptz not null default now(),
  unique (referrer_id, referred_id)
);

-- ----------------------------------------------------------- notifications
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

-- -------------------------------------------------------------- trip_plans
create table if not exists trip_plans (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users (id) on delete cascade,
  country_code char(2) not null references countries (code) on delete restrict,
  days integer not null,
  budget_cents integer not null default 0,
  tier text,
  title text,
  notes text,
  plan_json jsonb,
  created_at timestamptz not null default now()
);

-- ------------------------------------------------------------------- duels
create table if not exists duels (
  id uuid primary key default gen_random_uuid(),
  challenger_id uuid not null references users (id) on delete cascade,
  opponent_id uuid not null references users (id) on delete cascade,
  kind text not null default 'countries' check (kind in ('countries', 'points')),
  week_start date,
  country_code char(2) references countries (code) on delete set null,
  topic text,
  status text not null default 'pending'
    check (status in ('pending', 'accepted', 'declined', 'completed', 'cancelled')),
  winner_id uuid references users (id) on delete set null,
  created_at timestamptz not null default now()
);

-- ================================================================ INDEXES
-- Foreign keys (every FK gets an index) + hot query paths.
create index if not exists idx_sessions_user_id on sessions (user_id);
create index if not exists idx_sessions_token on sessions (token);
create index if not exists idx_experiences_author_id on experiences (author_id);
create index if not exists idx_experiences_country_code on experiences (country_code);
create index if not exists idx_experiences_published_at on experiences (published_at desc);
create index if not exists idx_experience_views_experience_id on experience_views (experience_id);
create index if not exists idx_experience_views_viewer_id on experience_views (viewer_id);
create index if not exists idx_experience_views_triple on experience_views (experience_id, viewer_hash, viewed_on);
create index if not exists idx_likes_experience_id on likes (experience_id);
create index if not exists idx_likes_user_id on likes (user_id);
create index if not exists idx_saves_experience_id on saves (experience_id);
create index if not exists idx_saves_user_id on saves (user_id);
create index if not exists idx_follows_follower_id on follows (follower_id);
create index if not exists idx_follows_following_id on follows (following_id);
create index if not exists idx_country_follows_user_id on country_follows (user_id);
create index if not exists idx_country_follows_country_code on country_follows (country_code);
create index if not exists idx_comments_experience_id on comments (experience_id);
create index if not exists idx_comments_author_id on comments (author_id);
create index if not exists idx_comments_parent_id on comments (parent_id);
create index if not exists idx_ratings_experience_id on ratings (experience_id);
create index if not exists idx_ratings_user_id on ratings (user_id);
create index if not exists idx_places_cache_country_code on places_cache (country_code);
create index if not exists idx_places_cache_category on places_cache (country_code, category);
create index if not exists idx_phrases_language on phrases (language);
create index if not exists idx_phrases_author_id on phrases (author_id);
create index if not exists idx_phrase_votes_phrase_id on phrase_votes (phrase_id);
create index if not exists idx_phrase_votes_user_id on phrase_votes (user_id);
create index if not exists idx_stories_author_id on stories (author_id);
create index if not exists idx_stories_country_code on stories (country_code);
create index if not exists idx_polls_author_id on polls (author_id);
create index if not exists idx_polls_linked_experience_id on polls (linked_experience_id);
create index if not exists idx_poll_votes_poll_id on poll_votes (poll_id);
create index if not exists idx_poll_votes_user_id on poll_votes (user_id);
create index if not exists idx_challenge_entries_challenge_id on challenge_entries (challenge_id);
create index if not exists idx_challenge_entries_traveler_id on challenge_entries (traveler_id);
create index if not exists idx_challenge_entries_experience_id on challenge_entries (experience_id);
create index if not exists idx_challenge_votes_challenge_id on challenge_votes (challenge_id);
create index if not exists idx_challenge_votes_entry_id on challenge_votes (entry_id);
create index if not exists idx_game_plays_user_id on game_plays (user_id);
create index if not exists idx_game_plays_user_date on game_plays (user_id, played_on);
create index if not exists idx_checkins_user_id on checkins (user_id);
create index if not exists idx_guides_country_code on guides (country_code);
create index if not exists idx_guide_bookings_guide_id on guide_bookings (guide_id);
create index if not exists idx_guide_bookings_client_id on guide_bookings (client_id);
create index if not exists idx_guide_reviews_guide_id on guide_reviews (guide_id);
create index if not exists idx_guide_reviews_reviewer_id on guide_reviews (reviewer_id);
create index if not exists idx_consultations_traveler_id on consultations (traveler_id);
create index if not exists idx_consultations_client_id on consultations (client_id);
create index if not exists idx_consult_messages_consultation_id on consult_messages (consultation_id);
create index if not exists idx_consult_messages_sender_id on consult_messages (sender_id);
create index if not exists idx_group_bookings_trip_id on group_bookings (trip_id);
create index if not exists idx_group_bookings_user_id on group_bookings (user_id);
create index if not exists idx_souvenirs_seller_id on souvenirs (seller_id);
create index if not exists idx_souvenirs_country_code on souvenirs (country_code);
create index if not exists idx_souvenir_messages_souvenir_id on souvenir_messages (souvenir_id);
create index if not exists idx_souvenir_messages_sender_id on souvenir_messages (sender_id);
create index if not exists idx_bring_trips_traveler_id on bring_trips (traveler_id);
create index if not exists idx_bring_trips_country_code on bring_trips (country_code);
create index if not exists idx_bring_requests_trip_id on bring_requests (trip_id);
create index if not exists idx_bring_requests_requester_id on bring_requests (requester_id);
create index if not exists idx_deal_ratings_deal on deal_ratings (deal_type, deal_id);
create index if not exists idx_deal_ratings_rater_id on deal_ratings (rater_id);
create index if not exists idx_earnings_ledger_user_id on earnings_ledger (user_id);
create index if not exists idx_earnings_ledger_user_created on earnings_ledger (user_id, created_at desc);
create index if not exists idx_withdrawals_user_id on withdrawals (user_id);
create index if not exists idx_gifts_sender_id on gifts (sender_id);
create index if not exists idx_gifts_receiver_id on gifts (receiver_id);
create index if not exists idx_gifts_experience_id on gifts (experience_id);
create index if not exists idx_sponsored_ads_creator_id on sponsored_ads (creator_id);
create index if not exists idx_sponsored_ads_target_country_code on sponsored_ads (target_country_code);
create index if not exists idx_gold_memberships_user_id on gold_memberships (user_id);
create index if not exists idx_referrals_referrer_id on referrals (referrer_id);
create index if not exists idx_referrals_referred_id on referrals (referred_id);
create index if not exists idx_notifications_user_id on notifications (user_id);
create index if not exists idx_notifications_user_created on notifications (user_id, created_at desc);
create index if not exists idx_trip_plans_user_id on trip_plans (user_id);
create index if not exists idx_trip_plans_country_code on trip_plans (country_code);
create index if not exists idx_duels_challenger_id on duels (challenger_id);
create index if not exists idx_duels_opponent_id on duels (opponent_id);
create index if not exists idx_duels_country_code on duels (country_code);
create index if not exists idx_users_created_at on users (created_at desc);
create index if not exists idx_experiences_author_created on experiences (author_id, created_at desc);

-- ==================================================================== RLS
-- Enable RLS on every table; intentionally NO policies are created.
-- The server (service_role) bypasses RLS; the anon/browser client gets
-- nothing. See the header comment.
alter table users enable row level security;
alter table sessions enable row level security;
alter table countries enable row level security;
alter table experiences enable row level security;
alter table experience_views enable row level security;
alter table likes enable row level security;
alter table saves enable row level security;
alter table follows enable row level security;
alter table country_follows enable row level security;
alter table comments enable row level security;
alter table ratings enable row level security;
alter table places_cache enable row level security;
alter table emergency_guides enable row level security;
alter table transport_guides enable row level security;
alter table phrases enable row level security;
alter table phrase_votes enable row level security;
alter table stories enable row level security;
alter table polls enable row level security;
alter table poll_votes enable row level security;
alter table challenges enable row level security;
alter table challenge_entries enable row level security;
alter table challenge_votes enable row level security;
alter table game_plays enable row level security;
alter table checkins enable row level security;
alter table guides enable row level security;
alter table guide_bookings enable row level security;
alter table guide_reviews enable row level security;
alter table consultations enable row level security;
alter table consult_messages enable row level security;
alter table group_trips enable row level security;
alter table group_bookings enable row level security;
alter table souvenirs enable row level security;
alter table souvenir_messages enable row level security;
alter table bring_trips enable row level security;
alter table bring_requests enable row level security;
alter table deal_ratings enable row level security;
alter table earnings_ledger enable row level security;
alter table withdrawals enable row level security;
alter table gifts enable row level security;
alter table sponsored_ads enable row level security;
alter table gold_memberships enable row level security;
alter table referrals enable row level security;
alter table notifications enable row level security;
alter table trip_plans enable row level security;
alter table duels enable row level security;

-- ============================================================ PRIVILEGES
-- Tables are created by the postgres role; the Supabase API roles need
-- explicit grants, otherwise every query fails with "permission denied
-- for table ...". RLS stays enabled with no public policies, so the anon
-- role still cannot read user data directly — all app access goes through
-- the server routes with the service_role key (which bypasses RLS).
grant select, insert, update, delete on all tables in schema public to anon, authenticated, service_role;
grant usage, select on all sequences in schema public to anon, authenticated, service_role;
grant execute on all functions in schema public to anon, authenticated, service_role;
alter default privileges in schema public grant select, insert, update, delete on tables to anon, authenticated, service_role;
alter default privileges in schema public grant usage, select on sequences to anon, authenticated, service_role;
