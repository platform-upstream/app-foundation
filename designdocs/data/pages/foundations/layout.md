# Layout

> Phone first at 390 × 844, breakpoints as tokens, a 20 px page margin, one centred content block on the desktop, columns of boxes and a fixed layer order.

Source: https://platform-upstream.github.io/app-foundation/foundations/layout/

The phone at 390 × 844 is the main target; the desktop must not get worse. A phone screen shows
real content without scrolling past a tall header: the title, the most important figure or the
first rows of the list are in the first view. New features go high on the page where people
look, not into the last tile.

Screenshots of the screen templates (demo data) on a phone and a desktop, light and dark:

| Screen | Phone | Desktop |
|---|---|---|
| First start | 390 × 844, `screens/first-start-phone-light.webp` | 1440 × 900, `screens/first-start-desktop-light.webp` |
| Form | 390 × 844, `screens/form-phone-light.webp` | 1440 × 900, `screens/form-desktop-light.webp` |
| List and detail | 390 × 844, `screens/list-detail-phone-light.webp` | 1440 × 900, `screens/list-detail-desktop-light.webp` |
| List with search and filter | 390 × 844, `screens/list-phone-light.webp` | 1440 × 900, `screens/list-desktop-light.webp` |
| Overview | 390 × 844, `screens/overview-phone-light.webp` | 1440 × 900, `screens/overview-desktop-light.webp` |
| Settings | 390 × 844, `screens/settings-phone-light.webp` | 1440 × 900, `screens/settings-desktop-light.webp` |

*Takeaway:* one screen, two shapes: a tab bar and boxes 20 from the side on the phone, the same content beside a sidebar from 900.

## Breakpoints

| Token | Width |
|---|---|
| `--ds-bp-narrow` | 360px |
| `--ds-bp-tablet` | 744px |
| `--ds-bp-desk` | 900px |
| `--ds-bp-split` | 1024px |
| `--ds-bp-wide` | 1240px |
| `--ds-bp-xwide` | 1600px |
| `--ds-bp-huge` | 1920px |
| `--ds-bp-full` | 2400px |

| Name | From | What changes |
|---|---|---|
| narrow | 360 | below it a row's end column takes a third and a title gets three lines |
| tablet | 744 | a centred column of 720; sheets become dialogs; buttons as wide as their words |
| desk | 900 | sidebar (or top bar), page head with actions, no tab bar |
| split | 1024 | side column, list beside detail |
| wide, xwide, huge, full | 1240, 1600, 1920, 2400 | wider pads, more columns |

Media queries cannot read variables; the module writes these numbers literally in `@media` and a
test checks them against `--ds-bp-*`. In JS read `useBreakpoint()` (or `BREAKPOINTS` from
`design-core.ts`). An app's own breakpoint that means "the shell has a sidebar" is 900.

## Phone

- Page margin 20 (`--ds-page-margin`); text at least 8 from the side of its box.
- No sideways scroll anywhere, sheets included; content that scrolls sideways on purpose (code, a
  table) carries `data-ds-scroll-x`.
- The phone's main actions sit in an `ActionBar` above the tab bar, never in a floating button
  over the content.

## Margins at each width

Measured on the list template at each breakpoint: the sidebar, the page margin on each side and
the content block between them.

| Width | Sidebar | Margin left / right | Content |
|---|---|---|---|
| 320 | tab bar | 20 / 20 | 280 |
| 390 | tab bar | 20 / 20 | 350 |
| 744 | tab bar | 32 / 32 | 680 |
| 900 | 248 | 24 / 24 | 604 |
| 1240 | 256 | 32 / 32 | 920 |
| 1600 | 256 | 40 / 40 | 1264 |

*Takeaway:* the page margin grows in steps with the screen and the sidebar takes a fixed width; the content block gets the rest.

## Desktop: the content block

Head, main column and side column form one block up to `--brand-content-max` (1440) plus the
page pads (24 at 900–1239, 32, 40 from 1600). Below the maximum it fills the room beside the
sidebar; beyond it the block stands in the middle of that room. Title, tabs, figures and boxes
start on the block's edge.

