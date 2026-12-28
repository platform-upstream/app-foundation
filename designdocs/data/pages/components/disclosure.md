# Disclosure

> A box that opens in place to show more, such as an explanation, an answer or details.

Source: https://platform-upstream.github.io/app-foundation/components/disclosure/

Status: Stable · since v1.23.0 · last changed v1.54.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { Disclosure, DisclosureGroup } from './foundation/Design.js';
```

A `Disclosure` is a head (icon chip, title, summary, a chevron that turns) and content that opens
under a separator in the same box. Alone it is its own box; several in a `DisclosureGroup` share
one box with lines between them.

**Example: A disclosure alone.** Icon chip, title and a summary that says what is inside while closed; the chevron turns when it opens.

```tsx
import { Disclosure } from './foundation/Design.js';

export default function Example() {
  return (
    <Disclosure icon="book" title="Grundlagen und Grenzen" summary="Annahmen, Quellen und was die Rechnung nicht kann">
      <p>Die Rechnung nimmt die Beträge der letzten zwölf Monate und rechnet sie in heutigen Werten weiter. Einmalige Zahlungen zählen nicht mit.</p>
    </Disclosure>
  );
}
```

## When to use

- Background the person may want but most do not: how a figure is calculated, terms, a method.
- Questions and answers: a `DisclosureGroup` with one `Disclosure` per question.
- Details of an entry that would make the page long: closed by default, `defaultOpen` for the one most people need.

## When not to use

- A list of things that each open their own page: `Group` with `Row`s; one that folds (a day with its tasks) is a `Disclosure flush` around the `Group`.
- A short explanation of one word or figure: `InfoTip`.
- A task with its own actions or a form: `Sheet`.
- Hiding a whole list section: `SectionHead fold`.
- Content the person needs to do the task on the page: show it, do not hide it.

**Example: Several in one box.** A DisclosureGroup shares one box with separators; defaultOpen opens one at the start.

```tsx
import { Disclosure, DisclosureGroup } from './foundation/Design.js';

export default function Example() {
  return (
    <DisclosureGroup label="Fragen">
      <Disclosure icon="help" title="Wie wird gerundet?" summary="Auf ganze Franken" defaultOpen>
        <p>Beträge werden erst in der Summe gerundet, nie pro Buchung.</p>
      </Disclosure>
      <Disclosure icon="shield" title="Was ist versichert?" summary="Hausrat und Haftpflicht">
        <p>Hausrat bis CHF 80’000, Haftpflicht bis CHF 5 Mio.</p>
      </Disclosure>
      <Disclosure icon="clock" title="Wann kommt die Abrechnung?">
        <p>Jeweils am ersten Werktag des Monats.</p>
      </Disclosure>
    </DisclosureGroup>
  );
}
```

**Example: A list that folds.** With flush the rows of a Group stand directly in the box, edge to edge.

```tsx
import { Disclosure, Group, Row } from './foundation/Design.js';

export default function Example() {
  return (
    <Disclosure title="Montag" summary="2 Aufgaben" flush defaultOpen>
      <Group label="Montag">
        <Row title="Fenster putzen" subtitle="Wohnzimmer" onClick={() => undefined} />
        <Row title="Herd reinigen" subtitle="Küche" onClick={() => undefined} />
      </Group>
    </Disclosure>
  );
}
```

**Example: Controlled.** open and onToggle let the app hold the state, here a button that opens it from outside.

```tsx
import { useState } from 'react';
import { Button, Disclosure } from './foundation/Design.js';

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <div className="ds-stack">
      <div className="ds-actions--row">
        <Button size="compact" onClick={() => setOpen((o) => !o)}>{open ? 'Details schliessen' : 'Details zeigen'}</Button>
      </div>
      <Disclosure icon="info" title="Details zur Buchung" summary="Referenz und Konto" open={open} onToggle={setOpen}>
        <p>Referenz 2026-1204, belastet auf dem Privatkonto.</p>
      </Disclosure>
    </div>
  );
}
```

## Rules

- MUST `disclosure.summary` A closed disclosure says what is inside: a specific `title`, and a `summary` when the title alone does not say it.
- MUST `disclosure.group` Two or more disclosures in a row stand in one `DisclosureGroup`, not as separate boxes one under the other.
- MUST `disclosure.level` `level` follows the page's heading order: 3 (the default) under a section head, 2 when it stands directly under the page title.
- SHOULD `disclosure.icon-consistent` In a group either every disclosure has an `icon` or none.
- SHOULD `disclosure.controlled` Use `open` with `onToggle` only when the app must open it from elsewhere or remember it; otherwise leave the state to the disclosure (`defaultOpen`).
- NEVER `disclosure.nested` No disclosure inside a disclosure, and no `Group` box inside its body; with `flush` the rows of one `Group` stand directly in the box.

## Do and don't

**Do:** The title names the content and the summary lists what is inside.

```tsx
import { Disclosure } from './foundation/Design.js';

