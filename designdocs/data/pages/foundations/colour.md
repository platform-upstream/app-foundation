# Colour

> Light pages with white boxes, one brand colour for actions and marks, data colours by meaning, AA contrast in light and dark.

Source: https://platform-upstream.github.io/app-foundation/foundations/colour/

The look is light and calm: a tinted page, white boxes with a hairline, ink for text. Colour
sits in icons, marks and data, not in containers. Each app keeps its own brand colour at the
balanced level: on the active tab, the primary action, marks (indicator, progress, dots),
counts and links; surfaces and ink stay neutral.

Every colour is a semantic token, `light-dark(light, dark)`, so one value covers both modes. App
code reads `var(--ds-color-*)` only; raw colours live in the brand file.

## Surfaces

| Token | Light | Dark | Contrast light (page / box) | Contrast dark (page / box) |
|---|---|---|---|---|
| `--ds-color-bg-page` | #f2f3f6 | #0b0c0f | text 16.62:1 | text 17.62:1 |
| `--ds-color-bg-surface` | #ffffff | #1c1d22 | text 18.44:1 | text 15.15:1 |
| `--ds-color-bg-chrome` | #f9fafb | #16181d | text 17.64:1 | text 15.99:1 |
| `--ds-color-bg-tint` | #f2f3f6 | #0b0c0f | text 16.62:1 | text 17.62:1 |
| `--ds-color-bg-nested` | #f2f3f6 | #0b0c0f | text 16.62:1 | text 17.62:1 |
| `--ds-color-bg-fill` | #7676801f | #76768042 | text 14.51:1 | text 13.32:1 |
| `--ds-color-bg-hover` | #0000000a | #ffffff0f | text 15.23:1 | text 15.58:1 |
| `--ds-color-bg-pressed` | #0000001f | #ffffff29 | text 12.67:1 | text 11.4:1 |
| `--ds-color-bg-selected` | #e9effb | #1e2940 | text 16.02:1 | text 13.12:1 |
| `--ds-color-bg-thumb` | #ffffff | #ffffff3d | text 18.44:1 | text 8.46:1 |
| `--ds-color-bg-skeleton` | #0000000f | #ffffff14 | text 14.56:1 | text 14.77:1 |
| `--ds-color-bg-white` | #ffffff | #ffffff | text 18.44:1 | text 1.11:1 |
| `--ds-color-bg-raised` | #ffffff | #23252b | text 18.44:1 | text 13.8:1 |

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

| Token | Light | Dark | Contrast light (page / box) | Contrast dark (page / box) |
|---|---|---|---|---|
| `--ds-color-text` | #121418 | #f2f3f5 | 16.62:1 / 18.44:1 | 17.62:1 / 15.15:1 |
| `--ds-color-text-muted` | #555b65 | #a7adb6 | 6.16:1 / 6.84:1 | 8.66:1 / 7.45:1 |
| `--ds-color-text-subtle` | #80868f | #858b94 | 3.31:1 / 3.67:1 | 5.7:1 / 4.9:1 |
| `--ds-color-text-accent` | #1f4fc1 | #80a0e1 | 6.42:1 / 7.13:1 | 7.51:1 / 6.46:1 |
| `--ds-color-text-link` | #1f4fc1 | #80a0e1 | 6.42:1 / 7.13:1 | 7.51:1 / 6.46:1 |
| `--ds-color-text-positive` | #17733a | #4cc76b | 5.33:1 / 5.92:1 | 9.02:1 / 7.76:1 |
| `--ds-color-text-negative` | #c8102e | #ff6961 | 5.3:1 / 5.88:1 | 6.93:1 / 5.96:1 |
| `--ds-color-text-warning` | #8a5c00 | #f0b43c | 5.24:1 / 5.81:1 | 10.52:1 / 9.05:1 |
| `--ds-color-text-on-accent` | #ffffff | #ffffff | undefined:1 / undefined:1 | undefined:1 / undefined:1 |
| `--ds-color-text-on-strong` | #ffffff | #121418 | undefined:1 / undefined:1 | undefined:1 / undefined:1 |
| `--ds-color-text-on-color` | #ffffff | #ffffff | undefined:1 / undefined:1 | undefined:1 / undefined:1 |
| `--ds-color-text-on-white` | #121418 | #121418 | undefined:1 / undefined:1 | undefined:1 / undefined:1 |
| `--ds-color-text-on-primary` | #ffffff | #ffffff | undefined:1 / undefined:1 | undefined:1 / undefined:1 |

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

