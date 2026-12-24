-- Sfraa profile task: follow Islam Turky Page + comment on today's video.
-- Verification is server-side via Meta Page feed webhook. Idempotent.
-- Run in Supabase SQL editor. RLS on, no public policies; service_role only.

create table if not exists profile_tasks (
  id uuid primary key default gen_random_uuid(),
  task_key text not null unique,
  title text not null,
  description text,
  reward_points integer not null default 50 check (reward_points >= 0),
  target_url text,
  target_post_id text,
  category text,
  verification text,
  target_count integer not null default 1,
  period text not null default 'once',
  is_active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists profile_task_completions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  task_id uuid not null references profile_tasks(id) on delete cascade,
  status text not null default 'pending' check (status in ('pending','verified','rejected')),
  facebook_actor_claim text,
  facebook_name_claim text,
  facebook_actor_id text,
  facebook_actor_name text,
  facebook_comment_id text,
  target_post_id text,
  started_at timestamptz not null default now(),
  verified_at timestamptz,
  reward_available_at timestamptz,
  reward_granted_at timestamptz,
  reward_points integer not null default 50 check (reward_points >= 0),
  rejection_reason text,
  period_key text not null default 'once',
  evidence text,
  progress_count integer not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, task_id, period_key)
);

create unique index if not exists idx_profile_task_actor_unique
  on profile_task_completions(task_id, facebook_actor_id)
  where facebook_actor_id is not null;
create unique index if not exists idx_profile_task_comment_unique
  on profile_task_completions(facebook_comment_id)
  where facebook_comment_id is not null;
create index if not exists idx_profile_task_pending_name
  on profile_task_completions(task_id, status, lower(facebook_name_claim));

create table if not exists facebook_comment_events (
  id uuid primary key default gen_random_uuid(),
  comment_id text not null unique,
  page_id text not null,
  post_id text not null,
  actor_id text not null,
  actor_name text,
  verb text not null default 'add',
  message text,
  event_created_at timestamptz,
  payload jsonb not null default '{}'::jsonb,
  matched_completion_id uuid references profile_task_completions(id) on delete set null,
  processed_at timestamptz,
  created_at timestamptz not null default now()
);
create index if not exists idx_fb_comment_post_actor on facebook_comment_events(post_id, actor_id);

create table if not exists profile_task_audit_log (
  id uuid primary key default gen_random_uuid(),
  completion_id uuid references profile_task_completions(id) on delete cascade,
  user_id uuid references users(id) on delete set null,
  action text not null,
  details jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now()
);

insert into profile_tasks(task_key,title,description,reward_points,target_url)
values (
  'islam_turky_follow_comment',
  'تابع صفحة Islam Turky وعلّق على فيديو اليوم',
  'تابع الصفحة واكتب تعليقًا حقيقيًا على فيديو اليوم؛ التحقق تلقائي عبر Webhook.',
  50,
  'https://www.facebook.com/Islamturkyn'
)
on conflict (task_key) do update set
  title=excluded.title, description=excluded.description, updated_at=now();

create or replace function grant_profile_task_reward(p_completion_id uuid)
returns boolean
language plpgsql
security definer
set search_path = public
as $$
declare
  c profile_task_completions%rowtype;
begin
  select * into c from profile_task_completions where id=p_completion_id for update;
  if not found then return false; end if;
  if c.status <> 'verified' or c.reward_granted_at is not null then return false; end if;
  if c.reward_available_at is not null and c.reward_available_at > now() then return false; end if;
  update users set points = coalesce(points,0) + c.reward_points where id=c.user_id;
  update profile_task_completions
     set reward_granted_at=now(), updated_at=now()
   where id=c.id and reward_granted_at is null;
  insert into profile_task_audit_log(completion_id,user_id,action,details)
  values(c.id,c.user_id,'reward_granted',jsonb_build_object('points',c.reward_points));
  return true;
end;
$$;

