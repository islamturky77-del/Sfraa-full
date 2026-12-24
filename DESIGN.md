# سفرة Sfraa — Brand & Design System

## Brand idea
**«مائدة المسافرين»** — سفرة means both a journey and the table people gather
around. Sfraa is where travelers sit together and tell the real story:
what it cost, what surprised them, what they would do again.
Promise: **حكايات سفر حقيقية، من مسافرين حقيقيين.**
Voice: warm Egyptian/Arabic, concrete, generous, never salesy. Numbers and
lived detail over adjectives. No hype words, no emoji as interface icons.

## Logo
Wordmark «سفرة» in IBM Plex Sans Arabic Bold beside a route mark: a dashed
path curving like the letter س and ending in a saffron destination dot inside
a deep-petrol rounded square (see `public/favicon.svg`). Latin lockup: `sfraa`
lowercase, letterspaced, secondary to the Arabic.

## Color tokens
| Token | Value | Use |
|---|---|---|
| `--brand-petrol` | `#073b3a` | primary, header text, buttons |
| `--brand-petrol-deep` | `#052e2d` | hero/atlas surfaces |
| `--brand-saffron` | `#e9a23b` | destination dot, highlights, CTA on dark |
| `--brand-clay` | `#c8552e` | sparing accent: prices, alerts, active states |
| `--brand-paper` | `#f7f0e3` | page background |
| `--brand-card` | `#fffdf8` | cards |
| `--brand-ink` | `#17201d` | body text |
| `--brand-muted` | `#5d6a64` | secondary text (≥4.5:1 on paper) |
| `--brand-line` | `#ddd2bf` | borders |

No purple/blue gradients, no glassmorphism. Flat warm surfaces, real photos.

## Typography
IBM Plex Sans Arabic (400/500/600/700). Display headings 700, tight leading
1.25; body 400/1.7. Latin numerals tabular where prices/counts align.

## Shape & depth
Radius: cards 18px, controls 12px, chips full. Shadows warm and offset:
`0 10px 30px rgba(7,59,58,.10)`. Borders 1px `--brand-line` do most of the work.

## Iconography & imagery
Authored inline SVG, 1.8px stroke, round caps — never emoji. Photography:
real traveler/place photos, warm grade, editorial crops (one large story,
smaller supporting frames), never identical card grids everywhere.

## Layout principles
Mobile-first RTL. Editorial rhythm: one lead story, rails for stories and
destinations, lists with rules instead of boxed everything. Bottom-safe,
44px touch targets, visible focus ring in saffron, reduced-motion respected.

## Rollout
1. Homepage + shell/header/footer (this prototype).
2. Experience + country pages (lead photo, price table as "receipt").
3. Passport/profile, planner, search.
4. Game, cultures, around (immersive surfaces keep brand chrome).
5. Store screenshots/icon refresh from the new mark.
