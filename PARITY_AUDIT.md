# sfraa — Full Parity Audit: original preview vs Next.js port

- **Date:** 2026-12-04
- **Round 3 update (2026-12-04):** audit item §C (experience data) is FIXED in seed + live SQL (`LIVE_DB_EXPERIENCES_ORIGINAL.sql`): all 11 experiences rewritten to the preview's verbatim data (titles, authors, days, totals, views, likes, ratings; views sum conserved at 12,639). The [id]-API plans paradox is FIXED in code (Next.js Data Cache bypass: `no-store` fetch in `src/lib/supabase.ts` + `fetchCache='force-no-store'` on both experience routes). The full apps system is ported (`src/lib/appsData.ts`: 21 definitions, 4 categories, 45 countries). Phrase audio is now server-generated neural MP3s (195 files, see `scripts/phrase_audio_manifest.json`; upload to `Sfraa-uploads/audio/` still pending).
- **Auditor:** Worker F (parity auditor, audit-only — no code or seed data was edited)
- **Original (reference):** `~/workspace/sfraa-deploy/index.html` (single-file preview, 4,102,057 bytes) + live preview https://sfraa-islamturky.vercel.app (page text fetched, not a browser visit)
- **Port (target):** `~/workspace/deploy/sfraa-vercel-supabase/` — all pages under `src/app`, all API routes under `src/app/api`, `src/lib/*`, `src/data/countries.ts`, `supabase/seed.sql` + `supabase/plans_update.sql`, `LIVE_DB_FIXES.sql`, `LIVE_DB_PHRASES.sql`, `CONTRACT.md`, `README.md`
- **Method:** systematic extraction of every data array / function / section from the preview (by `grep`/Python over the 4.2 MB file), then a file-by-file check of the port. Every GAP below cites the preview evidence AND the port file:line. Nothing is listed from memory or assumption.
- **Verdicts:** MATCH = same behaviour/data · PARTIAL = present but different/incomplete · GAP = missing or wrong.
- **Severity:** high = user-visible missing feature or wrong data · medium = visual/polish or secondary feature · low = minor/cosmetic.

## Must-not-change (recorded, not audited as gaps)

Money rules verified identical in `src/lib/money.ts:5-13` and matching the preview (`$5 / 1000` unique views, withdraw from `$20`, Gold `$9.99`/month, 30% consult discount, bring 10%, ads 60/40, referral 10%, one unique view per visitor per day): `VIEW_RATE_PER_1000 = 5`, `MIN_WITHDRAWAL_CENTS = 2000`, `GOLD_CLUB_MONTHLY_CENTS = 999`, `GOLD_CLUB_CONSULT_DISCOUNT = 0.3`, `BRING_COMMISSION = 0.1`, `AD_CREATOR_SHARE = 0.6`, `REFERRAL_REWARD_RATE = 0.1`. Demo accounts `layla@sfraa.demo` / `omar@sfraa.demo` / `demo1234` present in `supabase/seed.sql` and shown on the home page (`src/app/page.tsx`) and auth page (`src/app/auth/page.tsx:182-189`). Do not change any of these while fixing gaps.

## 0. Already-known work — verification status

| # | Item | Status | Evidence |
|---|---|---|---|
| K1 | Globe / photos / icons | **FIXED** | `src/components/Globe.tsx` (446 lines, canvas globe + flat map, drag/auto-rotate/tap-to-open); `src/lib/images.ts` 9 country covers; `src/app/layout.tsx:8-17` manifest + 192/512/apple icons; `public/manifest.webmanifest` (`display: standalone`, gold theme) |
| K2 | Market empty / souvenirs missing | **FIXED in seed.sql** | `supabase/seed.sql` has 12 `souvenirs` rows; names + prices match preview `MKT` exactly (coin set $18, silk scarf $42, rug $35, coffee set $28, papyrus $15, blue eye $12, mask $30, lavender $22, elephant $16, dates $14, old coins $9, delight $11). Live DB still needs `LIVE_DB_FIXES.sql` run (unverified live) |
| K3 | Experience plans empty | **FIXED as presence, WRONG data (see N1)** | `supabase/seed.sql` experiences now carry `economy_plan`/`luxury_plan` JSON + `src/lib/experiencePlans.ts` fallback; but totals/days differ from preview `PLANS` for 9 of 11 experiences |
| K4 | Famous places same photo | **FIXED** | `src/lib/placePhotos.ts` 36 distinct curl-verified Wikimedia thumbnails, wired in `src/app/country/[code]/page.tsx` place cards |
| K5 | Guides no photos | **PARTIAL** | `src/app/guides/page.tsx:246-250` renders `g.user.avatar_url`; seed users have `randomuser.me` portraits — but these are generic stock portraits, not guide photos; still 0 reviews (see §H) |
| K6 | Trips no photo | **FIXED** | `supabase/seed.sql` group trip `poster_url` = `/api/img/santorini.jpg`; `src/app/trips/page.tsx:181-182` falls back to the same Santorini photo |
| K7 | Country phrases generic | **STILL-GAP** | Root cause found: `src/app/api/countries/[code]/route.ts` `getCountryPhrases` matches `phrases.language` against Arabic language *names* (`العربية`) while seed stores *codes* (`ar`), so it always falls through to the top-20 global fallback; the correct mapper `src/app/api/phrases/country/route.ts` (`LANGUAGE_BY_COUNTRY`) exists but nothing calls it |
| K8 | `Bonjour` duplicate | **FIXED in seed.sql** | Programmatic diff of all 65 seed phrase rows vs preview `PHRASES`: 0 differences, 0 duplicates in any language |
| K9 | Slow loads / `0` counts first | **PARTIAL** | Home fixed: `src/lib/catalog.ts` reads the DB directly from the Server Component (comment cites the old ~8s `0`-count flash). Inner pages still client-fetch (country page fires 3 parallel fetches). Live load time NOT verified (no browser access); `src/app/notifications/page.tsx:27` (`useState(0)` unread) and `src/app/admin/page.tsx:31` (`useState(0)` total) still render `0` before load |
| K10 | Apps as letter tiles | **FIXED visually, STILL-GAP in data** | `src/lib/countryApps.ts` `APP_STYLES` gives brand colours + glyphs and `src/app/country/[code]/page.tsx` renders them — but the API never serves them (see N3) |
| K11 | Per-country apps identical list | **STILL-GAP** | `src/lib/countryApps.ts` `countryAppsFor` / `COUNTRY_APPS` is **never imported anywhere** (grep: zero usages); `src/app/api/countries/[code]/route.ts:84-105` `buildExtras` returns the same 5 global apps for every country |
| K12 | Place thumbnails | **FIXED** | Same as K4 |
| K13 | Phrases wording / diacritics | **FIXED in seed.sql** | All 65 rows (ar/en/fr/es/tr × 13) match preview `PHRASES` verbatim, tashkeel included (programmatic diff, 0 diffs). Live DB still needs `LIVE_DB_PHRASES.sql` run (unverified live) |
| K14 | Phrase audio | **FIXED** | `src/lib/speak.ts` (per-language TTS locale, `rate = 0.92`, cancel-first) + speaker buttons in `src/app/phrases/page.tsx` and the country phrases strip (`src/app/country/[code]/page.tsx:223`) |

---

