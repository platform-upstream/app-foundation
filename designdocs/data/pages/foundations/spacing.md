# Spacing

> A 4 px grid of space tokens, a 20 px page margin on phones, and block spacing that the module's components already carry.

Source: https://platform-upstream.github.io/app-foundation/foundations/spacing/

Space between things reads `--ds-space-*`, steps of the 4 px grid (with 2 and 6 for fine
work). Sizes of things (an icon, a tile, a chart) read the length scale `--ds-size-*`, which has
every whole px from 0 to 64 and every 4 px up to 128. A value that is not on a scale is a sign
to take the next step, not a `calc()`.

## How the scale is built

- **Base unit 4.** Every space is a multiple of 4 px, so two components that each follow the grid
  line up with each other. On a 2× or 3× screen 4 px is a whole number of device pixels.
- **Steps that can be told apart.** Up to 24 the steps grow by 4, from there by 8; each step is at
  least 1.2 times the one before, about the smallest change the eye reads as "more space" without
  a ruler. Two half steps, 2 and 6, only space an icon from its text.
- **Few roles, many components.** Components read named roles (`--ds-row-pad`,
  `--ds-group-gap`), the roles read the steps. Change a role and every list moves together.
- **The 44 target.** Apple's 44 pt is the smallest touch target here (`--ds-target`); row
  heights, fields and buttons start from it, and a mouse tightens controls to 36.

The space steps, the ratio to the step before, and the tokens that read each step.

| Step | Ratio | Read by |
|---|---|---|
| 0 (`--ds-space-0`) |  | `--ds-tab-docked-pad-inline`, `--ds-sheet-inset`, `--ds-sheet-gap` |
| 2 (`--ds-space-2`) |  | `--ds-look-ring-gap`, `--ds-tab-docked-badge-overlap` |
| 4 (`--ds-space-4`) | ×2.00 | `--ds-hover-inset-block`, `--ds-section-action-air`, `--ds-tabbar-pad-inline`, `--ds-tab-pad-inline`, `--ds-tab-docked-accent-height` |
| 6 (`--ds-space-6`) | ×1.50 | `--ds-hover-inset` |
| 8 (`--ds-space-8`) | ×1.33 | `--ds-text-inset`, `--ds-largetitle-lead-gap`, `--ds-look-box-top`, `--ds-look-gap`, `--ds-action-gap`, `--ds-section-to-group`, `--ds-tabbar-docked-pad-inline`, `--ds-tab-docked-pad-top` |
| 12 (`--ds-space-12`) | ×1.50 | `--ds-row-gap`, `--ds-stack-gap`, `--ds-stage-inset`, `--ds-tab-docked-mark-width` |
| 16 (`--ds-space-16`) | ×1.33 | `--ds-largetitle-gap`, `--ds-row-pad`, `--ds-topnav-top` |
| 20 (`--ds-space-20`) | ×1.25 | `--ds-page-margin`, `--ds-largetitle-top`, `--ds-tabs-gap`, `--ds-gutter`, `--ds-inspector-pad` |
| 24 (`--ds-space-24`) | ×1.20 | `--ds-enter-distance`, `--ds-page-top`, `--ds-group-gap` |
| 32 (`--ds-space-32`) | ×1.33 | `--ds-page-pad` |
| 40 (`--ds-space-40`) | ×1.25 |  |
| 48 (`--ds-space-48`) | ×1.20 |  |

## Measured on real components

Each picture below is the module's own component, measured in your browser; pink is space,
blue a size. On a device with a mouse some sizes are smaller (the legend says which).

List row, measured on the real components (touch; a mouse tightens controls):

| What | Token | Touch | Mouse |
|---|---|---|---|
| box edge to the lead | `--ds-lead-inset` | 16 px | same |
| lead column to the text | `--ds-row-gap` | 12 px | same |
| value to the box edge | `--ds-row-pad` | 16 px | same |
| row edge to the first line | `--ds-lead-block` | 10 px | same |
| the lead column, as wide as a target | `--ds-row-lead` | 44 px | same |
| a row at least (two lines grow it) | `--ds-row-height` | 48 px | same |

*Takeaway:* A row is 16 from the box edge on both sides, its text column starts after a 44 lead column plus 12, and it is at least one touch target high. Rows of every list line up because these are the same tokens.

Sections, measured on the real components (touch; a mouse tightens controls):

| What | Token | Touch | Mouse |
|---|---|---|---|
| a head to its own box (near) | `--ds-section-to-group` | 8 px | same |
| a box to the next head (far) | `--ds-group-gap` | 24 px | same |
| a head is as high as its compact action | `--ds-section-head` | 36 px | same |
| screen edge to the content on a phone | `--ds-page-margin` | 20 px | same |

