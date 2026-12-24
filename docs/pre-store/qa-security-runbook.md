# QA / security / operations runbook
## Automated checks
`npm run typecheck`, `npm run build`, `node scripts/pre-store-check.mjs <preview-url>` (routes, money hidden, legal pages, webhook auth, cron auth).
Manual QA: auth register/login/logout/delete; publish experience+upload; report/block; country grid no swipe; bottom nav+More; tasks filters; identity submit; prize inactive claim blocked; dark/light; RTL; 390px + desktop; keyboard focus; 44px targets; alt/labels spot check.
## Security state
Next 14.2.35; auth rate limits; secure cookie; hashed sessions; public catalog no private fields; uploads: login required, 5MB, MIME+magic-byte check, 30/hour/user in-memory limit; webhook HMAC; cron bearer secret; RLS service-role only for tasks/prizes/identity/ledger.
Remaining: shared-store rate limiting, email confirmation/password recovery, upload AV/content moderation, security headers review, DB error leakage audit, points race tests after migration, dependency audit before submission.
## Analytics/errors
Vercel Analytics code present; Islam/admin must enable Analytics in Vercel dashboard. Client errors endpoint exists; review logs weekly. Add uptime check on / and /api/catalog after production approval; alert on 5xx spike. Never log passwords, ID documents, or tokens.
## Backup/restore
Before migration/store launch: Supabase backup/export + storage bucket inventory. Restore drill: restore to a new Supabase project, point preview env vars to it, run route checks + login test, record duration. Keep keystore, Apple/Google credentials, Meta secrets, CRON_SECRET in password manager only.
## Performance
Check home/country/experience on mid Android + iPhone; image sizes/WebP; catalog pagination is known debt; lazy-load globe/media; Lighthouse mobile target: no horizontal overflow, LCP image prioritized, CLS stable.