## A. Home / hero / globe / atlas / trending / feed

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| A1 | Interactive globe + flat-map toggle | `globeCv`/`flatBox`, `drawGlobe`/`buildFlat`, `setMode`, drag rotate, auto-rotate, tap marker opens country; royal purple land, gold for the 9 lit countries | `src/components/Globe.tsx`, `src/app/page.tsx` | MATCH | — |
| A2 | Hero stats | `renderHeroStats`: 196 countries, 9 with experiences, 11 experiences, total views (sum of `EXPS.views`) | `src/app/page.tsx` stat row, SSR via `src/lib/catalog.ts` | MATCH | — |
| A3 | Hero search (type ≥2 chars, country results with experience + place counts) | `heroQ`/`heroResults`, `heroSearch()` | No search box on home; search lives only on `/search` (`src/app/search/page.tsx`) | GAP | medium |
| A4 | Feed: category chips + budget filter + text search over all 11 experiences | `catChips`/`renderCats` (`CATS`: food/adv/cul/nat/shop/beach), `budgetSel` (low < $500 / mid $500–1000 / high > $1000 by plan price), `q`, `renderFeed` | Home shows only an unfiltered "featured" grid (top 8 by views), `src/app/page.tsx` | GAP | high |
| A5 | Trending section | `trendSec`/`renderTrend`: top country by views (EG), top experience, live cards | `/api/trending/route.ts` exists but **no page imports or renders it** | GAP | high |
| A6 | Stories rail (24h) | `storiesSec`/`storiesRail`, `STORIES` (3 stories × 3 segments, captions + places) | No UI anywhere (see §U) | GAP | high |
| A7 | World atlas: 196-country grid, region filter chips, per-country counts | `atlasSec`/`atlasGrid`/`atlasChips`, `REGS` (af/as/eu/na/sa/oc), `renderAtlas`, `ALLGEO` = 196 | No atlas view; home shows only the 9 countries with experiences | GAP | high |
| A8 | Daily streak card on home | `streakSec`/`streakCard`, `renderStreak`, `STREAK_R` | Streak lives only on `/game` (`src/app/game/page.tsx:131-152`) | PARTIAL | low |
| A9 | PWA install section on home | `installBtnMain`, `pwaState`, `stepAndroid`/`stepIos`, `swChip`, `renderPwa` | No install section / steps anywhere (see §V) | GAP | high |
| A10 | Group-trip / guides / market teaser cards | Home sections linking to each | `src/app/page.tsx` 3 teaser cards | MATCH | — |
| A11 | Demo-accounts notice | `demoH`/`demoP`: layla/omar demo accounts | `src/app/page.tsx` notice + `src/app/auth/page.tsx:182-189` demo buttons | MATCH | — |

## B. Country profiles

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| B1 | Cover-photo hero + follow button + follower count | `countryPanel`, `renderPanel`, `toggleFollow` | `src/app/country/[code]/page.tsx` hero + follow | MATCH | — |
| B2 | Quick facts: capital, currency, population + year, languages, region, area, calling code | `infoCellsHTML` / `panelInfoHTML`; `CMETA` + `countries` facts | API returns all 11 facts (`src/app/api/countries/[code]/route.ts:88-98`) and seed has full facts for all 9 countries — but the page renders only capital / currency / population / region (`src/app/country/[code]/page.tsx` stats array). Languages, area, calling code, population year never shown | PARTIAL | medium |
| B3 | Famous places with search / category filter / sort | `openPlaces`/`renderPlacesGrid`, `setPCat`, place cards with photo, rating, price level, description, tip, hours, duration, best time, Google Maps link (`mapsUrl`) | Search + category chips + rating/name sort present; distinct photos present (K4). But: only 36 seeded places for 9 countries (see §G); cards show name + rating + category + photo only — no description, tip, city, price level, hours/duration, Maps link | PARTIAL | medium |
| B4 | Phrases strip for the country's language, with audio | `phraseBoxHTML`, `refreshPhCountry`, `speakPhrase` | Strip + audio button present, but shows generic global phrases (K7 — language name/code mismatch + unused `/api/phrases/country` route) | PARTIAL | high |
| B5 | Per-country apps as proper cards | `appsOf`/`APPS_REAL` (45 countries), `appsBoxHTML` | Cards render, but API serves the same 5 globals everywhere; `countryApps.ts` unwired (K11) | GAP | high |
| B6 | Transport guide per country | `transportBoxHTML`, `TRANS` (18 countries: modes with price + payment + warning, e.g. EG Cairo Metro EGP 8–20, felucca from EGP 150) | Nothing: no page, API route, table, or seed data | GAP | high |
| B7 | Emergency / embassy guide | `embassySec`, `renderEmbassy`, `EMERG` (55 countries: police/ambulance/fire + tourist-police extras + notes, e.g. EG 122/123/180 + tourist police 126) | Nothing: no page, API route, table, or seed data | GAP | high |
| B8 | Local-guides box on the country page | `guideBoxHTML` / `jumpPl('guideBox')` — guides for that country inside the profile | No guides section on the country page (guides live only on `/guides`) | GAP | medium |
| B9 | Experiences grid + filters (type / budget / season / sort) | `countryExpHTML`, filters in `renderPanel` | Grid + 4 filters present in UI — **but all three value filters are broken**: page sends Arabic values (`عائلي`, `اقتصادي`, `شتاء`) while `src/app/api/countries/[code]/route.ts:40-46` does exact `eq()` against stored English keys (`family`/`beach`/`city`/`culture`, `economy`/`mixed`/`luxury`, `winter`/`spring`/`summer`/`autumn`). Any filter selection returns 0 experiences. Sort (`latest`/`popular`/`top-rated`/`cheapest`) works | GAP | high |
| B10 | "Add experience" for this country | `addExpFor` / `openPubForm` with country preselected | `src/app/country/[code]/page.tsx:310` links to `/publish` (country NOT preselected — publish uses a free-text 2-letter code field) | PARTIAL | low |
| B11 | Country profile opens for all 196 countries, incl. "no experiences yet" honest state | `renderPanel` for any `ALLGEO` country | Route exists for any code; empty states present | MATCH | — |

## C. Experiences + plans + experience detail

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| C1 | Experience data: titles | `EXPS` full titles, e.g. `القاهرة لأول مرة: أهرامات ومتحف وخان الخليلي في ٤ أيام`, `المالديف بميزانية أذكى: جزيرة محلية + منتجع ليومين`, `باريس لشخصين: ٥ أيام رومانسية بدون إفلاس`, `إسطنبول بـ٥٠ دولارًا في اليوم: دليل الشباب الاقتصادي` | Seed titles rewritten/shortened for 9 of 11, e.g. `القاهرة لأول مرة`, `المالديف: جزيرة بلا ضجيج`, `باريس في ثلاثة أيام`, `إسطنبول: مدينتان في مدينة`, `سانتوريني: الأبيض والأزرق`, `دبي: مدينة المستقبل`, `كيوتو: هدوء المعابد`, `بانكوك: المدينة التي لا تنام`, `مراكش: المدينة الحمراء` (`supabase/seed.sql`, experiences insert) | GAP | high |
| C2 | Days per experience | `EXPS.days`: [4,7,5,6,4,5,2,4,6,5,5] | Seed days: Cairo 4 ✓, Maldives 5 (was 7), Paris 3 (was 5), Istanbul-family 4 (was 6), Santorini 4 ✓, Dubai 3 (was 5), Giza 2 ✓, Kyoto 5 (was 4), Bangkok 4 (was 6), Marrakech 4 (was 5), Istanbul-budget 3 (was 5) — 7 of 11 differ | GAP | high |
| C3 | Economy / luxury totals | `PLANS` eco totals [156,1618,1047,896,523,737,193,162,536,465,459], lux [980,7630,5397,2815,3184,3015,441,1263,2565,1720,2129]; `EXPS.budget` equals the eco total | Seed totals: eco [156,420,310,275,380,340,193,520,230,210,145], lux [980,1850,1240,890,1420,1150,441,1680,760,780,520] — only Cairo + Giza match; 9 of 11 wrong in both tiers. Same wrong numbers in `supabase/plans_update.sql` and `src/lib/experiencePlans.ts` | GAP | high |
| C4 | Plan content (stay / transport / perks + flight/hotel/daily cost split) | `PLANS[id].eco/lux = {t,f,h,d,stay,move,perks}` — e.g. Maldives eco: flights $890, hotels $74/night, daily $30, stay "Arena Beach Hotel / Kaani Palm Beach — Maafushi", move "Qatar Airways economy + public speedboat" | Port plans are invented day-by-day itineraries with a different cost split (`{flights,hotels,food,transport,places,total}`); `stay`/`move`/`perks` text and the `f/h/d` split do not exist anywhere in the port | GAP | high |
| C5 | Views per experience (sum 12,639) | `EXPS.views`: [2317,1751,1490,1284,1122,987,892,867,734,655,540] | Seed views [2841,1973,1654,1420,1187,964,831,742,518,301,208] — sum is still 12,639, but every per-experience value differs (e.g. Cairo 2841 vs 2317; Giza-kids 1973 vs 892). Breaks the preview's own earnings example (Cairo 2,317 views = $11.59; Layla's 3,666 = $18.33) | GAP | high |
| C6 | Likes / ratings / authors | `EXPS`: likes [6,0,0,6,0,6,6,0,0,0,0]; ratings [4.7,4.8,4.6,4.7,4.7,4.5,4.4,4.6,4.2,4.6,4.5]; authors [عمر خليل, سارة الناصر, ليلى حسن, ليلى حسن, Elena, سارة الناصر, ليلى حسن, Kenji, عمر خليل, يوسف أمين, عمر خليل]; 8 of 11 verified | Seed likes [312,204,289,198,176,141,167,129,104,58,47] (invented); ratings differ (e.g. Istanbul-family 4.9 vs 4.7; Bangkok 4.6 vs 4.2); authors differ (Cairo now Layla, Maldives now Elena, Paris now Omar, Bangkok now Youssef, Marrakech now Islam) | GAP | high |
| C7 | Tip / best time / mistake-to-avoid on every experience | `EXPS` `tip`/`best`/`avoid` × 11; rendered in `openExp` as "نصيحة ذهبية" / "أفضل وقت للزيارة" / "خطأ يجب تجنبه" | No such columns in `supabase/schema.sql` / `src/lib/types.ts`; nothing rendered in `src/app/experience/[id]/page.tsx` (grep: zero hits) | GAP | high |
| C8 | Economy / Luxury / Compare plan switch | `planBar`, `setPlan`, `S.plan` (`eco`/`lux`/`compare`), `S.mTrack='compare'` default in `openExp`; feed prices follow the selected plan (`planPrice`) | Detail page always shows both plans side-by-side (`src/app/experience/[id]/page.tsx:145-147`); no plan switch, no compare mode, no plan-aware feed prices | PARTIAL | medium |
| C9 | Like / save / rate | `toggleLike`, `toggleSave`, rating display | `src/app/experience/[id]/page.tsx:129-134` like/save/rate buttons + API routes | MATCH | — |
| C10 | Comments + replies on experiences | Preview has NO experience comments (its `comment` mentions are guide-rating comments + notification-switch text only) | Port HAS comments + replies (`src/app/experience/[id]/page.tsx:150-163`, `/api/experiences/[id]/comment`) | MATCH (port exceeds original) | — |
| C11 | Sponsored-ad badge + ad box inside an experience | `adFor` (matches ad by country + author), `adBoxHTML` (shows 60% traveller share), `adChip` | `src/app/experience/[id]/page.tsx:139-140` renders an ad box when one exists | PARTIAL | medium |
| C12 | Unique view counting (1 per visitor per day) | `experience_views` concept in preview copy ("مشاهدة واحدة لكل زائر في اليوم") | `src/app/api/experiences/[id]/route.ts:11-49` records `experience_views` (viewer_hash + viewed_on) and increments only on first view of the day | MATCH | — |
| C13 | Cover photos (9 distinct photos, 2 shared) | `__IMGS[0..8]`; `EXPS` img indices [0,3,2,5,4,6,0,8,7,1,5] — Cairo/Giza share photo 0, Istanbul/Istanbul-budget share photo 5 | 9 country covers in `src/lib/images.ts`; but the 2 shared cases were changed to different Wikimedia photos (`EXPERIENCE_COVERS`: Sphinx for Giza-kids, Bosphorus ferry for Istanbul-budget) instead of the preview's shared country photo | PARTIAL | low |
| C14 | Photo gallery on published experiences | `wheelHTML` (photo wheel) when `e.photos` exists; publish uploads a gallery | Port publish has no photo upload at all (see §D); seed `images` is `{}` for all 11 experiences | GAP | medium |

