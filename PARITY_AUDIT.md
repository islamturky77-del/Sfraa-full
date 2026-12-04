# sfraa — Full Parity Audit: original preview vs Next.js port (RE-AUDIT)

- **Date:** 2026-12-04 (re-audit; original audit same day, Worker F)
- **Auditor:** re-audit coordinator + 4 verification workers (read-only — no code or seed data was edited)
- **Original (reference):** `~/workspace/sfraa-deploy/index.html` (single-file preview, 4,102,057 bytes) + live preview https://sfraa-islamturky.vercel.app
- **Port (target):** `~/workspace/deploy/sfraa-vercel-supabase/` — GitHub `islamturky77-del/Sfraa-full`, main, HEAD `9438a86e`; live https://sfraa-full-islamturky.vercel.app (Vercel deployment `dpl_EdpfXm5VoMbocw69GZw1Y27inCQR` READY)
- **Method:** every item from the original 139-item audit re-verified against CURRENT code (grep/read) + LIVE API (curl). Live API wins over `seed.sql` where they differ. Live view counts drift upward during checks because unique-view counting increments on read — seed per-experience views match the preview exactly; live readings ranged 12,640–12,667 total during this audit (seed sum 12,639).
- **Verdicts:** MATCH = same behaviour/data · PARTIAL = present but different/incomplete · GAP = missing or wrong.
- **Severity:** high = user-visible missing feature or wrong data · medium = visual/polish or secondary feature · low = minor/cosmetic.
- **Snapshot caveat:** verdicts reflect HEAD 9438a86e as observed 2026-12-04 ~15:38–15:40 UTC. A round-4 build was noted as starting during this audit (gifts system first) — work landing after this snapshot may change some GAPs.

## Round 4 status (2026-12-04, deployed — HEAD `cdd07561`, Vercel `dpl_3rZZ9bPA` READY)

Round 4 built the remaining gaps. Items below are now FIXED in code (live-verified by curl where noted); several need the user to run the listed SQL files before the DATA shows live — the app serves the same content from static fallbacks meanwhile.
- **Gifts system (was GAP): FIXED** — live feed `GET /api/gifts`, luxury strip (5 gifts), gift modal, send buttons on experience/profile pages + home section. Needs `LIVE_DB_GIFTS.sql` for the 3 demo rows.
- **360° tours (was GAP): FIXED** — `/tours` page, 8 tours × 3 hotspots, compass, labelled as panned photos (not real panoramas); nav link added.
- **Emergency guide 55 countries + transport guides 18 countries (was GAP): FIXED** — country-page sections + API; needs `LIVE_DB_GUIDES.sql`.
- **Famous places 36→325 (was GAP): FIXED** — all 325 places + full cards (desc/tip/city/price/hours/best time/Maps link) + generated places for other countries; verified live (EG 5 DB rows, MV 3 real + 22 generated = 25). Needs `LIVE_DB_PLACES_1.sql` + `LIVE_DB_PLACES_2.sql` for the full 325 in the DB.
- **Stories UI (was GAP): FIXED** — rail + viewer on home, 3 stories × 8 segments verbatim. Needs `LIVE_DB_STORIES.sql`.
- **Publish photo upload (was GAP): FIXED** — cover crop + gallery (12–30) via `/api/uploads`, 196-country picker, city/tip/best/avoid fields, Traveler gate; tip/best/avoid/city also render on the experience page. Needs `LIVE_DB_PUBLISH.sql` (columns) before new publishes with those fields work.
- **English toggle (was GAP): FIXED** — language context + topbar toggle, home chrome + nav/footer translated, other pages show an honest Arabic-only banner.
- **Trending + atlas + home feed filters + hero search + PWA install (were GAP): FIXED** — all on home; service worker added (`public/sw.js`, offline shell/audio/static, network-first API) and the PWA note updated.
- **1v1 duels UI (was GAP): FIXED** — on the challenges page, wired to the duels API.
- **Guide rates/years/reviews (was GAP): FIXED** — 6 guides corrected to preview values, 8 exact reviews seeded, ratings blended from baseline + real reviews. Needs `LIVE_DB_GUIDES_ADS.sql`.
- **Sponsored ads (was GAP): FIXED** — 3 campaigns seeded, public `GET /api/ads?public=1`, 60/40 calculator, ad box + split on experiences. Needs `LIVE_DB_GUIDES_ADS.sql`.
- **Passport stamps from check-ins (was PARTIAL): FIXED** — API returns check-in stamps/streaks; passport page renders them, labelled as non-country stamps.
- **Plan compare (was PARTIAL): FIXED** — eco/lux/compare switch on experience pages, default compare.
- **Profile stories/passport mini/badges (was PARTIAL): FIXED** — all three added, real data only.
- **Still not live-verified in a browser:** gifts send flow end-to-end, stories viewer, tours rendering, EN toggle visual, SW registration/offline reload, publish upload end-to-end — all need a real browser check after the SQL files are run.

## Must-not-change (recorded, not audited as gaps)

Money rules verified identical in `src/lib/money.ts:5-13` and matching the preview (`$5 / 1000` unique views, withdraw from `$20`, Gold `$9.99`/month, 30% consult discount, bring 10%, ads 60/40, referral 10%, one unique view per visitor per day): `VIEW_RATE_PER_1000 = 5`, `MIN_WITHDRAWAL_CENTS = 2000`, `GOLD_CLUB_MONTHLY_CENTS = 999`, `GOLD_CLUB_CONSULT_DISCOUNT = 0.3`, `BRING_COMMISSION = 0.1`, `AD_CREATOR_SHARE = 0.6`, `REFERRAL_REWARD_RATE = 0.1`. Demo accounts `layla@sfraa.demo` / `omar@sfraa.demo` / `demo1234` present in `supabase/seed.sql` and shown on the home page (`src/app/page.tsx:51`) and auth page (`src/app/auth/page.tsx:182-189`). Do not change any of these while fixing gaps.

## 0. Already-known work — re-verification status

| # | Item | Status | Evidence |
|---|---|---|---|
| K1 | Globe / photos / icons | **MATCH** | `src/components/Globe.tsx` (446 lines, canvas globe + flat map, drag/auto-rotate/tap-to-open); `src/lib/images.ts` 9 country covers; `src/app/layout.tsx:7-14` manifest + 192/512/apple icons; `public/manifest.webmanifest` (`display: standalone`, gold theme) |
| K2 | Market empty / souvenirs missing | **MATCH** | Live `/api/market` returns 12 souvenirs, names + prices match preview `MKT` exactly (coin set $18, silk scarf $42, rug $35, coffee set $28, papyrus $15, blue eye $12, mask $30, lavender $22, elephant $16, dates $14, old coins $9, delight $11) |
| K3 | Experience plans empty / wrong data | **MATCH** | Live `/api/experiences?limit=30`: all 11 have eco+lux plans, day counts = `days` (Maldives 7/7, Cairo 4/4), totals = preview (Cairo 156/980, Maldives 1618/7630, Paris 1047/5397). Grounded days 6–7 verified live (Maldives eco day 6 "مافوشي على مهل: سوق الجزيرة ومقاهي الشاطئ", day 7 speedboat; lux day 6 resort facilities, day 7 seaplane) |
| K4 | Famous places same photo | **MATCH** (within the 36 seeded places) | `src/lib/placePhotos.ts` 36 distinct curl-verified Wikimedia thumbnails, wired in `src/app/country/[code]/page.tsx:172` |
| K5 | Guides no photos | **PARTIAL** | `src/app/guides/page.tsx:246-250` renders `g.user.avatar_url`; live `/api/guides` still generic `randomuser.me` portraits, `rating_avg: 0, rating_count: 0` (0 reviews) |
| K6 | Trips no photo | **MATCH** | Live `/api/trips`: Greece poster `/api/img/santorini.jpg`, 15–19 Mar 2027, 5 days, $1,450, 7/12 seats; `src/app/trips/page.tsx:181-182` Santorini fallback |
| K7 | Country phrases generic | **MATCH** (old audit was WRONG — now fixed) | `src/app/api/countries/[code]/route.ts` `LANGUAGE_NAME_TO_CODE` + `getCountryPhrases` maps Arabic language names → ISO codes. Live `?section=phrases`: EG → `ar` 13/13 Arabic; FR → `fr` 13/13 French; JP → `ja` 13/13 Japanese |
| K8 | `Bonjour` duplicate | **MATCH** | Live `/api/phrases`: 195 phrases, 15 languages × 13; "Bonjour" appears once; zero duplicate (language, phrase) pairs |
| K9 | Slow loads / `0` counts first | **PARTIAL** | Home fixed: SSR via `src/lib/catalog.ts` / `src/app/page.tsx` (`force-dynamic`, direct DB read); experience API ~1.0s on repeat visits. But `useState(0)` initials remain: `src/app/notifications/page.tsx:27` (`unread`), `src/app/admin/page.tsx:31` (`total`); country page still client-fetches 3 sections |
| K10 | Apps as letter tiles | **MATCH** | Country page renders grouped brand-colour cards: `src/app/country/[code]/page.tsx:256-290`, `appIcon` with `background: a.color` + `appInitials()` glyph — the preview's own `appInit()` design |
| K11 | Per-country apps identical list | **MATCH** (old audit was WRONG — now fixed) | `countryAppGroups` imported at `src/app/api/countries/[code]/route.ts:8`, called in `buildExtras`; `countryAppsFor` exported `src/lib/countryApps.ts:85`. Live `?section=extras`: EG 13 apps vs FR 13 apps, different lists |
| K12 | Place thumbnails | **MATCH** | Same as K4 |
| K13 | Phrases wording / diacritics | **MATCH** | Live EG first phrase `السلام عليكم` / `السَّلامُ عَلَيْكُم`; FR `Bonjour` / `بُونْجُور` — tashkeel verbatim as in preview; programmatic diff of all 195 live rows vs preview `PHRASES`: 0 diffs |
| K14 | Phrase audio | **MATCH** (stronger than the old TTS-only claim) | `src/lib/speak.ts:123-145` `playPhrase` plays the neural MP3 first (`audio_url`, `src/lib/phraseAudio.ts`), device speech only as labelled fallback (rate 0.92, per-language locale). Live: 13/13 phrases per country have non-null `audio_url`; 195/195 rows carry it; spot-checked MP3s return `200 audio/mpeg` |

