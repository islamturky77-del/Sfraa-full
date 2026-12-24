# Meta webhook + daily video checklist
1. Meta app with Webhooks product; object `page`, field `feed`.
2. Callback: `https://<domain>/api/webhooks/meta`; verify token = `META_WEBHOOK_VERIFY_TOKEN`.
3. Env (server only): META_WEBHOOK_VERIFY_TOKEN, META_APP_SECRET, META_PAGE_ID, ISLAM_TURKY_FACEBOOK_PAGE_URL, ISLAM_TURKY_DAILY_VIDEO_URL, ISLAM_TURKY_DAILY_POST_ID, PROFILE_TASK_REWARD_DELAY_HOURS=48, CRON_SECRET.
4. Subscribe Islam Turky Page with Page token + required permissions; App Review if Meta requires for live users.
5. Daily: admin sets video URL/post ID via POST /api/admin/app-config (record) AND Vercel env (runtime source); never auto-publish Facebook post.
6. Test: non-admin comments on configured post → completion verified → after delay ledger points once; duplicate comment/actor blocked; deleted comment during delay = manual reject.
Limit: follow/like itself is not reliably verifiable; comment is proof. Keep task optional, points-only, genuine comment.
