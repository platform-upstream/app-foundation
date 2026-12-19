# Shape

> Radii by role in five steps from sharp to rounder, a concentric hover surface, and a person's own choice in settings.

Source: https://platform-upstream.github.io/app-foundation/foundations/shape/

Corners are set by role, not by number: a box, a control, a field, a tag, a hover surface. One
preset switches all of them together, so a page never mixes a soft box with a sharp button.

The same small screen (a box of rows, a button, a chip) in each shape step:

| Token | sharp | medium | soft | round | rounder |
|---|---|---|---|---|---|
| `--ds-radius-tag` | 4px | 6px | 8px | 10px | 12px |
| `--ds-radius-control` | 4px | 8px | 12px | 14px | 16px |
| `--ds-radius-field` | 6px | 8px | 12px | 14px | 16px |
| `--ds-radius-segment` | 6px | 8px | 12px | 14px | 16px |
| `--ds-radius-surface` | 6px | 10px | 18px | 24px | 28px |
| `--ds-radius-lead` | 4px | 8px | 12px | 14px | 16px |
| `--ds-radius-max` | 6px | 10px | 18px | 24px | 28px |
| `--ds-radius-hover` | 0px | 4px | 12px | 18px | 22px |

*Takeaway:* only the radii move, together; medium is the default.

## The five steps

The brand picks a step with `--brand-shape` (attribute `data-ds-shape` on `<html>`). The default
is `medium` ("Knapp"): boxes, panels, tables and dialogs 10; buttons, fields, chips, segment and
icon chips 8; tags 6; the hover surface 4.

| Token | sharp | medium (default) | soft | round | rounder |
|---|---|---|---|---|---|
| `--ds-radius-tag` | 4px | 6px | 8px | 10px | 12px |
| `--ds-radius-control` | 4px | 8px | 12px | 14px | 16px |
| `--ds-radius-field` | 6px | 8px | 12px | 14px | 16px |
| `--ds-radius-segment` | 6px | 8px | 12px | 14px | 16px |
| `--ds-radius-surface` | 6px | 10px | 18px | 24px | 28px |
| `--ds-radius-lead` | 4px | 8px | 12px | 14px | 16px |
| `--ds-radius-max` | 6px | 10px | 18px | 24px | 28px |
| `--ds-radius-hover` | 0px | 4px | 12px | 18px | 22px |

| Step | Name in settings | Box / control / tag | Hover |
|---|---|---|---|
| `sharp` | Eckig | 6 / 4 / 4 | 0 |
| `medium` | Knapp (default) | 10 / 8 / 6 | 4 |
| `soft` | Weich | 18 / 12 / 8 | 12 |
| `round` | Rund | 24 / 14 / 10 | 18 |
| `rounder` | Sehr rund | 28 / 16 / 12 | 22 |

Fixed exceptions: the docked phone sheet's top corners stay 46 (`--ds-radius-sheet`), a logo
tile 22.5 % of its edge, pills `--ds-radius-full`, round things `--ds-radius-round`.

## Concentric hover surface

Hover and selection are an inset surface: 6 from the box's sides, top and bottom, 4 between
rows, with the radius of the box minus that inset (`--ds-radius-hover`). Its corners run
parallel to the box's corners, so nothing looks pinched near the edge. The audit `ds-hover-radius`
checks every hover or selection surface near a box corner.

## A person's choice

Radii and shadow are also the person's. The settings page has a group "Darstellung" with
"Rundung" and "Schatten" (`LookPicker`, five small pictures each, the app's own step named in the
head). A choice applies at once, is kept per app and device (`profile.shape`), and
`profile-theme.js` sets it before the first paint as `data-ds-shape-choice` on `<html>`. It wins
over the brand's preset, which stays the app's default; picking the app's own step removes the
choice.

## Rules

- MUST `shape.roles` Use the role tokens (`--ds-radius-surface`, `-control`, `-field`, `-tag`, `-hover`, `-max`), so the preset and the person's choice reach every corner.
- MUST `shape.concentric` Keep a hover or selection surface near a box corner concentric: the box's radius minus the inset.
- SHOULD `shape.preset-in-html` Write the brand's shape preset also on `<html>` in `index.html`, so the first paint has the right corners.
- NEVER `shape.no-raw-radius` No raw radius values in app CSS; `design-check` reports them.
- NEVER `shape.no-tilt` Nothing tilted or rotated for decoration: cards, stickers and badges stand straight.

## Related

- [Elevation](https://platform-upstream.github.io/app-foundation/foundations/elevation.md)
- [Brands](https://platform-upstream.github.io/app-foundation/foundations/brands.md)
- [Tokens](https://platform-upstream.github.io/app-foundation/foundations/tokens.md)
- [Settings](https://platform-upstream.github.io/app-foundation/components/settings.md)