## D. Publish a new experience

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| D1 | Cover photo upload with crop + ratio choice | `onCoverFile`, `cropTo`, `setCoverRatio`, `COVER_SIZES`, `renderCoverPrev`; "الموقع يعيد تحجيم كل صورة تلقائيًا" | No cover/photo/upload field anywhere in `src/app/publish/page.tsx` (grep: zero hits); `/api/uploads/route.ts` exists but the form never calls it | GAP | high |
| D2 | Gallery (multi-photo) upload | `onGalleryFiles`, `addGalleryFiles`, `renderGalMeta` | Absent (same as D1) | GAP | high |
| D3 | Country picker (all 196) + city field | `renderPubForm`: country `<select>` over `ALLGEO`, city text input (max 40) | Country is a free-text 2-letter code input (`src/app/publish/page.tsx:105-106`); no city field at all | GAP | medium |
| D4 | Title / body / days / budget / category / trip type | `renderPubForm` fields (title, city, country, budget, days, `CATS`, `TT`) | Title, body, trip_type, season, days, budget tier, eco/lux totals present (`src/app/publish/page.tsx:103-148`) | PARTIAL | medium |
| D5 | Economy + luxury day-plan editors | `PLANS` structure (see C4) | `PlanEditor` for both plans (day title + places + notes) present (`src/app/publish/page.tsx:10-27,147-148`) | MATCH | — |
| D6 | Tip / best time / avoid fields | `EXPS` `tip`/`best`/`avoid` are part of every experience | No such fields in the form or the `experiences` table | GAP | medium |
| D7 | Publishing restricted to Traveler members | `renderPubForm`: "النشر متاح للعضو «مسافر» فقط" when `S.member!=='traveler'` | No role gate visible in `src/app/publish/page.tsx` (form renders for any signed-in user) | GAP | medium |

## E. Phrases library

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| E1 | 15 languages × 13 phrases = 195 rows, 8 categories | `PHRASES` langs ar/en/fr/es/tr/it/de/ja/zh/ko/ru/pt/hi/th/el, 13 rows each, cats greet/thanks/dir/food/price/emerg/hotel/trans | Seed has 5 languages × 13 = 65 rows (`supabase/seed.sql`); 10 languages missing = 130 rows (it/de/ja/zh/ko/ru/pt/hi/th/el). `src/lib/speak.ts` already lists locales for it/de/ja/zh/ko, so only the data is missing | GAP | high |
| E2 | Wording + diacritics (tashkeel) verbatim | `PHRASES` rows, e.g. fr `Bonjour` / `بُونْجُور` (286 votes), ar `السَّلامُ عَلَيْكُم` | All 65 seed rows match preview verbatim (programmatic diff, 0 diffs, 0 duplicates) — K13 FIXED in seed.sql; live DB needs `LIVE_DB_PHRASES.sql` | MATCH | — |
| E3 | Audio pronunciation (speaker button, rate 0.92, per-language locale) | `speakPhrase`, `speechSynthesis`, rate 0.92 | `src/lib/speak.ts` + buttons in `src/app/phrases/page.tsx` and country strip — K14 FIXED | MATCH | — |
| E4 | Vote for best phrase, top-voted highlight | `votePhrase`, `phVotes`, `phTopIdx` | Vote + top-votes highlight in `src/app/phrases/page.tsx:68-77,110` | MATCH | — |
| E5 | Add a new phrase (language / category / text / pronunciation / meaning) | `addPhrase`, `phNewLang`/`phNewCat`/`phNewText`/`phNewPron`/`phNewMean` | Add form in `src/app/phrases/page.tsx:33,83-96` | MATCH | — |
| E6 | Language + category filter chips, search, stats | `phLangChips`, `phCatChips`, `phQ`, `phStats` | Language/category chips + search in `src/app/phrases/page.tsx:121-141` | MATCH | — |
| E7 | Phrase author attribution | `phAuthor` (falls back to `PH_AUTHORS` rotation) | No author shown on phrase cards in the port | GAP | low |

## F. Apps per country — see B5 / K11

The preview's `APPS_REAL` covers 45 countries with real local apps (e.g. EG: Uber, Careem, DiDi, inDrive, Booking, Airbnb, Expedia, Talabat, elmenus…; 4–9 apps per country, categories ride/stay/food/serv). The port's `src/lib/countryApps.ts` has distinct 6-app lists for the 9 experience countries + regional defaults for the other 187 — but it is dead code (zero imports), and the live API returns the same 5 globals for every country (`src/app/api/countries/[code]/route.ts:99-105`). Verdict: **GAP, high**. Fix: make `buildExtras` call `countryAppsFor(code, region)` (or have the country page fetch from a route that does), and extend coverage from 9 toward the preview's 45 countries.

## G. Famous places + photos

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| G1 | 13 countries × 25 real places = 325 | `PLACES_REAL` (EG/AE/SA/FR/IT/TR/ES/GB/US/JP/TH/GR/MA, 25 each) | `places_cache` seed has 36 rows for 9 countries (4 each) — 289 places missing | GAP | high |
| G2 | Generated places for the other 183 countries | `placesOf`: if no `PLACES_REAL`, generates from `GEN` templates per category (tour/mall/park/play/night/ride/stay/food/serv) with capital city, rating, price, description, tip | No generation: countries outside the 9 show "لا توجد أماكن محفوظة لهذه الدولة بعد" (`src/app/country/[code]/page.tsx`) | GAP | high |
| G3 | Place detail: description + tip + city + price level + hours + duration + best time + review count + Maps link | `placeCard`, `CATP` (hrs/dur/best per category), `PRICE_L`, `mapsUrl` | `places_cache` columns are only country/category/name/name_en/address/lat/lng/rating/tags/source; cards show name + rating + category + photo only | GAP | medium |
| G4 | Distinct thumbnail per place | `PLACES_REAL` entries are distinct places (photo = country image in preview, per-place identity by name) | FIXED via `src/lib/placePhotos.ts` (36 distinct Wikimedia photos, K4/K12) — but only covers the 36 seeded places | PARTIAL | medium |
| G5 | Honest "seeded, not live" labelling | Preview labels real vs generated (`real:true/false`) | `src/app/api/countries/[code]/route.ts:31` note "أماكن محفوظة — ليست نتائج حية من OpenStreetMap" | MATCH | — |