alter table profile_tasks enable row level security;
alter table profile_task_completions enable row level security;
alter table facebook_comment_events enable row level security;
alter table profile_task_audit_log enable row level security;
grant select, insert, update, delete on profile_tasks, profile_task_completions, facebook_comment_events, profile_task_audit_log to service_role;
revoke all on profile_tasks, profile_task_completions, facebook_comment_events, profile_task_audit_log from anon, authenticated;
revoke all on function grant_profile_task_reward(uuid) from public, anon, authenticated;
grant execute on function grant_profile_task_reward(uuid) to service_role;


-- Expansion to full profile tasks center (safe if tables already existed).
alter table profile_tasks add column if not exists category text;
alter table profile_tasks add column if not exists verification text;
alter table profile_tasks add column if not exists target_count integer not null default 1;
alter table profile_tasks add column if not exists period text not null default 'once';
alter table profile_task_completions add column if not exists period_key text not null default 'once';
alter table profile_task_completions add column if not exists evidence text;
alter table profile_task_completions add column if not exists progress_count integer not null default 0;
-- If an older unique(user_id,task_id) constraint exists, replace it manually
-- with unique(user_id,task_id,period_key) before enabling weekly tasks.
create unique index if not exists idx_profile_task_user_period
  on profile_task_completions(user_id, task_id, period_key);

