-- ============================================================
-- sfraa round 4 — gifts system: demo gift-feed history (IDEMPOTENT)
-- Run in the Supabase SQL Editor, or include when re-seeding.
-- Safe to run repeatedly: every insert is ON CONFLICT DO NOTHING
-- on a fixed UUID, and the table is created only if missing.
--
-- Seeds the live gift feed (GET /api/gifts) with the preview's 3 demo
-- entries (GIFTFEED in the public preview), latest first:
--   عمر خليل → ليلى حسن : تذكرة طيران $35
--   Islam    → عمر خليل : يخت خاص $500 (GIFTFEED gi:7, preview-verbatim)
--   ليلى حسن → Islam    : خريطة سفر مطوية $5
-- Matching earnings_ledger rows are included too — exactly what
-- POST /api/earnings/gifts (sendgift) writes on a real send, so the
-- demo gifts also show in the receivers' earnings.
-- Demo users use the fixed seed UUIDs: Islam 11111111…, Layla
-- 22222222…, Omar 33333333… (see supabase/seed.sql).
-- ============================================================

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

insert into gifts (id, gift_key, sender_id, receiver_id, amount_cents, created_at) values
  ('a0000000-0000-0000-0000-000000000001', 'flight', '33333333-3333-3333-3333-333333333333', '22222222-2222-2222-2222-222222222222', 3500,   '2026-12-01 10:00:00+00'),
  ('a0000000-0000-0000-0000-000000000002', 'yacht',  '11111111-1111-1111-1111-111111111111', '33333333-3333-3333-3333-333333333333', 50000, '2026-11-30 18:00:00+00'),
  ('a0000000-0000-0000-0000-000000000003', 'map',    '22222222-2222-2222-2222-222222222222', '11111111-1111-1111-1111-111111111111', 500,    '2026-11-30 09:00:00+00')
on conflict (id) do nothing;

insert into earnings_ledger (id, user_id, kind, amount_cents, ref_id, created_at) values
  ('b0000000-0000-0000-0000-000000000001', '22222222-2222-2222-2222-222222222222', 'gift', 3500,   'a0000000-0000-0000-0000-000000000001', '2026-12-01 10:00:00+00'),
  ('b0000000-0000-0000-0000-000000000002', '33333333-3333-3333-3333-333333333333', 'gift', 50000, 'a0000000-0000-0000-0000-000000000002', '2026-11-30 18:00:00+00'),
  ('b0000000-0000-0000-0000-000000000003', '11111111-1111-1111-1111-111111111111', 'gift', 500,    'a0000000-0000-0000-0000-000000000003', '2026-11-30 09:00:00+00')
on conflict (id) do nothing;
