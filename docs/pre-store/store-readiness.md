# Store readiness
## Identity
- appId: `com.islamturky.Sfraa` (confirm before first upload; must match App Store Connect + Play Console + Capacitor + android/ios projects).
- Name: سفرة — تجارب سفر حقيقية / sfraa. Category Travel; secondary Social Networking (Apple), Travel & Local (Google).
- Legal seller: Islam mohmed. Support: islamturky@maisonforte.org.
- URLs: /privacy /terms /prize-terms /support /delete-account on production domain after merge approval.
## Listing
Arabic short: تجارب سفر حقيقية بأسعار واضحة، أطلس دول، عبارات مسافر، ومخطط رحلات.
English short: Real travel experiences with clear costs, a country atlas, traveler phrases, and a trip planner.
Full AR/EN descriptions: see docs/store-listing.md (update screenshots/branding; do not promise prizes before season activation; no reward for ratings).
Keywords: سفر,سياحة,تجارب سفر,رحلات,مخطط رحلات,عبارات سفر,أطلس,مسافر,travel,trip planner
## Privacy / Data safety (from code; re-confirm at submission)
Collects: email, name/username, user ID, photos/user content, app interactions, referral/task/points activity, identity-verification status + country + age band + guardian consent (no ID image/number stored by Sfraa). Processors: Vercel, Supabase; Meta only for optional Islam Turky comment verification; identity provider TBD. No sale, no cross-app tracking. HTTPS; scrypt passwords; account deletion in-app + web.
Apple labels: Contact Info email; User Content photos/other; Identifiers user ID; Usage product interaction — linked to identity, app functionality, no tracking. Add identity status under Other Data if provider collects documents (provider's labels then apply).
Google Data safety: same collection; encrypted in transit; deletion available; no sharing for advertising. If AdMob enabled, update ads/data-sharing answers before submission.
## Assets
Brand icon/feature graphic: public/brand/icon-1024.png, icon-512.png, feature-graphic-1024x500.png, og-1200x630.png; native icons/splash in android/ios projects.
Screenshots: capture real approved preview/production screens, no placeholders: home, country grid (EG), experience, passport/tasks, phrases, planner. iPhone 6.9in 1320x2868 + 6.5in; Android 1080x1920+. Capture plan: log in test account, seed one experience, dark+light check, Arabic RTL, hide personal email/notifications, export PNG, review text legibility at thumbnail size.
## Native
Capacitor config appId/name/splash set; shell loads Vercel URL. Android AAB needs JDK21+SDK+upload keystore; iOS needs Mac/Xcode or cloud CI + Apple Developer. Confirm production URL is approved brand build before submission (Guideline 4.2 minimum functionality: native share/camera/notifications/offline must work).