---

## A. Home / hero / globe / atlas / trending / feed

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| A1 | Interactive globe + flat-map toggle | `globeCv`/`flatBox`, `drawGlobe`/`buildFlat`, `setMode`, drag rotate, auto-rotate, tap marker opens country; royal purple land, gold for the 9 lit countries | `src/components/Globe.tsx:54,370-378`, `src/app/page.tsx:40` renders `<Globe lit={lit}/>` | MATCH | — |
| A2 | Hero stats | `renderHeroStats`: 196 countries, 9 with experiences, 11 experiences, total views (sum of `EXPS.views`) | `src/app/page.tsx` stat row (SSR); live `/api/catalog` stats `{countries: 196, countriesWithExperiences: 9, experiences: 11, totalViews: 12667}` (drift = live view increments) | MATCH | — |
| A3 | Hero search (type ≥2 chars, country results with experience + place counts) | `heroQ`/`heroResults`, `heroSearch()` | No search box on home; search lives only on `/search` (`src/app/search/page.tsx`) | GAP | medium |
| A4 | Feed: category chips + budget filter + text search over all 11 experiences | `catChips`/`renderCats` (`CATS`: food/adv/cul/nat/shop/beach), `budgetSel` (low < $500 / mid $500–1000 / high > $1000 by plan price), `q`, `renderFeed` | Home shows only an unfiltered "featured" grid (top 8 by views), `src/lib/catalog.ts:51` `slice(0, 8)` | GAP | high |
| A5 | Trending section | `trendSec`/`renderTrend`: top country by views (EG), top experience, live cards | `/api/trending/route.ts` exists and works live (`mostViewedExperience` = Cairo, `mostTalkedCountry`, `mostTippedTraveler`) but **no page imports or renders it** (grep: only the route itself) | GAP | high |
| A6 | Stories rail (24h) | `storiesSec`/`storiesRail`, `STORIES` (3 stories × 3 segments, captions + places) | No UI anywhere (see §U) | GAP | high |
| A7 | World atlas: 196-country grid, region filter chips, per-country counts | `atlasSec`/`atlasGrid`/`atlasChips`, `REGS` (af/as/eu/na/sa/oc), `renderAtlas`, `ALLGEO` = 196 | No atlas view; home shows only the 9 countries with experiences | GAP | high |
| A8 | Daily streak card on home | `streakSec`/`streakCard`, `renderStreak`, `STREAK_R` | Streak lives only on `/game` (`src/app/game/page.tsx:106-152`, 7 dots) | PARTIAL | low |
| A9 | PWA install section on home | `installBtnMain`, `pwaState`, `stepAndroid`/`stepIos`, `swChip`, `renderPwa` | No install section / steps anywhere (see §V) | GAP | high |
| A10 | Group-trip / guides / market teaser cards | Home sections linking to each | `src/app/page.tsx` 3 teaser cards | MATCH | — |
| A11 | Demo-accounts notice | `demoH`/`demoP`: layla/omar demo accounts | `src/app/page.tsx:51` notice + `src/app/auth/page.tsx:182-189` demo buttons | MATCH | — |

## B. Country profiles

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| B1 | Cover-photo hero + follow button + follower count | `countryPanel`, `renderPanel`, `toggleFollow` | `src/app/country/[code]/page.tsx:97-112` hero + follow | MATCH | — |
| B2 | Quick facts: capital, currency, population + year, languages, region, area, calling code | `infoCellsHTML` / `panelInfoHTML`; `CMETA` + `countries` facts | API returns all 11 facts (`src/app/api/countries/[code]/route.ts` `buildExtras.facts`) and seed has full facts for all 9 countries — but the page renders only capital / currency / population / region + followers (`src/app/country/[code]/page.tsx:86-91`). Languages, area, calling code, population year never shown | PARTIAL | medium |
| B3 | Famous places with search / category filter / sort | `openPlaces`/`renderPlacesGrid`, `setPCat`, place cards with photo, rating, price level, description, tip, hours, duration, best time, Google Maps link (`mapsUrl`) | Search + category chips + rating/name sort present; distinct photos present (K4). But: only 36 seeded places for 9 countries (see §G); cards show name + rating + category + photo only — no description, tip, city, price level, hours/duration, Maps link | PARTIAL | medium |
| B4 | Phrases strip for the country's language, with audio | `phraseBoxHTML`, `refreshPhCountry`, `speakPhrase` | Strip + 🔊 button present with MP3 `audio_url` (`src/app/country/[code]/page.tsx:211-234`); live EG `ar` 13, FR `fr` 13, JP `ja` 13 (K7 fixed) | MATCH | — |
| B5 | Per-country apps as proper cards | `appsOf`/`APPS_REAL` (45 countries), `appsBoxHTML` | Live EG `appGroups`: ride [Uber, Careem, DiDi, inDrive], stay [Booking, Airbnb, Expedia], food [Talabat, **elmenus, Breadfast**], serv [Fawry, InstaPay, Vezeeta] — 13 total, curated; FR differs entirely. Matches preview `APPS_REAL` EG verbatim | MATCH | — |
| B6 | Transport guide per country | `transportBoxHTML`, `TRANS` (18 countries: modes with price + payment + warning, e.g. EG Cairo Metro EGP 8–20, felucca from EGP 150) | Nothing: no page, API route, table, or seed data (grep: only plan-cost `transport` fields, no `TRANS`) | GAP | high |
| B7 | Emergency / embassy guide | `embassySec`, `renderEmbassy`, `EMERG` (55 countries: police/ambulance/fire + tourist-police extras + notes, e.g. EG 122/123/180 + tourist police 126) | Nothing: no page, API route, table, or seed data | GAP | high |
| B8 | Local-guides box on the country page | `guideBoxHTML` / `jumpPl('guideBox')` — guides for that country inside the profile | No guides section on the country page (guides live only on `/guides`) | GAP | medium |
| B9 | Experiences grid + filters (type / budget / season / sort) | `countryExpHTML`, filters in `renderPanel` | Grid + 4 filters present; Arabic→English map in `src/app/api/countries/[code]/route.ts:19-46`. Live, percent-encoded: EG `trip_type=عائلي` → 1, `budget=اقتصادي` → 1, `season=شتاء` → 1, combined → 1; FR `ثنائي` → 1; `sort=cheapest` works | MATCH | — |
| B10 | "Add experience" for this country | `addExpFor` / `openPubForm` with country preselected | `src/app/country/[code]/page.tsx:349` links to plain `/publish` (no query param); `src/app/publish/page.tsx:51` defaults country to `'EG'` via free-text 2-letter input, not the viewed country; no city field | PARTIAL | low |
| B11 | Country profile opens for all 196 countries, incl. "no experiences yet" honest state | `renderPanel` for any `ALLGEO` country | Live `/api/countries/IS` → ok, Iceland, 0 experiences; `/api/catalog` = 196 countries; honest empty states present | MATCH | — |

## C. Experiences + plans + experience detail

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| C1 | Experience data: titles | `EXPS` full titles, e.g. `القاهرة لأول مرة: أهرامات ومتحف وخان الخليلي في ٤ أيام`, `المالديف بميزانية أذكى: جزيرة محلية + منتجع ليومين`, `باريس لشخصين: ٥ أيام رومانسية بدون إفلاس`, `إسطنبول بـ٥٠ دولارًا في اليوم: دليل الشباب الاقتصادي` | All 11 live titles = preview `EXPS` verbatim (live `/api/experiences?limit=30`) | MATCH | — |
| C2 | Days per experience | `EXPS.days`: [4,7,5,6,4,5,2,4,6,5,5] | Live days: Cairo 4, Giza 2, Maldives 7, Paris 5, Ist-family 6, Ist-budget 5, Santorini 4, Dubai 5, Kyoto 4, Bangkok 6, Marrakech 5 — all = preview | MATCH | — |
| C3 | Economy / luxury totals | `PLANS` eco totals [156,1618,1047,896,523,737,193,162,536,465,459], lux [980,7630,5397,2815,3184,3015,441,1263,2565,1720,2129]; `EXPS.budget` equals the eco total | Live eco totals [156,193,1618,1047,896,459,523,737,162,536,465] and lux [980,441,7630,5397,2815,2129,3184,3015,1263,2565,1720] = preview `PLANS` t-values exactly, all 11, both tiers | MATCH | — |
| C4 | Plan content (stay / transport / perks + flight/hotel/daily cost split) | `PLANS[id].eco/lux = {t,f,h,d,stay,move,perks}` — e.g. Maldives eco: flights $890, hotels $74/night, daily $30, stay "Arena Beach Hotel / Kaani Palm Beach — Maafushi", move "Qatar Airways economy + public speedboat" | All 11 `[id]` responses return `economy_plan`/`luxury_plan` with `{days, stay, move, perks, costs}`. Flights = preview `f` exactly for all 11/22 tiers; hotels total = preview `h` × days (e.g. Maldives eco 74×7=518); daily split food+transport+places = preview `d` × days (e.g. Maldives eco 105+53+52=210=30×7). `stay`/`move`/`perks` present and rendered (`src/app/experience/[id]/page.tsx:78-116`). Caveat: `h`/`d` are stored as totals, not per-night/per-day rates (derivable by ÷days); `stay`/`move`/`perks` wording spot-checked verbatim on Cairo + Maldives only. Day-by-day itineraries are a port addition (preview `PLANS` has no day array) | MATCH | — |
| C5 | Views per experience (sum 12,639) | `EXPS.views`: [2317,1751,1490,1284,1122,987,892,867,734,655,540] | Seed values match preview exactly (sum 12,639). Live readings drift from real unique-view counting: Cairo 2,323–2,324 vs 2,317, Maldives 1,759–1,760 vs 1,751; live sum 12,653–12,667. 9 of 11 exact live; the drift is live traffic, not a data error | PARTIAL | low |
| C6 | Likes / ratings / authors | `EXPS`: likes [6,0,0,6,0,6,6,0,0,0,0]; ratings [4.7,4.8,4.6,4.7,4.7,4.5,4.4,4.6,4.2,4.6,4.5]; authors [عمر خليل, سارة الناصر, ليلى حسن, ليلى حسن, Elena, سارة الناصر, ليلى حسن, Kenji, عمر خليل, يوسف أمين, عمر خليل] | Live likes/ratings/authors all = preview `EXPS` (live `users` join confirms names) | MATCH | — |
| C7 | Tip / best time / mistake-to-avoid on every experience | `EXPS` `tip`/`best`/`avoid` × 11; rendered in `openExp` as "نصيحة ذهبية" / "أفضل وقت للزيارة" / "خطأ يجب تجنبه" | No `tip`/`best_time`/`avoid` columns in `supabase/schema.sql:75-99` (grep: zero hits) and no dedicated boxes on the detail page — but the content is present verbatim inside `body` for all 11 (`grep -c` = 11 each for `نصيحة ذهبية` / `أفضل وقت للزيارة` / `خطأ يجب تجنبه` in `seed.sql`; live Cairo/Maldives `[id]` bodies carry the exact preview text). The reader sees it, but it is not structured data | PARTIAL | medium |
| C8 | Economy / Luxury / Compare plan switch | `planBar`, `setPlan`, `S.plan` (`eco`/`lux`/`compare`), `S.mTrack='compare'` default in `openExp`; feed prices follow the selected plan (`planPrice`) | Detail page always shows both plans side-by-side (`src/app/experience/[id]/page.tsx:174-176`); no plan switch, no compare mode, no plan-aware feed prices | PARTIAL | medium |
| C9 | Like / save / rate | `toggleLike`, `toggleSave`, rating display | Buttons + routes present (`src/app/experience/[id]/page.tsx:46-48,158-159`; `/api/experiences/[id]/like|save|rate`) | MATCH | — |
| C10 | Comments + replies on experiences | Preview has NO experience comments (its `comment` mentions are guide-rating comments + notification-switch text only) | Port HAS comments + replies (`src/app/experience/[id]/page.tsx:50-52,179-198`, `/api/experiences/[id]/comment`) | MATCH (port exceeds original) | — |
| C11 | Sponsored-ad badge + ad box inside an experience | `adFor` (matches ad by country + author), `adBoxHTML` (shows 60% traveller share), `adChip` | Box code exists with `إعلان ممول` badge (`src/app/experience/[id]/page.tsx:33,166-172`, `/api/experiences/[id]/ad/route.ts` queries `sponsored_ads`), but `seed.sql` contains zero `sponsored_ads` rows — no live ad can ever render. Code-only | PARTIAL | medium |
| C12 | Unique view counting (1 per visitor per day) | `experience_views` concept in preview copy ("مشاهدة واحدة لكل زائر في اليوم") | `src/app/api/experiences/[id]/route.ts:11-49` records `experience_views` (viewer_hash + viewed_on, raw IP never stored) and increments only on first view of the day; `force-no-store` + no-store fetch | MATCH | — |
| C13 | Cover photos (9 distinct photos, 2 shared) | `__IMGS[0..8]`; `EXPS` img indices [0,3,2,5,4,6,0,8,7,1,5] — Cairo/Giza share photo 0, Istanbul/Istanbul-budget share photo 5 | Cairo and Giza-kids both use `/api/img/cairo.jpg`, Istanbul-family and Istanbul-budget both use `/api/img/istanbul.jpg` — the preview's two shared-photo cases are now honoured (9 distinct covers, 2 shared) | MATCH | — |
| C14 | Photo gallery on published experiences | `wheelHTML` (photo wheel) when `e.photos` exists; publish uploads a gallery | `images: []` on all 11 live experiences; no gallery upload anywhere (see D1/D2) | GAP | medium |

