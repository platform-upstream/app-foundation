# Status, stamp and badge

> Status shows a state in its colour with words, Stamp a framed mark or tag, Badge a count on an icon.

Source: https://platform-upstream.github.io/app-foundation/components/status/

Status: Stable · since v1.23.0 · last changed v1.23.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { Status, Stamp, Badge } from './foundation/Design.js';
```

`Status` says the state of an entry in its colour: a dot or an icon and a word ("Bezahlt",
"Überfällig"); `pill` tints it, for a detail's state in its head. `Stamp` is a framed mark: a
stamp on a document or a tag under a row. `Badge` is a small count on an icon or a nav entry.

**Example: Status, stamp and badge.** Status is a state in its colour (dot or icon and words), pill tints it; Stamp is a framed mark; Badge a count on an icon.

```tsx
import { Badge, Stamp, Status } from './foundation/Design.js';

export default function Example() {
  return (
    <div className="ds-stack">
      <div className="ds-actions--row">
        <Status tone="positive" icon="checkCircle">Bezahlt</Status>
        <Status tone="warning">Bald fällig</Status>
        <Status tone="negative">Überfällig</Status>
        <Status tone="neutral">Entwurf</Status>
      </div>
      <div className="ds-actions--row">
        <Status pill tone="accent">offen</Status>
        <Status pill tone="positive">im Plan</Status>
        <Status pill tone="warning" icon="clock">2 Tage</Status>
      </div>
      <div className="ds-actions--row">
        <Stamp tone="positive">bezahlt</Stamp>
        <Stamp tone="negative">Gekündigt</Stamp>
        <Stamp>Projekt Nord</Stamp>
        <Badge count={7} label="7 neue Dokumente" />
        <Badge count={3} label="3 offene Aufgaben" tone="accent" />
        <Badge count={128} label="128 ungelesen" />
      </div>
    </div>
  );
}
```

## When to use

- The state of an entry at the end of its row: `Row end={<Status tone=…>}`.
- The state of a detail in its head: `Hero tags={<Status pill tone=…>}`.
- A stamp that a document carries ("bezahlt", "Gekündigt"), or labels and tags under a row: `Stamp`, in `Row tags`.
- New or unread entries counted on an icon: `Badge count label`; it renders nothing at 0 and shows "99+" above 99.

## When not to use

- A notice about the whole page or a problem to act on: `Banner`.
- A change in percent: `Trend`.
- A short-lived confirmation: `toast()`.
- A filter or a choice: `Chip`; a Stamp has a frame and is not pressable.
- An unread mark on a row: `Row unread` (a dot before the title).

**Example: In rows.** A Status at the row's end (end), Stamps as tags under the subtitle.

```tsx
import { CalendarLead, Group, Row, Stamp, Status } from './foundation/Design.js';
import { toast } from './foundation/toast.js';

export default function Example() {
  return (
    <Group label="Termine">
      <Row title="Zahnarzt" subtitle={['Fr 09:30', 'Praxis Beispiel']} lead={<CalendarLead month="Dez" day="12" label="12. Dezember" />} end={<Status tone="warning">bald</Status>} onClick={() => toast('Termin')} />
      <Row title="Steuererklärung" subtitle="bis 31. März" lead={<CalendarLead month="Mär" day="31" label="31. März" />} tags={<><Stamp>Haushalt</Stamp><Stamp tone="warning">Frist</Stamp></>} onClick={() => toast('Aufgabe')} />
      <Row title="Supermarkt Beispiel" subtitle="geladen" lead={<CalendarLead month="Dez" day="1" label="1. Dezember" />} end={<Status tone="positive">aktuell</Status>} />
    </Group>
  );
}
```

## Rules

- MUST `status.words` A `Status` always has words; the colour and the dot repeat them, never replace them.
- MUST `status.tone-meaning` Tones by meaning: `positive` done or fine, `warning` soon or needs a look, `negative` late or failed, `accent` open or current (also the default without `tone`), `neutral` (muted) for states without weight.
- MUST `status.badge-label` A `Badge` has a `label` that says what is counted ("7 neue Dokumente"); the number alone is not enough.
- SHOULD `status.pill-head` Use `pill` for the one state in a detail's head; in rows the plain status.
- SHOULD `status.stamp-not-state` `Stamp` for stamps and tags only; a state in a frame reads as a button, so use `Status pill` there.
- NEVER `status.many` No more than one `Status` per row; several facts go in the subtitle or as `Stamp` tags.

## Do and don't

**Do:** The state in words and colour: readable without colour too.

```tsx
import { Group, Row, Status } from './foundation/Design.js';