export default function Example() {
  return (
    <Disclosure icon="receipt" title="Gebühren" summary="Kontoführung, Karte und Überweisungen">
      <p>Kontoführung CHF 5.00 pro Monat, Karte CHF 40.00 pro Jahr.</p>
    </Disclosure>
  );
}
```

**Don't:** "Mehr anzeigen" without a summary: nobody knows whether it is worth opening.

```tsx
import { Disclosure } from './foundation/Design.js';

export default function Example() {
  return (
    <Disclosure title="Mehr anzeigen">
      <p>Kontoführung CHF 5.00 pro Monat, Karte CHF 40.00 pro Jahr.</p>
    </Disclosure>
  );
}
```

## Accessibility

- The head is a `<button>` inside a heading (`h3` by default, `level` for `h2` or `h4`) with `aria-expanded` and `aria-controls`.
- The panel is a `role="region"` named by the head; while closed it is `inert`, so its links and buttons are out of the tab order.
- The icon chip and the chevron are decorative.
- A `DisclosureGroup` with `label` is a `role="group"` with that name.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves to the next disclosure head, or into an open panel |
| Enter, Space | Opens or closes the disclosure |

## Content

- Title: the topic or the question, sentence case ("Wie wird gerundet?", "Gebühren"); never "Mehr" or "Details" alone.
- Summary: a short phrase of what is inside, no full stop.
- Body: short paragraphs; the answer first.

## Props

### Disclosure

A box that opens in place: a head (icon chip, title, summary, a chevron that turns) and the content under a separator. Alone it is its own box; several in a DisclosureGroup share one box with separators. The head's hover surface keeps the box's air and radius rule (6 inside, the radius concentric); a closed box alone takes the hover tone as a whole.

German search terms: aufklappen, ausklappen, zuklappen, Akkordeon, Details, mehr anzeigen.

| Prop | Type | Default | Description |
|---|---|---|---|
| `title` (required) | `ReactNode` |  | The head's text; a heading at `level`. |
| `children` (required) | `ReactNode` |  | The content. |
| `summary` | `ReactNode` |  | A line under the title that says what is inside while closed (muted). |
| `icon` | `IconLike` |  | An icon in the chip style of the row leads (an icon name or an IconChip). |
| `open` | `boolean` |  | Controlled: open or not; with onToggle. Without it the disclosure keeps its own state. |
| `defaultOpen` | `boolean` |  | Uncontrolled: open on first render. |
| `onToggle` | `(open: boolean) => void` |  | Called with the new state when the head is pressed. |
| `level` | `2 \| 3 \| 4` | `3` | The heading level of its head (default 3). |
| `flush` | `boolean` |  | The content is a `Group` whose rows stand directly in this box, edge to edge, without a box of their own (a day with its tasks). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |
| `id` | `string` |  | The element's id (a label elsewhere, aria-controls, tests). |

### DisclosureGroup

Several disclosures in one box, separated by lines.

German search terms: aufklappen, Akkordeon, Gruppe, Details.

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` (required) | `ReactNode` |  | The disclosures. |
| `label` | `string` |  | Names the box as a group for screen readers. |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

## Changes

- v1.54.0: `Disclosure flush`: the rows of a `Group` stand directly in the box that folds (no box in a box).
- v1.47.0: `Disclosure icon` takes an `<IconChip …/>` element as the lead itself (it was wrapped in a second chip unless it carried the class `ds-ichip`).
- v1.23.0: `Disclosure` (new): a box that opens in place.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [List](https://platform-upstream.github.io/app-foundation/components/list.md)
- [Info tip](https://platform-upstream.github.io/app-foundation/components/info-tip.md)
- [Sheet](https://platform-upstream.github.io/app-foundation/components/sheet.md)
- [Key-value](https://platform-upstream.github.io/app-foundation/components/key-value.md)
