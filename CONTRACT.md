# sfraa — Vercel + Supabase port: build contract (READ FIRST)

Single source of truth for every batch working in this package.
Do NOT rename tables, columns, routes or env vars. If a contract item is
impossible, note it in your report instead of silently changing it.

## Stack
- Next.js 14.2.5 App Router, React 18, TypeScript `strict`. No UI framework,
  no extra runtime deps beyond `@supabase/supabase-js` (already in
  package.json). Node built-in `crypto` for password hashing (see lib/auth.ts).
- Language: Arabic RTL by default, English toggle (client-side dictionary in
  components; keep every page usable in Arabic at minimum).
- Theme: royal purple `#6d28d9` primary + gold `#d4af37` accents (see
  src/app/globals.css). Luxury look matching the public preview.

## Shared libs (already written — import them, do not duplicate)
- `src/lib/supabase.ts` — `getBrowserClient()` (anon key), `getServerClient()`
  (service_role, server only), `getStorageBucket()`.
- `src/lib/auth.ts` — `hashPassword`, `verifyPassword`, `createSession`,
  `setSessionCookie`, `clearSessionCookie`, `getSessionUser`, `requireUser`,
  `publicUser`. Session cookie name: `sfraa_session`. Auth model = the
  original: email + password, session token rows in `sessions`.
- `src/lib/money.ts` — money constants + `GIFTS` catalog + `formatUsd`.
  All money is TEST MODE (no real payment gateway), recorded in the
  `earnings_ledger` table. Never claim a real payment happened.
- `src/lib/types.ts` — Row types; must match `supabase/schema.sql`.

## Database contract (owned by the DB batch — schema.sql is authoritative)
Tables (all with RLS enabled, NO public policies; server uses service_role):
`users, sessions, countries, experiences, experience_views, likes, saves,
follows, country_follows, comments, ratings, places_cache, phrases,
phrase_votes, stories, polls, poll_votes, challenges, challenge_entries,
challenge_votes, game_plays, checkins, guides, guide_bookings, guide_reviews,
consultations, consult_messages, group_trips, group_bookings, souvenirs,
souvenir_messages, bring_trips, bring_requests, deal_ratings,
earnings_ledger, withdrawals, gifts, sponsored_ads, gold_memberships,
referrals, notifications, trip_plans, duels`
Key columns (see types.ts for full shapes):
- `users`: id uuid, email unique, password_hash, name, username unique, bio,
  nationality (ISO code), city, website, role traveler|explorer,
  is_admin bool, is_verified bool, avatar_url, cover_url,
  consult_price_cents int (0 = disabled), referral_code unique,
  referred_by uuid nullable, points int, created_at.
- `experiences`: id uuid, author_id, country_code char(2), title, title_en,
  body, body_en, trip_type, season, days, budget_tier,
  economy_total/luxury_total numeric (USD), economy_plan/luxury_plan jsonb,
  cover_image_url, images text[], views_count, likes_count, rating_avg,
  rating_count, published_at, created_at.
- `experience_views`: experience_id, viewer_id nullable, viewer_hash,
  viewed_on date — unique(experience_id, viewer_hash, viewed_on): one unique
  view per visitor per day.
- Money in `*_cents` integer columns everywhere (never floats for money).
- `places_cache.source` is 'seed' or 'openstreetmap'; never present seeded
  data as live-fetched.
- Storage bucket: `sfraa-uploads` (Supabase Storage, free 1 GB). Uploads go
  through an API route using the service-role client; never expose the
  service key to the browser.

## API conventions
- One route file per action group under `src/app/api/<domain>/route.ts`,
  plus dynamic sub-routes where needed. Every route: `export const runtime =
  'nodejs'` and `export const dynamic = 'force-dynamic'`.
- Handlers return `Response.json({ ok: true, ... })` or
  `Response.json({ ok: false, error: '...' }, { status: 4xx })`.
- Auth: read the session with `getSessionUser()` / `requireUser()` from
  lib/auth.ts. Never trust a user id sent by the client.
- Reads that are public (catalog, country, experience detail) use the
  server client too (RLS blocks the anon client by design).
- Every write that must notify someone inserts a row into `notifications`.
- Keep each route file focused; share helpers only via `src/lib/*`.
- No `any` leaks into exported types; `npm run typecheck` must pass.

## Pages conventions
- Pages under `src/app/<section>/page.tsx` are Client Components
  (`'use client'`) that fetch their data from the matching `/api/*` routes
  and render the purple/gold RTL UI. Keep them functional and honest:
  if data is seeded/cached, say so in Arabic where the original did
  ("بيانات تجريبية" / "أماكن محفوظة" labels where applicable).
