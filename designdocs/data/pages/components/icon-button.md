# Icon button

> A round button with one icon and a spoken label, for row ends, tool rows, floating controls and the close button of panels.

Source: https://platform-upstream.github.io/app-foundation/components/icon-button/

Status: Stable · since v1.23.0 · last changed v1.33.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { IconButton, CloseButton } from './foundation/Design.js';
```

An `IconButton` is a round button that shows only an icon: 36 visible, 44 to touch (`size="sm"`:
32 visible, the target stays 44). Its `label` is the accessible name and the tooltip.
`CloseButton` is the filled × of sheets and panels.

**Example: Tones and sizes.** Neutral by default; accent sets one action apart, negative is for deleting. size="sm" is 32 visible with the same 44 target.

```tsx
import { IconButton } from './foundation/Design.js';

export default function Example() {
  return (
    <div className="ds-stack">
      <div className="ds-actions--row">
        <IconButton icon="pencil" label="Bearbeiten" />
        <IconButton icon="share" label="Teilen" />
        <IconButton icon="plus" label="Hinzufügen" tone="accent" />
        <IconButton icon="trash" label="Löschen" tone="negative" />
      </div>
      <div className="ds-actions--row">
        <IconButton icon="pencil" label="Bearbeiten" size="sm" />
        <IconButton icon="ellipsis" label="Mehr Aktionen" size="sm" />
      </div>
    </div>
  );
}
```

## When to use

- A well-known action where the icon says it all: close, more, edit, delete, share.
- A row end, a tool row over a picture, or a section head's action that needs no words (`SectionHead action`).
- A tool that stays on in a tool row: `pressed` shows and announces the state.
- The close of an own panel: `CloseButton` with a `label` such as "Schliessen".

## When not to use

- An action whose icon is not obvious (export, archive, a domain word): `Button` with words, with or without an `icon`.
- A round button in the page head or top bar: `HeadButton` (shell).
- An on/off setting with a name: `SwitchButton` or `Row toggle`.
- The close of a `Sheet`, `ListSheet` or `Lightbox`: they draw their own; pass `closeLabel`.

**Example: Pressed tool and close button.** pressed keeps a tool on and announces it; CloseButton is the filled × of an own panel.

```tsx
import { useState } from 'react';
import { CloseButton, IconButton } from './foundation/Design.js';
import { toast } from './foundation/toast.js';

export default function Example() {
  const [grid, setGrid] = useState(true);
  return (
    <div className="ds-actions--row">
      <IconButton icon="grid" label="Raster zeigen" pressed={grid} onClick={() => setGrid((g) => !g)} />
      <CloseButton label="Schliessen" onClick={() => toast('Geschlossen')} />
    </div>
  );
}
```

## Rules

- MUST `icon-button.label` Every `IconButton` has a `label` that names the action in the app's language ("Bearbeiten", "Antwort leeren"), never the icon's name ("Stift").
- MUST `icon-button.known-icon` Use an icon whose meaning is common (`x`, `ellipsis`, `pencil`, `trash`, `share`); an action without such an icon gets words.
- MUST `icon-button.pressed` A tool that stays on uses `pressed` (it sets `aria-pressed`); never show the state with `tone` or `filled` alone.
- SHOULD `icon-button.tone` `tone="negative"` only for a destructive action, `tone="accent"` only to set one action apart from neutral ones in the same row.
- SHOULD `icon-button.close` Close an own panel with `CloseButton`; never a second × or a "Schliessen" button beside it.
- NEVER `icon-button.no-words` No `Button` with an icon and no words: an icon-only control is always an `IconButton`.
- NEVER `icon-button.one-size` Do not mix `size="sm"` and the default size in one row or tool group.

## Do and don't

**Do:** A common icon; the label says what happens ("Rechnung bearbeiten").

```tsx
import { IconButton } from './foundation/Design.js';

export default function Example() {
  return <IconButton icon="pencil" label="Rechnung bearbeiten" />;
}
```

**Don't:** An icon without a common meaning: nobody guesses what the target does. Use a button with words.

```tsx
import { IconButton } from './foundation/Design.js';

export default function Example() {
  return <IconButton icon="target" label="Als Fokus setzen" />;
}
```

## Accessibility

- Renders a native `<button>` with `aria-label` and `title` from `label`: the name is spoken, the tooltip shows with a mouse.
- `pressed` sets `aria-pressed`, so the state is announced; leave it out for a plain action.
- The target is 44 on touch at every size (the hit area grows with `::before`); several icon buttons stand in `.ds-actions--row` (gap 8).
- The focus ring shows on keyboard focus only (`:focus-visible`).
- `CloseButton` is an `IconButton` with `icon="x"` and `filled`; its `label` is required.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves the focus to the button |
| Enter, Space | Presses the button |

## Content

- The label is a verb in sentence case: "Bearbeiten", "Löschen", "Mehr Aktionen".
- Name the object when the screen has several of the same icon: "Rechnung löschen".
- The close label is the same word everywhere in an app ("Schliessen").

## Props

### IconButton

A round icon button: 44 target, 36 visible (`size="sm"`: 32 visible), pressed state; for row ends, tool rows and floating controls. `label` is required (the accessible name).

German search terms: Symbolknopf, Knopf, Symbol, Aktion, runder Knopf.

| Prop | Type | Default | Description |
|---|---|---|---|
| `icon` (required) | `IconLike` |  | The symbol: an icon name (icons.json) or an element. |
| `label` (required) | `string` |  | The action's word, required and never empty: the accessible name and the tooltip ("Löschen"). |
| `tone` | `'neutral' \| 'accent' \| 'negative'` |  | The symbol's colour: `accent` for the app's own action, `negative` for a destructive one. |
| `pressed` | `boolean` |  | A toggle's state (aria-pressed): shown as a filled circle while on. |
| `filled` | `boolean` |  | A filled circle at rest (a floating control over a picture or map). |
| `size` | `'sm'` |  | `sm`: 32 visible, the target stays 44 (dense rows, a field's end). |

Also takes the native <button> attributes.

### CloseButton

The close button of sheets and panels: a filled round IconButton with ×.

German search terms: schließen, Schließen-Knopf, Kreuz, beenden.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` (required) | `string` |  |  |
| `onClick` (required) | `() => void` |  |  |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

