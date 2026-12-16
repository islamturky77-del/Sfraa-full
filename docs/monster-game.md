# وحش سفرة — Monster Game

Trial build shipped at `/game` (tab «وحش سفرة», alongside «خمّن الدولة»).

## Rules (Islam's decisions)
- Player creates/customizes an animal, eats smaller food/animals/cartoon
  characters, flees bigger predators. 90-second rounds, touch/mouse/keyboard.
- Monthly progress %. Easy-ish to 85%, harder after, very hard after 95%.
- **Everyone who reaches 100% during the month wins — no cap on winners.**
- **Prize is random, assigned once at first entry to the season**, shown to
  the player from the start, fixed all month, unchanged by replaying or by a
  new account for the same person: 5,000 EGP, an iPhone, or a paid trip.
- Entry is free; no purchase may improve winning chances.

## Difficulty curve (in `src/components/MonsterGame.tsx`)
Gain per 1,000 round points by current progress:
0–50%: +3.00% · 50–85%: +1.80% · 85–95%: +0.55% · 95–99%: +0.18% ·
99–100%: +0.05%. Daily energy: 5 counted rounds (extra rounds are practice
with no progress). Defeat subtracts 0.15% / 0.25% / 0.40% by band.
A strong player (~3,000 pts/day) needs ~96.5k points ≈ 32 days of daily
play to reach 100%.

## Trial status / before an official prize season
Current build stores progress, energy, and the assigned prize in
`localStorage` only, and is labeled «نسخة تجريبية — موسم الجوائز الرسمي
قريبًا». Do NOT announce a live prize season until all of these exist:

1. **Server-side authoritative state** (new Supabase tables, e.g.
   `monster_seasons`, `monster_players(user_id, season, prize, progress,
   energy_date, energy_used)`, `monster_rounds` audit log). Prize assignment
   must be server-side, random, one per verified person, immutable.
2. **Anti-cheat**: server-validated round results (signed session, plausibility
   caps on score/time), one account per person (phone/ID verification for
   winners), duplicate-account detection.
3. **Legal**: contest/prize terms for Egypt + Saudi Arabia (eligibility, age,
   countries, delivery timeline, taxes), Apple/Google contest rules
   (no purchase necessary, sponsor disclosure), prize fulfillment budget —
   remember: uncapped winners means liability scales with players; the
   difficulty curve is the only control, so run a measured pilot first.
4. Winner announcement + identity verification + prize delivery process.
