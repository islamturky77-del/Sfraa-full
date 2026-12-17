# قطة سفرة والمزرعة — cat + farm production game

Monthly game in Sfraa (`/game`, first tab; «خمّن الدولة» second tab).
Rebuilt 2026-12-17 per Islam: full Happy-Farm production loop, and the UI
carries no trial/coming-soon/local wording (his explicit instruction) —
this doc remains the internal record of what is still local-only.

## Loop
Real tasks inside Sfraa (check-in streak, browse, like, comment, share,
guess-the-country, publish) pay seeds + coins + fertilizer → plant plots.
Task rewards unlock only after the real action happens that day
(2026-12-17 fix): each action records a same-day event
(`src/lib/taskEvents.ts`; browse = 8s read or scroll on an experience,
like/comment/share/publish/guess recorded on success, check-in automatic
on entering), and signed-in players are also cross-checked server-side
(`GET /api/game/tasks` — today's likes/comments/experiences/stories/
game_plays). The UI shows locked → done → claimed; claiming without
doing the task is blocked. Per Islam (2026-12-17) the UI/rules never
explain the difficulty curve or its bands — calibration stays internal
to this doc and the code.
(6 start, expand to 12 by farm level + coins) → water to start the timer,
fertilize (-25% time), clear weeds/pests (uncleared = -1 yield each) →
crops grow on real timers (mint 1m, wheat 5m, carrot 15m, corn 30m,
tomato 1h, pumpkin 2h, strawberry 4h; level-gated) → harvest to warehouse
→ mill/kitchen recipes turn crops into cat food (basic x1, premium x1.5,
golden x2) → feed the 3D cat for monthly %. Daily market orders (3/day
rotating) pay coins/fertilizer/XP for crops and cat food; crops also sell
directly. Farm XP levels unlock plots/crops. Friend invite link helps both
sides (+30 coins, 3 wheat seeds, 1 fertilizer, once/day claim). Care
actions (play/clean/sleep/pet) are small side actions. Milestone boxes at
25/50/75/90% pay coins/seeds/fertilizer/cat food.

Accessories (2026-12-17 fix): scarf (100 coins), sunglasses (200) and
captain hat (350) are bought once with coins and worn on the 3D cat
itself — scarf around the neck, glasses over the eyes, hat on the head
(SVG fallback draws the same). The wardrobe sits directly under the cat;
pressing an owned accessory toggles wear/remove, several can be worn
together, and ownership + worn state persist in the saved state
(legacy single `equipped` migrates to `equippedItems`). Growth-stage
pieces (bow/collar/hat/crown) yield to a bought piece in the same place
so the cat never wears two neck/head pieces at once. Insufficient coins
shows the exact shortfall and deducts nothing.

## Islam's rules (fixed)
- Everyone who reaches 100% during the month wins — no cap on winners;
  difficulty is the only control.
- Prize random per user, assigned at first entry, shown from the start,
  fixed all month: 5,000 EGP / iPhone / paid trip.
- Free entry; no real-money purchase improves winning chances.

## Calibration (simulated before tuning)
Progress per effective action by band: 0–50%: +0.20 · 50–85%: +0.13 ·
85–95%: +0.055 · 95–99%: +0.020 · 99–100%: +0.008 → **1,026 effective
actions** to 100%. Counted caps/day: feeding 16 (golden ≤4 at x2,
premium ≤8 at x1.5, basic x1) + care 18.
- Perfect play (4 golden + 8 premium + 4 basic + 18 care = 42 eff/day)
  ≈ **24.4 days**.
- Diligent all-tasks play (~2 golden + 6 premium + 8 basic + 14 care =
  35 eff/day) ≈ **29.3 days** — daily commitment nearly all month.
- Casual play (~18 eff/day) ≈ 57 days — misses the month.
- Day 1 ≈ +4.8% (starter cat food + fast mint/wheat + tasks) — fast hook,
  honest end. Calendar edge: a calendar month barely works for day-one
  starters; late starters and February are effectively out. A personal
  32-day season from first entry remains the recommendation (decision
  pending with Islam).

## Internal status / before a real prize season
State is `localStorage` only (v3 key; v2/v1 migrate keeping prize +
progress). Per Islam's instruction the UI does not say this. Before real
prizes are paid on this, still required:
1. Server-side authoritative state (Supabase season/player/farm/task/
   invite tables); prize assignment server-side, random, one per verified
   person, immutable; task completion verified from real activity; daily
   caps, timers and friend-help enforced server-side (no self-help).
2. Anti-cheat: one account per person, duplicate detection, winner
   identity verification.
3. Legal: contest/prize terms for Egypt + Saudi Arabia (eligibility,
   age, countries, delivery, taxes), Apple/Google contest rules,
   uncapped-winner budget.