## H. Guides (local guide by the hour)

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| H1 | 6 guides, names/cities | `GUIDES`: عمر خليل (Istanbul), Kenji Watanabe (Kyoto), سارة الناصر (Dubai), ليلى حسن (Cairo), يوسف أمين (Marrakech), Elena Papadopoulos (Santorini) | Seed has 6 guides but different people per city: Cairo is Islam (not Layla), Marrakech is Youssef ✓, Kyoto Kenji ✓, Santorini Elena ✓, Istanbul Omar ✓, Dubai Sara ✓ — Cairo guide is the wrong person | GAP | medium |
| H2 | Hourly rates | `GUIDES.rate`: [12, 18, 20, 8, 9, 14] (Omar $12, Kenji $18, Sara $20, Layla $8, Youssef $9, Elena $14) | Seed rates: Istanbul $12 ✓, Kyoto $15 (was $18), Dubai $18 (was $20), Cairo $11 (was $8), Marrakech $10 (was $9), Santorini $14 ✓ — 4 of 6 wrong | GAP | high |
| H3 | Years of residence | `GUIDES.yrs`: [6, 4, 5, 5, 8, 10] | Seed years: Istanbul 6 ✓, Kyoto 8 (was 4), Dubai 5 ✓, Cairo 3 (was 5), Marrakech 4 (was 8), Santorini 5 (was 10) — 3 of 6 wrong | GAP | medium |
| H4 | Ratings + review counts | `GUIDES` r: [4.9, 4.9, 4.8, 4.9, 4.8, 4.9], n: [132, 98, 76, 210, 87, 112] | `src/app/api/guides/route.ts:24-38` computes rating from `guide_reviews`; seed has **0** `guide_reviews` rows, so every guide shows "جديد (0)" (`src/app/guides/page.tsx:255`) | GAP | high |
| H5 | Written reviews on the guide card | `GUIDES[].reviews`: 8 written reviews total (2/1/1/2/1/1), latest quoted on the card (`guideCardHTML`) | No seeded reviews; no review quotes rendered | GAP | medium |
| H6 | Tour types | `GUIDES.types`: walk/food/sights/shop combinations | Seed `tour_types`: city/food/history/culture/temples/beach/photography/shopping — a different taxonomy; the `walk`/`sights`/`shop` types from the preview do not exist | PARTIAL | medium |
| H7 | Languages per guide | `GUIDES.langs`: e.g. Omar ar/en/tr; Kenji ja/en; Youssef ar/fr/en; Elena el/en | Seed languages match per guide (Omar ar/tr/en ✓, Kenji ja/en ✓, Elena el/en/ar, Sara ar/en ✓, Youssef ar/fr/en ✓, Islam ar/en) | MATCH | — |
| H8 | Availability line ("available today from 4 pm") | `GUIDES.avail` per guide | No availability text anywhere in the port | GAP | low |
| H9 | Booking: type + date + start time (11 slots 09:00–19:00) + 1–8 hours, total = rate × hours | `GDTIMES` (11 slots), `openGuideBook`, `confirmGuideBook` | Booking form + accept/decline/complete/cancel/rate flow in `src/app/guides/page.tsx:283-354` and `/api/guides/bookings/*`; time-slot list is a free time input rather than the 11 preview slots | PARTIAL | low |
| H10 | Become-a-guide (join) + "my guide profile" edit | `renderGdJoin`, `joinAsGuide` ("مقيم في دولة؟ كن مرشدًا محليًا بالساعة") | Join/edit form in `src/app/guides/page.tsx:364-400` | MATCH | — |
| H11 | Guide photo | Preview shows a country-photo header on the card + `avatar()` initials | Port renders `avatar_url` (generic randomuser.me portraits) — K5 PARTIAL | PARTIAL | low |
| H12 | Verified badge | `GUIDES.verified` (all 6 verified) + `VBADGE` | Seed `is_active=true` for all; `is_verified` shown from the user record in `src/app/guides/page.tsx:21` | MATCH | — |

## I. Market / souvenirs / gifts / sponsored ads

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| I1 | 12 souvenir items with story + place bought + photo | `MKT` (12 items, prices $9–$42, countries JP/MA/TR/EG/GR/IT/FR/TH/AE) | Seed 12 rows match names/prices exactly (K2); market page shows story + place + photo + buy + messages + ratings | MATCH | — |
| I2 | Sell form (photo upload, category, price, place) | `mktSellForm`, `sellItem`, `mkPhotoRead` | Sell form in `src/app/market/page.tsx:120-125` (title/country/price/category/story/place/photo_url) | PARTIAL | medium |
| I3 | Gifts catalog: 12 gifts, $1–$10,000, 5 luxury | `GIFTS`: postcard $1, compass $3, map $5, backpack $10, camera $20, flight ticket $35, boutique hotel night $75, sunset yacht $500 ★lux, golden balloon $1000 ★lux, private jet $2500 ★lux, private island $5000 ★lux, around-the-world first class $10000 ★lux | `src/lib/money.ts:25-33` has only 7 gifts, invented: postcard $1 ✓, road coffee $5 ✗, local meal $15 ✗, souvenir $25 ✗, hotel night $100 (was $75) ✗, flight ticket $500 (was $35) ✗, around-the-world $10000 ✓. Missing: compass $3, map $5, backpack $10, camera $20, yacht $500, balloon $1000, jet $2500, island $5000. No luxury flag/concept at all (`luxStrip` in the preview) | GAP | high |
| I4 | Gift feed (recent gifts) + luxury strip | `renderGiftFeed` (`GIFTFEED`: 3 entries), `renderLuxStrip` (5 lux gifts), `giftFor` from an experience author | Gift sending exists (`/api/earnings/gifts`); no gift feed and no luxury strip rendered anywhere | GAP | medium |
| I5 | Sponsored ads: 3 live campaigns | `ADS`: Nefertiti restaurant Giza $300 (Omar), Caldera Suites Santorini $800 (Elena), Sakura Tours Kyoto $500 (Kenji); shown inside matching experiences (`adFor` by country + author) | Seed has **0** `sponsored_ads` rows; buy-ad form + "my ads" list exist (`src/app/market/page.tsx:350-367`, `/api/ads/route.ts`) but the campaigns list is empty | GAP | medium |
| I6 | Ad split calculator (live 60/40) | `adBudget` input + `splitCalc`: campaign price → traveller 60% / sfraa 40% (`renderAds`) | No calculator UI anywhere; only a static note "يحصل المسافر على 60% فورًا" (`src/app/market/page.tsx:351`). The 60% rule itself is implemented in `/api/ads/route.ts:57,92-103` | GAP | medium |
| I7 | "Open the first sponsored experience" demo link | `openFirstAdExp` | Absent | GAP | low |

## J. Group trips

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| J1 | Greece trip: Athens/Santorini, 15–19 Mar 2027, 5 days, $1,450, 7 of 12 seats | `GT`: dest GR, price 1450, seats 12, booked 7, date `15–19 March 2027` | Seed matches (145000 cents, 12/7, 2027-03-15→19); trips page poster + booking (`src/app/trips/page.tsx`) | MATCH | — |
| J2 | Included list | `GT.incl`: flights + 4-star hotels + transfers + Arabic guide + daily breakfast | Seed `included`: [طيران داخلي, فنادق 4 نجوم, مرشد عربي, جولات يومية] — transfers and daily breakfast replaced by "daily tours" | PARTIAL | low |
| J3 | 5-day programme | `GT.prog`: day 1 Plaka evening walk; day 2 Acropolis + afternoon **ferry** to Santorini; day 3 Oia/Fira + Oia castle sunset; day 4 catamaran; day 5 return | Seed `itinerary` json: day 2 "أثينا القديمة وسوق موناستيراكي", day 3 **flight** to Santorini (preview says ferry) | PARTIAL | low |
| J4 | Admin poster editor (destination / title / date / price / seats / booked / programme) | `fillGroupForm` / `saveGroup`, admin card "لوحة إدارة الموقع — تعديل بوستر الرحلة" (admin only) | Admin-only poster editor in `src/app/trips/page.tsx:47-112,262` | MATCH | — |
| J5 | Trip photo | `GT` poster image (`__IMGS[4]` Santorini) | Seed poster + fallback Santorini photo — K6 FIXED | MATCH | — |

