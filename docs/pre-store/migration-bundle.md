# Supabase migration bundle — DO NOT APPLY without Islam's explicit DB approval
File: `supabase/migrations/20261224_profile_tasks.sql` (single idempotent bundle).
Includes: profile tasks/completions, Facebook comment events, audit log, prize catalog/claims/seasons, identity_verifications (status only), points_ledger (monthly), profile_task_events, app_config, grant/claim/review/expiry RPCs. Prizes seeded inactive; season inactive.
## Apply (after approval + backup)
1. Supabase Dashboard → Database → Backups: confirm recent backup / export.
2. SQL Editor → paste whole file → Run once.
3. Verification queries below. 4. Test with non-admin account: task claim, manual review, identity submit/admin approve, prize claim blocked while inactive.
## Verification
```sql
select table_name from information_schema.tables where table_schema='public' and table_name in ('profile_tasks','profile_task_completions','points_ledger','profile_task_events','prize_catalog','prize_claims','prize_seasons','identity_verifications','app_config') order by 1;
select prize_key,required_points,value_egp,stock,is_active from prize_catalog order by required_points;
select count(*) from prize_seasons where is_active; -- expect 0 before launch
select proname from pg_proc where proname in ('grant_profile_task_reward','claim_prize','review_prize_claim','season_points_balance','expire_season_points');
select relname,relrowsecurity from pg_class where relname in ('points_ledger','identity_verifications','prize_claims');
```
## Rollback (only if no real claims/points yet; otherwise restore backup)
```sql
drop function if exists expire_season_points(text),season_points_balance(uuid,text),claim_prize(uuid,uuid,text),review_prize_claim(uuid,uuid,text,text),grant_profile_task_reward(uuid);
drop table if exists points_ledger,profile_task_events,app_config,identity_verifications,prize_seasons,prize_claims,prize_catalog,facebook_comment_events,profile_task_audit_log,profile_task_completions,profile_tasks cascade;
```
Expiry job: `GET /api/cron/expire-points` with `Authorization: Bearer $CRON_SECRET` on day 1 monthly (Vercel Cron config to add at production approval; endpoint is idempotent).