## Changes

- v1.33.0: MCP (`cmd/design-mcp`, package `designdocs`): one synonym table for everyday words in English and German (`site/content/synonyms.yaml`: checkbox, Dropdown, modal, Fehlermeldung, spinner, Abstand, Fehler, Formulare, Zahlen, writing …) used by `search_components`, `get_tokens`, `get_guideline` and the docs search; several words score as a sum (any word may miss). `check_snippet` also reports a missing required prop (`IconButton` without `label`), an empty `label`/`aria-label`, two fields side by side in an own flex or grid box instead of `FieldRow`, and an unknown capitalised tag. Go: `designdocs.Contrast` gains `Text` and `On` (an "on" token against its own fill).
- v1.23.0: New building blocks (each replaces an app's own; delete the app's version when it moves): - `Select` (native `<select>` in the field frame, same height as `Field`, the module's chevron, the system picker; `hideLabel`, `bare` for a filter row or table head) and the class `.ds-input` for a free `<input>`/`<select>` outside `.ds-field` (same frame, focus, error and iOS date rules). Replaces own `Select`/`NativeSelect` wrappers and field classes. `SelectField` + `ListSheet` stays for many or rich options. - `ChoiceCards` (a choice with pictures: radio group of tiles in 2 to 4 `columns`, arrow keys, chosen tile tinted with a check; `art` is an image, an emoji, an `IconChip` or a swatch; `ratio` for the picture). Replaces own choice tiles (symbols, colours, formats). - `ChipRow wrap` (breaks into lines in its box, no fade, no bleed) and `ChipRow single` (radio group; `Chip selected` becomes `aria-checked`). Chip and tab rows bleed to the window edge only inside `.ds-content`; on a stage, in a sheet or a box they stay in their parent (an app's negative-margin fix goes). - `Banner` (`tone` neutral, accent, warning, negative, positive; `icon`, `action`): a standing notice in the page; `negative` is an alert. Footer content on the column's edges: wrap it in `<div className="ds-footcol">` (the width and centring of `.ds-content`). - `IconButton` (44 target, 36 visible, `size="sm"` 32, `tone`, `pressed`, `filled`, `label` required) and `CloseButton` (filled ×); `Sheet` uses `CloseButton`. Replaces `HeadButton` at row ends and raw `ds-sheet__close` buttons outside a sheet.
- v1.23.0: Patterns without a new block (docs/design-language.md, "Patterns"): - A sheet section and a repeatable group: `SectionHead` (with an `IconButton` "remove" as `action`) + `FieldRow` + `ButtonRow` with a `TextAction` "add"; sections in a sheet body separated by the section gap, no card in a card. - A panel with a head: `SectionHead count action` + `Group`; a row with a figure: `Row value meta`. - `Row check` is a task (struck through when checked), `Row toggle` an option; `Row swipe` with `start`/`end` actions exists. - Token traps: `--ds-size-full` is the pill radius 999px (write `100%` for a full width); `--ds-leading-N` is the line height for type size N; `--ds-stroke-*` are unitless SVG stroke widths (lengths are `--ds-border-*`/`--ds-size-*`); `--ds-duration-instant` is 1 ms, a press state needs `transition: none`. - Spacing between blocks comes from the module's sibling margins; an app wrapper with its own `margin-top` or `display: flex; gap` doubles it. - Segment widths: without a modifier the phone sizes options by their words; `small` and `inline` options are equally wide. - `import './x.css'` from JS cannot take `layer()`: wrap the file itself in `@layer legacy { … }`. `ButtonLink` is the link that looks like a button. Own field classes lack the iOS date rule: use `.ds-input`. An app without view transitions needs nothing; fade only the content. A plain-JS app first moves to React on the template (the blocks are React).

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Button](https://platform-upstream.github.io/app-foundation/components/button.md)
- [Switch button](https://platform-upstream.github.io/app-foundation/components/switch-button.md)
- [Icon](https://platform-upstream.github.io/app-foundation/components/icon.md)
- [Sheet](https://platform-upstream.github.io/app-foundation/components/sheet.md)
- [Icons](https://platform-upstream.github.io/app-foundation/foundations/icons.md)
- [Accessibility](https://platform-upstream.github.io/app-foundation/accessibility.md)