## K. Passport

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| K1 | Stamps: one per country, from visits AND published experiences | `passStamps` / `passOf`: `PASS_VISITS[name]` + `EXPS` authored (verified kind for published) | `src/app/api/passport/route.ts:68-72` builds stamps from published experiences only; check-ins (`checkins` table + `/api/social/checkin`) never become stamps | PARTIAL | medium |
| K2 | 6 achievement badges | `PASS_BADGES`: أول ختم / نادي الخمس دول / جوّال العشر / رحّالة العشرين / ثلاث قارات / حول العالم — كل القارات | `src/app/api/passport/route.ts:89-100` `badgesFor`: 6 badges with the same thresholds (1/5/10/20/3-continents/all-continents) — names shortened (`٥ دول`, `١٠ دول`…) | MATCH | — |
| K3 | Passport leaderboard (ranked by stamps, continents, earliest stamp) | `passSorted`, `passRank`, `passLb` | `getpassportleaderboard` in `src/app/api/passport/route.ts:118-136` + page | MATCH | — |
| K4 | Passport book UI (cover, stamps, month view) | `passportSec`, `passAva`/`passName`/`passStats`/`passStamps`/`passMonth` | Book-cover + stamp cards in `src/app/passport/page.tsx` | MATCH | — |
| K5 | Travellers list (7 named travellers) | `PASS_TRAVELERS`: [عمر خليل, ليلى حسن, Islam, سارة الناصر, يوسف أمين, Kenji, Elena] | Leaderboard is computed from real users (7 demo users) | MATCH | — |

## L. Profile / account / auth

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| L1 | Public profile: avatar, cover, name, badge, username, bio, meta, stories, stamps, consult strip ($25), passport mini | `profileSec`, `renderProfile`, `pvConsStrip`/`pvConsPrice` ($25), `pvPassMini`, `pvStories`, `pvStamps` | `src/app/profile/[id]/page.tsx`: follow button (line 160-167), consult strip (174-176), followers/following stats (188-193). No stories rail, no passport mini, no badges row on the profile | PARTIAL | medium |
| L2 | Follow / unfollow a traveller | `toggleFollow` (users) | `src/app/profile/[id]/page.tsx:79-88` + `/api/users/[id]/follow` | MATCH | — |
| L3 | Account settings: name, username, email, phone, bio (+char count), home country, city, languages, interests, website, photo + cover | `pfName`/`pfUser`/`pfEmail`/`pfPhone`/`pfBio`/`bioCountNum`/`pfHome`/`pfCity`/`langChips`/`intChips`/`pfWeb`/`onPhoto`/`removePhoto` | `src/app/account/page.tsx`: name/bio/nationality/city/website + avatar/cover upload (294-334). **Missing: phone, languages chips, interests chips, bio character counter** | PARTIAL | medium |
| L4 | 6 notification switches | `SWITCHES`: public profile, show email, followed-country alerts, reply/comment alerts, gift alerts, consultation-booking alerts | No notification switches anywhere in `src/app/account/page.tsx` (grep: zero hits for switch/إشعار) | GAP | medium |
| L5 | Traveler / Explorer role switch without data loss | `setMember`, `mTrav`/`mExpl`, "التبديل بينهما لا يمسح أي بيانات" | `src/app/account/page.tsx:129-138,359-365` `switchrole` + same no-data-loss copy; role choice on register (`src/app/auth/page.tsx:152-159`) | MATCH | — |
| L6 | Consult price setting | `swConsult`, `pfConsPrice` | `src/app/account/page.tsx:370-373` consult price section | MATCH | — |
| L7 | Referral code + stats + copy link | `refSec`, `refLink`, `copyRef`, `refStats`, `refTable` | `src/app/account/page.tsx:391-420` code + joined count + earned; referral API `/api/earnings/referral` | MATCH | — |
| L8 | Saved experiences list | Saves via `toggleSave` | `src/app/account/page.tsx:90-94` fetches `/api/experiences/saved` | MATCH | — |
| L9 | Points display (Islam 980 points in sidebar) | Sidebar `sb-points`: 980 نقطة for Islam | Seed points: Islam 120, Layla 85, Omar 60, Youssef 40, Kenji 55 (no 980 anywhere); points are shown in search results but no sidebar points pill exists | PARTIAL | low |
| L10 | Auth: login/register, demo accounts, referral code on signup, first user becomes admin | `demoH`/`demoP`, role select, referral input; CONTRACT: first user is admin (Islam) | `src/app/auth/page.tsx`: demo buttons (182-189), role options (152-159), referral code input (164-169); seed marks Islam `is_admin=true` | MATCH | — |

## M. Earnings / referral / Gold Club / consultations

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| M1 | Earnings: $5 / 1,000 unique views, withdraw from $20, per-experience breakdown | `earnSec`: "$5 مقابل كل 1000 مشاهدة فريدة… الحد الأدنى للسحب $20. مثال: القاهرة 2,317 مشاهدة = $11.59، وليلى 3,666 = $18.33" | `src/app/earnings/page.tsx` (balance, breakdown, withdraw flow, progress bar) + `/api/earnings/route.ts`; rules match, but the worked example can never reproduce the preview's numbers because per-experience views were redistributed (see C5) | PARTIAL | medium |
| M2 | Withdrawal request + admin approve/reject | Withdraw flow implied by "سحب من $20" + admin section | Request form (`src/app/earnings/page.tsx:171-203`) + admin approve/reject (`src/app/admin/page.tsx:78-94`, `/api/admin/withdrawals`) | MATCH | — |
| M3 | Referral: 10% of invitee's first payment, 4 joined / 3 paid, events table | `renderRef`, `REFEVENTS` (3 events), "أعضاء سجّلوا من رابطك: 4", "دفعوا أول دفعة: 3" | Referral API + account section (L7); seed has **0** `referrals` rows, so a fresh install shows empty stats | PARTIAL | low |
| M4 | Gold Club: $9.99/month, 30% off consultations, badge on profile/stories/comments, trending priority | `clubSec`, `renderClub`, `joinClub`, `renderClubBadge` | Join + membership state in `src/app/gold/page.tsx` + `/api/gold/route.ts`; $9.99 and 30% verified (`src/lib/money.ts:7-8`) | MATCH | — |
| M5 | Gold member offers | `OFFERS` (4): guided trips −20%, flights −15%, hotels −25%, restaurants −20% (with descriptions) | `src/app/api/gold/route.ts:32-40` has **8 invented** offers with discount codes (trips −15%/−10%, flights −12%/−8%, hotels −20%/−15%, restaurants −10%/−10%) — different discounts, different items, codes that do not exist in the preview | GAP | medium |
| M6 | Consultations: 1-week private chat, traveller sets own price, example Layla $25/week (Paris/France) | `consultSec`: "المسافر يحدد سعره بنفسه — مثال: ليلى حسن — استشارة باريس وفرنسا بـ $25 / أسبوع"; `pvConsPrice` $25 | Weekly chat + per-traveller price + 30% Gold discount work (`src/app/consultations/page.tsx:112,123-124,154-186`). But seed prices: Omar $20, Elena $15, **Layla $0 (disabled — not listed as an expert at all)**; no $25 example anywhere | GAP | medium |

