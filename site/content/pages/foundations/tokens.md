---
title: Tokens
summary: Every look value is a CSS variable in four levels (brand, base, semantic, component); apps read semantic and component tokens and set only brand keys.
blurb: Every look value as a CSS variable.
order: 9
related: [foundations/brands, foundations/colour, foundations/spacing, getting-started/agents]
---

Everything that decides the look is a variable in `design-tokens.css`, and every number appears
once. Each level reads only the levels before it; tests hold that rule.

<!-- widget: token-overview -->

## The four levels

| Level | Names | Who sets it |
|---|---|---|
| 0 Brand | `--brand-*` | the app's brand file, or the platform at run time |
| 1 Base | `--ds-size-*`, `--ds-gray-*`, `--ds-night-*`, `--ds-hue-*`, `--ds-ms-*`, `--ds-curve-*`, `--ds-ratio-*`, `--ds-raw-*` | the module only: the one place with literals |
| 2 Semantic | `--ds-space-*`, `--ds-radius-*`, `--ds-type-*`, `--ds-color-*`, `--ds-duration-*`, `--ds-ease-*`, `--ds-z-*`, `--ds-shadow-*`, `--ds-text-scale` | the module; apps read them |
| 3 Component | `--ds-<component>-*` (`--ds-row-height`, `--ds-ichip-size`, `--ds-tabbar-style` …) | the module; an app may override them with tokens |

App code reads level 2 and, where a component offers it, level 3. The base level is the
module's palette of raw values; reading `--ds-gray-500` in an app skips the meaning and breaks
dark mode. The one exception is `--ds-size-*` for the size of an app's own artwork (a week strip,
a chart): it has every whole px to 64 and every 4 px to 128.

## Naming

`--ds-<group>-<role>[-<variant>]`: `--ds-color-text-muted`, `--ds-color-bg-surface`,
`--ds-radius-control`, `--ds-duration-fast`. Numbers in a name are the value on the default
scale (`--ds-space-16` is 16 px, `--ds-type-14` is 14 px times the text scale). Component
tokens start with the component (`--ds-section-color`, `--ds-row-title-weight`).

## In CSS and in code

```css
.week-strip {
  gap: var(--ds-space-8);
  padding: var(--ds-space-12) var(--ds-space-16);
  border-radius: var(--ds-radius-surface);
  background: var(--ds-color-bg-surface);
  color: var(--ds-color-text-muted);
  font-size: var(--ds-type-14);
  transition: background var(--ds-duration-fast) var(--ds-ease-standard);
}
```

In TSX prefer the components and the module's classes. Where code needs a value (a canvas
chart, a measured length), read it from the page: `useChartPalette()` for colours,
`resolveLength('--ds-row-pad')` and `resolveColor('--ds-color-accent')` from `design-core.ts`. No
inline style values: the apps' CSP drops inline style attributes, and `design-check` reports
them.

## Brand file and component overrides

An app sets level 0 in `src/brand.css` and may override component tokens there, with tokens as
values:

```css
@layer design.brand {
  :root {
    --brand-core: #e9a114;
    --brand-on-core: #1e1915;
    --ds-ichip-size: var(--ds-ichip-size-md);
    --ds-ichip-radius: var(--ds-radius-max);
    --ds-section-color: var(--ds-color-text-accent);
  }
}
```

Often asked: section heads in the app colour (`--ds-section-color`), bolder sidebar entries
(`--ds-sidebar-weight`, `-weight-active`), row weights (`--ds-row-title-weight` …), count pills
in the brand colour (`--ds-badge-bg`, `--ds-badge-ink`), a chart series away from the brand
(`--brand-data-N`). Never own CSS for the module's classes.

## Token traps

- `--ds-size-full` is the pill radius (999 px), not 100 %.
- `--ds-leading-N` is the line height for type size N, not a ratio.
- `--ds-stroke-*` are unitless SVG stroke widths.
- `--ds-duration-instant` is 1 ms; a press state also needs `transition: none`.
- Inside `min()`, `max()` and `clamp()` a zero keeps its unit (`0px` or `var(--ds-space-0)`): a
  bare `0` makes the whole declaration invalid.
- A `var(--ds-*)` that the module does not define (`var(--ds-size-160)`, where the scale has no
  160) makes the browser drop the whole declaration without a word.

## Exceptions

A real exception carries a reason: `design-allow: <reason>` on the line or the one before,
`design-allow-file: <reason>` in the first five lines (artwork such as a map or a printed page),
or an allow glob in `package.json` `designCheck.allow`.

## Rules

- MUST `tokens.only` Write look values in app code as tokens (`--ds-color-*`, `--ds-space-*`, `--ds-type-*`, `--ds-radius-*`, `--ds-size-*`, `--ds-duration-*`, `--ds-ease-*`, `--ds-z-*`, `--ds-shadow-*`); raw colours, lengths, weights, durations and z-index fail `design-check`.
- MUST `tokens.defined` Use only tokens the module defines; an undefined `var(--ds-*)` without a fallback drops its declaration.
- MUST `tokens.brand-file` Set brand keys and component overrides in `src/brand.css` inside `@layer design.brand`, with tokens as values for component tokens.
- SHOULD `tokens.semantic` Read semantic tokens, not base tokens; `--ds-size-*` only for the size of an app's own artwork.
- NEVER `tokens.no-module-css` No app CSS that restyles the module's classes; override a component token instead.
- NEVER `tokens.no-inline` No inline style values in TSX (`style={{ … }}`); use a class or a component.
