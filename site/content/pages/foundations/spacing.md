---
title: Spacing
summary: A 4 px grid of space tokens, a 20 px page margin on phones, and block spacing that the module's components already carry.
blurb: A 4 px grid and a 20 px page margin.
order: 3
related: [foundations/layout, foundations/tokens, components/section-head, components/list]
---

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

<!-- widget: v-space-scale -->

## Measured on real components

Each picture below is the module's own component, measured in your browser; pink is space,
blue a size. On a device with a mouse some sizes are smaller (the legend says which).

<!-- widget: v-redline row -->

<!-- widget: v-redline section -->

<!-- widget: v-redline field -->

<!-- widget: v-redline head -->

## Touch targets

<!-- widget: v-redline targets -->

## Every step

<!-- widget: spacing-scale -->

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