## N. Bring ("جبلي معاك")

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| N1 | 4 announced trips (travellers going abroad, with dates + notes) | `TRIPS`: Layla→JP 10–18 Dec 2026 (Kyoto/Tokyo), Omar→TR 5–9 Dec, Elena→GR 15–19 Dec, Sara→AE 2–6 Dec | Seed has **0** `bring_trips` rows; the bring page loads from `/api/bring` and renders empty | GAP | medium |
| N2 | 4 requests with statuses (pending / accepted / purchased / done), budgets, prices, fees, photos, mutual ratings | `REQS`: olive oil $60 budget (pending); matcha $40→$32 + fee $5 (accepted); Turkish coffee set $30→$24 + fee $4 (purchased, photo); Japanese knife $70→$58 + fee $6 (done, rated 5/5 both ways) | Request flow + statuses + purchase photo + mutual ratings all implemented (`src/app/bring/page.tsx:37-43,119-125`, `/api/bring/requests/route.ts`) — but with zero seed data the page is empty on a fresh install | PARTIAL | medium |
| N3 | Fee rule: 10% with $3 minimum | `brFee(p) = Math.max(3, Math.round(p * 0.10))` | `src/app/api/bring/requests/route.ts:104`: `commission = Math.round(itemPrice * BRING_COMMISSION)` — **the $3 floor is missing** (a $20 item would charge $2 instead of $3) | GAP | medium |
| N4 | Announce-my-trip form | `announceTrip` ("مسافر قريب؟ أعلن رحلتك واستقبل الطلبات") | Announce form exists in `src/app/bring/page.tsx` | MATCH | — |

## O. Challenges / friend duels / game / streak

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| O1 | Weekly challenge: entries are experiences, voted by likes/hearts, past winners | `CHAL`: 3 entries — Istanbul-family (Layla, 96 likes), Cairo-first-timers (Omar, 88), Marrakech (Youssef, 74); `renderChal`, `toggleChal` | Weekly challenge + entries + votes + past winners in `src/app/challenges/page.tsx:95-194`; seed has 1 challenge + 3 entries but **0** `challenge_votes` rows, so all entries sit at 0 votes | PARTIAL | medium |
| O2 | Friend 1v1 challenges + weekly friends leaderboard | `friendsSec`: `FRIENDS` (2 friends), `sendChallenge` / `acceptChal` / `declineChal`, `frLb` weekly leaderboard, `frType` | `/api/social/duels/route.ts` exists but **no page calls it** (only an icon mapping in `src/app/notifications/page.tsx:21`); no friend-challenge UI, no friends leaderboard anywhere | GAP | high |
| O3 | Game "Guess the country": 5 fixed questions, 4 country options each, score + streak + leaderboard | `GAMEPOOL` (5 questions: Eiffel/Paris→FR, Giza→EG, Santorini→GR, Tokyo/Kyoto→JP, Istanbul→TR), `renderGame`, `answer`, `syncScore`, `lbYou` | Daily photo-based game (deterministic pick from all 196 countries, 4 options) + leaderboard in `src/app/game/page.tsx:111-225` + `/api/game/route.ts:32-56,100-109` — same spirit, different mechanic; the 5 fixed questions do not exist | PARTIAL | medium |
| O4 | Daily check-in + streak dots + escalating points | `renderStreak`, `claimStreak`, `STREAK_R = [10,15,20,25,30,40,100]` (day 7 = 100), 7 dots | Check-in + 7 dots in `src/app/game/page.tsx:131-152` + `/api/social/checkin/route.ts`, but the reward schedule is different: flat `CHECKIN_POINTS = 10`/day + `WEEK_BONUS_POINTS = 150` on day 7 (route lines 29-30, 97, 123) — day 7 pays 150, not 100, and days 2–6 pay 10, not 15/20/25/30/40 | GAP | medium |
| O5 | Quiz "سافر بالذوق" (traveller-personality test, 5 questions → top-3 matching countries with match %) | `quizSec`, `QUIZQ` (5 questions), `renderQuiz`, `quizAnswer`, `retakeQuiz` — result shows 3 countries with photos, best experience + plan price, match 62–98% | Nothing: no page, API route, table, or seed data | GAP | medium |

## P. Polls ("صوّت على رحلتي")

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| P1 | 5 polls: types dest/food/act, 3 open + 2 decided, author + options + votes | `POLLS` (5): dest/food/act/dest/dest; `renderPolls`, `castVote`, `pollTotal` | Seed has **1** poll (`supabase/seed.sql`); the other 4 (incl. the 2 decided ones) are missing | GAP | medium |
| P2 | Create poll, vote, close poll, link an experience | `renderPollCreate`, `submitPoll`, `castVote` | Create/vote/close/link-experience all in `src/app/polls/page.tsx:63-76,111-193` | MATCH | — |
| P3 | Poll type/category (destination / food / activity / stay) | `POLLS[].type` (`dest`/`food`/`act`), `CATS`-style typing | No type/category field on polls in the port (generic question + options only) | GAP | low |

## Q. Trip planner

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| Q1 | Build a plan from real experiences: country + days + style (eco/lux) + budget → per-day cost from plan totals, flight cost from first experience, day blocks split across experiences | `buildPlan`, `renderTpResult`, `TP` form (`tpForm`) | Build/save/list/delete in `src/app/planner/page.tsx:36-53,72-140` + `/api/planner/route.ts` | PARTIAL | medium |
| Q2 | Correct totals | Totals derive from `PLANS` (see C3) | Planner totals inherit the port's wrong plan totals (C3) — fixing C3 fixes this | GAP (via C3) | high |
| Q3 | Saved plans persist + reload + delete | `savePlan`, `renderTpSaved`, `loadPlan`, `delPlan` | Saved plans list + view + delete in `src/app/planner/page.tsx:122-140` | MATCH | — |

## R. Search

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| R1 | Search countries, capitals, experiences, travellers | `heroSearch` (countries + experience/place counts); sidebar search; `renderAtlas` search | `/api/search/route.ts:18-20` searches countries (+capitals), experiences, travellers (limit 10 each); `src/app/search/page.tsx:46-79` renders all four groups | MATCH | — |
| R2 | Search famous places | `heroSearch` shows `placesOf(c.id).length` per country; `renderPlaces` search per country | Places are not searchable (no `places_cache` query in `/api/search/route.ts`) | GAP | medium |
| R3 | Search box on the home hero | `heroQ` | Absent (see A3) | GAP | medium |

## S. Notifications

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| S1 | Notifications centre (list, mark read, kinds incl. duel/streak) | Preview has NO notifications centre — only the 6 alert switches in settings (see L4) and `notif` mentions | Port HAS a centre: `src/app/notifications/page.tsx` (kinds incl. `duel`, `streak`) + `/api/notifications/route.ts`; header bell in `src/components/ui.tsx` | MATCH (port exceeds original) | — |
| S2 | Unread count badge | n/a (no centre in preview) | `useState(0)` initial unread in `src/app/notifications/page.tsx:27` renders `0` before the fetch settles (minor instance of the K9 pattern) | PARTIAL | low |

## T. Admin

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| T1 | Group-trip poster editor (admin only) | `fillGroupForm` / `saveGroup`, admin card in `groupSec` | Lives in `src/app/trips/page.tsx:47-112,262` (admin-gated) | MATCH | — |
| T2 | User management / withdrawal approvals / seed + warm-places tools | Preview admin = poster editor only (no user/withdrawal admin UI; demo-accounts box is informational) | `src/app/admin/page.tsx`: users list + make-admin, pending withdrawals approve/reject, re-seed, warm-places cache; `src/app/admin/page.tsx:31` total starts at `0` before load | MATCH (port exceeds original) | — |
| T3 | Backfill for country facts / plans | n/a (preview is static data) | `/api/admin/backfill-countries`, `/api/admin/backfill-plans`, `/api/admin/warm-places` exist | MATCH (port exceeds original) | — |

## U. Whole missing sections (no port page, API, or data at all)

| # | Section | Original (preview evidence) | Port | Sev |
|---|---|---|---|---|
| U1 | 360° virtual tours | `tourSec`, `TOURS` (8 tours: Giza, Oia, Eiffel, Kiyomizu-dera, Marrakech medina, Burj Khalifa, Maya Bay, Bosphorus; 3 hotspots each with title + description, ambient sound wind/sea, compass, rotate, drag/keyboard, `loadTour`/`stepTour`/`showSpot`/`toggleTourSound`); sidebar shows "جولات افتراضية 360° · 8", header nav item | Nothing — no page, no API route, no table, no seed data. (README already records this as "not ported"; it is still a user-visible gap vs the preview) | high |
| U2 | Stories (24h) | `storiesSec`, `STORIES` (3 stories × 3 segments with zoom, place, caption, hours), `renderStories`/`openStory`/`stepSeg`/`addStory`, `storyRemain` countdown; sidebar "قصص 24 ساعة · جديد" | API only (`/api/social/stories/route.ts`) + 1 seed row with no segments/captions; no viewer UI, no add-story UI | high |
| U3 | Embassy / emergency guide | See B7 (`EMERG`, 55 countries) | Nothing | high |
| U4 | Transport guides | See B6 (`TRANS`, 18 countries) | Nothing | high |
| U5 | Personality quiz | See O5 (`QUIZQ`, 5 questions) | Nothing | medium |
| U6 | Friend duels | See O2 (`friendsSec`) | API only, no UI | high |