## D. Publish a new experience

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| D1 | Cover photo upload with crop + ratio choice | `onCoverFile`, `cropTo`, `setCoverRatio`, `COVER_SIZES`, `renderCoverPrev`; "الموقع يعيد تحجيم كل صورة تلقائيًا" | No cover/photo/upload field anywhere in `src/app/publish/page.tsx` (grep: zero hits); `/api/uploads/route.ts` exists but publish never calls it (only `src/app/account/page.tsx:179` does) | GAP | high |
| D2 | Gallery (multi-photo) upload | `onGalleryFiles`, `addGalleryFiles`, `renderGalMeta` | Absent (same as D1); `toPlan` (`publish/page.tsx:39-48`) builds only day arrays, no images | GAP | high |
| D3 | Country picker (all 196) + city field | `renderPubForm`: country `<select>` over `ALLGEO`, city text input (max 40) | Country is a free-text 2-letter code input defaulting to `EG` (`src/app/publish/page.tsx:51,106-107`); no `<select>`, no city field at all | GAP | medium |
| D4 | Title / body / days / budget / category / trip type | `renderPubForm` fields (title, city, country, budget, days, `CATS`, `TT`) | Title, body, trip_type (Arabic values), season, days, budget tier, eco/lux totals present (`src/app/publish/page.tsx:103-147`). Missing: a `CATS`-style category field and city | PARTIAL | medium |
| D5 | Economy + luxury day-plan editors | `PLANS` structure (see C4) | `PlanEditor` for both plans (day title + places + notes, add/remove day) present (`src/app/publish/page.tsx:10-27,147-148`). No stay/move/perks/costs editing — `toPlan` derives costs from totals only | MATCH | — |
| D6 | Tip / best time / avoid fields | `EXPS` `tip`/`best`/`avoid` are part of every experience | No such fields in the form or the `experiences` table (see C7) | GAP | medium |
| D7 | Publishing restricted to Traveler members | `renderPubForm`: "النشر متاح للعضو «مسافر» فقط" when `S.member!=='traveler'` | API enforces it — `POST /api/experiences` returns 403 `النشر متاح لحسابات المسافرين فقط` unless `me.role === 'traveler'` (`src/app/api/experiences/route.ts:54-56`). But the page itself has no gate/redirect — it renders the full form to any signed-in user with only a text note (`publish/page.tsx:98`) | PARTIAL | medium |

## E. Phrases library

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| E1 | 15 languages × 13 phrases = 195 rows, 8 categories | `PHRASES` langs ar/en/fr/es/tr/it/de/ja/zh/ko/ru/pt/hi/th/el, 13 rows each, cats greet/thanks/dir/food/price/emerg/hotel/trans | Live `GET /api/phrases` returns **195 rows, 15 languages × 13**, 8 categories (greet/food/price/thanks 30 each, dir/trans/emerg/hotel as in preview) | MATCH | — |
| E2 | Wording + diacritics (tashkeel) verbatim | `PHRASES` rows, e.g. fr `Bonjour` / `بُونْجُور` (286 votes), ar `السَّلامُ عَلَيْكُم` | Programmatic diff of all 195 live rows vs preview `PHRASES`: **0 missing, 0 extra, 0 value diffs** (text, `pronunciation_ar` with tashkeel, `meaning_ar`, category, votes all identical; incl. `Bonjour` / `بُونْجُور` / 286, single occurrence) | MATCH | — |
| E3 | Audio pronunciation (speaker button, rate 0.92, per-language locale) | `speakPhrase`, `speechSynthesis`, rate 0.92 | `audio_url` present on **195/195** live rows (`.../Sfraa-uploads/audio/<lang>/<lang>-NN.mp3`); spot-checked 4 return **200 audio/mpeg** (fr-01, ar-01, ja-05, el-13). `src/lib/speak.ts` plays the MP3 first (`playPhrase`, `playMp3`), device `speechSynthesis` (rate 0.92, per-language locale) only as labelled fallback. Exceeds the old audit's TTS-only MATCH | MATCH | — |
| E4 | Vote for best phrase, top-voted highlight | `votePhrase`, `phVotes`, `phTopIdx` | Vote button + `my_voted` state and 👑 `الأعلى تصويتًا` highlight on max-vote card (`src/app/phrases/page.tsx:73-78,115,223-243`); live max votes 286 (Bonjour) | MATCH | — |
| E5 | Add a new phrase (language / category / text / pronunciation / meaning) | `addPhrase`, `phNewLang`/`phNewCat`/`phNewText`/`phNewPron`/`phNewMean` | Add form in `src/app/phrases/page.tsx:95,256-273` (posts `action: 'addphrase'`) | MATCH | — |
| E6 | Language + category filter chips, search, stats | `phLangChips`, `phCatChips`, `phQ`, `phStats` | Language chips with counts, category chips, search input, stats line (`src/app/phrases/page.tsx:121-190`, incl. `languages.length` languages count) | MATCH | — |
| E7 | Phrase author attribution | `phAuthor` (falls back to `PH_AUTHORS` rotation) | `author_id: null` on all 195 live rows; no author shown on phrase cards (grep: zero hits in `page.tsx`) | GAP | low |

## F. Apps per country — see B5 / K11

The preview's `APPS_REAL` covers 45 countries with real local apps (e.g. EG: Uber, Careem, DiDi, inDrive, Booking, Airbnb, Expedia, Talabat, elmenus…; 4–9 apps per country, categories ride/stay/food/serv). The port now serves it: `src/lib/appsData.ts` `APPS_BY_COUNTRY` has **45 keys** (AE, AR, AU, BD, BH, BR, CA, CN, CO, DE, DZ, EG, ES, FR, GB, GR, ID, IN, IT, JO, JP, KE, KR, KW, LB, MA, MX, MY, NG, NL, OM, PH, PK, PL, PT, QA, RU, SA, SG, TH, TN, TR, US, VN, ZA; 21 app definitions, 4 categories ride/stay/food/serv, 473 slots), wired via `countryAppGroups` in `src/app/api/countries/[code]/route.ts:126` with an `appsCurated` flag; non-45 countries get the regional fallback, labelled on the page as "تطبيقات عالمية وإقليمية" — matching the preview's regional-fallback behaviour. Live: EG 13 apps (incl. elmenus, Breadfast), FR 13 different, JP/SA 13 distinct each. Verdict: **MATCH**.

