# Info tip

> A small i button that opens a short explanation in a popover, instead of a sentence on the page.

Source: https://platform-upstream.github.io/app-foundation/components/info-tip/

Status: Stable · since v1.23.0 · last changed v1.32.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { InfoTip } from './foundation/Design.js';
```

An `InfoTip` keeps a page calm: a term or a figure gets its explanation behind an i button, not
as a paragraph under it. The note opens at the button, stays inside the window and closes on a
second tap, Escape or a tap outside.

**Example: InfoTip in a section head.** The i button opens a short note at the button; a second tap, Escape or a tap outside closes it.

```tsx
import { Group, Row, SectionHead, InfoTip } from './foundation/Design.js';

export default function Example() {
  return (
    <div>
      <SectionHead title="Wiederholen" info={<InfoTip label="Was heisst Wiederholen?" title="Wiederholen">Legt die Ausgabe nach dem Speichern im gewählten Takt neu an.</InfoTip>} />
      <Group>
        <Row title="Monatlich" subtitle="Am 1. jedes Monats" />
      </Group>
    </div>
  );
}
```

## When to use

- A section head or a figure whose meaning is not obvious ("Verfügbar", "Wiederholen"): `SectionHead info` or beside the figure.
- A rule behind a value that most people know and some look up.

## When not to use

- Help the person needs to fill in a field: the field's `help` text, visible.
- A warning or a state of the page: `Banner`.
- An explanation longer than about two sentences, or with a link or a list: a `Sheet` without a foot.
- Actions: `ContextMenu`; an InfoTip holds text only.

**Example: InfoTip beside a figure.** Explains a term that the label cannot hold. The tip has a title and one or two sentences.

```tsx
import { InfoTip } from './foundation/Design.js';

export default function Example() {
  return (
    <div className="ds-actions--row">
      <span>Verfügbar: CHF 1’240.50</span>
      <InfoTip label="Was heisst verfügbar?" title="Verfügbar">Kontostand minus geplante Zahlungen bis Monatsende.</InfoTip>
    </div>
  );
}
```

## Rules

- MUST `info-tip.label` `label` is a question or a name that says what the tip explains ("Was heisst Wiederholen?"); it is the button's accessible name.
- MUST `info-tip.optional` The page works without opening the tip: nothing needed to finish a task lives only in it.
- SHOULD `info-tip.short` One or two sentences; `title` repeats the term when the tip stands away from it.
- SHOULD `info-tip.place` In a section head through `SectionHead info`, so it sits on the title line at the head's height.
- NEVER `info-tip.actions` No buttons, links or fields inside the tip.
- NEVER `info-tip.many` Not more than one tip per section head, and not one on every row of a list.

## Do and don't

**Do:** The field's help says what to enter, visible under it.

```tsx
import { Field } from './foundation/Design.js';

export default function Example() {
  return <Field label="Referenznummer" help="27 Ziffern, unten rechts auf dem Einzahlungsschein." />;
}
```

**Don't:** The same instruction behind an i: most people never open it and enter the wrong number.

```tsx
import { Field, InfoTip } from './foundation/Design.js';

export default function Example() {
  return (
    <div className="ds-stack">
      <div className="ds-actions--row">
        <span>Referenznummer</span>
        <InfoTip label="Hilfe zur Referenznummer">27 Ziffern, unten rechts auf dem Einzahlungsschein.</InfoTip>
      </div>
      <Field label="Referenznummer" />
    </div>
  );
}
```

## Accessibility

- The trigger is a native button with `aria-label={label}`, `aria-expanded` and `aria-controls`.
- The note is a `popover="auto"` with `role="note"`; it is next in the reading order after the button.
- The button is 44 high on touch through its hit area.
- The app gives: `label` (the name of the button), the text, and `title` where the note stands away from its term.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves to the i button |
| Enter, Space | Opens or closes the note |
| Escape | Closes the note |

## Content

- Answer the question in `label` in the first sentence: "Kontostand minus geplante Zahlungen bis Monatsende."
- No "Hier siehst du …" or "Diese Zahl zeigt …"; start with the fact.
- Use the words of the page: the term in `title` is the one on the page.

## Props

### InfoTip

An explanation behind an info button (instead of a sentence on the page).

German search terms: Info, Hilfe, Erklärung, Hinweis, Tooltip, Fragezeichen.

| Prop | Type | Default | Description |
|---|---|---|---|
| `label` (required) | `string` |  | The info button's name ("Was heisst das?"). |
| `children` (required) | `ReactNode` |  | The explanation shown in the popover. |
| `title` | `ReactNode` |  | A bold first line in the popover. |

## Changes

- v1.32.0: `InfoTip`: the button is the popover's invoker (`popoverTarget`): a second tap closes it (it opened again).

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Section head](https://platform-upstream.github.io/app-foundation/components/section-head.md)
- [Sheet](https://platform-upstream.github.io/app-foundation/components/sheet.md)
- [Field](https://platform-upstream.github.io/app-foundation/components/field.md)
- [Context menu](https://platform-upstream.github.io/app-foundation/components/context-menu.md)