## V. Shell / PWA / i18n / navigation / loading

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| V1 | PWA manifest + icons | `manifest` link, gold-globe icon | `public/manifest.webmanifest` + `src/app/layout.tsx:8-17` icons (192/512/maskable/apple) — K1 FIXED | MATCH | — |
| V2 | Service worker / offline mode | `registerSfraaSW`, `swChip` ("جارٍ تجهيز وضع عدم الاتصال…"), `offlineBar` ("يعمل دون اتصال"), PWA feature chips (fullscreen / offline / free) | No `sw.js`, no service-worker registration, no offline bar, no offline handling anywhere in `src/` or `public/` | GAP | high |
| V3 | Install guide (Android Chrome steps + iOS Safari steps) + install button + install bar | `installBtnTop`/`installBtnMain`, `pwaInstall`, `installBar`, `stepAndroid`/`stepIos`, `recAndroid`/`recIos`, `maybeShowInstallBar`/`dismissInstallBar`, `pwaIsStandalone`/`pwaPlatform` | Nothing (only the manifest, which alone does not surface install UI) | GAP | high |
| V4 | Splash screen | `splash` (gold-globe logo splash, `hideSplash`) | No splash (Next.js renders the page directly) | GAP | low |
| V5 | English UI toggle (full EN dictionary) | `toggleLang`/`setLang`, `langBtn`, `I` dictionary (234 keys), every string has ar + en | No language toggle anywhere in the port (grep: zero hits); UI is Arabic-only. CONTRACT.md itself requires "English toggle (client-side dictionary…)" | GAP | high |
| V6 | Header + sidebar navigation (all sections reachable) | Header nav (~20 links) + sidebar (~25 items incl. stories, tours 360°, polls, quiz, embassy, gifts, consult, profile, passport, market, bring, guides, PWA install) | Topbar has 12 links (`src/components/ui.tsx:20-32`); **no nav link to**: `/polls`, `/consultations`, `/search`, `/publish`, `/admin`, stories, tours, embassy, quiz, PWA install. `/publish` is reachable only from a country page; `/polls` and `/consultations` only by typing the URL | GAP | medium |
| V7 | Footer + sponsor | `<footer>`: logo, "برعاية Lama Basha", tagline "تجارب سفر حقيقية من مسافرين حقيقيين — لا إعلانات", "معاينة عامة ثابتة · المحتوى نموذج من النسخة الكاملة بتاريخ 26 نوفمبر 2026" | `src/components/ui.tsx:55-57` footer with sponsor + tagline (used by every page via `Shell`) — the "26 نوفمبر 2026" provenance line is missing | PARTIAL | low |
| V8 | Loading / empty states | Loading text, honest empty states ("لا توجد تجارب…", "no experiences yet") | Loading states present on inner pages; honest empty states present (e.g. market ads loading flag, `src/app/market/page.tsx:45-48`); home SSR fixed the `0`-count flash (K9) | MATCH | — |
| V9 | Theme (royal purple #6d28d9 + gold #d4af37, luxury look) | CSS variables, purple/gold throughout | `src/app/globals.css` + per-page CSS modules; design-upgrade pass applied | MATCH | — |

## W. Counts and stats (cross-check)

| Metric | Original (preview) | Port (seed.sql / live code) | Verdict |
|---|---|---|---|
| Countries | 196 (`COUNTRIES` 9 + `UNLIT_RAW` 187) | 196 rows | MATCH |
| Countries with full facts | 9 (`CMETA` + facts) | 9 (capital/currency/population+year/languages/region/area/calling code/lat/lng) | MATCH (display: see B2) |
| Experiences | 11 | 11 | MATCH (content: see §C) |
| Total views | 12,639 | 12,639 (sum) | MATCH (distribution: see C5) |
| Famous places | 325 real (13 × 25) + generated for 183 more | 36 | GAP |
| Apps (countries covered) | 45 | 9 distinct lists written, 0 served (5 globals served) | GAP |
| Phrases | 195 (15 × 13) | 65 (5 × 13) | GAP |
| Guides | 6 | 6 | MATCH (data: see §H) |
| Guide written reviews | 8 | 0 | GAP |
| Souvenirs | 12 | 12 | MATCH |
| Gifts | 12 (5 luxury) | 7 (0 luxury flag) | GAP |
| Polls | 5 | 1 | GAP |
| Weekly-challenge entries | 3 (96/88/74 likes) | 3 entries, 0 votes | PARTIAL |
| Game questions | 5 fixed | 0 fixed (daily generated) | PARTIAL |
| Quiz questions | 5 | 0 | GAP |
| Stories | 3 (× 3 segments) | 1 (no segments, no UI) | GAP |
| 360° tours | 8 (× 3 hotspots) | 0 | GAP |
| Emergency countries | 55 | 0 | GAP |
| Transport countries | 18 | 0 | GAP |
| Group trips | 1 (Greece) | 1 | MATCH (details: see J2–J3) |
| Bring trips / requests | 4 / 4 | 0 / 0 | GAP |
| Sponsored ads | 3 | 0 | GAP |
| Gold offers | 4 categories | 8 invented | GAP |
| Passport badges | 6 | 6 | MATCH |
| Demo users | 7 named travellers | 7 users | MATCH |
| Streak reward day 7 | 100 points | 150 points | GAP |
| Consult example price | Layla $25/week | Layla $0 (disabled) | GAP |

## Summary table (per section)

Counts are table rows in this audit (139 items total). "New" = not part of the already-known tickets in §0.

| Section | MATCH | GAP | PARTIAL | Total |
|---|---|---|---|---|
| A. Home / hero / globe / atlas / trending / feed | 4 | 6 | 1 | 11 |
| B. Country profiles | 2 | 5 | 4 | 11 |
| C. Experiences + plans + detail | 3 | 8 | 3 | 14 |
| D. Publish | 1 | 5 | 1 | 7 |
| E. Phrases library | 5 | 2 | 0 | 7 |
| F. Apps per country (cross-ref) | 0 | 1 | 0 | 1 |
| G. Famous places + photos | 1 | 3 | 1 | 5 |
| H. Guides | 3 | 6 | 3 | 12 |
| I. Market / gifts / ads | 1 | 5 | 1 | 7 |
| J. Group trips | 3 | 0 | 2 | 5 |
| K. Passport | 4 | 0 | 1 | 5 |
| L. Profile / account / auth | 6 | 1 | 3 | 10 |
| M. Earnings / referral / Gold / consultations | 2 | 2 | 2 | 6 |
| N. Bring | 1 | 2 | 1 | 4 |
| O. Challenges / duels / game / streak | 0 | 3 | 2 | 5 |
| P. Polls | 1 | 2 | 0 | 3 |
| Q. Trip planner | 1 | 1 | 1 | 3 |
| R. Search | 1 | 2 | 0 | 3 |
| S. Notifications | 1 | 0 | 1 | 2 |
| T. Admin | 3 | 0 | 0 | 3 |
| U. Whole missing sections | 0 | 6 | 0 | 6 |
| V. Shell / PWA / i18n / nav / loading | 3 | 5 | 1 | 9 |
| **Total** | **46** | **65** | **28** | **139** |

**Already-known tickets (§0):** 8 FIXED (K1, K2, K4, K6, K8, K12, K13, K14), 4 PARTIAL (K3 presence-fixed/wrong-data, K5, K9, K10), 2 STILL-GAP (K7 phrases-generic, K11 per-country apps — K11 accounts for 2 of the 65 GAP rows: B5 and F, one underlying issue).

**New gaps:** 63 distinct new GAP issues (65 GAP rows minus the double-counted per-country-apps row; K7 is counted as PARTIAL B4, not a GAP). New PARTIALs: 24 of 28 (excluding K3, K5, K9, K10).

## Top 10 highest-severity NEW gaps

1. **Experience data rewritten (§C, C1–C6)** — 9 of 11 plan totals wrong (e.g. Maldives eco $420 vs $1,618, lux $1,850 vs $7,630; Paris eco $310 vs $1,047), 7 of 11 day counts wrong, 9 of 11 titles rewritten, per-experience views redistributed (sum still 12,639), likes invented, ratings/authors changed. Seed + `plans_update.sql` + `experiencePlans.ts` all carry the same wrong numbers.
2. **Country experience filters return 0 results (B9)** — page sends Arabic filter values, API `eq()`s them against English keys; all three filters (type/budget/season) are broken.
3. **Gifts catalog wrong (I3)** — 7 invented gifts instead of the original 12; flight ticket $500 (was $35), hotel night $100 (was $75); compass/map/backpack/camera/yacht/balloon/jet/island all missing; no luxury tier.
4. **360° virtual tours entirely missing (U1)** — 8 tours × 3 hotspots, ambient sound, compass; sidebar + header nav item in the preview, nothing in the port (README already concedes it).
5. **Emergency / embassy guide entirely missing (B7/U3)** — 55 countries of police/ambulance/fire numbers + tourist-police notes; sidebar + header nav item, nothing in the port.
6. **Transport guides entirely missing (B6/U4)** — 18 countries of modes/prices/payment/warnings; a per-country-profile section in the preview, nothing in the port.
7. **Stories (24h) have no UI (U2)** — API + 1 seed row only; the preview's 3 stories × 3 captioned segments and viewer are absent; sidebar shows it as "جديد".
8. **Publish has no photo upload (D1–D2)** — no cover crop, no gallery; `/api/uploads` exists but the form never calls it; seed `images` is `{}` for all 11 experiences.
9. **Phrases: 10 of 15 languages missing (E1)** — 130 rows (it/de/ja/zh/ko/ru/pt/hi/th/el × 13); the 5 present languages are verbatim-correct.
10. **Famous places: 36 of 325, none generated (G1–G2)** — 13 countries × 25 in the preview plus generated places for the other 183 countries; the port shows an empty state for 187 countries, and place cards lack description/tip/city/price/hours/Maps link (G3).

Next tier (also high): English UI toggle missing (V5), trending section missing despite a working API (A5), atlas missing (A7), home feed has no category/budget filters (A4), friend 1v1 duels have no UI (O2), tip/best-time/avoid missing from every experience (C7), guide rates/years/reviews wrong or zero (H2–H4), PWA has no service worker / offline / install UI (V2–V3).

## Prioritised fix order (NEW gaps only)

**Phase 1 — data correctness (seed.sql + live-DB SQL; no code changes needed for most).**
1. Restore the 11 experiences from preview `EXPS` + `PLANS`: full titles, days [4,7,5,6,4,5,2,4,6,5,5], eco/lux totals, per-experience views [2317,1751,1490,1284,1122,987,892,867,734,655,540], likes [6,0,0,6,0,6,6,0,0,0,0], ratings [4.7,4.8,4.6,4.7,4.7,4.5,4.4,4.6,4.2,4.6,4.5], authors, `stay`/`move`/`perks` + `f/h/d` splits. Apply identically in `seed.sql`, `plans_update.sql`, `experiencePlans.ts`, and as live-DB SQL (the current `plans_update.sql` carries the wrong totals — replace it, do not just run it).
2. Replace the 7 invented gifts in `src/lib/money.ts` with the 12 preview `GIFTS` (exact names + prices $1–$10,000) and restore the 5-item luxury tier + gift feed.
3. Fix guide seed rows: rates [12,18,20,8,9,14], years [6,4,5,5,8,10], Cairo guide = Layla (not Islam), review counts [132,98,76,210,87,112] + the 8 written reviews from `GUIDES[].reviews`.
4. Add the 130 missing phrase rows (10 languages × 13) from preview `PHRASES`, verbatim.
5. Add the missing 289 `places_cache` rows (13 × 25 from `PLACES_REAL`) + place detail fields (description/tip/city/price/hours) or a generation step for the other 183 countries from the preview's `GEN` templates.
6. Seed the small sets: polls 5 (from `POLLS`), challenge votes (96/88/74), sponsored ads 3 (from `ADS`), bring trips 4 + requests 4 (from `TRIPS`/`REQS`), referrals events (from `REFEVENTS`), guide reviews (see 3), Gold offers 4 categories (from `OFFERS`), Layla consult price $25/week (currently 0).
7. Correct the streak schedule (`CHECKIN_POINTS`/`WEEK_BONUS_POINTS` in `src/app/api/social/checkin/route.ts` + `src/app/game/page.tsx:144`): escalating [10,15,20,25,30,40,100], day 7 = 100, not flat 10 + 150.

**Phase 2 — functional bugs (code, highest user impact).**
8. Fix country filters: either send the stored English keys from `src/app/country/[code]/page.tsx` or map Arabic→English in `src/app/api/countries/[code]/route.ts:40-46` (trip_type/budget_tier/season).
9. Fix country phrases strip: make `getCountryPhrases` in the countries route map language names→codes, or have the country page call `/api/phrases/country` (which already has the correct `LANGUAGE_BY_COUNTRY` map).
10. Wire per-country apps: make `buildExtras` in the countries route call `countryAppsFor(code, region)` from `src/lib/countryApps.ts` (currently dead code), then extend coverage from 9 toward the preview's 45 countries.
11. Add tip / best-time / avoid: new columns on `experiences` (+ seed values from `EXPS`), render in `src/app/experience/[id]/page.tsx`, add fields to the publish form.
12. Add photo upload to publish: cover (with ratio/crop) + gallery via the existing `/api/uploads/route.ts` + `sfraa-uploads` bucket; store in `cover_image_url` / `images`.
13. Render all country facts the API already returns (languages, area, calling code, population year) in the country page stats.
14. Bring fee floor: `Math.max(3, Math.round(price * 0.10))` in `src/app/api/bring/requests/route.ts:104` (preview `brFee`).

**Phase 3 — missing sections (new pages / routes / data).**
15. 360° tours (U1): new `/tours` page + data from `TOURS` (8 tours, hotspots, ambient sound) — largest single build; or explicitly defer with the user's agreement (README already defers it once).
16. Embassy guide (B7/U3): `EMERG` data (55 countries) as a section (country page and/or standalone page) with tel: links.
17. Transport guides (B6/U4): `TRANS` data (18 countries) as a country-page section.
18. Stories UI (U2): viewer + add-story on top of the existing `/api/social/stories` route; seed the 3 stories × 3 segments from `STORIES`.
19. Friend duels UI (O2): page on top of the existing `/api/social/duels` route + weekly friends leaderboard.
20. Quiz "سافر بالذوق" (O5): 5 questions from `QUIZQ` → top-3 countries with match %.
21. Atlas (A7): 196-country grid + region chips (`REGS`) + per-country counts, reusing `/api/catalog`.
22. Trending (A5): render the existing `/api/trending` data on the home page (top country + top experience cards).
23. Home feed filters (A4) + hero search (A3): category chips (`CATS`), budget filter by plan price, search box over countries.
24. PWA (V2–V3): service worker + offline bar + Android/iOS install steps + install button/bar.
25. English toggle (V5): client-side dictionary from the preview's `I` (234 keys) + `toggleLang`, per CONTRACT.md.
26. Navigation (V6): add topbar/sidebar links to `/polls`, `/consultations`, `/search`, `/publish`, `/admin` (admin-gated).
27. Account completeness (L4/L3): the 6 notification switches, interests + languages chips, phone field.
28. Gold offers (M5): replace the 8 invented offers with the 4 preview category offers (−20% trips, −15% flights, −25% hotels, −20% restaurants).

**Phase 4 — polish + verification.**
29. Experience compare toggle (C8), shared-cover correction for Giza-kids / Istanbul-budget (C13), fixed 5-question game pool as an option alongside the daily game (O3), poll types (P3), passport stamps from check-ins as well as experiences (K1), footer provenance line (V7), `useState(0)` initials in notifications/admin (S2/T2).
30. Verify live (needs a browser / live-DB check, not done here): run `LIVE_DB_FIXES.sql`, `LIVE_DB_PHRASES.sql`, and the corrected plans SQL on the live Supabase project; re-time home + country page loads (the ~8s / `0`-counts issue, K9); confirm globe rotation, place/guide photos, and demo login on the live site.

## What this audit could NOT verify

- **Live database state:** whether `LIVE_DB_FIXES.sql`, `LIVE_DB_PHRASES.sql`, or `plans_update.sql` have actually been run on the live Supabase project — the files exist, their application is unverified. Seed-file findings above apply to fresh installs; the live DB may differ in either direction.
- **Live rendering / performance:** no browser access in this task, so globe interaction, photo loading (including guide avatars from `randomuser.me`), and the reported ~8s load time were not measured live. The home page's SSR fix (K9) is code-verified only.
- **Visual parity:** layout/typography/spacing were not compared pixel-by-pixel; the design-upgrade pass (commit 7d048ec) is taken as given from the file record.
