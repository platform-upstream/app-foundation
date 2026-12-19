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
  in both modes.
- Lines: `--ds-color-line` (separators), `--ds-color-line-box` (the box edge), `--ds-color-line-input`
  (field borders).

## Brand and status

| Token | Light | Dark | Contrast light (page / box) | Contrast dark (page / box) |
|---|---|---|---|---|
| `--ds-color-accent` | #1f4fc1 | #1f4fc1 | 6.42:1 / 7.13:1 | 2.74:1 / 2.36:1 |
| `--ds-color-accent-hover` | #1b46ad | #305fc7 | 7.52:1 / 8.35:1 | 3.33:1 / 2.86:1 |
| `--ds-color-accent-strong` | #081e54 | #80a0e1 | 14.3:1 / 15.86:1 | 7.51:1 / 6.46:1 |
| `--ds-color-accent-soft` | #e0e9f9 | #1f2d4d | text 15.05:1 | text 12.22:1 |
| `--ds-color-accent-wash` | #eef3fc | #1e2639 | text 16.52:1 | text 13.56:1 |

`--ds-color-accent` is the brand core (filled buttons, chips, the accent tab), `--ds-color-indicator`
the core as a mark (dot, progress, tab mark, slider, chart series) with at least 3:1 on page and
box. A light core (Omni's amber) sets a darker indicator and dark text on the core.
`--ds-color-positive`, `-negative`, `-warning` mark states; a `Status pill` is a tint of the state
with text mixed into the ink, so it keeps AA in every brand.

## Data

| Token | Light | Dark | Contrast light (page / box) | Contrast dark (page / box) |
|---|---|---|---|---|
| `--ds-color-data-1` | #2a80e2 | #2a80e2 | 3.58:1 / 3.97:1 | 4.92:1 / 4.23:1 |
| `--ds-color-data-1-text` | #146fd1 | #70a8ee | 4.48:1 / 4.97:1 | 7.9:1 / 6.8:1 |
| `--ds-color-data-1-on` | #ffffff | #ffffff | undefined:1 / undefined:1 | undefined:1 / undefined:1 |
| `--ds-color-data-2` | #25984d | #25984d | 3.33:1 / 3.7:1 | 5.29:1 / 4.55:1 |
| `--ds-color-data-2-text` | #00813a | #72b782 | 4.51:1 / 5:1 | 8.23:1 / 7.08:1 |
| `--ds-color-data-2-on` | #ffffff | #ffffff | undefined:1 / undefined:1 | undefined:1 / undefined:1 |
| `--ds-color-data-3` | #cb5a00 | #cb5a00 | 3.78:1 / 4.2:1 | 4.66:1 / 4.01:1 |
| `--ds-color-data-3-text` | #b95200 | #df8e63 | 4.43:1 / 4.92:1 | 7.61:1 / 6.54:1 |
| `--ds-color-data-3-on` | #ffffff | #ffffff | undefined:1 / undefined:1 | undefined:1 / undefined:1 |
| `--ds-color-data-4` | #d63f71 | #d63f71 | 3.94:1 / 4.37:1 | 4.48:1 / 3.85:1 |
| `--ds-color-data-4-text` | #cb3368 | #e97f99 | 4.49:1 / 4.98:1 | 7.4:1 / 6.37:1 |
| `--ds-color-data-4-on` | #ffffff | #ffffff | undefined:1 / undefined:1 | undefined:1 / undefined:1 |
| `--ds-color-data-5` | #8460d2 | #8460d2 | 4.13:1 / 4.58:1 | 4.27:1 / 3.67:1 |
| `--ds-color-data-5-text` | #7e5acc | #a691e2 | 4.48:1 / 4.97:1 | 7.22:1 / 6.21:1 |
| `--ds-color-data-5-on` | #ffffff | #ffffff | undefined:1 / undefined:1 | undefined:1 / undefined:1 |
| `--ds-color-data-6` | #00999f | #00999f | 3.12:1 / 3.47:1 | 5.64:1 / 4.85:1 |
| `--ds-color-data-6-text` | #007d82 | #6eb8bb | 4.45:1 / 4.93:1 | 8.56:1 / 7.37:1 |
| `--ds-color-data-6-on` | #ffffff | #ffffff | undefined:1 / undefined:1 | undefined:1 / undefined:1 |
| `--ds-color-data-7` | #a28137 | #a28137 | 3.3:1 / 3.66:1 | 5.34:1 / 4.59:1 |
| `--ds-color-data-7-text` | #8a6a1d | #bda676 | 4.55:1 / 5.05:1 | 8.28:1 / 7.12:1 |
| `--ds-color-data-7-on` | #ffffff | #ffffff | undefined:1 / undefined:1 | undefined:1 / undefined:1 |
| `--ds-color-data-8` | #667383 | #667383 | 4.36:1 / 4.83:1 | 4.05:1 / 3.48:1 |
| `--ds-color-data-8-text` | #647081 | #919ba7 | 4.53:1 / 5.03:1 | 6.94:1 / 5.97:1 |
| `--ds-color-data-8-on` | #ffffff | #ffffff | undefined:1 / undefined:1 | undefined:1 / undefined:1 |
| `--ds-color-data-0` | #80868f | #858b94 | 3.31:1 / 3.67:1 | 5.7:1 / 4.9:1 |
| `--ds-color-data-0-text` | #555b65 | #a7adb6 | 6.16:1 / 6.84:1 | 8.66:1 / 7.45:1 |
| `--ds-color-data-0-on` | #ffffff | #ffffff | undefined:1 / undefined:1 | undefined:1 / undefined:1 |
| `--ds-color-data-positive` | #25984d | #25984d | 3.33:1 / 3.7:1 | 5.29:1 / 4.55:1 |
| `--ds-color-data-positive-text` | #00813a | #72b782 | 4.51:1 / 5:1 | 8.23:1 / 7.08:1 |
| `--ds-color-data-negative` | #cb5a00 | #cb5a00 | 3.78:1 / 4.2:1 | 4.66:1 / 4.01:1 |
| `--ds-color-data-negative-text` | #b95200 | #df8e63 | 4.43:1 / 4.92:1 | 7.61:1 / 6.54:1 |
| `--ds-color-data-neutral` | #2a80e2 | #2a80e2 | 3.58:1 / 3.97:1 | 4.92:1 / 4.23:1 |
| `--ds-color-data-neutral-text` | #146fd1 | #70a8ee | 4.48:1 / 4.97:1 | 7.9:1 / 6.8:1 |
| `--ds-color-data-muted` | #667383 | #667383 | 4.36:1 / 4.83:1 | 4.05:1 / 3.48:1 |
| `--ds-color-data-muted-text` | #647081 | #919ba7 | 4.53:1 / 5.03:1 | 6.94:1 / 5.97:1 |

Data colours carry meaning, not slot order: money in is `--ds-color-data-positive` (green), money
out `-negative` (warm, not the alarm red), a stock or net `-neutral` (blue), a rest or debt
`-muted` (grey), each with a `-text` variant for labels. Series without a meaning take
`--ds-color-data-1` … `-8`. Canvas charts read them through `useChartPalette()`; no app keeps hex
copies. A brand moves a series that sits too close to its own colour with `--brand-data-N`.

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