## G. Famous places + photos

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| G1 | 13 countries × 25 real places = 325 | `PLACES_REAL` (EG/AE/SA/FR/IT/TR/ES/GB/US/JP/TH/GR/MA, 25 each) | Live `?section=places` counts: EG 5, MV 3, FR/TR/GR/AE/JP/TH/MA 4 each = **36 total**, vs preview `PLACES_REAL` 325. Same 36 rows in `seed.sql:512+`. 289 places still missing | GAP | high |
| G2 | Generated places for the other 183 countries | `placesOf`: if no `PLACES_REAL`, generates from `GEN` templates per category (tour/mall/park/play/night/ride/stay/food/serv) with capital city, rating, price, description, tip | No generation code anywhere (grep `generat\|GEN_` in country page/API/`placePhotos.ts`: zero hits). Non-seeded countries render `لا توجد أماكن محفوظة لهذه الدولة بعد` (`src/app/country/[code]/page.tsx:202`) | GAP | high |
| G3 | Place detail: description + tip + city + price level + hours + duration + best time + review count + Maps link | `placeCard`, `CATP` (hrs/dur/best per category), `PRICE_L`, `mapsUrl` | `places_cache` columns are only country/category/name/name_en/address/lat/lng/rating/tags/source (`schema.sql:166+`); cards render name + rating + category + photo only (`country/[code]/page.tsx:168-196`). No description, tip, price level, hours, duration, best time, review count, or Maps link. (Only partial credit: `address` holds a city name, e.g. `الجيزة`.) | GAP | medium |
| G4 | Distinct thumbnail per place | `PLACES_REAL` entries are distinct places (photo = country image in preview, per-place identity by name) | `src/lib/placePhotos.ts` has 36 entries covering all 36 seeded places, each a distinct curl-verified Wikimedia URL, wired in the place card (`page.tsx:8,172`); hero image is fallback only. Coverage is complete within the seeded set (see G1 for the count gap) | MATCH | — |
| G5 | Honest "seeded, not live" labelling | Preview labels real vs generated (`real:true/false`) | Live API returns `source: 'seed'`, `note: 'أماكن محفوظة — ليست نتائج حية من OpenStreetMap'` (`src/app/api/countries/[code]/route.ts:55-62`), rendered on the country page via `placesNote` (`page.tsx:47-49,131`) | MATCH | — |

## H. Guides (local guide by the hour)

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| H1 | 6 guides, names/cities | `GUIDES`: عمر خليل (Istanbul), Kenji Watanabe (Kyoto), سارة الناصر (Dubai), ليلى حسن (Cairo), يوسف أمين (Marrakech), Elena Papadopoulos (Santorini) | Live `/api/guides`: Cairo = **Islam** ($11, 3 yrs); Layla is not a guide at all. Seed `supabase/seed.sql:294-301` same. Other 5 cities match preview persons | GAP | medium |
| H2 | Hourly rates | `GUIDES.rate`: [12, 18, 20, 8, 9, 14] (Omar $12, Kenji $18, Sara $20, Layla $8, Youssef $9, Elena $14) | Live: Omar 12 ✓, Kenji **15** (18), Sara **18** (20), Islam 11 (Layla 8), Youssef **10** (9), Elena 14 ✓ — 2/6 match | GAP | high |
| H3 | Years of residence | `GUIDES.yrs`: [6, 4, 5, 5, 8, 10] | Live: Omar 6 ✓, Kenji **8** (4), Sara 5 ✓, Islam 3 (Layla 5), Youssef **4** (8), Elena **5** (10) — 2/6 match | GAP | medium |
| H4 | Ratings + review counts | `GUIDES` r: [4.9, 4.9, 4.8, 4.9, 4.8, 4.9], n: [132, 98, 76, 210, 87, 112] | `src/app/api/guides/route.ts:24-38` computes rating from `guide_reviews`; seed has **0** `guide_reviews` rows, so live `/api/guides` shows **all 6 rating_avg 0, rating_count 0**; page shows "مرشد جديد — بلا تقييمات بعد" (`src/app/guides/page.tsx:258`) | GAP | high |
| H5 | Written reviews on the guide card | `GUIDES[].reviews`: 8 written reviews total (2/1/1/2/1/1), latest quoted on the card (`guideCardHTML`) | No seeded reviews; no review quotes rendered anywhere | GAP | medium |
| H6 | Tour types | `GUIDES.types`: walk/food/sights/shop combinations | Seed `tour_types`: city/food/history/culture/temples/beach/photography/shopping — a different taxonomy; the `walk`/`sights`/`shop` types from the preview do not exist | PARTIAL | medium |
| H7 | Languages per guide | `GUIDES.langs`: e.g. Omar ar/en/tr; Kenji ja/en; Youssef ar/fr/en; Elena el/en | Seed languages match per guide (Omar ar/tr/en ✓, Kenji ja/en ✓, Elena el/en/ar, Sara ar/en ✓, Youssef ar/fr/en ✓, Islam ar/en). Minor: port adds العربية to Elena (preview el/en only) | MATCH | — |
| H8 | Availability line ("available today from 4 pm") | `GUIDES.avail` per guide | No availability text anywhere in the port (no hits in guides page/API) | GAP | low |
| H9 | Booking: type + date + start time (11 slots 09:00–19:00) + 1–8 hours, total = rate × hours | `GDTIMES` (11 slots), `openGuideBook`, `confirmGuideBook` | Booking form + accept/decline/complete/cancel/rate flow in `src/app/guides/page.tsx:283-354` and `/api/guides/bookings/*`; time-slot list is a free `<input type="time">` (`page.tsx:308`) rather than the 11 preview slots | PARTIAL | low |
| H10 | Become-a-guide (join) + "my guide profile" edit | `renderGdJoin`, `joinAsGuide` ("مقيم في دولة؟ كن مرشدًا محليًا بالساعة") | Join/edit form in `src/app/guides/page.tsx:364+` ("ملفي كمرشد"), upsert API `src/app/api/guides/route.ts` POST | MATCH | — |
| H11 | Guide photo | Preview shows a country-photo header on the card + `avatar()` initials | Port renders `avatar_url` (generic randomuser.me portraits) — K5 PARTIAL | PARTIAL | low |
| H12 | Verified badge | `GUIDES.verified` (Omar ✓, Kenji **false**, Sara **false**, Layla ✓, Youssef ✓, Elena ✓) + `VBADGE` | Port `is_verified`: Kenji ✓, Sara ✓, **Youssef ✗** — 3 mismatches vs preview. Badge itself renders (`page.tsx:253`). **Old audit claimed "all 6 verified / MATCH" — that was wrong.** | PARTIAL | low |

## I. Market / souvenirs / gifts / sponsored ads

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| I1 | 12 souvenir items with story + place bought + photo | `MKT` (12 items, prices $9–$42, countries JP/MA/TR/EG/GR/IT/FR/TH/AE) | Live `/api/market`: 12 items, prices exactly $18/$42/$35/$28/$15/$12/$30/$22/$16/$14/$9/$11, with story + place + photo; market page shows story + place + photo + buy + messages + ratings | MATCH | — |
| I2 | Sell form (photo upload, category, price, place) | `mktSellForm`, `sellItem`, `mkPhotoRead` | Sell form in `src/app/market/page.tsx:113-125` (title/country/price/category/story/place) but photo is a **URL text field** ("ارفع الصورة من صفحة الرفع", line 219) — no file upload input | PARTIAL | medium |
| I3 | Gifts catalog: 12 gifts, $1–$10,000, 5 luxury | `GIFTS`: postcard $1, compass $3, map $5, backpack $10, camera $20, flight ticket $35, boutique hotel night $75, sunset yacht $500 ★lux, golden balloon $1000 ★lux, private jet $2500 ★lux, private island $5000 ★lux, around-the-world first class $10000 ★lux | `src/lib/money.ts:25-52`: exactly 12 gifts, $1–$10,000, prices match preview `GIFTS` verbatim (incl. flight $35, hotel $75), with `luxury: true` on the 5 luxury gifts. Luxury flag **is** rendered in the send-gift picker as 👑 (`src/app/market/page.tsx:325`) | MATCH | — |
| I4 | Gift feed (recent gifts) + luxury strip | `renderGiftFeed` (`GIFTFEED`: 3 entries), `renderLuxStrip` (5 lux gifts), `giftFor` from an experience author | Gift sending exists (`/api/earnings/gifts`); no gift feed and no luxury strip rendered anywhere (no `giftFeed`/`luxStrip` in `src/`). Note: the user has now asked for this as the TikTok-like gifts system in round 4 | GAP | medium |
| I5 | Sponsored ads: 3 live campaigns | `ADS`: Nefertiti restaurant Giza $300 (Omar), Caldera Suites Santorini $800 (Elena), Sakura Tours Kyoto $500 (Kenji); shown inside matching experiences (`adFor` by country + author) | Seed has **0** `sponsored_ads` rows; live `/api/ads` is auth-gated (401 unauthenticated), so live emptiness is inferred from seed. Buy-ad form + "my ads" list exist (`src/app/market/page.tsx:350-367`, `/api/ads/route.ts`) but the campaigns list is empty | GAP | medium |
| I6 | Ad split calculator (live 60/40) | `adBudget` input + `splitCalc`: campaign price → traveller 60% / sfraa 40% (`renderAds`) | No calculator UI anywhere; only a static note "يحصل المسافر على 60% فورًا" (`src/app/market/page.tsx:351`). The 60% rule itself is implemented in `/api/ads/route.ts:75` | GAP | medium |
| I7 | "Open the first sponsored experience" demo link | `openFirstAdExp` | Absent (no such link/function anywhere in `src/`) | GAP | low |

## J. Group trips

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| J1 | Greece trip: Athens/Santorini, 15–19 Mar 2027, 5 days, $1,450, 7 of 12 seats | `GT`: dest GR, price 1450, seats 12, booked 7, date `15–19 March 2027` | Live `/api/trips`: 15–19 Mar 2027, 5 days, $1,450 (145000¢), 12 seats / 7 taken; trips page poster + booking (`src/app/trips/page.tsx`) | MATCH | — |
| J2 | Included list | `GT.incl`: flights + 4-star hotels + transfers + Arabic guide + daily breakfast | Seed `included`: [طيران داخلي, فنادق 4 نجوم, مرشد عربي, جولات يومية] — transfers and daily breakfast replaced by "daily tours" | PARTIAL | low |
| J3 | 5-day programme | `GT.prog`: day 1 Plaka evening walk; day 2 Acropolis + afternoon **ferry** to Santorini; day 3 Oia/Fira + Oia castle sunset; day 4 catamaran; day 5 return | Live itinerary: day 2 "أثينا القديمة وسوق موناستيراكي", day 3 **flight** to Santorini (preview says ferry), day 4 beach/sunset — no catamaran, no Plaka evening day 1 | PARTIAL | low |
| J4 | Admin poster editor (destination / title / date / price / seats / booked / programme) | `fillGroupForm` / `saveGroup`, admin card "لوحة إدارة الموقع — تعديل بوستر الرحلة" (admin only) | Admin-only poster editor in `src/app/trips/page.tsx:47-112,248` | MATCH | — |
| J5 | Trip photo | `GT` poster image (`__IMGS[4]` Santorini) | Live poster + fallback Santorini photo — K6 MATCH | MATCH | — |

