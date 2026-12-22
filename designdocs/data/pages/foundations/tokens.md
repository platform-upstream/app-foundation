# Tokens

> Every look value is a CSS variable in four levels (brand, base, semantic, component); apps read semantic and component tokens and set only brand keys.

Source: https://platform-upstream.github.io/app-foundation/foundations/tokens/

Everything that decides the look is a variable in `design-tokens.css`, and every number appears
once. Each level reads only the levels before it; tests hold that rule.

| Group | Tokens |
|---|---|
| brand.core | 1 |
| brand.partner | 1 |
| brand.partner-end | 1 |
| brand.text | 1 |
| brand.indicator | 1 |
| brand.on-core | 1 |
| brand.logo-field | 1 |
| brand.logo-ink | 1 |
| brand.soft | 1 |
| brand.negative | 1 |
| brand.positive | 1 |
| brand.positive-text | 1 |
| brand.warning | 1 |
| brand.surface | 1 |
| brand.page | 1 |
| brand.accent-2 | 1 |
| brand.on-accent-2 | 1 |
| brand.accent-2-dark | 1 |
| brand.on-accent-2-dark | 1 |
| brand.ink | 1 |
| brand.ink-muted | 1 |
| brand.ink-subtle | 1 |
| brand.line | 1 |
| brand.fill | 1 |
| brand.line-input | 1 |
| brand.raised | 1 |
| brand.core-dark | 1 |
| brand.on-core-dark | 1 |
| brand.indicator-dark | 1 |
| brand.text-dark | 1 |
| brand.soft-dark | 1 |
| brand.negative-dark | 1 |
| brand.positive-dark | 1 |
| brand.warning-dark | 1 |
| brand.surface-dark | 1 |
| brand.page-dark | 1 |
| brand.ink-dark | 1 |
| brand.ink-muted-dark | 1 |
| brand.ink-subtle-dark | 1 |
| brand.line-dark | 1 |
| brand.fill-dark | 1 |
| brand.line-input-dark | 1 |
| brand.raised-dark | 1 |
| brand.font | 1 |
| brand.font-display | 1 |
| brand.font-numeric | 1 |
| brand.font-adjust | 1 |
| brand.tracking | 1 |
| brand.logo-radius | 1 |
| brand.data-1 | 1 |
| brand.data-1-text | 1 |
| brand.data-2 | 1 |
| brand.data-2-text | 1 |
| brand.data-3 | 1 |
| brand.data-3-text | 1 |
| brand.data-4 | 1 |
| brand.data-4-text | 1 |
| brand.data-5 | 1 |
| brand.data-5-text | 1 |
| brand.data-6 | 1 |
| brand.data-6-text | 1 |
| brand.data-7 | 1 |
| brand.data-7-text | 1 |
| brand.data-8 | 1 |
| brand.data-8-text | 1 |
| brand.data-positive | 1 |
| brand.data-positive-text | 1 |
| brand.data-negative | 1 |
| brand.data-negative-text | 1 |
| brand.data-neutral | 1 |
| brand.data-neutral-text | 1 |
| brand.data-muted | 1 |
| brand.data-muted-text | 1 |
| brand.tabbar-style | 1 |
| brand.shape | 1 |
| brand.surfaces | 1 |
| brand.sel | 1 |
| brand.accent2 | 1 |
| brand.elevation | 1 |
| brand.sheet | 1 |
| brand.list | 1 |
| brand.density | 1 |
| brand.head | 1 |
| brand.nav | 1 |
| brand.content-max | 1 |
| brand.content-align | 1 |
| brand.chip | 1 |
| ds.size | 112 |
| ds.gray | 13 |
| ds.night | 12 |
| ds.hue | 25 |
| ds.alpha | 23 |
| ds.ms | 14 |
| ds.curve | 6 |
| ds.ratio | 17 |
| ds.stroke | 8 |
| ds.tracking | 6 |
| ds.leading | 11 |
| ds.rotate | 4 |
| ds.raw | 23 |
| ds.space | 12 |
| ds.page | 4 |
| ds.target | 1 |
| ds.control | 3 |
| ds.text | 5 |
| ds.border | 6 |
| ds.radius | 12 |
| ds.font | 5 |
| ds.type | 8 |
| ds.weight | 4 |
| ds.color | 93 |
| ds.chart | 17 |
| ds.ease | 6 |
| ds.duration | 14 |
| ds.press | 1 |
| ds.z | 9 |
| ds.shadow | 10 |
| ds.box | 6 |
| ds.glass | 14 |
| ds.lens | 2 |
| ds.scroll | 1 |
| ds.band | 1 |
| ds.logo | 6 |
| ds.ki | 2 |
| ds.bp | 8 |
| ds.cq | 9 |
| ds.icon | 8 |
| ds.topbar | 5 |
| ds.sticky | 1 |
| ds.largetitle | 10 |
| ds.avatar | 2 |
| ds.initials | 5 |
| ds.tint | 1 |
| ds.fill | 2 |
| ds.headbtn | 1 |
| ds.capsule | 2 |
| ds.row | 28 |
| ds.lead | 4 |
| ds.choice | 6 |
| ds.look | 20 |
| ds.hover | 2 |
| ds.enter | 1 |
| ds.selected | 4 |
| ds.stack | 1 |
| ds.action | 1 |
| ds.datelead | 2 |
| ds.pagelead | 4 |
| ds.dot | 1 |
| ds.swipe | 2 |
| ds.month | 1 |
| ds.ichip | 8 |
| ds.mark | 1 |
| ds.button | 4 |
| ds.chip | 6 |
| ds.search | 2 |
| ds.field | 2 |
| ds.check | 3 |
| ds.switch | 4 |
| ds.badge | 8 |
| ds.progress | 2 |
| ds.slider | 2 |
| ds.stamp | 1 |
| ds.status | 3 |
| ds.loading | 1 |
| ds.tabs | 2 |
| ds.segment | 14 |
| ds.tile | 7 |
| ds.tiles | 1 |
| ds.handle | 2 |
| ds.grab | 1 |
| ds.sheet | 6 |
| ds.menu | 1 |
| ds.popover | 1 |
| ds.toast | 2 |
| ds.dialog | 2 |
| ds.command | 5 |
| ds.kbd | 1 |
| ds.drophint | 1 |
| ds.content | 6 |
| ds.aside | 4 |
| ds.gutter | 1 |
| ds.form | 1 |
| ds.measure | 2 |
| ds.cols | 2 |
| ds.split | 2 |
| ds.detail | 1 |
| ds.table | 2 |
| ds.col | 5 |
| ds.fieldrow | 1 |
| ds.sidebar | 13 |
| ds.topnav | 2 |
| ds.nav | 3 |
| ds.shell | 1 |
| ds.stat | 6 |
| ds.ticks | 2 |
| ds.tick | 2 |
| ds.hero | 2 |
| ds.spark | 4 |
| ds.bars | 3 |
| ds.share | 1 |
| ds.legend | 2 |
| ds.ring | 6 |
| ds.swatch | 2 |
| ds.banner | 1 |
| ds.group | 4 |
| ds.section | 8 |
| ds.stats | 1 |
| ds.figure | 1 |
| ds.tabbar | 13 |
| ds.tab | 26 |
| ds.float | 5 |
| ds.clip | 1 |
| ds.inspector | 9 |
| ds.stage | 1 |
| ds.media | 4 |
| ds.actiontile | 1 |
| ds.lightbox | 1 |
| ds.trend | 8 |
| ds.logolead | 2 |

Every token with its resolved values: tokens-index.json; DTCG: tokens.json, modes/*.json, resolver.json.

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

## Related

- [Brands](https://platform-upstream.github.io/app-foundation/foundations/brands.md)
- [Colour](https://platform-upstream.github.io/app-foundation/foundations/colour.md)
- [Spacing](https://platform-upstream.github.io/app-foundation/foundations/spacing.md)
- [Agents](https://platform-upstream.github.io/app-foundation/getting-started/agents.md)