- `PageLayout`: main `1fr` and a side column `--ds-aside-w` (360), from the width where the main
  keeps 420 beside it; below, the side column follows the main.
- `.ds-cols`: a second column of boxes only where each keeps `--ds-cols-min` (420). Boxes of
  different height go in `Stacks` (columns balanced by height, no hole under a short box).
- `SplitView`: list and detail from 1024; below, the detail is a pushed page.
- `.ds-page--wide` (a matrix, a large table) takes the whole width; `.ds-page--read` keeps 1080.
- Forms: `.ds-form-col`, 760 wide from the block's edge.
- Reading text keeps its measure (`.ds-measure`, `.ds-prose`); more room means more columns,
  never longer lines.

## Layers

What lies over what is a fixed order. App code takes the token, never a number.

| Token | Value |
|---|---|
| `--ds-z-behind` | -1 |
| `--ds-z-base` | 0 |
| `--ds-z-raised` | 1 |
| `--ds-z-above` | 2 |
| `--ds-z-sticky` | 5 |
| `--ds-z-header` | 10 |
| `--ds-z-nav` | 20 |
| `--ds-z-footer` | 21 |
| `--ds-z-overlay` | 1000 |

| Layer | Token | Who |
|---|---|---|
| page content | `--ds-z-base` 0, `--ds-z-raised` 1, `--ds-z-above` 2 | rows, thumbs, a control over its neighbour |
| sticky inside the page | `--ds-z-sticky` 5 | sticky search, month heads |
| shell head | `--ds-z-header` 10 | the top bar band |
| shell nav and foot | `--ds-z-nav` 20, `--ds-z-footer` 21 | tab bar, sidebar, `ActionBar` slot |
| overlays | top layer, else `--ds-z-overlay` 1000 | `Sheet`, `ListSheet`, `ContextMenu`, toasts, profile menu |

An app's own overlay (a document viewer, a camera layer) is a `<dialog>` opened with
`showModal()` (the `sheet` module's `useSheet` gives focus, scroll lock and Escape) or a popover:
the top layer lies above the whole shell wherever the element sits. A `position: fixed` layer
inside the page is fragile: any ancestor with a transform, a filter, `contain`, a
view-transition name or an entrance animation keeps it under the head and the tab bar, whatever
its `z-index`. If it must be a plain fixed layer, render it into `document.body` with
`--ds-z-overlay`. The audit `ds-overlay` checks that no shell part lies on top of an open dialog.

## Rules

- MUST `layout.phone-first` Design for 390 × 844 first and check 1440 × 900 after; the desktop must not get worse.
- MUST `layout.content-first` Show real content in the first phone view; no tall header or hero pushes it below the fold.
- MUST `layout.breakpoints` Use the module's breakpoints (`--ds-bp-*`, `useBreakpoint()`); "has a sidebar" is 900.
- MUST `layout.z-tokens` Take z-index values from `--ds-z-*` only.
- SHOULD `layout.new-high` Place new features high on the page, not as the last tile.
- SHOULD `layout.block` Build desktop pages with `PageLayout`, `.ds-cols`, `Stacks`, `SplitView` and `.ds-form-col` instead of own grids.
- NEVER `layers.no-fixed` No `position: fixed` layers in app CSS: use a `<dialog>` (`Sheet`, `useSheet`) or a body portal with `--ds-z-overlay`.
- NEVER `layout.no-sideways` No sideways scrolling of the page or a sheet on a phone.

## Related

- [Spacing](https://platform-upstream.github.io/app-foundation/foundations/spacing.md)
- [Page layout](https://platform-upstream.github.io/app-foundation/components/page-layout.md)
- [App shell](https://platform-upstream.github.io/app-foundation/components/shell.md)
- [Navigation](https://platform-upstream.github.io/app-foundation/patterns/navigation.md)
- [Sheet](https://platform-upstream.github.io/app-foundation/components/sheet.md)
