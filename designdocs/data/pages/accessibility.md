# Accessibility

> AA contrast in light and dark, 44 px touch targets, 16 px fields, a 14 px text floor, keyboard focus, labels, live regions and the system's motion, contrast and text-size settings, checked by the phone audit.

Source: https://platform-upstream.github.io/app-foundation/accessibility/

The module's components already carry roles, names, focus handling and the sizes below. An app
keeps them by using the components, giving every control its words, and passing the phone audit
in light and dark on every route.

## Contrast

Text needs 4.5:1 against its actual background (WCAG 1.4.3); marks that carry meaning (a
progress bar, a chosen tab's mark, a chart series, a field's border) need 3:1 (WCAG 1.4.11). The
module's text tokens meet AA on the page and in the box, in light and dark, for every lab brand;
a brand file must keep it (`/_kit` checks the palette). In the table, `-mark` tokens are marks,
measured against 3:1. The `-strong` fills (badges, swipe actions) are not listed: their white
text keeps 4.5:1 on them in both modes, and the words carry the meaning, not the fill's edge.

| Text token | On page (light) | On box (light) | On page (dark) | On box (dark) |
|---|---|---|---|---|
| `--ds-color-text` | 16.62 | 18.44 | 17.62 | 15.15 |
| `--ds-color-text-muted` | 6.16 | 6.84 | 8.66 | 7.45 |
| `--ds-color-text-subtle` | 3.31 | 3.67 | 5.7 | 4.9 |
| `--ds-color-text-accent` | 6.42 | 7.13 | 7.51 | 6.46 |
| `--ds-color-text-link` | 6.42 | 7.13 | 7.51 | 6.46 |
| `--ds-color-text-positive` | 5.33 | 5.92 | 9.02 | 7.76 |
| `--ds-color-text-negative` | 5.3 | 5.88 | 6.93 | 5.96 |
| `--ds-color-text-warning` | 5.24 | 5.81 | 10.52 | 9.05 |
| `--ds-color-text-on-accent` |  |  |  |  |
| `--ds-color-text-on-strong` |  |  |  |  |
| `--ds-color-text-on-color` |  |  |  |  |
| `--ds-color-text-on-white` |  |  |  |  |
| `--ds-color-positive` | 5.33 | 5.92 | 9.02 | 7.76 |
| `--ds-color-positive-mark` | 3.09 | 3.43 | 9.02 | 7.76 |
| `--ds-color-positive-soft` |  |  |  |  |
| `--ds-color-negative-mark` | 5.3 | 5.88 | 6.93 | 5.96 |
| `--ds-color-negative` | 5.3 | 5.88 | 6.93 | 5.96 |
| `--ds-color-negative-soft` |  |  |  |  |
| `--ds-color-warning` | 5.24 | 5.81 | 10.52 | 9.05 |
| `--ds-color-negative-strong` | 5.3 | 5.88 | 3.61 | 3.11 |
| `--ds-color-positive-strong` | 5.33 | 5.92 | 3.63 | 3.12 |
| `--ds-color-text-on-primary` |  |  |  |  |

- Status pills mix their text into the ink so they keep 4.5:1 on their tint.
- Buttons on a tinted tile keep 1.3:1 to the tile and AA for their words.
- Controls floating on a picture carry an opaque surface, so their words keep 4.5:1 on light,
  dark and colourful pictures.
- The audit rule `ds-contrast` measures every visible text against the opaque background.

## Size

- Touch targets are at least 44 × 44 on touch devices; small buttons grow their hit area with
  `::before`. With a mouse, controls are 36 and small ones 28. A grid of small cells marked
  `data-ds-grid` (days, colours) keeps 32.
- Fields use 16 px text on touch, so iOS does not zoom into them.
- Text is at least 14 px (`ds-small-text`); only the module's own marks are smaller: tab bar labels (11–13), badges and counts, a date lead's month, a slider's scale, stacked segment labels, compact choice hints and More tile labels that a long word made small (12).
- Text keeps 8 px from the side of its box (`ds-text-inset`).

