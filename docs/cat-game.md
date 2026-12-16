# قطة سفرة — Cat Game

Trial build at `/game` (tab «قطة سفرة», alongside «خمّن الدولة»).
History: Islam rejected a movement-control monster game, asked for a
SHEIN Puppy-Keep-style pet, then said the 3D cat's gameplay loop itself
was the problem — rebuilt 2026-12-17 on the full SHEIN loop: daily tasks
+ generous food, satisfying feeding, friend help/sharing. **No movement
controls, taps and big buttons only. Cat is 3D, larger and clearer,
scene brighter.**

## Gameplay loop
- **HUD**: food 🐟, coins 🪙, streak 🔥, cat level ⭐ (level = progress/10+1).
- **3D cat (Three.js, `src/components/CatScene3D.tsx`)**: primitives in a
  bright room, soft shadows, blink/tail/breathing, eat/play/clean/sleep/pet
  animations, light drag-rotate, tap to pet, capped pixel ratio, pauses
  when hidden, 2D SVG fallback. Growth: kitten → bow 50% → bell collar
  85% → hat 95% → crown 100%.
- **Feeding is the main action**: big إطعام button + x5/x10, each feeding
  costs 8 food, floating `+%` and hearts, progress bar moves visibly.
  Care buttons: لعب 🧶 / تنظيف 🫧 / نوم 🌙 / مداعبة 💗. Stats
  الشبع/السعادة/الطاقة/النظافة with gentle decay.
- **Daily tasks inside Sfraa** (link to do it + claim once/day, +5 coins
  each): streak check-in 🔥 20→30→40→50→60→80→120 food over 7 days,
  browse an experience 30, like 15, comment 40, share 40,
  guess-the-country 40, publish experience/story 100.
  Daily food available ≈ 220–390. Trial claims are local (honor system +
  deep links); official season must verify from real activity server-side.
- **Milestone gift boxes** at 25/50/75/90%: +100/150/250/400 food and
  +50/100/150/250 coins, pulsing when ready to open.
- **Friends**: personal invite link `/game?help=CODE&from=Name`, WhatsApp/
  Facebook share + copy. Opening a friend's link grants +40 food to the
  opener (once/day locally) and is presented as both sides winning; the
  inviter's side must be credited server-side in the official season.
- **Return daily**: countdown to tomorrow's tasks, optional reminder,
  streak rewards, welcome-back +60 food after 2+ days away (no harsh
  punishment; streak resets but progress never decays).
- **Coin shop** (cosmetic only, no progress/win advantage): scarf 100,
  sunglasses 200, captain hat 350 coins; or exchange 100 coins = 40 food
  once/day.
- **Leaderboard**: local/illustrative card showing only your cat, clearly
  labeled; no fake names. Official leaderboard comes with server state.
- No purchase anywhere; nothing paid improves winning chances.

## Rules (Islam's decisions)
- Monthly progress % — easy-ish to 85%, harder after, very hard after 95%.
- **Everyone who reaches 100% during the month wins — no cap on winners.**
- **Prize is random, assigned once at first entry to the season**, shown
  from the start, fixed all month: 5,000 EGP, an iPhone, or a paid trip.
  (v1 localStorage state migrates to v2 keeping prize + progress.)
- Entry is free.

## Economy / difficulty curve (in `src/components/CatGame.tsx`)
Counted caps/day: feed 30 (8 food each = 240 food), play 6, clean 4,
sleep 3, pet 5 → **48 counted actions max/day**. Daily task food
(~220–390) + boxes/help/exchange covers full feeding for a diligent player.
Progress per counted action by band:
0–50%: +0.15 · 50–85%: +0.10 · 85–95%: +0.045 · 95–99%: +0.016 ·
99–100%: +0.006 → **1,322 counted actions to 100%**.
Perfect play (48/day) ≈ 27.5 days; diligent all-tasks play (~45/day)
≈ 29.4 days; regularly missing tasks pushes past the month. Day 1 still
feels fast (~+6.75% for a full day, x10 feeding = +1.5% early) — the
SHEIN hook with an honest end. The curve is the only control on winner
count; run a measured pilot before an official season.

## Trial status / before an official prize season
State (progress, food, coins, streak, boxes, invite code, assigned prize)
is `localStorage` only and labeled «نسخة تجريبية — موسم الجوائز الرسمي
قريبًا». Do NOT announce a live prize season until:
1. **Server-side authoritative state** (Supabase season/player/action/task/
   invite tables); prize assignment server-side, random, one per verified
   person, immutable; task completion verified from real activity
   (check-in/browse/like/comment/share/guess/publish), streak and daily
   caps enforced server-side, friend-help credited to both sides only for
   distinct verified accounts (no self-help loops).
2. **Anti-cheat**: server-validated caps and claims, one account per
   person, duplicate-account/device detection, winner identity verification.
3. **Legal**: contest/prize terms for Egypt + Saudi Arabia (eligibility,
   age, countries, delivery, taxes), Apple/Google contest rules (no
   purchase necessary, sponsor disclosure), uncapped-winner budget.
