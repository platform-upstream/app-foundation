# AI places

> Shows where the AI works and what it found, and offers one suggestion to take or change.

Source: https://platform-upstream.github.io/app-foundation/components/ai/

Status: Stable · since v1.23.0 · last changed v1.49.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { KiPlace, SuggestCard } from './foundation/Design.js';
```

AI work is visible in two places. `KiPlace` is a card or a pill that shows a light edge while the
AI works (`busy`) and the result or the way in when it is done. `SuggestCard` is a neutral box with
one suggestion (a category, a folder): from what, to what, why, and the actions to take or change it.

**Example: KiPlace while the AI works and when it is done.** busy shows the light edge and busyText; done, the children stay as the way in. The button only toggles the demo state.

```tsx
import { useState } from 'react';
import { Button, KiPlace } from './foundation/Design.js';

export default function Example() {
  const [busy, setBusy] = useState(true);
  return (
    <div className="ds-stack">
      <KiPlace busy={busy} busyText={busy ? 'Paper liest 3 neue Dokumente …' : undefined} onClick={() => setBusy(false)}>3 Vorschläge zum Ablegen</KiPlace>
      <div className="ds-actions--row">
        <Button size="compact" onClick={() => setBusy((b) => !b)}>{busy ? 'Fertig zeigen' : 'Arbeit zeigen'}</Button>
      </div>
    </div>
  );
}
```

## When to use

- A job of the AI that runs in the background (reading documents, sorting bookings): `KiPlace busy` with `busyText`, then the result as the way in.
- An entry to ask the AI on a page: `KiPlace pill` with `onClick` or `href`.
- One suggestion for one entry, under its row (`Row after`) or on top of a detail: `SuggestCard`.

## When not to use

- A plain wait for data: `Skeleton`; `KiPlace` is for work of the AI only.
- A change the AI made already: say it in a `toast()` with undo, or in the entry's history.
- Many suggestions of one kind at once: `ChangeList` on a page of its own, not a stack of cards on the overview.
- Work in several steps, or one that needs a yes before it goes out: `WorkPlan`, `ApprovalCard`.

**Example: KiPlace as a pill.** A slim entry to ask the AI, at the top of a page; onClick opens the app's own question sheet.

```tsx
import { useState } from 'react';
import { KiPlace } from './foundation/Design.js';

export default function Example() {
  const [asked, setAsked] = useState(0);
  return (
    <KiPlace busy={false} pill onClick={() => setAsked((n) => n + 1)}>
      {asked ? `Frage gestellt (${asked})` : 'Frag nach einem Projekt …'}
    </KiPlace>
  );
}
```

**Example: SuggestCard under a row.** A suggestion of the AI: what kind, from and to, where it comes from, and two actions. The main action filled, the second a text button.

```tsx
import { useState } from 'react';
import { Button, Group, Row, SuggestCard } from './foundation/Design.js';

export default function Example() {
  const [state, setState] = useState<'open' | 'taken' | 'changed'>('open');
  return (
    <Group>
      <Row title="Bahnbillett" subtitle={state === 'taken' ? 'Mobilität › Bahn' : 'Sonstiges'} value="CHF 84.60"
        after={state === 'open' ? (
          <SuggestCard kind="Kategorie" from="Sonstiges" to="Mobilität › Bahn" source="2 Buchungen von Acme Reisen"
            actions={<><Button variant="primary" size="small" onClick={() => setState('taken')}>Übernehmen</Button><Button variant="text" size="small" onClick={() => setState('changed')}>Ändern</Button></>} />
        ) : undefined} />
    </Group>
  );
}
```

**Example: An unsure suggestion.** unsure swaps the mark for an alert sign: the AI is not sure, the person decides.

```tsx
import { Button, SuggestCard } from './foundation/Design.js';