## K. Passport

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| K1 | Stamps: one per country, from visits AND published experiences | `passStamps` / `passOf`: `PASS_VISITS[name]` + `EXPS` authored (verified kind for published) | `src/app/api/passport/route.ts:68-72` builds stamps from published experiences only; check-ins (`checkins` table + `/api/social/checkin`) never become stamps | PARTIAL | medium |
| K2 | 6 achievement badges | `PASS_BADGES`: أول ختم / نادي الخمس دول / جوّال العشر / رحّالة العشرين / ثلاث قارات / حول العالم — كل القارات | Thresholds 1/5/10/20/3-continents match, but the "all continents" badge uses `conts >= Math.max(3, allContinents.length)` (`route.ts:89-100`) where `allContinents` derives only from experience countries (3 continents) — so it earns at **3 continents**, same as the 3-continent badge. Preview requires **6** continents. Names also shortened. **Old audit claimed MATCH — overstated.** | PARTIAL | medium |
| K3 | Passport leaderboard (ranked by stamps, continents, earliest stamp) | `passSorted`, `passRank`, `passLb` | `getpassportleaderboard` in `src/app/api/passport/route.ts:118-136` + page; live `?action=getpassportleaderboard` ranks by stamps → continents → earliest stamp | MATCH | — |
| K4 | Passport book UI (cover, stamps, month view) | `passportSec`, `passAva`/`passName`/`passStats`/`passStamps`/`passMonth` | Book-cover + stamp cards in `src/app/passport/page.tsx:94+`; **no month view** (`passMonth` equivalent) found | PARTIAL | low |
| K5 | Travellers list (7 named travellers) | `PASS_TRAVELERS`: [عمر خليل, ليلى حسن, Islam, سارة الناصر, يوسف أمين, Kenji, Elena] | Live leaderboard has **6** members — Islam is absent (he authored 0 experiences, and the board is computed from experience authors only). **Old audit claimed MATCH — wrong.** | PARTIAL | low |

## L. Profile / account / auth

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| L1 | Public profile: avatar, cover, name, badge, username, bio, meta, stories, stamps, consult strip ($25), passport mini | `profileSec`, `renderProfile`, `pvConsStrip`/`pvConsPrice` ($25), `pvPassMini`, `pvStories`, `pvStamps` | `src/app/profile/[id]/page.tsx`: follow button (160-167), consult strip (174-176), followers/following stats (188-193). No stories rail, no passport mini, no badges row on the profile | PARTIAL | medium |
| L2 | Follow / unfollow a traveller | `toggleFollow` (users) | `src/app/profile/[id]/page.tsx:79-88` + `/api/users/[id]/follow` | MATCH | — |
| L3 | Account settings: name, username, email, phone, bio (+char count), home country, city, languages, interests, website, photo + cover | `pfName`/`pfUser`/`pfEmail`/`pfPhone`/`pfBio`/`bioCountNum`/`pfHome`/`pfCity`/`langChips`/`intChips`/`pfWeb`/`onPhoto`/`removePhoto` | `src/app/account/page.tsx`: name/bio/nationality/city/website + avatar/cover upload (294-334). **Missing: phone, languages chips, interests chips, bio character counter** (zero hits) | PARTIAL | medium |
| L4 | 6 notification switches | `SWITCHES`: public profile, show email, followed-country alerts, reply/comment alerts, gift alerts, consultation-booking alerts | No notification switches anywhere in `src/app/account/page.tsx` (grep: zero hits for switch/إشعار) | GAP | medium |
| L5 | Traveler / Explorer role switch without data loss | `setMember`, `mTrav`/`mExpl`, "التبديل بينهما لا يمسح أي بيانات" | `src/app/account/page.tsx:129-138,359-365` `switchrole` + same no-data-loss copy; role choice on register (`src/app/auth/page.tsx:152-159`) | MATCH | — |
| L6 | Consult price setting | `swConsult`, `pfConsPrice` | `src/app/account/page.tsx:370-373` consult price section | MATCH | — |
| L7 | Referral code + stats + copy link | `refSec`, `refLink`, `copyRef`, `refStats`, `refTable` | `src/app/account/page.tsx:391-420` code + joined count + earned; referral API `/api/earnings/referral`. **No copy-link button** (no نسخ/clipboard hits). **Old audit claimed MATCH — overstated.** | PARTIAL | low |
| L8 | Saved experiences list | Saves via `toggleSave` | `src/app/account/page.tsx:90-94` fetches `/api/experiences/saved` | MATCH | — |
| L9 | Points display (Islam 980 points in sidebar) | Sidebar `sb-points`: 980 نقطة for Islam | Points pill exists on account page ("⭐ {points} نقطة", line 259) but seed Islam = **120**, not 980; no sidebar points pill exists | PARTIAL | low |
| L10 | Auth: login/register, demo accounts, referral code on signup, first user becomes admin | `demoH`/`demoP`, role select, referral input; CONTRACT: first user is admin (Islam) | `src/app/auth/page.tsx`: demo buttons (182-189), role options (152-159), referral code input (164-169); seed marks Islam `is_admin=true` | MATCH | — |

## M. Earnings / referral / Gold Club / consultations

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| M1 | Earnings: $5 / 1,000 unique views, withdraw from $20, per-experience breakdown | `earnSec`: "$5 مقابل كل 1000 مشاهدة فريدة… الحد الأدنى للسحب $20. مثال: القاهرة 2,317 مشاهدة = $11.59، وليلى 3,666 = $18.33" | `src/app/earnings/page.tsx` (balance, breakdown, withdraw flow, progress bar) + `/api/earnings/route.ts`; rules match. Live per-experience views now match preview except Cairo 2,324 vs 2,317 (+7) and Maldives 1,760 vs 1,751 (+9) from live view increments; live sum 12,655 vs 12,639. **Layla's total is exactly 3,666** (1284+892+1490), so her $18.33 example reproduces; Cairo's $11.59 is now $11.62. But the earnings page shows a generic breakdown, **no literal worked-example text**. **Old audit's "views redistributed" reason is stale.** | PARTIAL | medium |
| M2 | Withdrawal request + admin approve/reject | Withdraw flow implied by "سحب من $20" + admin section | Request form (`src/app/earnings/page.tsx:171-203`) + admin approve/reject (`src/app/admin/page.tsx:49,78,167-169`, `/api/admin/withdrawals`) | MATCH | — |
| M3 | Referral: 10% of invitee's first payment, 4 joined / 3 paid, events table | `renderRef`, `REFEVENTS` (3 events), "أعضاء سجّلوا من رابطك: 4", "دفعوا أول دفعة: 3" | Referral API + account section (L7); seed has **0** `referrals` rows, so a fresh install shows empty stats (preview: 4 joined / 3 paid, 3 `REFEVENTS`). Note: register does insert a `referrals` row (`src/app/api/auth/route.ts:182`), so live stats can populate via signups | PARTIAL | low |
| M4 | Gold Club: $9.99/month, 30% off consultations, badge on profile/stories/comments, trending priority | `clubSec`, `renderClub`, `joinClub`, `renderClubBadge` | $9.99/mo + 30% consult discount verified live (`/api/gold`: 999¢, 0.3) and join/renew works (`src/app/gold/page.tsx` + `/api/gold/route.ts`). But the **gold badge is not rendered on profile/stories/comments** (no gold-badge hits outside `gold/page.tsx` itself; only `btn-gold` CSS class elsewhere). **Old audit claimed MATCH — overstated.** | PARTIAL | medium |
| M5 | Gold member offers | `OFFERS` (4): guided trips −20%, flights −15%, hotels −25%, restaurants −20% (with descriptions) | `src/app/api/gold/route.ts:32-40` has **8 invented** offers with discount codes (trips −15%/−10%, flights −12%/−8%, hotels −20%/−15%, restaurants −10%/−10%) — different discounts, different items, codes that do not exist in the preview | GAP | medium |
| M6 | Consultations: 1-week private chat, traveller sets own price, example Layla $25/week (Paris/France) | `consultSec`: "المسافر يحدد سعره بنفسه — مثال: ليلى حسن — استشارة باريس وفرنسا بـ $25 / أسبوع"; `pvConsPrice` $25 | Weekly chat + per-traveller price + 30% Gold discount work (`src/app/consultations/page.tsx:112,123-124,154-186`). But seed prices: Omar $20, Elena $15, **Layla $0 (disabled — not listed as an expert at all)**; experts API filters `consult_price_cents > 0` (`src/app/api/consultations/route.ts:35`); no $25 example anywhere | GAP | medium |

## N. Bring ("جبلي معاك")

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| N1 | 4 announced trips (travellers going abroad, with dates + notes) | `TRIPS`: Layla→JP 10–18 Dec 2026 (Kyoto/Tokyo), Omar→TR 5–9 Dec, Elena→GR 15–19 Dec, Sara→AE 2–6 Dec | Seed has **0** `bring_trips` rows; live `/api/bring` returns `{"trips":[]}` | GAP | medium |
| N2 | 4 requests with statuses (pending / accepted / purchased / done), budgets, prices, fees, photos, mutual ratings | `REQS`: olive oil $60 budget (pending); matcha $40→$32 + fee $5 (accepted); Turkish coffee set $30→$24 + fee $4 (purchased, photo); Japanese knife $70→$58 + fee $6 (done, rated 5/5 both ways) | Request flow + statuses + purchase photo + mutual ratings all implemented (`src/app/bring/page.tsx:37-43,119-125,273-282`, `/api/bring/requests/route.ts`) — but with zero seed data the page is empty on a fresh install | PARTIAL | medium |
| N3 | Fee rule: 10% with $3 minimum | `brFee(p) = Math.max(3, Math.round(p * 0.10))` | `src/app/api/bring/requests/route.ts:104`: `commission = Math.round(itemPrice * BRING_COMMISSION)` — **the $3 floor is still missing** (a $20 item would charge $2 instead of $3) | GAP | medium |
| N4 | Announce-my-trip form | `announceTrip` ("مسافر قريب؟ أعلن رحلتك واستقبل الطلبات") | Announce form exists in `src/app/bring/page.tsx:140-146` | MATCH | — |

