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

## Material prizes
Proposed inactive tiers: shopping voucher/product 5,000 points; cash amount 10,000 points; paid trip 50,000 points. Exact values, stock, expiry, eligible countries and terms are admin-configured before activation. Claims reserve points atomically, go pending review -> approved -> delivered, rejection refunds points/restores stock. No real cash-out/fulfillment enabled yet.