export default function Example() {
  return (
    <SuggestCard kind="Ablage" unsure to="Projekt Nord › Verträge" source="Ähnlich wie 1 Dokument"
      actions={<><Button variant="primary" size="small">Ablegen</Button><Button variant="text" size="small">Andere Mappe</Button></>} />
  );
}
```

## Rules

- MUST `ai.busy-real` `KiPlace busy` follows the app's real state (a running job, an open run); never a timer that only looks busy.
- MUST `ai.person-decides` A suggestion changes nothing until the person takes it; `SuggestCard` always carries the action that takes it and one that changes it.
- MUST `ai.unsure` A suggestion the AI is not sure of carries `unsure`.
- SHOULD `ai.source` `source` says what the suggestion rests on ("2 Buchungen von Acme Reisen"), so the person can judge it.
- SHOULD `ai.actions` In `actions` the main action is `variant="primary"`, the second `variant="text"` (one filled button per card), both `size="small"`.
- NEVER `ai.third-ground` No `SuggestCard` as a page ground or a column of its own: it is an accent inside a box or under a row.
- NEVER `ai.sparkle-words` No "magisch", "smart" or "intelligent" in the words; say what the AI did.

## Accessibility

- `KiPlace` is `aria-live="polite"` and `aria-busy` while it works; the change from `busyText` to the result is announced.
- With `href` the card is a link, with `onClick` a button, else plain text; the light edge is decoration (`aria-hidden`).
- `SuggestCard` shows the old value struck through (`<s>`) and the new one in `<strong>`; the arrow and the mark are icons with the words beside them.
- The edge's movement runs only with `prefers-reduced-motion: no-preference`.
- The app gives: words in `children` and `busyText`, `kind`, `to`, and buttons with words.

## Content

- `busyText`: what the AI does now, with a count: "Paper liest 3 neue Dokumente …".
- Done: the result as a way in: "3 Vorschläge zum Ablegen".
- `kind` names what is suggested in one word: "Kategorie", "Ablage".
- `source` is a fact, not a confidence score: "2 Buchungen von Acme Reisen", "Ähnlich wie 1 Dokument".

## Props

### KiPlace

The place where the AI works on a page, a card or a slim pill: a light edge and a text while it runs, then its result. With `href` or `onClick` the whole card is the way in.

German search terms: KI, künstliche Intelligenz, Assistent, Vorschlag, automatisch.

| Prop | Type | Default | Description |
|---|---|---|---|
| `busy` (required) | `boolean` |  | The AI works right now (from the app's state: a running job, an open run); the light edge shows only then. |
| `children` (required) | `ReactNode` |  | Words when done (the result or the way in). |
| `busyText` | `ReactNode` |  | Words while it works ("Paper reads 3 documents"); without it the done words stay. |
| `icon` | `IconLike` | `'zap'` | The symbol before the words (default zap). |
| `href` | `string` |  | Makes the card a link to this URL. |
| `onClick` | `() => void` |  | Makes the card a button (without `href`). |
| `pill` | `boolean` |  | A slim pill (an input or a link) instead of a card. |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

### SuggestCard

One suggestion of the AI, from the old to the new value with its source, to accept or reject.

German search terms: Vorschlag, KI, Empfehlung, übernehmen, bestätigen.

| Prop | Type | Default | Description |
|---|---|---|---|
| `kind` (required) | `ReactNode` |  | What kind of suggestion, after a zap icon ("Kategorie"). |
| `to` (required) | `ReactNode` |  | The suggested value, bold. |
| `actions` (required) | `ReactNode` |  | The buttons in a row (accept, reject). |
| `unsure` | `boolean` |  | The AI is not sure: an alert icon instead of the zap, in the warning tone. |
| `from` | `ReactNode` |  | The current value, struck through before an arrow; absent for a new value. |
| `source` | `ReactNode` |  | A muted line on where the suggestion comes from ("aus 3 ähnlichen Buchungen"). |
| `className` | `string` |  | Classes on the outer element (its place in a layout), never a look of its own. |

## Changes

- v1.49.0: `SuggestCard` is neutral: white on the page, the page tone in a box.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [AI work](https://platform-upstream.github.io/app-foundation/components/ai-work.md)
- [Banner](https://platform-upstream.github.io/app-foundation/components/banner.md)
- [List](https://platform-upstream.github.io/app-foundation/components/list.md)
- [Skeleton](https://platform-upstream.github.io/app-foundation/components/skeleton.md)
- [Button](https://platform-upstream.github.io/app-foundation/components/button.md)
