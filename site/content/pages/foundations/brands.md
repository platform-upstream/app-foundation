---
title: Brands
summary: An app's look comes from a few brand keys in its brand file, presets as data attributes, dark keys, fonts and an optional /brand.json at run time.
blurb: An app's look from a few brand keys.
order: 10
related: [foundations/tokens, foundations/colour, foundations/shape, foundations/elevation, getting-started/apps]
---

Every app shares one design language and keeps its own colour and a few choices of feel. The
lab shows four brands: Finance (blue, the default of this site), Paper (red-orange on a warm
page), Omni (amber with warm neutrals, a top bar and heads in the box) and Acme (green with its
own fonts).

<!-- widget: brand-preview -->

<!-- widget: brand-palettes -->

## Brand keys

An app sets its brand once, on `:root`, in `src/brand.css`. The four keys most brands need:

```css
@layer design.brand {
  :root {
    /* logo, active tab icon, primary button, chips */
    --brand-core: #1f6feb;
    /* light partner: logo gradient, AI edge */
    --brand-partner: #9aa6ff;
    /* the core as text: 4.5:1 on page, box and soft */
    --brand-text: #1557c9;
    /* the chosen entry, soft containers */
    --brand-soft: #e3edfd;
  }
}
```

<!-- widget: brand-inputs -->

Contrast the keys must keep: `--brand-on-core` 4.5:1 on the core, `--brand-text` 4.5:1 on page,
box and soft, `--brand-indicator` 3:1 on page and box (a light core sets a darker indicator),
the box at least 3.5 L* lighter than the page (dark: 6 L*). The kit (`/_kit`) runs these checks
on the app's palette.

## Build a brand

Type the keys, or the core alone and "Derive from core". The checks are the ones above; the
phone shows the [Overview template](../../templates/overview-page/) in the brand, light or dark
as this site. Copy or download the result as `src/brand.css`.

<!-- widget: brand-builder -->

## Dark keys

The module derives dark tones. A brand whose colour needs a lighter tone in dark sets the
`-dark` keys: `--brand-text-dark`, `--brand-indicator-dark`, `--brand-core-dark` (keeps white
text at 4.5:1), `--brand-soft-dark`, `--brand-page-dark`, `--brand-surface-dark`, the ink and line
keys, `--brand-negative-dark` and `--brand-positive-dark`.

## Presets

Some choices switch whole token blocks. CSS cannot switch on a variable's value in every browser,
so they become attributes on `<html>`. `applyBrand` writes them from a brand file, `applyPresets()`
from the CSS (the `Sidebar` calls it once); an attribute written in `index.html` wins and gives
the first paint the right look.

| Brand key | Attribute | Values (default first) |
|---|---|---|
| `--brand-shape` | `data-ds-shape` | `medium`, `sharp`, `soft`, `round`, `rounder` |
| `--brand-elevation` | `data-ds-elevation` | `flat`, `raised`, `medium`, `deep`, `floating` |
| `--brand-list` | `data-ds-list` | `flat`, `grouped` |
| `--brand-density` | `data-ds-density` | `regular`, `compact` |
| `--brand-head` | `data-ds-head` | `outside` (head above the box), `inside` (head in the box, desktop) |
| `--brand-nav` | `data-ds-nav` | `side` (sidebar), `top` (top bar on the content width) |
| `--brand-surfaces` | `data-ds-surface` | `v1` (white sidebar with a line), `v2` (sidebar on the page tone) |
| `--brand-sel` | `data-ds-sel` | `tint`, `bar` (plus a 3 px mark at the start) |
| `--brand-accent2` | `data-ds-accent2` | `off`, `on` (the main action in `--brand-accent-2`) |
| `--brand-chip` | `data-ds-chip` | `regular`, `large` |
| `--brand-sheet` | `data-ds-sheet` | `solid`, `glass` |

`--brand-surfaces` (plural) is the preset; `--brand-surface` is the box colour. The tab bar style
is a token, not an attribute: `--brand-tabbar-style: docked` (default) or `capsule`.

## Fonts

The default is the system stack. An app with its own face self-hosts it (no third-party font
host), keeps a platform stack behind it and uses `font-display: swap`:

```css
@import '@fontsource-variable/manrope/wght.css';

@layer design.brand {
  :root {
    --brand-font: 'Manrope Variable', -apple-system, 'Segoe UI', Roboto, 'Liberation Sans', sans-serif;
    --brand-font-display: 'Bricolage Grotesque Variable', 'Manrope Variable', -apple-system, sans-serif;
    --brand-font-numeric: var(--brand-font-display);
    --brand-tracking: 0;
    --ds-text-word-space: 0.06em;
  }
}
```

`--brand-font-display` sets titles and hero figures, `--brand-font-numeric` amounts (always
tabular). A face drawn with its own spacing sets `--brand-tracking: 0`. One with a narrow space
between words also sets `--ds-text-word-space` (Manrope `0.06em`). Line heights stay the module's.

## At run time: /brand.json

A platform can set the brand for every app it hosts without a rebuild. It serves `/brand.json`
(`{"--brand-core": "#0f7b6c", "--brand-font": "…"}`) and the app calls `loadBrand()` from
`design-core.ts` before the first render. `sanitizeBrand` passes only known brand keys with
harmless values (a colour, a font list, a length, a `color-mix` of those, a preset word; no `;`,
braces, `url()`, `@import` or escapes; 240 characters at most). `applyBrand` sets them on `<html>`,
writes the presets as attributes and `data-brand`. Inline style beats the brand file, so the
platform wins. Fonts named there must exist on the device or be served by the platform.

## Rules

- MUST `brands.keys-only` Change an app's look through `--brand-*` keys and component tokens, never by restyling the module's classes.
- MUST `brands.contrast` Keep the brand's contrast: on-core and text 4.5:1, indicator 3:1, the box 3.5 L* over the page; check it on `/_kit`.
- MUST `brands.presets-html` Write every preset the brand file sets also as its `data-ds-*` attribute on `<html>` in `index.html`.
- SHOULD `brands.dark-keys` Set `-dark` keys where the brand colour needs a lighter tone as text or mark in dark mode.
- NEVER `brands.no-font-host` No third-party font host; self-host the face and keep a system stack behind it.