- The home page (`src/app/page.tsx`) already exists as a shell — extend it,
  do not replace its header/nav structure.
- Reuse `src/components/ui.tsx` (Shell, buttons, cards) for a consistent look.

## File ownership (do not write outside your batch)
- DB batch: `supabase/schema.sql`, `supabase/seed.sql`,
  `src/data/countries.ts`, `src/lib/types.ts` (may extend only).
- Auth batch: `src/app/api/auth/*`, `src/app/auth/*`, `src/app/profile/*`,
  `src/app/account/*`, `src/app/api/search/route.ts` (users part only if
  needed — coordinate via the search batch; search batch owns it).
- Experiences batch: `src/app/api/catalog/*`, `src/app/api/experiences/*`,
  `src/app/api/countries/*`, `src/app/api/planner/*`,
  `src/app/country/*`, `src/app/experience/*`, `src/app/publish/*`,
  `src/app/planner/*`, `src/app/search/*` (search route).
- Guides batch: `src/app/api/guides/*`, `src/app/api/consultations/*`,
  `src/app/api/trips/*`, `src/app/guides/*`, `src/app/consultations/*`,
  `src/app/trips/*`.
- Market batch: `src/app/api/market/*`, `src/app/api/bring/*`,
  `src/app/api/earnings/gifts/*` (sendgift/sendtip live here — earnings batch
  owns the ledger reads; market batch owns the send endpoints),
  `src/app/market/*`, `src/app/bring/*`.
- Social batch: `src/app/api/social/*`, `src/app/api/game/*`,
  `src/app/api/phrases/*`, `src/app/api/passport/*`,
  `src/app/api/notifications/*`, `src/app/polls/*`, `src/app/challenges/*`,
  `src/app/game/*`, `src/app/phrases/*`, `src/app/passport/*`,
  `src/app/notifications/*`.
- Earnings batch: `src/app/api/earnings/*` (except gifts/tips send
  endpoints — see market batch), `src/app/api/gold/*`,
  `src/app/api/admin/*`, `src/app/earnings/*`, `src/app/gold/*`,
  `src/app/admin/*`.
- The coordinator owns: `README.md`, `package.json`, configs, `src/lib/*`,
  `src/app/layout.tsx`, `src/app/globals.css`, `src/app/page.tsx`,
  `src/components/*`.

## Seed data (DB batch — exact targets)
- 196 countries in `countries` (Arabic names for all; English fallback is
  NOT acceptable for the 9 experience countries: EG, MA, FR, MV, GR, TR,
  AE, TH, JP — full facts: capitals, currency, population + year, languages,
  region, area, calling code, lat/lng).
- 11 experiences whose `views_count` values sum to exactly 12,639.
  Egypt: "القاهرة لأول مرة" economy $156 / luxury $980 ★4.7; "يومان مع
  الأطفال في الجيزة" $193 / $441 ★4.4. Others: Maldives, Paris, Istanbul
  (x2: one budget), Santorini, Dubai, Giza, Kyoto, Bangkok, Marrakech —
  each with economy+luxury totals and plans.
- Demo users: layla@sfraa.demo / omar@sfraa.demo, password `demo1234`
  (store scrypt hashes — generate with the same algorithm as lib/auth.ts),
  plus authors ليلى حسن، عمر خليل، يوسف أمين، Islam, Kenji Watanabe,
  Elena Papadopoulos. First user created is admin (Islam).
- 6 guides: Marrakech, Kyoto, Santorini, Cairo, Istanbul (Omar, $12/h,
  6 years), Dubai (Sara, 5 years).
- Group trip: Greece Athens/Santorini, 15–19 March 2027, 5 days, $1,450,
  7 of 12 seats taken.
- Phrases: starter set (16 core phrases × several languages, is_builtin).
- Famous places: seeded `places_cache` rows for the 9 experience
  countries (source='seed'), incl. Giza Pyramids, Grand Egyptian Museum,
  Karnak Temple.
- Gifts catalog lives in `src/lib/money.ts` (already written) — do not
  duplicate it in SQL.

## Definition of done for each batch
- Files exist at the owned paths; `npx tsc --noEmit` passes for your files
  (run from the package dir after `npm install`).
- Every action in your domain from the original list is implemented as a
  real route handler (or, if genuinely impossible, listed in your report
  as MISSING with the reason — never a fake success response).
- Report back: files created, actions implemented (by original name),
  anything partial/missing, and any contract deviation you had to make.