## O. Challenges / friend duels / game / streak

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| O1 | Weekly challenge: entries are experiences, voted by likes/hearts, past winners | `CHAL`: 3 entries — Istanbul-family (Layla, 96 likes), Cairo-first-timers (Omar, 88), Marrakech (Youssef, 74); `renderChal`, `toggleChal` | Weekly challenge + entries + votes + winner logic in `src/app/challenges/page.tsx:95-194` and `/api/social/challenges/route.ts:92-97`; seed has 1 challenge + 3 entries + **4 `challenge_votes`**; live `GET /api/social/challenges` returns entries with votes **2/1/1**. **Old audit said 0 votes — wrong.** Still partial: preview entries carried 96/88/74 likes, and there are no closed/past winners yet (only 1 open challenge) | PARTIAL | medium |
| O2 | Friend 1v1 challenges + weekly friends leaderboard | `friendsSec`: `FRIENDS` (2 friends), `sendChallenge` / `acceptChal` / `declineChal`, `frLb` weekly leaderboard, `frType` | `/api/social/duels/route.ts` exists but **no page calls it** (only an icon mapping in `src/app/notifications/page.tsx:21`); no friend-challenge UI, no friends leaderboard anywhere | GAP | high |
| O3 | Game "Guess the country": 5 fixed questions, 4 country options each, score + streak + leaderboard | `GAMEPOOL` (5 questions: Eiffel/Paris→FR, Giza→EG, Santorini→GR, Tokyo/Kyoto→JP, Istanbul→TR), `renderGame`, `answer`, `syncScore`, `lbYou` | Daily deterministic game (seeded LCG pick from 15-country `GAME_COUNTRIES`, 4 options) + leaderboard in `src/app/game/page.tsx:111-225` + `/api/game/route.ts:27-56,100-109` — same spirit, different mechanic; the 5 fixed questions do not exist | PARTIAL | medium |
| O4 | Daily check-in + streak dots + escalating points | `renderStreak`, `claimStreak`, `STREAK_R = [10,15,20,25,30,40,100]` (day 7 = 100), 7 dots | Check-in + 7 dots in `src/app/game/page.tsx:131-152` + `/api/social/checkin/route.ts`, but the reward schedule is different: flat `CHECKIN_POINTS = 10`/day + `WEEK_BONUS_POINTS = 150` on day 7 (`route.ts:29-30, 97, 123`) — day 7 pays 150, not 100, and days 2–6 pay 10, not 15/20/25/30/40 | GAP | medium |
| O5 | Quiz "سافر بالذوق" (traveller-personality test, 5 questions → top-3 matching countries with match %) | `quizSec`, `QUIZQ` (5 questions), `renderQuiz`, `quizAnswer`, `retakeQuiz` — result shows 3 countries with photos, best experience + plan price, match 62–98% | Nothing: no page, API route, table, or seed data (grep: zero hits) | GAP | medium |

## P. Polls ("صوّت على رحلتي")

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| P1 | 5 polls: types dest/food/act, 3 open + 2 decided, author + options + votes | `POLLS` (5): dest/food/act/dest/dest; `renderPolls`, `castVote`, `pollTotal` | Seed has **1** poll and live `GET /api/social/polls` returns 1 poll (Layla, open, 2 votes); the other 4 (incl. the 2 decided ones) are missing. (Note: `/api/polls` and `/api/challenges` return 404 HTML — the real routes are `/api/social/polls` and `/api/social/challenges`.) | GAP | medium |
| P2 | Create poll, vote, close poll, link an experience | `renderPollCreate`, `submitPoll`, `castVote` | Create/vote/close/link-experience all in `src/app/polls/page.tsx:63-101` | MATCH | — |
| P3 | Poll type/category (destination / food / activity / stay) | `POLLS[].type` (`dest`/`food`/`act`), `CATS`-style typing | A `question_type` field exists but with different semantics: seed value is `'single'` (vote mode), route `src/app/api/social/polls/route.ts:110` defaults `'trip'`, and the create form (`polls/page.tsx:76`) sends no type at all. No `dest`/`food`/`act` category anywhere | GAP | low |

## Q. Trip planner

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| Q1 | Build a plan from real experiences: country + days + style (eco/lux) + budget → per-day cost from plan totals, flight cost from first experience, day blocks split across experiences | `buildPlan`, `renderTpResult`, `TP` form (`tpForm`) | Build/save/list/delete in `src/app/planner/page.tsx:36-53,72-140` + `/api/planner/route.ts` (`total_usd` = experience `economy_total`/`luxury_total`; per-day = total/days, `planner/page.tsx:98-101`). But day blocks come from a single best experience's plan, not split across experiences, and there is no separate flight-cost-from-first-experience | PARTIAL | medium |
| Q2 | Correct totals | Totals derive from `PLANS` (see C3) | Live `GET /api/experiences` eco totals are exactly the preview set {156, 1618, 1047, 896, 523, 737, 193, 162, 536, 465, 459} and lux {980, 7630, 5397, 2815, 3184, 3015, 441, 1263, 2565, 1720, 2129}; days multiset matches preview [4,7,5,6,4,5,2,4,6,5,5] | MATCH | — |
| Q3 | Saved plans persist + reload + delete | `savePlan`, `renderTpSaved`, `loadPlan`, `delPlan` | Saved plans list + view + delete in `src/app/planner/page.tsx:27,47-63,122-140` + `/api/planner` GET/DELETE (seed has 1 `trip_plans` row) | MATCH | — |

## R. Search

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| R1 | Search countries, capitals, experiences, travellers | `heroSearch` (countries + experience/place counts); sidebar search; `renderAtlas` search | `/api/search/route.ts:18-20` searches countries (+capitals), experiences, travellers (limit 10 each); `src/app/search/page.tsx:46-79` renders all four groups; live `?q=القاهرة` returns EG with full facts + experiences | MATCH | — |
| R2 | Search famous places | `heroSearch` shows `placesOf(c.id).length` per country; `renderPlaces` search per country | Places are not searchable (no `places_cache` query in `/api/search/route.ts`) | GAP | medium |
| R3 | Search box on the home hero | `heroQ` | Absent (see A3); `src/app/page.tsx:37` hero has no input | GAP | medium |

## S. Notifications

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| S1 | Notifications centre (list, mark read, kinds incl. duel/streak) | Preview has NO notifications centre — only the 6 alert switches in settings (see L4) and `notif` mentions | Port HAS a centre: `src/app/notifications/page.tsx` (kinds incl. `duel`, `streak_badge`) + `/api/notifications/route.ts`; header bell in `src/components/ui.tsx` | MATCH (port exceeds original) | — |
| S2 | Unread count badge | n/a (no centre in preview) | `useState(0)` initial unread in `src/app/notifications/page.tsx:27` renders `0` before the fetch settles (minor instance of the K9 pattern) | PARTIAL | low |

## T. Admin

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| T1 | Group-trip poster editor (admin only) | `fillGroupForm` / `saveGroup`, admin card in `groupSec` | Lives in `src/app/trips/page.tsx:47-112,262` (admin-gated) | MATCH | — |
| T2 | User management / withdrawal approvals / seed + warm-places tools | Preview admin = poster editor only (no user/withdrawal admin UI; demo-accounts box is informational) | `src/app/admin/page.tsx`: users list + make-admin, pending withdrawals approve/reject (:78-94), re-seed (:96), warm-places cache (:115-124). Caveat: `total` still `useState(0)` at `:31` | MATCH (port exceeds original) | — |
| T3 | Backfill for country facts / plans | n/a (preview is static data) | `/api/admin/backfill-countries`, `/api/admin/backfill-plans`, `/api/admin/warm-places`, plus `seed`, `users`, `withdrawals` exist | MATCH (port exceeds original) | — |

## U. Whole missing sections (no port page, API, or data at all)

| # | Section | Original (preview evidence) | Port | Sev |
|---|---|---|---|---|
| U1 | 360° virtual tours | `tourSec`, `TOURS` (8 tours: Giza, Oia, Eiffel, Kiyomizu-dera, Marrakech medina, Burj Khalifa, Maya Bay, Bosphorus; 3 hotspots each with title + description, ambient sound wind/sea, compass, rotate, drag/keyboard, `loadTour`/`stepTour`/`showSpot`/`toggleTourSound`); sidebar shows "جولات افتراضية 360° · 8", header nav item | Nothing — no page, no API route, no table, no seed data. (README already records this as "not ported"; it is still a user-visible gap vs the preview) | high |
| U2 | Stories (24h) | `storiesSec`, `STORIES` (3 stories × 3 segments with zoom, place, caption, hours), `renderStories`/`openStory`/`stepSeg`/`addStory`, `storyRemain` countdown; sidebar "قصص 24 ساعة · جديد" | API only (`/api/social/stories/route.ts`) + 1 seed row with no segments/captions (live `/api/social/stories` returns 1 story); no viewer UI, no add-story UI (zero `.tsx` callers) | high |
| U3 | Embassy / emergency guide | See B7 (`EMERG`, 55 countries) | Nothing | high |
| U4 | Transport guides | See B6 (`TRANS`, 18 countries) | Nothing | high |
| U5 | Personality quiz | See O5 (`QUIZQ`, 5 questions) | Nothing | medium |
| U6 | Friend duels | See O2 (`friendsSec`) | API only, no UI | high |

## V. Shell / PWA / i18n / navigation / loading

