# Brand style — "Court day"

The look of the booking site: energetic, clean and precise, like a well-run court on a Saturday morning.
Values live in `src/config/site.js` (colors, logo) and `src/style.css` (tokens and shared classes).

## Personality and voice
- **Energetic, clean, precise.** Sporty without noise: no gradients, glows, neon blobs or emoji.
- **Copy:** short, direct, verb first. "Book your court", "Scan and pay", "Submit booking".
  Sentence case for body and buttons; condensed caps only for display type (see below).

## Color roles — each color has one job
| Token | Default | Job | Not allowed for |
|---|---|---|---|
| `brand` (court green) | `#0e5a43` | Header, main buttons, finished steps, links, focus ring | Large decorative fills |
| `ball` (ball yellow) | `#d8f24a` | **Only the player's own picks**: selected hours, Reserve, Sign in, the hold timer numbers | Decoration, headings, status. Always with `ink` text. |
| `ink` | `#14211c` | Text, the Reserve bar, booked cells, the active date | — |
| `chalk` | `#f5f3ec` | Page background | Cards (cards are white) |
| `line` | `#dad6c8` | Borders and dividers on light surfaces | — |
| Semantic | Tailwind amber / orange / red / sky | Waiting, awaiting payment, errors and low time, checked in | Branding |

Contrast: white on court green ≈ 8:1, ink on ball yellow ≈ 13:1, ink on chalk ≈ 15:1.

## Typography
- **Display: Barlow Condensed** 600/700, uppercase (`display`, `page-title`, `section-title` classes):
  headings, dates, times, prices, the countdown — the scoreboard feel.
- **Body: Barlow** 400/500/600 for everything else.
- Numbers are tabular (even width) site-wide so times and prices line up.
- Scale: 12 / 14 / 16 / 18 (section) / 28 (page title) / 30 (timer).

## Shape and depth
- Radius: 7px grid cells, 10px buttons and inputs, 14px cards, 22–24px sheets.
- No shadows on cards; depth comes from white cards on chalk and the ink bar. Shadows only on overlays.

## Signature detail
The **court line**: a thin white line under the green header (`court-line` class), and checkout steps joined by
court lines. Use it consistently; don't add other decorative motifs.

## Icons
One inline SVG set (`src/components/ui/AppIcon.vue`): 24px grid, 2px stroke, round caps. No emoji as icons.
