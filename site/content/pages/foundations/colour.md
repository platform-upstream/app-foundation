---
title: Colour
summary: Light pages with white boxes, one brand colour for actions and marks, data colours by meaning, AA contrast in light and dark.
blurb: One brand colour, data colours by meaning.
order: 1
related: [foundations/brands, foundations/tokens, accessibility, components/status, components/charts]
---

The look is light and calm: a tinted page, white boxes with a hairline, ink for text. Colour
sits in icons, marks and data, not in containers. Each app keeps its own brand colour at the
balanced level: on the active tab, the primary action, marks (indicator, progress, dots),
counts and links; surfaces and ink stay neutral.

Every colour is a semantic token, `light-dark(light, dark)`, so one value covers both modes. App
code reads `var(--ds-color-*)` only; raw colours live in the brand file.

## Surfaces

<!-- widget: colour-roles --ds-color-bg -->

- `--ds-color-bg-page` is the tinted page, `--ds-color-bg-surface` the white box on it. The box
  is at least 3.5 L* lighter than the page (dark: 6 L*); the kit and the matrix check the step.
- A box in a box (a group in a panel, a table in a split detail) takes `--ds-color-bg-nested`,
  the page tone with the box line: the same step, never a third tone.
- A quiet fill inside a box is `--ds-color-bg-fill`. `--ds-color-bg-raised` is the floating layer
  only: toast, popover, menu.
- Hover is a neutral 4 % surface (dark 6 %), only with a mouse; the chosen entry is
  `--ds-color-bg-selected`, a soft brand tone without a ring.
- A tinted tile (an AI suggestion) is an accent inside a box, never a ground of its own.

## Text and lines

<!-- widget: colour-roles --ds-color-text -->

- `--ds-color-text` for titles and body, `-muted` for the second line, labels and every small
  text. `-subtle` is not for words (it reaches 3:1, not 4.5:1): icons, chevrons and decorations only. Section heads are ink; only their count takes the accent.
- `--ds-color-text-accent` and `-link` carry the brand as text (4.5:1 on page, box and soft).
- `--ds-color-text-positive`, `-negative`, `-warning` are status text, each with AA on page and box
  in both modes. A brand whose accent is amber sets its own warning (`--brand-warning`, `-dark`),
  else the two read as one.
- Lines: `--ds-color-line` (separators), `--ds-color-line-box` (the box edge), `--ds-color-line-input`
  (field borders and the switch's ring, 3:1; a brand with lighter dark grounds sets
  `--brand-line-input-dark`).

## Brand and status

<!-- widget: colour-roles --ds-color-accent -->

`--ds-color-accent` is the brand core (filled buttons, chips, the accent tab), `--ds-color-indicator`
the core as a mark (dot, progress, tab mark, slider, chart series) with at least 3:1 on page and
box. A light core (Omni's amber) sets a darker indicator and dark text on the core. In dark the
indicator defaults to the core 30 % towards white, so a progress or slider fill also keeps 3:1 on
its track. The empty track stays a quiet fill: the value reads from the indicator and the label,
a switch's state from its ring (`--ds-color-line-input`, 3:1) and the knob.
`--ds-color-positive`, `-negative`, `-warning` mark states; a `Status pill` is a tint of the state
with text mixed into the ink, so it keeps AA in every brand.

## Data

<!-- widget: colour-roles --ds-color-data -->

Data colours carry meaning, not slot order: money in is `--ds-color-data-positive` (green), money
out `-negative` (warm, not the alarm red), a stock or net `-neutral` (blue), a rest or debt
`-muted` (grey), each with a `-text` variant for labels. Series without a meaning take
`--ds-color-data-1` … `-8`. Canvas charts read them through `useChartPalette()`; no app keeps hex
copies. A brand moves a series that sits too close to its own colour with `--brand-data-N`.
Each `-text` holds 4.5:1 on the box and on the page tones.

A white glyph on a data fill holds 3:1 (`--ds-color-data-N-on`). Words or letters on a data fill
(initials, an icon chip with a letter, the warning swipe action) sit on the fill a shade darker
(`--ds-fill-text-shade`), where white holds 4.5:1 on every series.

## How the palette is built

The palette is measured in OKLCH, a colour space where equal steps in lightness (L) look equal
and a mix keeps its hue. Three decisions follow from it:

- **Neutrals are one lightness ladder.** Page, box, fill, lines and the three inks are greys at
  set lightness, in one order in both modes: page, box, fill, separator, box edge, field border,
  then the inks (in dark each step lighter than the one before). Words stand only past the line
  where a grey reaches 4.5:1 on the page; icons and field borders past 3:1.
- **A brand is one hue.** Its keys (`core`, `text`, `indicator`, `soft`) sit on one hue at
  different lightness. What a brand leaves out, the module mixes with `color-mix(in oklab, …)`:
  the soft tone is 13 % of the core in white, the chosen row 70 % of the soft tone in the box.
- **Every pair is checked.** The generator resolves each token per brand and mode and measures
  the WCAG ratio of every text colour on every ground; the kit and the device matrix check the
  same numbers in a browser.

<!-- widget: v-colour-ladder -->

## Brand keys and what follows from them

<!-- widget: v-brand-derivation -->

<!-- widget: v-brand-plane -->

## Light and dark, per brand

<!-- widget: v-brand-sheets -->

## Why these contrast thresholds

- **4.5:1 for words** (WCAG 1.4.3, AA): the ratio a reader with 20/40 vision needs, the acuity
  of an average 80-year-old. Every text colour, the second line and status text included.
- **7:1** (AAA) is what body text reaches here (ink on the box: 18:1 light, 15:1 dark); it is
  not required for secondary text.
- **3:1 for marks** (WCAG 1.4.11): icons, a field's border, the indicator, a chart series. The
  subtle ink lives here, so it never carries words.
- **Box over page: 3.5 L\* light, 6 L\* dark.** Under that a white box melts into the tint
  without its line. Dark mode takes the larger step: a dark box has no shadow, only its lightness
  lifts it off the page.

<!-- widget: v-contrast-scale -->

<!-- widget: v-contrast-matrix -->

## Colour vision and money

About one man in twelve sees red and green poorly. The data colours are picked to stay apart for
most of them, but money must read without colour too: a plus or a minus, a word, a legend.

<!-- widget: v-colour-vision -->

<!-- widget: v-money-colours -->

## Dark mode

Dark is opt-in per app (`data-theme` on `<html>`). It inverts the grounds, keeps the box line
instead of a shadow, and uses lighter tones for text and marks (`--brand-*-dark`). Check every
screen in both modes; the contrast numbers above are measured for both.

## Rules

- MUST `colour.tokens` Read colours as `var(--ds-color-*)`; raw colours only in `src/brand.css`.
- MUST `colour.two-surfaces` At most two surface tones on a screen: the page tone and the white box; a box in a box takes `--ds-color-bg-nested`.
- MUST `colour.data-meaning` Colour data by meaning (`--ds-color-data-positive|negative|neutral|muted`), never by slot number.
- MUST `colour.not-alone` Never say something by colour alone: a sign, a word, an icon or a legend says it too.
- SHOULD `colour.in-marks` Put colour in icons, marks, counts and data; keep containers white or in the page tone.
- NEVER `colour.no-dark-sections` No dark sections, gradients, glass or tinted cards with coloured borders in a light page.
- NEVER `colour.no-alarm-red` No alarm red for ordinary spending; red is for errors and destructive actions.
