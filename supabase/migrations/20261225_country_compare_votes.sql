-- Sfraa «دولة ضد دولة» community votes. Prepared, NOT applied without Islam approval.
create table if not exists country_compare_votes (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  country_a text not null,
  country_b text not null,
  voted_for text not null,
  created_at timestamptz not null default now(),
  check (country_a < country_b),
  check (voted_for in (country_a, country_b)),
  unique (user_id, country_a, country_b)
);
create index if not exists idx_compare_votes_pair on country_compare_votes(country_a, country_b);
alter table country_compare_votes enable row level security;
grant select, insert, update, delete on country_compare_votes to service_role;
revoke all on country_compare_votes from anon, authenticated;