*Takeaway:* Nearness says what belongs together: 8 from a head to its own box, 24 from a box to the next head. A phone keeps 20 from the screen edge.

Field, measured on the real components (touch; a mouse tightens controls):

| What | Token | Touch | Mouse |
|---|---|---|---|
| label to its field | `--ds-space-6` | 6 px | same |
| a field, one target high | `--ds-field-height` | 44 px | same |
| field to the next field | `--ds-space-16` | 16 px | same |
| field to its end button | `--ds-action-gap` | 8 px | same |

*Takeaway:* A label sits 6 over its field, the field is 44 high (a touch target), the next field follows 16 below and an end button keeps 8 to the field.

Page header, measured on the real components (touch; a mouse tightens controls):

| What | Token | Touch | Mouse |
|---|---|---|---|
| screen edge to the title (a phone's page margin) | `--ds-page-margin` | 20 px | same |
| a head button: a 44 target round a 36 circle | `--ds-target` | 44 px | 36 px |
| head buttons touch: their targets meet | `--ds-space-0` | null px | same |

*Takeaway:* The large title starts on the page margin, and each head button keeps a full 44 target although its circle is 36, so two buttons side by side need no gap.

## Touch targets

Targets, measured on the real components (touch; a mouse tightens controls):

| What | Token | Touch | Mouse |
|---|---|---|---|
| icon button: 44 square, the glyph 18 | `--ds-target` | 44 px | 36 px |
| a chip: the pill is smaller, its target 44 high | `--ds-target` | 44 px | 36 px |
| a switch: the whole line is the target | `--ds-target` | 44 px | 36 px |

*Takeaway:* What you tap is never smaller than 44 × 44 on touch (Apple HIG 44 pt, WCAG 2.5.8 asks 24). The visible shape may be smaller; the target is not. With a mouse, controls tighten to 36.

## Every step

| Token | Value |
|---|---|
| `--ds-space-0` | 0px |
| `--ds-space-2` | 2px |
| `--ds-space-4` | 4px |
| `--ds-space-6` | 6px |
| `--ds-space-8` | 8px |
| `--ds-space-12` | 12px |
| `--ds-space-16` | 16px |
| `--ds-space-20` | 20px |
| `--ds-space-24` | 24px |
| `--ds-space-32` | 32px |
| `--ds-space-40` | 40px |
| `--ds-space-48` | 48px |

## Spacing the module already gives

The components space themselves by sibling margins, so an app rarely sets spacing at all:

| Token | Value | Between |
|---|---|---|
| `--ds-page-margin` | 20 | the phone's screen edge and the content |
| `--ds-group-gap` | 20–32 | one box and the next section |
| `--ds-section-to-group` | 8 | a section head's title and its box |
| `--ds-stack-gap` | 12 | items in a `.ds-stack` |
| `--ds-action-gap` | 8 | buttons side by side |
| `--ds-row-pad` | 16 | a row's content and the box edge |
| `--ds-text-inset` | 8 | text and the side of its box, at least |
| `--ds-gutter` | 20 (24 from 1600) | columns |

A section head belongs to the box under it: about 8 to its own box, 24 to 32 to the box above.
An app wrapper with its own margin or `gap` doubles the module's spacing; use `.ds-stack`,
`.ds-actions--row` or the components instead.

## Density

`--brand-density: compact` tightens rows and groups for a whole app. Targets stay 44 on touch;
density never comes from smaller type.

## Rules

- MUST `spacing.tokens` Read spacing as `--ds-space-*` and sizes as `--ds-size-*`; no raw lengths in app CSS.
- MUST `spacing.page-margin` Keep 20 px between the phone's edge and the content (`--ds-page-margin`); nothing touches the window side.
- SHOULD `spacing.module-gaps` Let the components space themselves; wrap groups of items in `.ds-stack` or `.ds-actions--row`.
- NEVER `spacing.no-double` No wrapper with its own margin or gap around sections and groups: it doubles the module's spacing.
- NEVER `spacing.no-calc` No `calc()` to reach a value between two steps; take the nearer step.

## Related

- [Layout](https://platform-upstream.github.io/app-foundation/foundations/layout.md)
- [Tokens](https://platform-upstream.github.io/app-foundation/foundations/tokens.md)
- [Section head](https://platform-upstream.github.io/app-foundation/components/section-head.md)
- [List](https://platform-upstream.github.io/app-foundation/components/list.md)
