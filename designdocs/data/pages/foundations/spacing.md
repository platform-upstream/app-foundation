# Spacing

> A 4 px grid of space tokens, a 20 px page margin on phones, and block spacing that the module's components already carry.

Source: https://platform-upstream.github.io/app-foundation/foundations/spacing/

Space between things reads `--ds-space-*`, steps of the 4 px grid (with 2 and 6 for fine
work). Sizes of things (an icon, a tile, a chart) read the length scale `--ds-size-*`, which has
every whole px from 0 to 64 and every 4 px up to 128. A value that is not on a scale is a sign
to take the next step, not a `calc()`.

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