-- Material prize catalog (points -> shopping voucher / cash amount / paid trip).
-- Seeded inactive with placeholder point tiers; Islam/admin must set budget,
-- exact prize value, stock, expiry, eligible countries and terms before activation.
create table if not exists prize_catalog (
  id uuid primary key default gen_random_uuid(),
  prize_key text not null unique,
  category text not null check (category in ('shopping','cash','trip')),
  title text not null,
  description text,
  required_points integer not null check (required_points > 0),
  stock integer not null default 0 check (stock >= 0),
  per_user_limit integer not null default 1 check (per_user_limit > 0),
  eligible_countries text[] not null default '{}',
  expires_at timestamptz,
  terms text,
  is_active boolean not null default false,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create table if not exists prize_claims (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  prize_id uuid not null references prize_catalog(id) on delete restrict,
  status text not null default 'pending_review' check (status in ('pending_review','approved','delivered','rejected','cancelled')),
  points_reserved integer not null check (points_reserved > 0),
  country_code text,
  review_note text,
  reviewed_by uuid references users(id) on delete set null,
  reviewed_at timestamptz,
  delivered_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create index if not exists idx_prize_claims_user on prize_claims(user_id, created_at desc);
create index if not exists idx_prize_claims_status on prize_claims(status, created_at);

insert into prize_catalog(prize_key,category,title,description,required_points,stock,per_user_limit,terms,is_active) values
('shopping_voucher','shopping','منتج تسوق أو قسيمة شراء','قيمة المنتج/القسيمة تحددها الإدارة قبل التفعيل.',5000,0,1,'شروط مؤقتة: مراجعة ضد الغش، توفر مخزون، ودولة مؤهلة.',false),
('cash_amount','cash','مبلغ نقدي','قيمة المبلغ وطريقة التسليم تحددها الإدارة قبل التفعيل.',10000,0,1,'شروط مؤقتة: هوية/أهلية ومراجعة ضد الغش قبل أي تسليم.',false),
('paid_trip','trip','رحلة مدفوعة','وجهة الرحلة وحدودها وتواريخها تحددها الإدارة قبل التفعيل.',50000,0,1,'شروط مؤقتة: توفر، أهلية دولة، وثائق سفر، ومراجعة نهائية.',false)
on conflict(prize_key) do nothing;

create or replace function claim_prize(p_user_id uuid,p_prize_id uuid,p_country_code text default null)
returns uuid language plpgsql security definer set search_path=public as $$
declare p prize_catalog%rowtype; u users%rowtype; claim_id uuid; existing_count integer;
begin
  select * into p from prize_catalog where id=p_prize_id for update;
  if not found or not p.is_active then raise exception 'PRIZE_INACTIVE'; end if;
  if p.expires_at is not null and p.expires_at <= now() then raise exception 'PRIZE_EXPIRED'; end if;
  if p.stock <= 0 then raise exception 'PRIZE_OUT_OF_STOCK'; end if;
  if coalesce(array_length(p.eligible_countries,1),0)>0 and not (p_country_code = any(p.eligible_countries)) then raise exception 'PRIZE_COUNTRY_INELIGIBLE'; end if;
  select count(*) into existing_count from prize_claims where user_id=p_user_id and prize_id=p_prize_id and status in ('pending_review','approved','delivered');
  if existing_count >= p.per_user_limit then raise exception 'PRIZE_LIMIT'; end if;
  select * into u from users where id=p_user_id for update;
  if coalesce(u.points,0) < p.required_points then raise exception 'INSUFFICIENT_POINTS'; end if;
  update users set points=points-p.required_points where id=p_user_id;
  update prize_catalog set stock=stock-1,updated_at=now() where id=p_prize_id;
  insert into prize_claims(user_id,prize_id,points_reserved,country_code)
  values(p_user_id,p_prize_id,p.required_points,p_country_code) returning id into claim_id;
  insert into profile_task_audit_log(user_id,action,details)
  values(p_user_id,'prize_claimed',jsonb_build_object('claim_id',claim_id,'prize_key',p.prize_key,'points',p.required_points));
  return claim_id;
end; $$;

create or replace function review_prize_claim(p_claim_id uuid,p_admin_id uuid,p_action text,p_note text default null)
returns boolean language plpgsql security definer set search_path=public as $$
declare c prize_claims%rowtype;
begin
  select * into c from prize_claims where id=p_claim_id for update;
  if not found then return false; end if;
  if p_action='approve' and c.status='pending_review' then
    update prize_claims set status='approved',reviewed_by=p_admin_id,reviewed_at=now(),review_note=p_note,updated_at=now() where id=c.id;
  elsif p_action='deliver' and c.status='approved' then
    update prize_claims set status='delivered',delivered_at=now(),review_note=p_note,updated_at=now() where id=c.id;
  elsif p_action='reject' and c.status='pending_review' then
    update prize_claims set status='rejected',reviewed_by=p_admin_id,reviewed_at=now(),review_note=p_note,updated_at=now() where id=c.id;
    update users set points=coalesce(points,0)+c.points_reserved where id=c.user_id;
    update prize_catalog set stock=stock+1,updated_at=now() where id=c.prize_id;
  else return false; end if;
  insert into profile_task_audit_log(user_id,action,details)
  values(c.user_id,'prize_'||p_action,jsonb_build_object('claim_id',c.id,'admin_id',p_admin_id,'note',p_note));
  return true;
end; $$;

alter table prize_catalog enable row level security;
alter table prize_claims enable row level security;
grant select,insert,update,delete on prize_catalog,prize_claims to service_role;
revoke all on prize_catalog,prize_claims from anon,authenticated;
revoke all on function claim_prize(uuid,uuid,text),review_prize_claim(uuid,uuid,text,text) from public,anon,authenticated;
grant execute on function claim_prize(uuid,uuid,text),review_prize_claim(uuid,uuid,text,text) to service_role;

-- Islam's approved prize season (2026-12-24): monthly, 30,000 EGP baseline /
-- 45,000 EGP max, 20 baseline winners, EG+SA, 16+ (guardian under 18),
-- full identity verification from start, points expire end of month,
-- first season only after app-store publication + admin activation.
alter table prize_catalog add column if not exists value_egp integer not null default 0 check (value_egp >= 0);
alter table prize_catalog add column if not exists baseline_stock integer not null default 0 check (baseline_stock >= 0);
alter table prize_catalog add column if not exists delivery_method text;
alter table prize_claims add column if not exists season_key text;
alter table prize_claims add column if not exists value_egp integer not null default 0;

create table if not exists prize_seasons (
  season_key text primary key, -- e.g. 2027-02
  baseline_budget_egp integer not null default 30000,
  max_budget_egp integer not null default 45000,
  baseline_winners integer not null default 20,
  eligible_countries text[] not null default array['EG','SA'],
  min_age integer not null default 16,
  points_expire_at timestamptz,
  is_active boolean not null default false, -- admin activates after store publication
  created_at timestamptz not null default now()
);
-- Identity status only: never store raw ID images/numbers here. Verification
-- happens via a secure provider or manual admin review; keep an opaque
-- provider reference and age band, not date of birth or document number.
create table if not exists identity_verifications (
  user_id uuid primary key references users(id) on delete cascade,
  status text not null default 'not_started' check (status in ('not_started','pending','verified','rejected')),
  method text check (method in ('secure_provider','manual_admin')),
  provider_reference text,
  country_code text check (country_code in ('EG','SA')),
  age_band text check (age_band in ('16_17','18_plus')),
  guardian_consent_at timestamptz,
  verified_at timestamptz,
  reviewed_by uuid references users(id) on delete set null,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
alter table prize_seasons enable row level security;
alter table identity_verifications enable row level security;
grant select,insert,update,delete on prize_seasons,identity_verifications to service_role;
revoke all on prize_seasons,identity_verifications from anon,authenticated;

insert into prize_catalog(prize_key,category,title,description,required_points,value_egp,stock,baseline_stock,per_user_limit,eligible_countries,delivery_method,terms,is_active) values
('shopping_voucher','shopping','منتج تسوق أو قسيمة شراء بقيمة 785 جنيهًا','منتج أو قسيمة شراء، والتسليم حسب نوع الجائزة ودولة الفائز.',6000,785,14,14,1,array['EG','SA'],'voucher_or_product_by_country','موسم شهري بعد نشر التطبيق وتفعيل الإدارة؛ تحقق هوية كامل؛ 16+ وموافقة ولي تحت 18؛ النقاط تنتهي آخر الشهر.',false),
('cash_amount','cash','مبلغ نقدي 2,000 جنيه','يسلَّم بالطريقة المناسبة لدولة الفائز بعد مراجعة الهوية والنشاط.',10000,2000,5,5,1,array['EG','SA'],'cash_by_country','موسم شهري بعد نشر التطبيق وتفعيل الإدارة؛ تحقق هوية كامل؛ 16+ وموافقة ولي تحت 18؛ النقاط تنتهي آخر الشهر.',false),
('paid_trip','trip','رحلة مدفوعة بقيمة 9,000 جنيه','رحلة أو إقامة بقيمة 9,000 جنيه، والتفاصيل تؤكد مع الفائز بعد المراجعة.',12500,9000,1,1,1,array['EG','SA'],'trip_booking','موسم شهري بعد نشر التطبيق وتفعيل الإدارة؛ تحقق هوية كامل؛ 16+ وموافقة ولي تحت 18؛ النقاط تنتهي آخر الشهر؛ وثائق السفر مسؤولية الفائز.',false)
on conflict(prize_key) do update set category=excluded.category,title=excluded.title,description=excluded.description,
  required_points=excluded.required_points,value_egp=excluded.value_egp,stock=excluded.stock,baseline_stock=excluded.baseline_stock,
  per_user_limit=excluded.per_user_limit,eligible_countries=excluded.eligible_countries,delivery_method=excluded.delivery_method,
  terms=excluded.terms,is_active=false,updated_at=now();

-- Everyone reaching the goal wins; admin restocks from the expansion pool,
-- but committed value in the season can never pass the 45,000 EGP cap.
create or replace function claim_prize(p_user_id uuid,p_prize_id uuid,p_country_code text default null)
returns uuid language plpgsql security definer set search_path=public as $$
declare p prize_catalog%rowtype; u users%rowtype; s prize_seasons%rowtype; iv identity_verifications%rowtype;
  claim_id uuid; existing_count integer; committed integer; v_season text := to_char(now(),'YYYY-MM');
begin
  select * into s from prize_seasons where season_key=v_season and is_active for update;
  if not found then raise exception 'PRIZE_SEASON_INACTIVE'; end if;
  select * into iv from identity_verifications where user_id=p_user_id;
  if not found or iv.status <> 'verified' then raise exception 'PRIZE_IDENTITY_REQUIRED'; end if;
  if iv.age_band='16_17' and iv.guardian_consent_at is null then raise exception 'PRIZE_GUARDIAN_REQUIRED'; end if;
  select * into p from prize_catalog where id=p_prize_id for update;
  if not found or not p.is_active then raise exception 'PRIZE_INACTIVE'; end if;
  if p.expires_at is not null and p.expires_at <= now() then raise exception 'PRIZE_EXPIRED'; end if;
  if p.stock <= 0 then raise exception 'PRIZE_OUT_OF_STOCK'; end if;
  if not (coalesce(p_country_code,iv.country_code) = any(s.eligible_countries)) then raise exception 'PRIZE_COUNTRY_INELIGIBLE'; end if;
  select coalesce(sum(value_egp),0) into committed from prize_claims
   where season_key=v_season and status in ('pending_review','approved','delivered');
  if committed + p.value_egp > s.max_budget_egp then raise exception 'PRIZE_BUDGET_CAP'; end if;
  select count(*) into existing_count from prize_claims where user_id=p_user_id and season_key=v_season and status in ('pending_review','approved','delivered');
  if existing_count >= 1 then raise exception 'PRIZE_LIMIT'; end if; -- one material prize per user per season
  select * into u from users where id=p_user_id for update;
  if coalesce(u.points,0) < p.required_points then raise exception 'INSUFFICIENT_POINTS'; end if;
  update users set points=points-p.required_points where id=p_user_id;
  update prize_catalog set stock=stock-1,updated_at=now() where id=p_prize_id;
  insert into prize_claims(user_id,prize_id,points_reserved,country_code,season_key,value_egp)
  values(p_user_id,p_prize_id,p.required_points,coalesce(p_country_code,iv.country_code),v_season,p.value_egp) returning id into claim_id;
  insert into profile_task_audit_log(user_id,action,details)
  values(p_user_id,'prize_claimed',jsonb_build_object('claim_id',claim_id,'prize_key',p.prize_key,'points',p.required_points,'value_egp',p.value_egp,'season',v_season));
  return claim_id;
end; $$;
revoke all on function claim_prize(uuid,uuid,text) from public,anon,authenticated;
grant execute on function claim_prize(uuid,uuid,text) to service_role;

-- ===== Pre-store monthly ledger / identity / config (2026-12-24) =====
-- Points are season-scoped. users.points remains a legacy display total;
-- prize eligibility uses points_ledger balance for the current season only.
create table if not exists points_ledger (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  season_key text not null check (season_key ~ '^[0-9]{4}-[0-9]{2}$'),
  delta integer not null check (delta <> 0),
  reason text not null,
  ref_type text, ref_id text,
  idempotency_key text not null unique,
  expires_at timestamptz not null,
  created_at timestamptz not null default now()
);
create index if not exists idx_points_ledger_user_season on points_ledger(user_id,season_key,created_at);
create table if not exists profile_task_events (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references users(id) on delete cascade,
  task_key text not null, season_key text not null,
  event_type text not null, source text not null, source_ref text not null,
  points_delta integer not null default 0,
  metadata jsonb not null default '{}'::jsonb,
  created_at timestamptz not null default now(),
  unique(user_id,task_key,season_key,source,source_ref)
);
create index if not exists idx_task_events_user_season on profile_task_events(user_id,season_key,task_key);
create table if not exists app_config (
  key text primary key, value jsonb not null default '{}'::jsonb,
  updated_by uuid references users(id) on delete set null,
  updated_at timestamptz not null default now()
);
insert into app_config(key,value) values
('islam_turky_daily_video','{"video_url":"","post_id":"","page_url":"https://www.facebook.com/Islamturkyn"}'::jsonb),
('prize_season_activation','{"active":false,"requires_store_publication":true}'::jsonb)
on conflict(key) do nothing;
alter table identity_verifications add column if not exists guardian_consent_method text;
alter table identity_verifications add column if not exists privacy_notice_version text;
alter table identity_verifications add column if not exists submitted_at timestamptz;
alter table identity_verifications add column if not exists rejection_reason text;
alter table identity_verifications add column if not exists review_note text;
alter table profile_task_completions add column if not exists season_key text;
update profile_task_completions set season_key=to_char(created_at,'YYYY-MM') where season_key is null;
create index if not exists idx_task_completions_season on profile_task_completions(user_id,season_key,status);

create or replace function season_points_balance(p_user_id uuid,p_season text)
returns integer language sql stable security definer set search_path=public as $$
  select coalesce(sum(delta),0)::integer from points_ledger where user_id=p_user_id and season_key=p_season;
$$;
create or replace function expire_season_points(p_season text)
returns integer language plpgsql security definer set search_path=public as $$
declare n integer:=0; r record;
begin
  for r in select user_id,sum(delta)::integer bal from points_ledger where season_key=p_season group by user_id having sum(delta)>0 loop
    insert into points_ledger(user_id,season_key,delta,reason,ref_type,idempotency_key,expires_at)
    values(r.user_id,p_season,-r.bal,'season_expiry','season','expiry:'||p_season||':'||r.user_id::text,
      (to_date(p_season||'-01','YYYY-MM-DD')+interval '1 month')::timestamptz)
    on conflict(idempotency_key) do nothing;
    if found then n:=n+1; end if;
  end loop;
  insert into profile_task_audit_log(action,details) values('season_points_expired',jsonb_build_object('season',p_season,'users',n));
  return n;
end; $$;
-- Grant into monthly ledger (idempotent by completion).
create or replace function grant_profile_task_reward(p_completion_id uuid)
returns boolean language plpgsql security definer set search_path=public as $$
declare c profile_task_completions%rowtype; v_season text; v_exp timestamptz;
begin
  select * into c from profile_task_completions where id=p_completion_id for update;
  if not found or c.status<>'verified' or c.reward_granted_at is not null then return false; end if;
  if c.reward_available_at is not null and c.reward_available_at>now() then return false; end if;
  v_season:=coalesce(c.season_key,to_char(coalesce(c.verified_at,now()),'YYYY-MM'));
  v_exp:=(to_date(v_season||'-01','YYYY-MM-DD')+interval '1 month')::timestamptz;
  insert into points_ledger(user_id,season_key,delta,reason,ref_type,ref_id,idempotency_key,expires_at)
  values(c.user_id,v_season,c.reward_points,'profile_task_reward','profile_task_completion',c.id::text,'task:'||c.id::text,v_exp)
  on conflict(idempotency_key) do nothing;
  insert into profile_task_events(user_id,task_key,season_key,event_type,source,source_ref,points_delta)
  select c.user_id,t.task_key,v_season,'reward_granted','profile_task_completion',c.id::text,c.reward_points
  from profile_tasks t where t.id=c.task_id on conflict do nothing;
  update users set points=coalesce(points,0)+c.reward_points where id=c.user_id;
  update profile_task_completions set reward_granted_at=now(),season_key=v_season,updated_at=now() where id=c.id;
  insert into profile_task_audit_log(completion_id,user_id,action,details)
  values(c.id,c.user_id,'reward_granted',jsonb_build_object('points',c.reward_points,'season',v_season));
  return true;
end; $$;
-- Claim uses current-season ledger, not legacy global points.
create or replace function claim_prize(p_user_id uuid,p_prize_id uuid,p_country_code text default null)
returns uuid language plpgsql security definer set search_path=public as $$
declare p prize_catalog%rowtype; s prize_seasons%rowtype; iv identity_verifications%rowtype;
 claim_id uuid; existing_count integer; committed integer; bal integer; v_season text:=to_char(now(),'YYYY-MM');
begin
  select * into s from prize_seasons where season_key=v_season and is_active for update;
  if not found then raise exception 'PRIZE_SEASON_INACTIVE'; end if;
  select * into iv from identity_verifications where user_id=p_user_id;
  if not found or iv.status<>'verified' then raise exception 'PRIZE_IDENTITY_REQUIRED'; end if;
  if iv.age_band='16_17' and iv.guardian_consent_at is null then raise exception 'PRIZE_GUARDIAN_REQUIRED'; end if;
  select * into p from prize_catalog where id=p_prize_id for update;
  if not found or not p.is_active then raise exception 'PRIZE_INACTIVE'; end if;
  if p.stock<=0 then raise exception 'PRIZE_OUT_OF_STOCK'; end if;
  if not (coalesce(p_country_code,iv.country_code)=any(s.eligible_countries)) then raise exception 'PRIZE_COUNTRY_INELIGIBLE'; end if;
  select coalesce(sum(value_egp),0) into committed from prize_claims where season_key=v_season and status in ('pending_review','approved','delivered');
  if committed+p.value_egp>s.max_budget_egp then raise exception 'PRIZE_BUDGET_CAP'; end if;
  select count(*) into existing_count from prize_claims where user_id=p_user_id and season_key=v_season and status in ('pending_review','approved','delivered');
  if existing_count>=1 then raise exception 'PRIZE_LIMIT'; end if;
  bal:=season_points_balance(p_user_id,v_season);
  if bal<p.required_points then raise exception 'INSUFFICIENT_POINTS'; end if;
  insert into points_ledger(user_id,season_key,delta,reason,ref_type,idempotency_key,expires_at)
  values(p_user_id,v_season,-p.required_points,'prize_claim_reserve','prize_catalog','claim-reserve:'||p_user_id::text||':'||v_season||':'||p.id::text,
   (to_date(v_season||'-01','YYYY-MM-DD')+interval '1 month')::timestamptz);
  update users set points=greatest(coalesce(points,0)-p.required_points,0) where id=p_user_id;
  update prize_catalog set stock=stock-1,updated_at=now() where id=p_prize_id;
  insert into prize_claims(user_id,prize_id,points_reserved,country_code,season_key,value_egp)
  values(p_user_id,p_prize_id,p.required_points,coalesce(p_country_code,iv.country_code),v_season,p.value_egp) returning id into claim_id;
  insert into profile_task_audit_log(user_id,action,details) values(p_user_id,'prize_claimed',jsonb_build_object('claim_id',claim_id,'season',v_season,'points',p.required_points,'value_egp',p.value_egp));
  return claim_id;
end; $$;
create or replace function review_prize_claim(p_claim_id uuid,p_admin_id uuid,p_action text,p_note text default null)
returns boolean language plpgsql security definer set search_path=public as $$
declare c prize_claims%rowtype;
begin
  select * into c from prize_claims where id=p_claim_id for update;
  if not found then return false; end if;
  if p_action='approve' and c.status='pending_review' then
    update prize_claims set status='approved',reviewed_by=p_admin_id,reviewed_at=now(),review_note=p_note,updated_at=now() where id=c.id;
  elsif p_action='deliver' and c.status='approved' then
    update prize_claims set status='delivered',delivered_at=now(),review_note=p_note,updated_at=now() where id=c.id;
  elsif p_action='reject' and c.status='pending_review' then
    update prize_claims set status='rejected',reviewed_by=p_admin_id,reviewed_at=now(),review_note=p_note,updated_at=now() where id=c.id;
    -- Refund only into same season; if season already expired, expiry job removes it.
    insert into points_ledger(user_id,season_key,delta,reason,ref_type,ref_id,idempotency_key,expires_at)
    values(c.user_id,coalesce(c.season_key,to_char(now(),'YYYY-MM')),c.points_reserved,'prize_claim_refund','prize_claim',c.id::text,'claim-refund:'||c.id::text,
      (to_date(coalesce(c.season_key,to_char(now(),'YYYY-MM'))||'-01','YYYY-MM-DD')+interval '1 month')::timestamptz)
    on conflict(idempotency_key) do nothing;
    update users set points=coalesce(points,0)+c.points_reserved where id=c.user_id;
    update prize_catalog set stock=stock+1,updated_at=now() where id=c.prize_id;
  else return false; end if;
  insert into profile_task_audit_log(user_id,action,details) values(c.user_id,'prize_'||p_action,jsonb_build_object('claim_id',c.id,'admin_id',p_admin_id,'note',p_note));
  return true;
end; $$;
alter table points_ledger enable row level security;
alter table profile_task_events enable row level security;
alter table app_config enable row level security;
grant select,insert,update,delete on points_ledger,profile_task_events,app_config to service_role;
revoke all on points_ledger,profile_task_events,app_config from anon,authenticated;
revoke all on function season_points_balance(uuid,text),expire_season_points(text) from public,anon,authenticated;
grant execute on function season_points_balance(uuid,text),expire_season_points(text) to service_role;
