# Islam Turky profile task verification

Task: follow Islam Turky Page and comment on today's video. Reward is points only; cash-out/money features remain off.

## Implemented
- Account/profile card: `/account` -> ProfileTasksCard.
- API: `GET/POST /api/profile-tasks`.
- Meta webhook: `GET/POST /api/webhooks/meta`.
- Migration: `supabase/migrations/20261224_profile_tasks.sql`.
- Matching: pending completion + exact Facebook actor claim, or unambiguous exact display-name match; comment must be on configured post when `ISLAM_TURKY_DAILY_POST_ID` is set.
- Anti-fraud: unique user/task, unique Facebook actor/task, unique comment, signed webhook, audit log, 48-hour reward delay by default, atomic reward RPC.

## Setup Islam/Meta admin must do
1. Run the migration in Supabase SQL editor.
2. Create/use a Meta app with Facebook Login/Webhooks product and Page permissions needed for feed webhooks; complete App Review if Meta requires it for live users.
3. In Meta app Webhooks, subscribe object `page`, field `feed`, callback URL `https://<preview-or-production-domain>/api/webhooks/meta`, verify token = `META_WEBHOOK_VERIFY_TOKEN`.
4. Subscribe the Islam Turky Page to the app using a Page access token with required permissions.
5. Set Vercel env vars: `META_WEBHOOK_VERIFY_TOKEN`, `META_APP_SECRET`, `META_PAGE_ID`, `ISLAM_TURKY_DAILY_VIDEO_URL`, `ISLAM_TURKY_DAILY_POST_ID`, optionally reward/delay vars.
6. For each daily video, update video URL + post/video ID before announcing the task. Do not publish a Facebook post from Sfraa automatically.
7. Test with a real comment from a non-admin account, confirm completion becomes verified, then after delay points grant once.

## Limits
- Facebook does not reliably expose whether a specific user liked/followed the Page to this app; verification proves the comment, not the follow itself.
- Name-only matching is intentionally blocked when ambiguous. Facebook profile URL/username claim helps, but actor IDs in webhooks may be app/page-scoped; exact ID matching works only when the claimed ID equals webhook actor ID.
- If comment is deleted/unfollow happens during delay, admin review/rejection process is still needed before reward grant; current code delays grant but does not auto-detect deletion after verification.

## Store compliance
- Points only; cash-out/money remains disabled and no cash promise is shown.
- No reward for App Store/Google Play rating or review, and no reward for a specific star rating.
- Referral sender reward only after invited friend performs genuine in-app activity; invitee is not rewarded merely for install/signup.
- Honest feedback task is in-app feedback only, not a store review.
- Islam Turky follow/comment is an optional community task with points only. External like/follow/comment incentives carry Apple 3.2.2(vii)/Meta policy risk, so keep it optional, low-value, genuine-comment based, and review before any cash conversion.

## Full profile tasks center
38 tasks across invite/content/interaction/discovery/streak/community. Server/referral tasks compute progress from existing activity; manual tasks require evidence and admin approval via `/api/admin/profile-tasks`; webhook task verifies Facebook comment. Points only, cash-out disabled.

## Material prizes — Islam's approved season (2026-12-24)
Config source of truth: `src/lib/prizeSeason.ts`. Inactive until app-store publication AND admin activation; no real fulfillment yet.

- Monthly season; baseline budget 30,000 EGP, hard max 45,000 EGP if more people reach a goal.
- Baseline 20 winners: 1 trip x 9,000 + 5 cash x 2,000 + 14 shopping/vouchers x 785 = 29,990 EGP.
- Everyone reaching the goal wins; admin restocks from the 15,000 EGP expansion pool, and `claim_prize` blocks committed season value above 45,000 EGP. One material prize per user per season.
- Eligible: Egypt + Saudi Arabia. Age 16+, guardian consent under 18.
- Full identity verification from the start via secure provider or manual admin review. `identity_verifications` stores status/method/opaque provider reference/age band/guardian consent only — never raw ID images, document numbers, or date of birth; never collect ID in chat.
- Points expire at end of season month. Delivery by prize type and winner country.
- Calibration: 38 tasks = 11,875 points once + weekly challenge 600 x 3 extra weeks = 13,675 max/month. Goals: shopping 6,000 (43.9% of max, dedicated user), cash 10,000 (73.1%, very active), trip 12,500 (91.4%, near-complete month). Challenging but feasible in month one.
- Known gap before season two: most tasks are once-ever with cumulative progress, and `users.points` is a global balance, not a monthly ledger. Before repeating seasons, add monthly-scoped task events + a season points ledger with expiry job, otherwise old activity/points carry over. Do not activate a second season until that exists.
- Activation checklist: publish app in stores; run migration; choose identity provider/manual review process + privacy notice; insert active `prize_seasons` row for the month; set prizes `is_active=true`; confirm voucher/cash/trip fulfillment partners for EG+SA; final legal terms/tax review.
