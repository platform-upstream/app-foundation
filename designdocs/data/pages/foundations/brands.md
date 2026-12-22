# Brands

> An app's look comes from a few brand keys in its brand file, presets as data attributes, dark keys, fonts and an optional /brand.json at run time.

Source: https://platform-upstream.github.io/app-foundation/foundations/brands/

Every app shares one design language and keeps its own colour and a few choices of feel. The
lab shows four brands: Finance (blue, the default of this site), Paper (red-orange on a warm
page), Omni (amber with warm neutrals, a top bar and heads in the box) and Acme (green with its
own fonts).

The lab brands Finance (default on this site), Paper, Omni and Acme, light and dark.

| Token | finance light | finance dark | paper light | paper dark | omni light | omni dark | acme light | acme dark |
|---|---|---|---|---|---|---|---|---|
| `--ds-color-bg-page` | #f2f3f6 | #0b0c0f | #f3f1ea | #0b0c0f | #f3efe7 | #232321 | #f2f3f6 | #0b0c0f |
| `--ds-color-bg-surface` | #ffffff | #1c1d22 | #ffffff | #1c1d22 | #ffffff | #31312f | #ffffff | #1c1d22 |
| `--ds-color-text` | #121418 | #f2f3f5 | #121418 | #f2f3f5 | #1e1915 | #ecebe6 | #121418 | #f2f3f5 |
| `--ds-color-text-accent` | #1557c9 | #7fb0ff | #b42a12 | #ff8f7c | #986100 | #f0b23a | #0b6457 | #5fd3c0 |
| `--ds-color-accent` | #1f6feb | #1f6feb | #d9381e | #d9381e | #e9a114 | #f0b23a | #0f7b6c | #0f7b6c |
| `--ds-color-accent-soft` | #e3edfd | #223658 | #fbe7e2 | #512b27 | #fcf1dc | #3f372a | #dcf1ec | #223736 |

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