## Focus and keyboard

- The focus ring shows for keyboard focus only (`:focus-visible`), 2 px in `--ds-color-focus`.
  A pointer tap shows no ring; hover and selection are surfaces, not rings.
- Dialogs take focus on open without a ring round themselves; the ring is on their controls.
  Focus returns to the trigger on close.
- Every control is reachable with Tab and works with Enter or Space; radio groups and tabs move
  with the arrow keys; Escape closes sheets, menus and popovers.
- Use the components' native elements (`button`, `a`, `input`, `dialog`); a clickable `div` has no
  keyboard and no role.

## Names and labels

- Every field has a visible label; every icon-only control a `label` (`IconButton label`,
  `CloseButton label`, `Search clearLabel`).
- Counts, dots and badges carry spoken text (`countLabel`, `badge.label`, `dot.label`).
- Decorative icons and images stay silent; a meaningful image gets `alt`.
- Help and errors are linked to their field (`aria-describedby`, `aria-invalid`).

## Live regions

- Toasts are announced: errors as `alert` (at once), everything else as `status` (polite).
- A busy button sets `aria-busy`; `SkeletonGroup label` announces what loads.
- `Stepper` announces its value (`aria-live="polite"`).

## System settings

- Reduced motion: spatial movement becomes instant, nothing keeps running (Foundations, Motion).
- Reduced transparency and more contrast: glass becomes opaque; more contrast darkens secondary
  text and lines.
- Text size +2: `data-text-size="large"` on `<html>` raises `--ds-text-scale` to 1.1875 (16 → 19).
  Type and line heights grow, spacing and targets stay. The audit runs with it.
- Dark mode follows the person's choice; every contrast rule holds in both modes.

## Never colour alone

State and meaning are never colour only: an amount has its sign, a trend its arrow and spoken
word, a chart its legend or labels, an error its icon and sentence, a chosen tab its bold label
and mark.

## Checks

- The phone audit with `designAudit()` runs on every route at 375 × 667 and 390 × 844, iPad and
  desktop sizes, light and dark, text +2 and reduced motion: targets, text floor, inset, overlap,
  contrast, page margin, overlays.
- axe runs on one phone and one desktop size.
- Review by hand: Tab through each main page once; every control reachable, the ring visible,
  nothing trapped.

## Rules

- MUST `accessibility.contrast` Keep text at 4.5:1 and meaningful marks at 3:1 against their background, in light and dark.
- MUST `accessibility.targets` Keep touch targets at least 44 × 44; text at least 14 px; fields at 16 px on touch.
- MUST `accessibility.names` Give every field a visible label and every icon-only control a `label`.
- MUST `accessibility.focus-visible` Show the focus ring for keyboard focus only, and return focus to the trigger when an overlay closes.
- MUST `accessibility.not-colour-alone` Never carry meaning by colour alone; add a sign, a word, an icon or a legend.
- MUST `accessibility.audit` Pass the phone audit with `designAudit()` and axe in light and dark, with text +2 and reduced motion.
- SHOULD `accessibility.live` Announce results and waits: `toast()` for results, `busy` on buttons, a `label` on skeleton groups.
- NEVER `accessibility.no-div-buttons` No clickable `div` or `span`; use `Button`, `TextAction`, `Row` or a link.

## Related

- [Colour](https://platform-upstream.github.io/app-foundation/foundations/colour.md)
- [Motion](https://platform-upstream.github.io/app-foundation/foundations/motion.md)
- [Typography](https://platform-upstream.github.io/app-foundation/foundations/typography.md)
- [Language](https://platform-upstream.github.io/app-foundation/content/language.md)
- [Apps](https://platform-upstream.github.io/app-foundation/getting-started/apps.md)
