# قطة سفرة — Cat Game

Trial build at `/game` (tab «قطة سفرة», alongside «خمّن الدولة»). Replaced
«وحش سفرة» on 2026-12-17 — Islam rejected the movement controls and asked
for a SHEIN Puppy-Keep-style pet game: **no movement controls, taps and
big buttons only.**

## Gameplay
- **3D cat (Three.js, `src/components/CatScene3D.tsx`)** built from
  primitives in a warm room (floor, cushion, food bowl, yarn ball, window,
  shelf), soft shadows, blink/tail-wag/breathing, eat/play/clean/sleep/pet
  animations, light drag-to-rotate (scene only, not gameplay), tap to pet.
  Capped pixel ratio (1.75), pauses when tab hidden, 2D SVG fallback if
  WebGL unavailable. Player-chosen name, growth stages: kitten → bow at
  50% → bell collar at 85% → hat at 95% → crown at 100%.
- Big buttons: إطعام 🐟 / لعب 🧶 / تنظيف 🫧 / نوم 🌙 / مداعبة 💗 (or tap
  the cat). Stats: الشبع/السعادة/الطاقة/النظافة, gentle decay while away.
  Optional WebAudio sounds, no external files.
- Food 🐟 is earned from daily tasks inside Sfraa (check-in, browse a
  experience, like, comment, share, guess-the-country). Trial build claims
  are local (honor system + deep links); official season must verify tasks
  server-side. No purchase; nothing paid improves winning chances.

## Rules (Islam's decisions)
- Monthly progress % — easy-ish to 85%, harder after, very hard after 95%.
- **Everyone who reaches 100% during the month wins — no cap on winners.**
- **Prize is random, assigned once at first entry to the season**, shown
  from the start, fixed all month: 5,000 EGP, an iPhone, or a paid trip.
- Entry is free.

## Difficulty curve (in `src/components/CatGame.tsx`)
Max 24 counted actions/day (feed 8, play 6, clean 4, sleep 3, pet 3;
feeding also needs food from tasks, max ~11/day vs 8 needed).
Progress per counted action by band:
0–50%: +0.35 · 50–85%: +0.22 · 85–95%: +0.07 · 95–99%: +0.025 ·
99–100%: +0.008.
A player doing all tasks + all 24 actions every day needs ≈30–31 days to
reach 100% — daily commitment for essentially the whole month. The curve
is the only control on winner count; run a measured pilot first.

## Trial status / before an official prize season
State (progress, food, stats, assigned prize) is `localStorage` only and
labeled «نسخة تجريبية — موسم الجوائز الرسمي قريبًا». Do NOT announce a
live prize season until:
1. **Server-side authoritative state** (Supabase season/player/action/task
   tables); prize assignment server-side, random, one per verified person,
   immutable; task completion verified from real activity.
2. **Anti-cheat**: server-validated daily caps, one account per person,
   duplicate-account detection, winner identity verification.
3. **Legal**: contest/prize terms for Egypt + Saudi Arabia (eligibility,
   age, countries, delivery, taxes), Apple/Google contest rules (no
   purchase necessary, sponsor disclosure), uncapped-winner budget.