export default function Example() {
  return (
    <Group label="Rechnungen">
      <Row title="Stromrechnung" end={<Status tone="positive">Bezahlt</Status>} />
      <Row title="Internet" end={<Status tone="negative">Überfällig</Status>} />
    </Group>
  );
}
```

**Don't:** Only a coloured dot: people who cannot tell green from red, and screen readers, get nothing.

```tsx
import { Group, Row, Status } from './foundation/Design.js';

export default function Example() {
  return (
    <Group label="Rechnungen">
      <Row title="Stromrechnung" end={<Status tone="positive">{' '}</Status>} />
      <Row title="Internet" end={<Status tone="negative">{' '}</Status>} />
    </Group>
  );
}
```

## Accessibility

- `Status` and `Stamp` are text: screen readers read their words; icons in them are decorative.
- `Badge` is `role="img"` named by `label`, so it is read as "7 neue Dokumente", not as "7".
- `Status pill` text is mixed into the ink so it keeps 4.5:1 on its tint in every brand, light and dark.

## Content

- One or two words, sentence case in rows ("Bezahlt", "Bald fällig"); a pill in a head may be lower case ("offen").
- A state, not an action: "Überfällig", not "Jetzt bezahlen".
- Time states relative and short ("2 Tage", "bald").
- Badge labels name the count and what it counts.

## Anatomy and tokens

Marked on the example Status, stamp and badge. Values light / dark.

| # | Part | Element | Tokens it reads |
|---|---|---|---|
| 1 | Status: A dot or icon and words in the tone's colour | `.ds-status` | `gap`: `--ds-space-6`, `min-height`: `--ds-status-height`, `color`: `--ds-status`, `color`: `--ds-color-text-accent`, `font-size`: `--ds-type-14`, `font-weight`: `--ds-weight-semibold` |

Component tokens:

- `--ds-status-dot` = `8px`
- `--ds-status-height` = `24px`
- `--ds-status-pill-mix` = `72%`: the pill's text: its tone mixed into the ink, AA on the tinted pill in every brand

## Props

### Status

A state in its colour (dot or icon and words). `pill`: tinted in that colour, no frame (a detail's state in its head); never a frame, which reads as a button.

German search terms: Status, Zustand, Stand, offen, erledigt, aktiv, Farbe, Punkt.

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` (required) | `ReactNode` |  | The content. |
| `tone` | `'accent' \| Tone` |  |  |
| `icon` | `IconLike` |  |  |
| `pill` | `boolean` |  |  |

### Stamp

German search terms: Stempel, Marke, Etikett, Tag, Kennzeichnung.

| Prop | Type | Default | Description |
|---|---|---|---|
| `children` (required) | `ReactNode` |  | The content. |
| `tone` | `'accent' \| Tone` |  |  |

### Badge

German search terms: Zähler, Anzahl, Plakette, ungelesen, neu, Zahl.

| Prop | Type | Default | Description |
|---|---|---|---|
| `count` (required) | `number` |  |  |
| `label` (required) | `string` |  |  |
| `tone` | `'accent' \| 'neutral'` |  |  |

## Changes

- v1.23.0: Building blocks for forms and details: `FieldRow` (fields side by side, aligned by subgrid), `ButtonRow` (a form's actions; from 744 px as wide as their words, at the end), `Button variant="text"`, `Group foot` (an action under the box instead of a crowded head), `Status pill`, `PageLayout variant="detail"`, `TableColumn.width` (fixed table layout). A filled button in a section head is drawn as secondary; on a `SuggestCard` the main action is `variant="primary"`. Breakpoints `huge` 1920 and `full` 2400 widen the content on large screens; from 1920 a box, table or head stops at `--ds-group-max` (1200), so a list page on a large screen wants columns or a side column (the split detail grows; its list is 440, 480 from 2400). `TableColumn.drop` (1, 2) lets a column step aside so the title column keeps `--ds-col-title-min`; `PageLayout extra` adds a third detail column from 1400 container width; `.ds-cols--flow` stacks boxes of different height without holes; `--brand-shape: soft` is the rounder shape (14/10) as a brand key. `PageLayout start` puts the side column first only once it stands beside the main (an app that passed `start` only from the split breakpoint can pass it always). `DesignKit extra` takes app content after the mode switch.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [List](https://platform-upstream.github.io/app-foundation/components/list.md)
- [Hero](https://platform-upstream.github.io/app-foundation/components/hero.md)
- [Icon chip and leads](https://platform-upstream.github.io/app-foundation/components/icon-chip.md)
- [Banner](https://platform-upstream.github.io/app-foundation/components/banner.md)
- [Colour](https://platform-upstream.github.io/app-foundation/foundations/colour.md)
