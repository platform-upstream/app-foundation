---
title: Icons
summary: One outline icon set by name, sized and stroked by the slot it sits in, with a way to add an app's own glyphs.
blurb: One outline set, sized by its slot.
order: 7
related: [components/icon, components/icon-chip, components/icon-button, getting-started/agents]
---

The module ships one outline set (`design-icons.ts`, Lucide, ISC; a Feather part MIT). Every
`icon` prop takes a name (`icon="plus"`); the slot decides size and stroke, so a glyph looks the
same in a button, a tab, a row lead and the sidebar. Icons are line drawings; icon chips are
filled with an outline only for "planned".

<!-- widget: v-icon-gallery -->

There are five slots, 16, 18, 20, 22 and 28 px (`--ds-icon-sm` … `-xl`). They are sizes on the
length scale, not spaces, so they need not sit on the 4 px grid: each is a little larger than the
text it stands beside. The tab bar (24 capsule, 26 docked), Back (26) and the empty state (40)
have their own tokens.

## The grid and its keylines

Every glyph is drawn on a 24 × 24 grid with 2 px of padding. Shapes do not fill the same box:
a circle looks smaller than a square of the same width, so each shape has its own keyline.

<!-- widget: v-icon-grid -->

## Beside words

The slot picks the size from the text it sits beside: a little larger than the words, because a
line drawing carries less ink than a letter of the same height.

<!-- widget: v-icon-text -->

## Icon tiles

An `IconChip` puts a glyph on a coloured tile to name a category in a list: groceries, rent,
insurance. One colour per meaning, the same across the app.

<!-- widget: v-icon-tiles -->

## App icons

The lab brands each have one app icon: a flat field in the brand's core colour, a glyph from
this set, a corner of 22.5 % like the phone's own icons. The same tile works from a 16 px
favicon to a 120 px home-screen icon; as a maskable icon the glyph stays in the safe circle.

<!-- widget: v-app-icons -->

## Choosing an icon

- Search by meaning in the browser above, or with `find_icon` on the MCP server.
- One meaning, one glyph across the app: `receipt` for bills everywhere, not `file` in one place.
- An icon next to words repeats their meaning; an icon alone needs a `label` (`IconButton`).
- State actions are words ("Starten", "Stoppen"), not a play or pause glyph alone.

::: do icon/do-one-meaning
Every bill has the receipt: the eye finds the bills by the glyph without reading.
:::

::: dont icon/dont-mixed-meaning
Three glyphs and three colours for the same kind of thing: the list looks like three kinds.
:::

::: do icon/do-state-words
What happens when the button is pressed, in words.
:::

::: dont icon/dont-state-glyph
A pause glyph alone: does it pause, stop or show that it is paused?
:::

## Own glyphs

An app adds glyphs once, at start, with `registerIcons`; the value is the SVG's inner markup on a
24 × 24 grid with strokes, written in the app's code and never taken from data:

```ts
import { registerIcons } from './foundation/Design.js';

registerIcons({
  heatPump: '<path d="M4 6h16v12H4z"/><circle cx="12" cy="12" r="3"/>',
});
```

Then `icon="heatPump"` works in every slot. Tell ESLint about the name:
`'design/icon-name': ['error', { extra: ['heatPump'] }]`.

A React component works as well: every `icon` prop also takes an element (`IconLike` is a name
or a `ReactElement`). Give an own stroke icon the class `ds-i` and every slot sizes and strokes it
like the module's glyphs:

```tsx
<Button icon={<MyIcon className="ds-i" />}>Ablesen</Button>
```

A logo keeps its fills: `.ds-logo--fill` or an `<svg>` without `ds-i`. A "look here" mark on a
sidebar entry is its `dot`, not a dot drawn into the icon.

## Rules

- MUST `icons.names` Use names from `design-icons.ts` or glyphs added with `registerIcons`; an unknown name warns in development and fails ESLint.
- MUST `icons.label` Give every icon without visible words an accessible `label`.
- SHOULD `icons.one-meaning` Use one glyph per meaning across the app.
- SHOULD `icons.ds-i` Give an own stroke icon the class `ds-i` instead of sizing it with CSS.
- NEVER `icons.no-inline-svg` No inline SVG copies of the module's glyphs or own icon CSS for sizes and strokes.