| Token | Light | Dark | Contrast light (page / box) | Contrast dark (page / box) |
|---|---|---|---|---|
| `--ds-color-accent` | #1f4fc1 | #1f4fc1 | 6.42:1 / 7.13:1 | 2.74:1 / 2.36:1 |
| `--ds-color-accent-hover` | #1b46ad | #1b46ad | 7.52:1 / 8.35:1 | 2.34:1 / 2.02:1 |
| `--ds-color-accent-strong` | #081e54 | #80a0e1 | 14.3:1 / 15.86:1 | 7.51:1 / 6.46:1 |
| `--ds-color-accent-soft` | #e0e9f9 | #1f2d4d | text 15.05:1 | text 12.22:1 |
| `--ds-color-accent-wash` | #eef3fc | #1e2639 | text 16.52:1 | text 13.56:1 |

`--ds-color-accent` is the brand core (filled buttons, chips, the accent tab), `--ds-color-indicator`
the core as a mark (dot, progress, tab mark, slider, chart series) with at least 3:1 on page and
box. A light core (Omni's amber) sets a darker indicator and dark text on the core. In dark the
indicator defaults to the core 30 % towards white, so a progress or slider fill also keeps 3:1 on
its track. The empty track stays a quiet fill: the value reads from the indicator and the label,
a switch's state from its ring (`--ds-color-line-input`, 3:1) and the knob.
`--ds-color-positive`, `-negative`, `-warning` mark states; a `Status pill` is a tint of the state
with text mixed into the ink, so it keeps AA in every brand.

## Data

| Token | Light | Dark | Contrast light (page / box) | Contrast dark (page / box) |
|---|---|---|---|---|
| `--ds-color-data-1` | #2a80e2 | #2a80e2 | 3.58:1 / 3.97:1 | 4.92:1 / 4.23:1 |
| `--ds-color-data-1-text` | #0a6acc | #70a8ee | 4.8:1 / 5.32:1 | 7.9:1 / 6.8:1 |
| `--ds-color-data-1-on` | #ffffff | #ffffff | undefined:1 / undefined:1 | undefined:1 / undefined:1 |
| `--ds-color-data-2` | #25984d | #25984d | 3.33:1 / 3.7:1 | 5.29:1 / 4.55:1 |
| `--ds-color-data-2-text` | #007c35 | #72b782 | 4.81:1 / 5.34:1 | 8.23:1 / 7.08:1 |
| `--ds-color-data-2-on` | #ffffff | #ffffff | undefined:1 / undefined:1 | undefined:1 / undefined:1 |
| `--ds-color-data-3` | #cb5a00 | #cb5a00 | 3.78:1 / 4.2:1 | 4.66:1 / 4.01:1 |
| `--ds-color-data-3-text` | #b34c00 | #df8e63 | 4.79:1 / 5.32:1 | 7.61:1 / 6.54:1 |
| `--ds-color-data-3-on` | #ffffff | #ffffff | undefined:1 / undefined:1 | undefined:1 / undefined:1 |
| `--ds-color-data-4` | #d63f71 | #d63f71 | 3.94:1 / 4.37:1 | 4.48:1 / 3.85:1 |
| `--ds-color-data-4-text` | #c62e64 | #e97f99 | 4.76:1 / 5.28:1 | 7.4:1 / 6.37:1 |
| `--ds-color-data-4-on` | #ffffff | #ffffff | undefined:1 / undefined:1 | undefined:1 / undefined:1 |
| `--ds-color-data-5` | #8460d2 | #8460d2 | 4.13:1 / 4.58:1 | 4.27:1 / 3.67:1 |
| `--ds-color-data-5-text` | #7955c7 | #a691e2 | 4.81:1 / 5.33:1 | 7.22:1 / 6.21:1 |
| `--ds-color-data-5-on` | #ffffff | #ffffff | undefined:1 / undefined:1 | undefined:1 / undefined:1 |
| `--ds-color-data-6` | #00999f | #00999f | 3.12:1 / 3.47:1 | 5.64:1 / 4.85:1 |
| `--ds-color-data-6-text` | #00777c | #6eb8bb | 4.82:1 / 5.34:1 | 8.56:1 / 7.37:1 |
| `--ds-color-data-6-on` | #ffffff | #ffffff | undefined:1 / undefined:1 | undefined:1 / undefined:1 |
| `--ds-color-data-7` | #a28137 | #a28137 | 3.3:1 / 3.66:1 | 5.34:1 / 4.59:1 |
| `--ds-color-data-7-text` | #866718 | #bda676 | 4.77:1 / 5.29:1 | 8.28:1 / 7.12:1 |
| `--ds-color-data-7-on` | #ffffff | #ffffff | undefined:1 / undefined:1 | undefined:1 / undefined:1 |
| `--ds-color-data-8` | #667383 | #667383 | 4.36:1 / 4.83:1 | 4.05:1 / 3.48:1 |
| `--ds-color-data-8-text` | #606c7d | #919ba7 | 4.81:1 / 5.33:1 | 6.94:1 / 5.97:1 |
| `--ds-color-data-8-on` | #ffffff | #ffffff | undefined:1 / undefined:1 | undefined:1 / undefined:1 |
| `--ds-color-data-0` | #80868f | #858b94 | 3.31:1 / 3.67:1 | 5.7:1 / 4.9:1 |
| `--ds-color-data-0-text` | #555b65 | #a7adb6 | 6.16:1 / 6.84:1 | 8.66:1 / 7.45:1 |
| `--ds-color-data-0-on` | #ffffff | #ffffff | undefined:1 / undefined:1 | undefined:1 / undefined:1 |
| `--ds-color-data-positive` | #25984d | #25984d | 3.33:1 / 3.7:1 | 5.29:1 / 4.55:1 |
| `--ds-color-data-positive-text` | #007c35 | #72b782 | 4.81:1 / 5.34:1 | 8.23:1 / 7.08:1 |
| `--ds-color-data-negative` | #cb5a00 | #cb5a00 | 3.78:1 / 4.2:1 | 4.66:1 / 4.01:1 |
| `--ds-color-data-negative-text` | #b34c00 | #df8e63 | 4.79:1 / 5.32:1 | 7.61:1 / 6.54:1 |
| `--ds-color-data-neutral` | #2a80e2 | #2a80e2 | 3.58:1 / 3.97:1 | 4.92:1 / 4.23:1 |
| `--ds-color-data-neutral-text` | #0a6acc | #70a8ee | 4.8:1 / 5.32:1 | 7.9:1 / 6.8:1 |
| `--ds-color-data-muted` | #667383 | #667383 | 4.36:1 / 4.83:1 | 4.05:1 / 3.48:1 |
| `--ds-color-data-muted-text` | #606c7d | #919ba7 | 4.81:1 / 5.33:1 | 6.94:1 / 5.97:1 |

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

Light (Finance): a grey reaches 3:1 on the page at L 64, 4.5:1 at L 54, 7:1 at L 44 (OKLCH).

| # | Role | Token | Hex | OKLCH L | To page | To box | To the step before |
|---|---|---|---|---|---|---|---|
| 1 | Page | `--ds-color-bg-page` | #f2f3f6 | 96 | 1:1 | 1.11:1 |  |
| 2 | Box | `--ds-color-bg-surface` | #ffffff | 100 | 1.11:1 | 1:1 | 1.11:1 |
| 3 | Fill | `--ds-color-bg-fill` | #eeeef0 | 95 | 1.04:1 | 1.16:1 | 1.16:1 |
| 4 | Separator | `--ds-color-line` | #e3e5e9 | 92 | 1.14:1 | 1.26:1 | 1.09:1 |
| 5 | Box edge | `--ds-color-line-box` | #d5d5d8 | 88 | 1.32:1 | 1.46:1 | 1.16:1 |
| 6 | Field border | `--ds-color-line-input` | #7c828b | 61 | 3.49:1 | 3.87:1 | 2.65:1 |
| 7 | Icons, chevrons | `--ds-color-text-subtle` | #80868f | 62 | 3.31:1 | 3.67:1 | 1.06:1 |
| 8 | Second line | `--ds-color-text-muted` | #555b65 | 47 | 6.16:1 | 6.84:1 | 1.86:1 |
| 9 | Text | `--ds-color-text` | #121418 | 19 | 16.62:1 | 18.44:1 | 2.7:1 |

Dark (Finance): a grey reaches 3:1 on the page at L 48, 4.5:1 at L 58, 7:1 at L 69 (OKLCH).

| # | Role | Token | Hex | OKLCH L | To page | To box | To the step before |
|---|---|---|---|---|---|---|---|
| 1 | Page | `--ds-color-bg-page` | #0b0c0f | 16 | 1:1 | 1.16:1 |  |
| 2 | Box | `--ds-color-bg-surface` | #1c1d22 | 23 | 1.16:1 | 1:1 | 1.16:1 |
| 3 | Fill | `--ds-color-bg-fill` | #33343a | 33 | 1.58:1 | 1.36:1 | 1.36:1 |
| 4 | Separator | `--ds-color-line` | #36383f | 34 | 1.67:1 | 1.44:1 | 1.06:1 |
| 5 | Box edge | `--ds-color-line-box` | #3b3d44 | 36 | 1.8:1 | 1.55:1 | 1.08:1 |
| 6 | Field border | `--ds-color-line-input` | #6f757e | 56 | 4.21:1 | 3.62:1 | 2.33:1 |
| 7 | Icons, chevrons | `--ds-color-text-subtle` | #858b94 | 64 | 5.7:1 | 4.9:1 | 1.35:1 |
| 8 | Second line | `--ds-color-text-muted` | #a7adb6 | 75 | 8.66:1 | 7.45:1 | 1.52:1 |
| 9 | Text | `--ds-color-text` | #f2f3f5 | 96 | 17.62:1 | 15.15:1 | 2.03:1 |

## Brand keys and what follows from them

| Brand key | finance | paper | omni | acme |
|---|---|---|---|---|
| `--brand-core` | #1f6feb | #d9381e | #e9a114 | #0f7b6c |
| `--brand-text` | #1557c9 | #b42a12 | #986100 | #0b6457 |
| `--brand-indicator` | default (var(--brand-core)) | default (var(--brand-core)) | #b47b00 | default (var(--brand-core)) |
| `--brand-on-core` | default (#ffffff) | default (#ffffff) | #1e1915 | default (#ffffff) |
| `--brand-soft` | #e3edfd | #fbe7e2 | #fcf1dc | #dcf1ec |
| `--brand-page` | default (#f2f3f6) | #f3f1ea | #f3efe7 | default (#f2f3f6) |
| `--brand-text-dark` | #7fb0ff | #ff8f7c | #f0b23a | #5fd3c0 |
| `--brand-indicator-dark` | default (color-mix(in oklab, var(--brand-core-dark), #ffffff 30%)) | #f0553b | #f0b23a | #2fb8a4 |
| `--brand-soft-dark` | default (color-mix(in oklab, var(--brand-core) 30%, #1c1d21)) | default (color-mix(in oklab, var(--brand-core) 30%, #1c1d21)) | #3f372a | default (color-mix(in oklab, var(--brand-core) 30%, #1c1d21)) |
| `--brand-core-dark` | default (var(--brand-core)) | default (var(--brand-core)) | #f0b23a | default (var(--brand-core)) |

Derived tones per brand (OKLCH L × 100, chroma, hue):

finance:

| Token | How | Light | Dark | Check light | Check dark |
|---|---|---|---|---|---|
| `--ds-color-accent` | the brand core as given | #1f6feb (L 57 C 0.202 H 260) | #1f6feb (L 57 C 0.202 H 260) | white or ink on it 4.63:1 | white or ink on it 4.63:1 |
| `--ds-color-text-accent` | core as text; darker in light mode, lighter in dark mode, until it reads on the page | #1557c9 (L 49 C 0.189 H 261) | #7fb0ff (L 76 C 0.126 H 260) | on the page 5.84:1 | on the page 8.9:1 |
| `--ds-color-indicator` | core as a mark (dot, bar, tab line) | #1f6feb (L 57 C 0.202 H 260) | #679df5 (L 70 C 0.142 H 260) | on the box 4.63:1 | on the box 6.18:1 |
| `--ds-color-accent-soft` | core 13 % into white (oklab); dark: 30 % into #1c1d21 | #e3edfd (L 94 C 0.024 H 260) | #223658 (L 33 C 0.066 H 260) |  |  |
| `--ds-color-bg-selected` | soft 70 % into the box (oklab) | #ebf2fe (L 96 C 0.018 H 261) | #212e47 (L 30 C 0.049 H 263) | text on it 16.39:1 | text on it 12.23:1 |
| `--ds-color-accent-wash` | soft 55 % into white (oklab) | #f0f5fe (L 97 C 0.013 H 262) | #202b3f (L 29 C 0.04 H 262) | accent text on it 5.93:1 | accent text on it 6.46:1 |
| `--ds-color-accent-hover` | core 92 % with 8 % black, both modes | #1b63d2 (L 52 C 0.185 H 260) | #1b63d2 (L 52 C 0.185 H 260) | text on it 5.58:1 | text on it 5.58:1 |
| `--ds-color-accent-strong` | brand text 55 % into black; dark: the dark text | #042258 (L 27 C 0.104 H 261) | #7fb0ff (L 76 C 0.126 H 260) | on the box 15.27:1 | on the box 7.66:1 |

paper:

| Token | How | Light | Dark | Check light | Check dark |
|---|---|---|---|---|---|
| `--ds-color-accent` | the brand core as given | #d9381e (L 59 C 0.201 H 32) | #d9381e (L 59 C 0.201 H 32) | white or ink on it 4.63:1 | white or ink on it 4.63:1 |
| `--ds-color-text-accent` | core as text; darker in light mode, lighter in dark mode, until it reads on the page | #b42a12 (L 51 C 0.178 H 32) | #ff8f7c (L 77 C 0.139 H 31) | on the page 5.66:1 | on the page 8.82:1 |
| `--ds-color-indicator` | core as a mark (dot, bar, tab line) | #d9381e (L 59 C 0.201 H 32) | #f0553b (L 66 C 0.195 H 32) | on the box 4.63:1 | on the box 4.86:1 |
| `--ds-color-accent-soft` | core 13 % into white (oklab); dark: 30 % into #1c1d21 | #fbe7e2 (L 94 C 0.023 H 34) | #512b27 (L 34 C 0.057 H 27) |  |  |
| `--ds-color-bg-selected` | soft 70 % into the box (oklab) | #fceeeb (L 96 C 0.016 H 32) | #412726 (L 31 C 0.04 H 22) | text on it 16.3:1 | text on it 12.26:1 |
| `--ds-color-accent-wash` | soft 55 % into white (oklab) | #fdf2ef (L 97 C 0.013 H 36) | #392525 (L 29 C 0.031 H 19) | accent text on it 5.83:1 | accent text on it 6.46:1 |
| `--ds-color-accent-hover` | core 92 % with 8 % black, both modes | #c2311a (L 54 C 0.185 H 32) | #c2311a (L 54 C 0.185 H 32) | text on it 5.6:1 | text on it 5.6:1 |
| `--ds-color-accent-strong` | brand text 55 % into black; dark: the dark text | #4e0d03 (L 28 C 0.098 H 33) | #ff8f7c (L 77 C 0.139 H 31) | on the box 15.19:1 | on the box 7.59:1 |

omni:

| Token | How | Light | Dark | Check light | Check dark |
|---|---|---|---|---|---|
| `--ds-color-accent` | the brand core as given | #e9a114 (L 76 C 0.156 H 76) | #f0b23a (L 80 C 0.148 H 80) | white or ink on it 7.94:1 | white or ink on it 9.24:1 |
| `--ds-color-text-accent` | core as text; darker in light mode, lighter in dark mode, until it reads on the page | #986100 (L 54 C 0.116 H 71) | #f0b23a (L 80 C 0.148 H 80) | on the page 4.53:1 | on the page 8.35:1 |
| `--ds-color-indicator` | core as a mark (dot, bar, tab line) | #b47b00 (L 63 C 0.131 H 76) | #f0b23a (L 80 C 0.148 H 80) | on the box 3.64:1 | on the box 6.91:1 |
| `--ds-color-accent-soft` | core 13 % into white (oklab); dark: 30 % into #1c1d21 | #fcf1dc (L 96 C 0.03 H 84) | #3f372a (L 34 C 0.024 H 80) |  |  |
| `--ds-color-bg-selected` | soft 70 % into the box (oklab) | #fdf5e7 (L 97 C 0.02 H 82) | #3b352c (L 33 C 0.017 H 78) | text on it 16.09:1 | text on it 10.16:1 |
| `--ds-color-accent-wash` | soft 55 % into white (oklab) | #fdf7ec (L 98 C 0.016 H 83) | #39342c (L 33 C 0.015 H 80) | accent text on it 4.87:1 | accent text on it 6.54:1 |
| `--ds-color-accent-hover` | core 92 % with 8 % black, both modes | #d19011 (L 70 C 0.144 H 76) | #d79f33 (L 74 C 0.136 H 80) | text on it 6.4:1 | text on it 7.38:1 |
| `--ds-color-accent-strong` | brand text 55 % into black; dark: the dark text | #412700 (L 30 C 0.064 H 71) | #f0b23a (L 80 C 0.148 H 80) | on the box 13.86:1 | on the box 6.91:1 |

acme:

| Token | How | Light | Dark | Check light | Check dark |
|---|---|---|---|---|---|
| `--ds-color-accent` | the brand core as given | #0f7b6c (L 52 C 0.092 H 180) | #0f7b6c (L 52 C 0.092 H 180) | white or ink on it 5.16:1 | white or ink on it 5.16:1 |
| `--ds-color-text-accent` | core as text; darker in light mode, lighter in dark mode, until it reads on the page | #0b6457 (L 45 C 0.079 H 179) | #5fd3c0 (L 80 C 0.109 H 181) | on the page 6.36:1 | on the page 10.77:1 |
| `--ds-color-indicator` | core as a mark (dot, bar, tab line) | #0f7b6c (L 52 C 0.092 H 180) | #2fb8a4 (L 71 C 0.117 H 181) | on the box 5.16:1 | on the box 6.82:1 |
| `--ds-color-accent-soft` | core 13 % into white (oklab); dark: 30 % into #1c1d21 | #dcf1ec (L 94 C 0.023 H 180) | #223736 (L 32 C 0.027 H 192) |  |  |
| `--ds-color-bg-selected` | soft 70 % into the box (oklab) | #e7f5f2 (L 96 C 0.015 H 182) | #202f30 (L 29 C 0.02 H 201) | text on it 16.45:1 | text on it 12.52:1 |
| `--ds-color-accent-wash` | soft 55 % into white (oklab) | #ecf7f5 (L 97 C 0.012 H 184) | #202b2d (L 28 C 0.016 H 210) | accent text on it 6.45:1 | accent text on it 8:1 |
| `--ds-color-accent-hover` | core 92 % with 8 % black, both modes | #0c6d60 (L 48 C 0.084 H 180) | #0c6d60 (L 48 C 0.084 H 180) | text on it 6.23:1 | text on it 6.23:1 |
| `--ds-color-accent-strong` | brand text 55 % into black; dark: the dark text | #022822 (L 25 C 0.043 H 180) | #5fd3c0 (L 80 C 0.109 H 181) | on the box 15.8:1 | on the box 9.27:1 |

| Brand | Hue | core L/C | text L/C | mark L/C | soft L/C |
|---|---|---|---|---|---|
| finance | 260° | 57 / 0.202 | 49 / 0.189 | 57 / 0.202 | 94 / 0.024 |
| paper | 32° | 59 / 0.201 | 51 / 0.178 | 59 / 0.201 | 94 / 0.023 |
| omni | 76° | 76 / 0.156 | 54 / 0.116 | 63 / 0.131 | 96 / 0.03 |
| acme | 180° | 52 / 0.092 | 45 / 0.079 | 52 / 0.092 | 94 / 0.023 |

## Light and dark, per brand

| Token | finance light | finance dark | paper light | paper dark | omni light | omni dark | acme light | acme dark |
|---|---|---|---|---|---|---|---|---|
| `--ds-color-bg-page` | #f2f3f6 | #0b0c0f | #f3f1ea | #0b0c0f | #f3efe7 | #232321 | #f2f3f6 | #0b0c0f |
| `--ds-color-bg-surface` | #ffffff | #1c1d22 | #ffffff | #1c1d22 | #ffffff | #31312f | #ffffff | #1c1d22 |
| `--ds-color-text` | #121418 | #f2f3f5 | #121418 | #f2f3f5 | #1e1915 | #ecebe6 | #121418 | #f2f3f5 |
| `--ds-color-accent` | #1f6feb | #1f6feb | #d9381e | #d9381e | #e9a114 | #f0b23a | #0f7b6c | #0f7b6c |
| `--ds-color-text-accent` | #1557c9 | #7fb0ff | #b42a12 | #ff8f7c | #986100 | #f0b23a | #0b6457 | #5fd3c0 |
| `--ds-color-accent-soft` | #e3edfd | #223658 | #fbe7e2 | #512b27 | #fcf1dc | #3f372a | #dcf1ec | #223736 |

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

Text and mark colours on the box (Finance); words need 4.5:1, icons and marks 3:1.

| Token | Needs | Light | Dark |
|---|---|---|---|
| `--ds-color-text` | 4.5:1 | 18.44:1 | 15.15:1 |
| `--ds-color-text-muted` | 4.5:1 | 6.84:1 | 7.45:1 |
| `--ds-color-text-subtle` | 3:1 | 3.67:1 | 4.9:1 |
| `--ds-color-text-accent` | 4.5:1 | 6.48:1 | 7.66:1 |
| `--ds-color-text-positive` | 4.5:1 | 5.92:1 | 7.76:1 |
| `--ds-color-text-negative` | 4.5:1 | 5.88:1 | 5.96:1 |
| `--ds-color-text-warning` | 4.5:1 | 5.81:1 | 9.05:1 |
| `--ds-color-indicator` | 3:1 | 4.63:1 | 6.18:1 |

Light (Finance):

| Text colour | Needs | Page (`--ds-color-bg-page`) | Box (`--ds-color-bg-surface`) | Fill in a box (`--ds-color-bg-fill`) | Chosen row (`--ds-color-bg-selected`) | Soft accent (`--ds-color-accent-soft`) | Menu, toast (`--ds-color-bg-raised`) |
|---|---|---|---|---|---|---|---|
| `--ds-color-text` | 4.5:1 | 16.62 AAA | 18.44 AAA | 15.95 AAA | 16.39 AAA | 15.63 AAA | 18.44 AAA |
| `--ds-color-text-muted` | 4.5:1 | 6.16 AA | 6.84 AA | 5.92 AA | 6.08 AA | 5.8 AA | 6.84 AA |
| `--ds-color-text-subtle` | 3:1 | 3.31 3:1 | 3.67 3:1 | 3.17 3:1 | 3.26 3:1 | 3.11 3:1 | 3.67 3:1 |
| `--ds-color-text-accent` | 4.5:1 | 5.84 AA | 6.48 AA | 5.61 AA | 5.76 AA | 5.5 AA | 6.48 AA |
| `--ds-color-text-positive` | 4.5:1 | 5.33 AA | 5.92 AA | 5.12 AA | 5.26 AA | 5.01 AA | 5.92 AA |
| `--ds-color-text-negative` | 4.5:1 | 5.3 AA | 5.88 AA | 5.09 AA | 5.23 AA | 4.99 AA | 5.88 AA |
| `--ds-color-text-warning` | 4.5:1 | 5.24 AA | 5.81 AA | 5.03 AA | 5.17 AA | 4.93 AA | 5.81 AA |
| `--ds-color-indicator` | 3:1 | 4.18 3:1 | 4.63 3:1 | 4.01 3:1 | 4.12 3:1 | 3.93 3:1 | 4.63 3:1 |

Dark (Finance):

| Text colour | Needs | Page (`--ds-color-bg-page`) | Box (`--ds-color-bg-surface`) | Fill in a box (`--ds-color-bg-fill`) | Chosen row (`--ds-color-bg-selected`) | Soft accent (`--ds-color-accent-soft`) | Menu, toast (`--ds-color-bg-raised`) |
|---|---|---|---|---|---|---|---|
| `--ds-color-text` | 4.5:1 | 17.62 AAA | 15.15 AAA | 11.15 AAA | 12.23 AAA | 10.89 AAA | 13.8 AAA |
| `--ds-color-text-muted` | 4.5:1 | 8.66 AAA | 7.45 AAA | 5.48 AA | 6.01 AA | 5.35 AA | 6.78 AA |
| `--ds-color-text-subtle` | 3:1 | 5.7 3:1 | 4.9 3:1 | 3.61 3:1 | 3.96 3:1 | 3.52 3:1 | 4.46 3:1 |
| `--ds-color-text-accent` | 4.5:1 | 8.9 AAA | 7.66 AAA | 5.64 AA | 6.18 AA | 5.5 AA | 6.97 AA |
| `--ds-color-text-positive` | 4.5:1 | 9.02 AAA | 7.76 AAA | 5.71 AA | 6.27 AA | 5.58 AA | 7.07 AAA |
| `--ds-color-text-negative` | 4.5:1 | 6.93 AA | 5.96 AA | 4.39 not here | 4.81 AA | 4.29 not here | 5.43 AA |
| `--ds-color-text-warning` | 4.5:1 | 10.52 AAA | 9.05 AAA | 6.66 AA | 7.31 AAA | 6.51 AA | 8.24 AAA |
| `--ds-color-indicator` | 3:1 | 7.19 3:1 | 6.18 3:1 | 4.55 3:1 | 4.99 3:1 | 4.44 3:1 | 5.63 3:1 |

## Colour vision and money

About one man in twelve sees red and green poorly. The data colours are picked to stay apart for
most of them, but money must read without colour too: a plus or a minus, a word, a legend.

Data colours (Finance, light) under simulated colour vision (Machado 2009, severity 1); distances OKLab × 100, under 8 two fills read as one.

| View | Nearest meaning pair | Nearest series pair | In / out |
|---|---|---|---|
| Typical vision | --ds-color-data-neutral / --ds-color-data-muted: 14.84 | --ds-color-data-3 / --ds-color-data-7: 10.51 | 24.43 |
| Deuteranopia (green-blind) | --ds-color-data-positive / --ds-color-data-negative: 6.34 | --ds-color-data-1 / --ds-color-data-5: 2.68 | 6.34 |
| Protanopia (red-blind) | --ds-color-data-positive / --ds-color-data-negative: 10.67 | --ds-color-data-2 / --ds-color-data-7: 3.61 | 10.67 |
| Tritanopia (blue-blind) | --ds-color-data-positive / --ds-color-data-neutral: 4.77 | --ds-color-data-1 / --ds-color-data-6: 3.33 | 30.12 |
| No colour (greyscale) | --ds-color-data-negative / --ds-color-data-neutral: 1.35 | --ds-color-data-2 / --ds-color-data-7: 0.24 | 3.12 |

A booking list and an in/out chart, once as most people see it and once through a colour-vision filter: income green with a plus, spending in ink with a real minus, red only for a reminder or an error. Without red-green vision the colours merge; the signs, the status word and the legend still say it.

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

## Related

- [Brands](https://platform-upstream.github.io/app-foundation/foundations/brands.md)
- [Tokens](https://platform-upstream.github.io/app-foundation/foundations/tokens.md)
- [Accessibility](https://platform-upstream.github.io/app-foundation/accessibility.md)
- [Status, stamp and badge](https://platform-upstream.github.io/app-foundation/components/status.md)
- [Small charts](https://platform-upstream.github.io/app-foundation/components/charts.md)