| # | Item | Original (preview evidence) | Port | Verdict | Sev |
|---|---|---|---|---|---|
| V1 | PWA manifest + icons | `manifest` link, gold-globe icon | `public/manifest.webmanifest` (standalone, theme `#6d28d9`) + `src/app/layout.tsx:8-17` icons (192/512/maskable/apple) — K1 MATCH | MATCH | — |
| V2 | Service worker / offline mode | `registerSfraaSW`, `swChip` ("جارٍ تجهيز وضع عدم الاتصال…"), `offlineBar` ("يعمل دون اتصال"), PWA feature chips (fullscreen / offline / free) | No `sw.js`, no service-worker registration anywhere in `src/` or `public/` (`public/` holds only `favicon.svg` + `manifest.webmanifest`); no offline bar, no offline handling | GAP | high |
| V3 | Install guide (Android Chrome steps + iOS Safari steps) + install button + install bar | `installBtnTop`/`installBtnMain`, `pwaInstall`, `installBar`, `stepAndroid`/`stepIos`, `recAndroid`/`recIos`, `maybeShowInstallBar`/`dismissInstallBar`, `pwaIsStandalone`/`pwaPlatform` | Nothing (only the manifest, which alone does not surface install UI) | GAP | high |
| V4 | Splash screen | `splash` (gold-globe logo splash, `hideSplash`) | No splash (Next.js renders the page directly) | GAP | low |
| V5 | English UI toggle (full EN dictionary) | `toggleLang`/`setLang`, `langBtn`, `I` dictionary (234 keys), every string has ar + en | No language toggle anywhere in the port (grep: zero hits); UI is Arabic-only. CONTRACT.md itself requires "English toggle (client-side dictionary…)" | GAP | high |
| V6 | Header + sidebar navigation (all sections reachable) | Header nav (~20 links) + sidebar (~25 items incl. stories, tours 360°, polls, quiz, embassy, gifts, consult, profile, passport, market, bring, guides, PWA install) | Topbar has 12 links (`src/components/ui.tsx:20-32`); **no nav link to**: `/polls`, `/consultations`, `/search`, `/publish`, `/admin`, stories, tours, embassy, quiz, PWA install. `/publish` is reachable only from a country page; `/polls` and `/consultations` only by typing the URL | GAP | medium |
| V7 | Footer + sponsor | `<footer>`: logo, "برعاية Lama Basha", tagline "تجارب سفر حقيقية من مسافرين حقيقيين — لا إعلانات", "معاينة عامة ثابتة · المحتوى نموذج من النسخة الكاملة بتاريخ 26 نوفمبر 2026" | `src/components/ui.tsx:55-57` footer with sponsor + tagline (used by every page via `Shell`) — the "26 نوفمبر 2026" provenance line is missing. Note: that line describes the *preview* itself, so the full app should not copy it verbatim; the gap is only the missing "last updated" note | PARTIAL | low |
| V8 | Loading / empty states | Loading text, honest empty states ("لا توجد تجارب…", "no experiences yet") | Loading states present on inner pages (incl. the purple/gold skeleton on experience pages); honest empty states present (e.g. market ads loading flag, `src/app/market/page.tsx:45-48`); home SSR fixed the `0`-count flash (K9) | MATCH | — |
| V9 | Theme (royal purple #6d28d9 + gold #d4af37, luxury look) | CSS variables, purple/gold throughout | `src/app/globals.css:2` `--purple: #6d28d9`, `:5` `--gold: #d4af37` + per-page CSS modules; design-upgrade pass applied | MATCH | — |

## W. Counts and stats (cross-check)

| Metric | Original (preview) | Port (seed.sql / live code) | Verdict |
|---|---|---|---|
| Countries | 196 (`COUNTRIES` 9 + `UNLIT_RAW` 187) | 196 rows (live `/api/catalog`) | MATCH |
| Countries with full facts | 9 (`CMETA` + facts) | 9 (capital/currency/population+year/languages/region/area/calling code/lat/lng) | MATCH (display: see B2) |
| Experiences | 11 | 11 | MATCH |
| Total views | 12,639 | Seed sum 12,639; **live sum 12,653–12,667** across checks during this audit — drift from live unique-view counting since deploy; per-experience seed values match preview [2317,1751,1490,1284,1122,987,892,867,734,655,540] | MATCH (live drift explained) |
| Famous places | 325 real (13 × 25) + generated for 183 more | 36 | GAP |
| Apps (countries covered) | 45 | 45 — `src/lib/appsData.ts` `APPS_BY_COUNTRY` has 45 keys, wired via `countryAppGroups` (`src/app/api/countries/[code]/route.ts:126`); live EG 13 / FR 13 / JP 13 distinct | MATCH |
| Phrases | 195 (15 × 13) | 195 (15 × 13) — seed + live `/api/phrases` | MATCH |
| Guides | 6 | 6 | MATCH (count; data: see §H) |
| Guide written reviews | 8 | 0 (live `rating_count: 0` for all 6) | GAP |
| Souvenirs | 12 | 12 (live `/api/market`) | MATCH |
| Gifts | 12 (5 luxury) | 12 (5 luxury) — `src/lib/money.ts:25-52` | MATCH |
| Polls | 5 | 1 | GAP |
| Weekly-challenge entries / votes | 3 entries, 96/88/74 likes | 3 entries, **4 votes (2/1/1 live)** | PARTIAL |
| Game questions | 5 fixed | 0 fixed (daily generated) | PARTIAL |
| Quiz questions | 5 | 0 | GAP |
| Stories | 3 (× 3 segments) | 1 (no segments, no UI) | GAP |
| 360° tours | 8 (× 3 hotspots) | 0 | GAP |
| Emergency countries | 55 | 0 | GAP |
| Transport countries | 18 | 0 | GAP |
| Group trips | 1 (Greece) | 1 | MATCH (details: see J2–J3) |
| Bring trips / requests | 4 / 4 | 0 / 0 (live `/api/bring` `trips: []`) | GAP |
| Sponsored ads | 3 | 0 | GAP |
| Gold offers | 4 categories | 8 invented | GAP |
| Passport badges | 6 | 6 | MATCH |
| Demo users | 7 named travellers | 7 users | MATCH |
| Streak reward day 7 | 100 points | 150 points | GAP |
| Consult example price | Layla $25/week | Layla $0 (disabled) | GAP |

## Summary table (per section)

Counts are table rows in this audit (139 section rows + 14 §0 rows = 153 items total).

| Section | MATCH | GAP | PARTIAL | Total |
|---|---|---|---|---|
| §0 Already-known work | 11 | 0 | 2 | 14 |
| A. Home / hero / globe / atlas / trending / feed | 4 | 6 | 1 | 11 |
| B. Country profiles | 5 | 3 | 3 | 11 |
| C. Experiences + plans + detail | 9 | 1 | 4 | 14 |
| D. Publish | 1 | 4 | 2 | 7 |
| E. Phrases library | 6 | 1 | 0 | 7 |
| F. Apps per country (cross-ref) | 1 | 0 | 0 | 1 |
| G. Famous places + photos | 2 | 3 | 0 | 5 |
| H. Guides | 2 | 6 | 4 | 12 |
| I. Market / gifts / ads | 2 | 4 | 1 | 7 |
| J. Group trips | 3 | 0 | 2 | 5 |
| K. Passport | 1 | 0 | 4 | 5 |
| L. Profile / account / auth | 5 | 1 | 4 | 10 |
| M. Earnings / referral / Gold / consultations | 1 | 2 | 3 | 6 |
| N. Bring | 1 | 2 | 1 | 4 |
| O. Challenges / duels / game / streak | 0 | 3 | 2 | 5 |
| P. Polls | 1 | 2 | 0 | 3 |
| Q. Trip planner | 2 | 0 | 1 | 3 |
| R. Search | 1 | 2 | 0 | 3 |
| S. Notifications | 1 | 0 | 1 | 2 |
| T. Admin | 3 | 0 | 0 | 3 |
| U. Whole missing sections | 0 | 6 | 0 | 6 |
| V. Shell / PWA / i18n / nav / loading | 3 | 5 | 1 | 9 |
| **Total** | **65** | **51** | **36** | **153** |
| Section rows only (excl. §0, for comparison with the original audit) | 54 | 51 | 34 | 139 |

**Change vs the original audit (section rows only):** 46 → **54** MATCH (+8), 65 → **51** GAP (−14), 28 → **34** PARTIAL (+6). 14 former GAPs moved: 8 to MATCH, 6 to PARTIAL.

**§0 now:** 11 MATCH, 2 PARTIAL (K5, K9), 0 GAP — all 14 known tickets are at least fixed in presence; K5/K9 remain partial only.

## What the old audit got wrong (now corrected)

1. **K7 / B4 (country phrases generic)** — was STILL-GAP/PARTIAL; the language name→code map was already fixed in round 2 and is verified live (EG `ar` 13, FR `fr` 13, JP `ja` 13).
2. **K11 / B5 / §F (per-country apps)** — was STILL-GAP; the full 45-country system is wired and serving live (EG 13 apps incl. elmenus/Breadfast, FR 13 different).
3. **B9 (country filters return 0)** — was GAP/high; the Arabic→English map is live and verified (EG `عائلي`/`اقتصادي`/`شتاء` each return 1).
4. **C1–C4, C6 (experience data)** — were GAP; all 11 experiences are now preview-verbatim live (titles, days, totals, views, likes, ratings, authors, stay/move/perks + f/h/d splits).
5. **C13 (shared cover photos)** — was PARTIAL ("changed"); both shared-photo pairs are now honoured (Cairo/Giza share cairo.jpg, Istanbul pair share istanbul.jpg).
6. **E1 (phrases 10 languages missing)** — was GAP; all 195 rows / 15 languages are live, 0 diffs vs preview.
7. **E3 (phrase audio)** — was MATCH on TTS only; now neural MP3-first for all 195, TTS only as labelled fallback.
8. **G4 (distinct place thumbnails)** — was PARTIAL; all 36 seeded places have distinct verified thumbnails.
9. **I3 (gifts catalog)** — was GAP; the exact 12 preview gifts + 5 luxury flags are in `src/lib/money.ts`, luxury 👑 renders in the gift picker.
10. **Q2 (planner totals)** — was GAP via C3; totals are now exactly the preview set.
11. **O1 (challenge votes)** — old audit said 0 votes; seed has 4 votes, live 2/1/1.
12. **D7 (publish Traveler gate)** — was GAP; the API now enforces 403 for non-Travelers (UI gate still missing → PARTIAL).
13. **C7 (tip/best/avoid)** — was GAP; the content is verbatim in every experience body (not structured columns → PARTIAL).
14. **C5 (views)** — was GAP; seed values are exact, only live drift (+6 Cairo, +8 Maldives) from real view counting.
15. **H12 (guide verified badges)** — old audit claimed MATCH "all 6 verified"; the preview actually has Kenji and Sara **unverified**, and the port has them verified while Youssef is unverified — 3 mismatches (PARTIAL).
16. **K2 (passport badges)** — old audit claimed MATCH; the "all continents" badge earns at 3 continents in the port vs 6 in the preview (PARTIAL).
17. **K5 (passport travellers)** — old audit claimed MATCH; the live leaderboard has 6 members, Islam is missing (PARTIAL).
18. **L7 (referral copy link)** — old audit claimed MATCH; there is no copy-link button (PARTIAL).
19. **M4 (Gold Club badge)** — old audit claimed MATCH; the gold badge is not rendered on profile/stories/comments (PARTIAL).
20. **M1 (earnings example)** — old audit's "views redistributed" reason is stale; Layla's 3,666 / $18.33 reproduces exactly.
21. **P3 (poll type)** — old audit said "no type field"; a `question_type` field exists but with different semantics (`'single'`/`'trip'`), and the preview `dest`/`food`/`act` categories are still missing.

## Top 10 remaining REAL gaps (ranked)

1. **Famous places: 36 of 325, none generated (G1–G2)** — 289 places missing; the other 187 countries show an empty state; place cards also lack description/tip/city/price/hours/Maps link (G3). High.
2. **360° virtual tours entirely missing (U1)** — 8 tours × 3 hotspots, ambient sound, compass; sidebar + header nav item in the preview, nothing in the port. High.
3. **Emergency / embassy guide entirely missing (B7/U3)** — 55 countries of police/ambulance/fire numbers + tourist-police notes. High.
4. **Transport guides entirely missing (B6/U4)** — 18 countries of modes/prices/payment/warnings, a per-country-profile section in the preview. High.
5. **English UI toggle missing (V5)** — UI is Arabic-only; the preview has a 234-key EN dictionary; CONTRACT.md itself requires it. High.
6. **Publish has no photo upload (D1–D2)** — no cover crop, no gallery; `/api/uploads` exists but the form never calls it; seed `images` is `{}` for all 11 experiences. Also no country picker / city field (D3). High.
7. **Guide data wrong (H1–H5)** — Cairo guide is Islam, not Layla; rates 2/6 match, years 2/6 match; 0 reviews and 0 written reviews for all 6 guides (every guide shows "مرشد جديد"). High.
8. **Stories (24h) have no UI (U2)** — API + 1 seed row only; the preview's 3 stories × 3 captioned segments and viewer are absent; sidebar shows it as "جديد". High.
9. **PWA has no service worker / offline / install UI (V2–V3)** — no `sw.js`, no registration, no install guide/button/bar. (Note: on Vercel standalone hosting a service worker CAN be delivered, unlike Muse hosting — this is fixable here.) High.
10. **Trending section missing despite a working API (A5) + atlas missing (A7) + home feed has no category/budget filters (A4)** — three home-page sections that exist as data/API but are never rendered. High/medium.

Next tier (also high/medium): friend 1v1 duels have no UI (O2), personality quiz missing (O5), gift feed + luxury strip missing (I4 — user has now asked for this as the TikTok-like gifts system in round 4), Gold offers invented (M5), Layla consult $25 missing (M6), bring seed data 0/0 + fee floor (N1–N3), sponsored ads 0 (I5), polls 1/5 (P1), hero search (A3), nav links missing (V6), notification switches (L4), account completeness (L3), streak schedule (O4), plan compare switch (C8).

## INTENTIONAL differences (not gaps — do not "fix")

These are differences by design between the full app and the session-only preview; they are not parity failures:

- **Accounts, login/register, publishing, permanent saves** — the full app has them; the preview is session-only by design (no login, no publishing, no saved progress). This is the core product difference the user chose.
- **Port exceeds the preview (present in the full app, absent in the preview — recorded as MATCH, not gaps):** experience comments + replies (C10), notifications centre (S1), admin user management / withdrawal approvals / re-seed / warm-places / backfill tools (T2–T3), server-side Traveler gate on publish (D7), day-by-day itineraries inside plans (C4 addition), neural MP3 phrase audio where the preview only had device TTS (E3).
- **Footer provenance line (V7):** the preview's "معاينة عامة ثابتة · … بتاريخ 26 نوفمبر 2026" describes the preview itself; the full app should not copy it verbatim. Only a generic "last updated" note is missing.
- **Splash screen (V4):** a single-file preview needs a splash while it boots; a Next.js app renders directly. Cosmetic; keep as low GAP only if the user wants the branded splash back.
- **Live view drift (C5):** live view counts grow above the seed values because real unique-view counting is working — this is the full app behaving correctly, not a data mismatch.

## Prioritised fix order (remaining gaps only)

**Phase 1 — data correctness (seed.sql + live-DB SQL; no code changes needed for most).**
1. Add the missing 289 `places_cache` rows (13 × 25 from `PLACES_REAL`) + place detail fields (description/tip/city/price/hours) or a generation step for the other 183 countries from the preview's `GEN` templates (G1–G3).
2. Fix guide seed rows: Cairo guide = Layla (not Islam), rates [12,18,20,8,9,14], years [6,4,5,5,8,10], verified flags per preview (Kenji/Sara unverified, Youssef verified), review counts [132,98,76,210,87,112] + the 8 written reviews from `GUIDES[].reviews` (H1–H5, H12).
3. Seed the small sets: polls 5 (from `POLLS`), sponsored ads 3 (from `ADS`), bring trips 4 + requests 4 (from `TRIPS`/`REQS`), referrals events (from `REFEVENTS`), Gold offers 4 categories (from `OFFERS`), Layla consult price $25/week (currently 0), challenge votes at preview levels (96/88/74) or past winners (M5, M6, N1, P1, I5, M3, O1).
4. Correct the streak schedule (`CHECKIN_POINTS`/`WEEK_BONUS_POINTS` in `src/app/api/social/checkin/route.ts` + `src/app/game/page.tsx:144`): escalating [10,15,20,25,30,40,100], day 7 = 100, not flat 10 + 150 (O4).
5. Add tip / best-time / avoid as structured columns on `experiences` (+ seed values from `EXPS`), render in `src/app/experience/[id]/page.tsx`, add fields to the publish form (C7, D6).

**Phase 2 — functional bugs (code, highest user impact).**
6. Add photo upload to publish: cover (with ratio/crop) + gallery via the existing `/api/uploads/route.ts` + `Sfraa-uploads` bucket; store in `cover_image_url` / `images`; add country `<select>` (196) + city field (D1–D3, C14, I2 photo input).
7. Render all country facts the API already returns (languages, area, calling code, population year) in the country page stats (B2); add the local-guides box to the country page (B8); fix the "add experience" link to preselect the viewed country (B10).
8. Bring fee floor: `Math.max(3, Math.round(price * 0.10))` in `src/app/api/bring/requests/route.ts:104` (preview `brFee`) (N3).
9. Passport: stamps from check-ins as well as experiences; "all continents" badge requires 6 continents; leaderboard must include Islam / all 7 travellers (K1, K2, K5).
10. Gold badge rendering on profile/stories/comments (M4); referral copy-link button (L7); account completeness — phone, languages + interests chips, bio character counter, 6 notification switches (L3, L4); Gold offers replaced with the 4 preview categories (M5).
11. Plan compare switch (eco/lux/compare) on the experience page (C8); ad split calculator 60/40 (I6); search famous places (R2).

**Phase 3 — missing sections (new pages / routes / data).**
12. Gift feed + luxury strip (I4) — the user has now asked for this as the TikTok-like gifts system (live gift feed, luxury strip, gift modal); round 4 started with it.
13. 360° tours (U1): new `/tours` page + data from `TOURS` (8 tours, hotspots, ambient sound) — largest single build; or explicitly defer with the user's agreement (README already defers it once).
14. Embassy guide (B7/U3): `EMERG` data (55 countries) as a section (country page and/or standalone page) with tel: links.
15. Transport guides (B6/U4): `TRANS` data (18 countries) as a country-page section.
16. Stories UI (U2): viewer + add-story on top of the existing `/api/social/stories` route; seed the 3 stories × 3 segments from `STORIES`.
17. Friend duels UI (O2): page on top of the existing `/api/social/duels` route + weekly friends leaderboard.
18. Quiz "سافر بالذوق" (O5): 5 questions from `QUIZQ` → top-3 countries with match %.
19. Atlas (A7): 196-country grid + region chips (`REGS`) + per-country counts, reusing `/api/catalog`.
20. Trending (A5): render the existing `/api/trending` data on the home page (top country + top experience cards).
21. Home feed filters (A4) + hero search (A3): category chips (`CATS`), budget filter by plan price, search box over countries.
22. PWA (V2–V3): service worker + offline bar + Android/iOS install steps + install button/bar (deliverable on Vercel hosting).
23. English toggle (V5): client-side dictionary from the preview's `I` (234 keys) + `toggleLang`, per CONTRACT.md.
24. Navigation (V6): add topbar/sidebar links to `/polls`, `/consultations`, `/search`, `/publish`, `/admin` (admin-gated).

**Phase 4 — polish + verification.**
25. Experience compare toggle (C8), shared-cover correction is done (C13); fixed 5-question game pool as an option alongside the daily game (O3), poll types (P3), footer "last updated" note (V7), `useState(0)` initials in notifications/admin (S2/T2), Greece trip included-list + programme details (J2–J3: transfers/breakfast, ferry day 2, catamaran), guide availability lines + 11 time slots (H8–H9), tour-type taxonomy alignment (H6), profile stories rail + passport mini + badges row (L1), planner day blocks split across experiences + flight cost from first experience (Q1).
26. Verify live (needs a browser / live-DB check, not done here): globe rotation, place/guide photos, demo login on the live site; re-time home + country page loads; confirm the live DB matches seed after each SQL run.

## What this audit could NOT verify

- **Live rendering / performance:** no browser access in this task, so globe interaction, photo loading (including guide avatars from `randomuser.me`), and page load times were not measured live. The home page's SSR fix (K9) and the ~1s experience API are curl-verified only.
- **Live database state beyond the public API:** auth-gated endpoints (`/api/ads` returns 401 anonymously; `/api/consultations`, `/api/passport` likewise) were verified from seed.sql instead of live data. Seed-file findings apply to fresh installs; the live DB may differ where a SQL file has not been run.
- **Visual parity:** layout/typography/spacing were not compared pixel-by-pixel; the design-upgrade pass (commit 7d048ec) is taken as given from the file record.
- **Round-4 work in flight:** a round-4 build (gifts system first, then remaining gaps) was noted as starting during this audit; verdicts here are a snapshot of HEAD 9438a86e and may already be changing.