| Brand key | Default | Description |
|---|---|---|
| `--brand-core` | #1f4fc1 | the app colour: logo, active tab icon, primary button, chips |
| `--brand-partner` | #9aa6ff | light partner with a hue shift: logo gradient, AI edge |
| `--brand-partner-end` | #9aa6ff | optional second partner, end of the gradient |
| `--brand-text` | #1f4fc1 | the app colour as text: at least 4.5:1 on page, surface and soft |
| `--brand-indicator` | #1f4fc1 | optional: the app colour as a mark (underline, progress, dot), 3:1 on page and surface; a light core sets a darker one |
| `--brand-on-core` | #ffffff | text and glyphs on --brand-core, at least 4.5:1 |
| `--brand-logo-field` | #1f4fc1 | the logo tile: one flat colour (no gradient) |
| `--brand-logo-ink` | #ffffff | the logo's glyph on its tile |
| `--brand-soft` | #e0e9f9 | optional: container tone (lens, tinted) |
| `--brand-negative` | #c8102e | optional: an app whose core is red sets a darker red |
| `--brand-positive` | #409d44 | optional: the fresh green of marks (trend arrow, pill ground tint) |
| `--brand-positive-text` | #17733a | optional: green text and numbers, at least 4.5:1 on the box and the pill |
| `--brand-warning` | #8a5c00 | optional: warning text and marks, 4.5:1 on page and box; an amber brand sets an orange (its accent would match) |
| `--brand-surface` | #ffffff | optional: boxes (groups, fields, dialogs) and the sidebar: white with a hairline |
| `--brand-page` | #f2f3f6 | optional: the page, a light tint (L* 96); boxes at least 3.5 L* lighter |
| `--brand-accent-2` | #121418 |  |
| `--brand-on-accent-2` | #ffffff |  |
| `--brand-accent-2-dark` | #f2f3f5 |  |
| `--brand-on-accent-2-dark` | #121418 |  |
| `--brand-ink` | #121418 |  |
| `--brand-ink-muted` | #555b65 |  |
| `--brand-ink-subtle` | #80868f |  |
| `--brand-line` | #e3e5e9 |  |
| `--brand-fill` | #7676801f |  |
| `--brand-line-input` | #7c828b | field borders and the switch's ring: 3:1 on page and box |
| `--brand-raised` | #ffffff | toast, popover, menu |
| `--brand-core-dark` | #1f4fc1 |  |
| `--brand-on-core-dark` | #ffffff |  |
| `--brand-indicator-dark` | #5f86d7 | a step lighter than the core: 3:1 on the dark box and on a track (the fill) for a mid-dark core |
| `--brand-text-dark` | #80a0e1 |  |
| `--brand-soft-dark` | #1f2d4d |  |
| `--brand-negative-dark` | #ff6961 | at least 4.5:1 on --brand-raised-dark and on --brand-fill-dark over the page, also as a pill |
| `--brand-positive-dark` | #4cc76b | the green of text and marks in dark; a brand with lighter dark grounds sets a lighter one |
| `--brand-warning-dark` | #f0b43c |  |
| `--brand-surface-dark` | #1c1d22 | lighter than the page: height by lightness, at least 6 L* |
| `--brand-page-dark` | #0b0c0f |  |
| `--brand-ink-dark` | #f2f3f5 |  |
| `--brand-ink-muted-dark` | #a7adb6 |  |
| `--brand-ink-subtle-dark` | #858b94 |  |
| `--brand-line-dark` | #36383f |  |
| `--brand-fill-dark` | #76768042 |  |
| `--brand-line-input-dark` | #6f757e | a brand with lighter dark grounds sets a lighter one (3:1) |
| `--brand-raised-dark` | #23252b | above the surface: lighter than it |
| `--brand-font` | -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Pro… |  |
| `--brand-font-display` | -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Pro… | large title, sheet title, hero figures |
| `--brand-font-numeric` | -apple-system, BlinkMacSystemFont, 'SF Pro Text', 'SF Pro… | amounts and figures (always tabular) |
| `--brand-font-adjust` | none | font-size-adjust for a font with a small x-height |
| `--brand-tracking` | -0.011em | letter spacing of text: tight for SF and Inter, 0 for a face drawn with its own spacing (Manrope) |
| `--brand-logo-radius` | min(22%, 10px) |  |
| `--brand-data-1` | #2a80e2 |  |
| `--brand-data-1-text` | #0a6acc |  |
| `--brand-data-2` | #25984d |  |
| `--brand-data-2-text` | #007c35 |  |
| `--brand-data-3` | #cb5a00 |  |
| `--brand-data-3-text` | #b34c00 |  |
| `--brand-data-4` | #d63f71 |  |
| `--brand-data-4-text` | #c62e64 |  |
| `--brand-data-5` | #8460d2 |  |
| `--brand-data-5-text` | #7955c7 |  |
| `--brand-data-6` | #00999f |  |
| `--brand-data-6-text` | #00777c |  |
| `--brand-data-7` | #a28137 |  |
| `--brand-data-7-text` | #866718 |  |
| `--brand-data-8` | #667383 |  |
| `--brand-data-8-text` | #606c7d |  |
| `--brand-data-positive` | #25984d |  |
| `--brand-data-positive-text` | #007c35 |  |
| `--brand-data-negative` | #cb5a00 |  |
| `--brand-data-negative-text` | #b34c00 |  |
| `--brand-data-neutral` | #2a80e2 |  |
| `--brand-data-neutral-text` | #0a6acc |  |
| `--brand-data-muted` | #667383 |  |
| `--brand-data-muted-text` | #606c7d |  |
| `--brand-tabbar-style` | docked | the tab bar: docked (opaque, full width; the standard) or capsule (floating glass, an option no lab brand uses) |
| `--brand-shape` | medium | medium (boxes 10, controls 8) \| sharp (6/4) \| soft (18/12) \| round (24/14) \| rounder (28/16) |
| `--brand-surfaces` | v1 | v1 (white sidebar, tinted main) \| v2 (tinted sidebar, white main) |
| `--brand-sel` | tint | the chosen entry: tint (a soft brand tone) \| bar (plus a mark at its start) |
| `--brand-accent2` | off | off \| on: the main action in --brand-accent-2 |
| `--brand-elevation` | flat | the shadow under boxes (light mode; dark keeps the line): flat (the line only) \| raised (quiet) \| medium \| deep \| floating (no line, a cool grey) |
| `--brand-sheet` | solid | solid (opaque sheet, no blur; the standard) \| glass (translucent, blurred backdrop) |
| `--brand-list` | flat | flat (white box, hairline ring) \| grouped (no ring, more air) |
| `--brand-density` | regular | regular \| compact |
| `--brand-head` | outside | section heads beside the sidebar: outside the box (iOS) \| inside the box (a panel head) |
| `--brand-nav` | side | navigation beside the sidebar breakpoint: side (sidebar) \| top (a bar over the content) |
| `--brand-content-max` | 1440px | the content block beside the sidebar, main and side column together (Omni 1376) |
| `--brand-content-align` | center | the block in the room beside the sidebar: center (equal room left and right) \| start (on the sidebar's edge) |
| `--brand-chip` | regular | the icon chip of rows: regular (28) \| large (40, stands at the top of a two-line row); data-ds-chip |

Contrast the keys must keep: `--brand-on-core` 4.5:1 on the core, `--brand-text` 4.5:1 on page,
box and soft, `--brand-indicator` 3:1 on page and box (a light core sets a darker indicator),
the box at least 3.5 L* lighter than the page (dark: 6 L*). The kit (`/_kit`) runs these checks
on the app's palette.

## Build a brand

Type the keys, or the core alone and "Derive from core". The checks are the ones above; the
phone shows the [Overview template](https://platform-upstream.github.io/app-foundation/templates/overview-page.md) in the brand, light or dark
as this site. Copy or download the result as `src/brand.css`.

An interactive brand builder on the site: type the brand keys as hex, see the contrast checks above (4.5:1 for text and on-core, 3:1 for the indicator, the box 3.5 L* over the page), watch the Overview template take the brand, and export src/brand.css.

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

## Related

- [Tokens](https://platform-upstream.github.io/app-foundation/foundations/tokens.md)
- [Colour](https://platform-upstream.github.io/app-foundation/foundations/colour.md)
- [Shape](https://platform-upstream.github.io/app-foundation/foundations/shape.md)
- [Elevation](https://platform-upstream.github.io/app-foundation/foundations/elevation.md)
- [Apps](https://platform-upstream.github.io/app-foundation/getting-started/apps.md)
