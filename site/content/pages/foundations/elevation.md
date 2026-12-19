---
title: Elevation
summary: Boxes lie flat on the page with a hairline by default; a brand or person may add one of four shadow steps, in light mode only.
blurb: Flat boxes with a hairline, shadows optional.
order: 5
related: [foundations/shape, foundations/colour, foundations/layout, components/sheet]
---

Boxes are separated from the page by tone and a 1 px line, not by shadow. A shadow is an option,
chosen by the brand (`--brand-elevation`, attribute `data-ds-elevation`) or the person
("Schatten" in settings, `data-ds-elevation-choice`), and it applies in light mode only. Dark
mode keeps the box line: a dark shadow on a dark page reads as a smudge.

<!-- widget: v-elevation -->

<!-- widget: elevation-levels -->

| Step | Name in settings | What |
|---|---|---|
| `flat` | Aus (default) | the box line only; none in a grouped list |
| `raised` | Leise | a hairline at 6 %, a 2 px blur and a soft 24 px drop |
| `medium` | Mittel | a little longer |
| `deep` | Tief | a long drop |
| `floating` | Schwebend | the long drop in a cool grey, no line |

## Room for the shadow

The page ends at least `--ds-box-reach` below its last box (0 / 16 / 24 / 44 / 52 by step), so
no scroller cuts the shadow; the module's own side scrollers keep `--ds-box-reach-side` beside
it. The audit `ds-shadow-clip` reports a cut shadow.

## The floating layer

Toasts, popovers, menus and the tab capsule are the floating layer on `--ds-color-bg-raised`.
Sheets and dialogs are opaque and lie in the top layer (Foundations, Layout); glass is a brand
choice (`--brand-sheet: glass`), off by default.

## Rules

- MUST `elevation.tokens` Use `--ds-shadow-*` tokens; a shadow with a raw length or colour fails `design-check`.
- MUST `elevation.light-only` Keep the box line instead of a shadow in dark mode.
- SHOULD `elevation.preset` Choose elevation for a whole app with `--brand-elevation`; never give single boxes their own shadow.
- NEVER `elevation.no-glass` No `backdrop-filter`, translucent cards or glow on page content.
