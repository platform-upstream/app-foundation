---
title: Typography
summary: The system font, a fixed type scale from 14 to 34 in px with fixed line heights, tabular figures and a 14 px floor; 12 only inside components.
blurb: A fixed type scale with a 14 px floor.
order: 2
related: [foundations/brands, foundations/tokens, content/numbers, accessibility]
---

Type uses the platform's own face: SF on Apple, Segoe on Windows, Roboto on Android, and on Linux
Inter if the app ships it, then Noto Sans, Liberation Sans, Arial. A brand may name its own face
(Foundations, Brands). Sizes are px, not rem: the design must not change with an app's root font
size, and browser zoom scales px anyway. Larger text is its own setting (`data-text-size="large"`).

## Scale

The steps are the sizes iOS uses for the same jobs (34 large title, 22 title, 17 and 16 body, 14
secondary, 12 caption), so a web app reads like its neighbours on the phone. `--ds-type-15` is a
step only inside the module (calendar cells, a choice row's end), not one for pages. Each size has a
fixed line height in whole pixels; from 14 up the ratio shrinks as the size grows (14/20, 16/22,
17/22 … 34/41). 12 is an exception inside components (badges, counts, a control's small hints), not a
step of the reading scale, so its 12/16 stands outside that rule.

<!-- widget: v-type-plot -->

## On a real screen

<!-- widget: v-redline type -->

## The 14 px floor

<!-- widget: v-type-floor -->

## Every step

<!-- widget: type-scale -->

| Use | Size | Token |
|---|---|---|
| Large title on a phone | 34 | `--ds-largetitle-size` (`--ds-type-34`) |
| Page title on a desktop | 28 in a 56 px head | `--ds-largetitle-size-desk` (`--ds-type-28`) |
| Hero figure, detail title | 22–34 | `--ds-type-22` and up |
| Body, row titles, fields | 16 | `--ds-type-16` |
| Bar titles, small heads, inline figures | 17 | `--ds-type-17` |
| Section head | 16, semibold | `--ds-section-size`, `--ds-section-weight` |
| Secondary text, labels, help | 14 | `--ds-type-14` |
| Tab bar labels | 11–13 | `--ds-tab-label`, `--ds-tab-docked-label` |
| Badges, counts, a date lead's month, a slider's scale, compact hints; More tile labels when a word needs it | 12 | the module's small places only (`--ds-type-12`, `--ds-tile-label-fit`) |

Every size is `calc(size × --ds-text-scale)` and has its line height `--ds-leading-N`, a fixed px
value per size, not tied to the font. Fields always use 16 so iOS does not zoom into them.

## Weights

`--ds-weight-regular` 400, `-medium` 500, `-semibold` 600, `-bold` 700. Row titles are 500
(`--ds-row-title-weight`), unread 600; section heads 600; the chosen tab label 700. A brand
changes them through the component tokens, not in app CSS.

## Figures

Amounts are always tabular (`font-variant-numeric: tabular-nums`) in `--ds-font-numeric`, so
columns of numbers line up and a changing value does not shift its neighbours. Hero figures may
use the brand's display face.

<!-- widget: v-numerals -->

## Titles

- Titles never hyphenate (`hyphens: manual`): "Wassergebühren" breaks at its own hyphen or not
  at all.
- `LargeTitle` shrinks a long title to 80 % and then gives it its own line; the buttons keep
  their words.
- Density comes from the grid and the width, not from smaller type: body 16, secondary text
  at least 14.

## Rules

- MUST `typography.tokens` Set sizes, line heights and weights with `--ds-type-*`, `--ds-leading-*` and `--ds-weight-*`.
- MUST `typography.floor` Keep text at 14 px or more; smaller only in the module's own places (tab bar labels 11–13; badges, counts, a date lead's month, a slider's scale, stacked segment labels, compact choice hints and More tile labels whose word is too wide at 14: 12).
- MUST `typography.tabular` Show amounts and figures with tabular figures (`Amount`, `--ds-font-numeric`).
- SHOULD `typography.rich-not-small` Fit more by layout (columns, a figure with an icon) rather than by smaller type.
- NEVER `typography.no-rem` No rem or em lengths for type in app CSS; the scale is px and the text-size setting scales it.
- NEVER `typography.no-hyphen-titles` No automatic hyphenation in titles and labels.
