# Search

> A search field over a list, with a clear button and an optional sticky mode.

Source: https://platform-upstream.github.io/app-foundation/components/search/

Status: Stable · since v1.23.0 · last changed v1.33.0 · accessibility: axe-core on every build, no manual screen reader review yet.

```tsx
import { Search } from './foundation/Design.js';
```

`Search` is a `type="search"` field in a `role="search"` region, as high as a field. While it holds
text a clear button sits at its end; with `cancelLabel` a cancel text button shows beside it while
it is focused or filled, as on iOS. `sticky` keeps it at the top of the page while the list
scrolls.

**Example: Search with a filtered list.** The list filters as the person types; the clear button shows while the field holds text, cancel while it is focused.

```tsx
import { useState } from 'react';
import { EmptyState, Group, Row, Search } from './foundation/Design.js';

const DOCUMENTS = ['Stromrechnung Dezember', 'Mietvertrag', 'Versicherungspolice', 'Steuerbescheid 2025'];

export default function Example() {
  const [query, setQuery] = useState('');
  const hits = DOCUMENTS.filter((d) => d.toLowerCase().includes(query.trim().toLowerCase()));
  return (
    <div className="ds-stack">
      <Search value={query} onChange={setQuery} placeholder="Dokumente durchsuchen" clearLabel="Suche leeren" cancelLabel="Abbrechen" />
      {hits.length > 0
        ? <Group>{hits.map((d) => <Row key={d} title={d} />)}</Group>
        : <EmptyState icon="search" text={`Kein Dokument passt zu «${query}».`} />}
    </div>
  );
}
```

## When to use

- Filtering or searching the list right under it: documents, tasks, bookings.
- At the top of a long list, `sticky`, with a `ChipRow` of filters under it.

## When not to use

- A field in a form: `Field`.
- A filter on one property with many values (a type, a year): a `Chip menu` that opens a `ListSheet`.
- Choosing one of a few options: `Segment`, `ChipRow` or `Select`.

**Example: Search with filter chips.** Over a long list: the search (sticky on the page) and a row of filter chips under it.

```tsx
import { useState } from 'react';
import { Chip, ChipRow, Search } from './foundation/Design.js';

export default function Example() {
  const [query, setQuery] = useState('');
  const [chips, setChips] = useState<string[]>(['Offen']);
  const toggle = (c: string) => setChips((xs) => (xs.includes(c) ? xs.filter((x) => x !== c) : [...xs, c]));
  return (
    <div>
      <Search value={query} onChange={setQuery} placeholder="Aufgaben durchsuchen" clearLabel="Suche leeren" sticky />
      <ChipRow label="Filter">
        {['Offen', 'Diese Woche', 'Blockiert', 'Erledigt'].map((c) => <Chip key={c} selected={chips.includes(c)} onClick={() => toggle(c)}>{c}</Chip>)}
      </ChipRow>
    </div>
  );
}
```

## Rules

- MUST `search.placeholder` The placeholder is a sentence that names what is searched ("Dokumente durchsuchen"); it is also the field's spoken name.
- MUST `search.clear` Give `clearLabel` ("Suche leeren"): it names the clear button.
- MUST `search.live` Filter as the person types; never a separate "Suchen" button.
- SHOULD `search.empty` When nothing matches, show an `EmptyState` that repeats the words and offers to clear the search.
- SHOULD `search.sticky` Use `sticky` over a long list, so the search stays reachable; at most one sticky search per page.
- NEVER `search.own` No own search input or `<input type="search">`: it is a raw input (`field.kit-only`).

## Do and don't

**Do:** The placeholder says what is searched.

```tsx
import { useState } from 'react';
import { Search } from './foundation/Design.js';

export default function Example() {
  const [query, setQuery] = useState('');
  return <Search value={query} onChange={setQuery} placeholder="Rechnungen durchsuchen" clearLabel="Suche leeren" />;
}
```

**Don't:** A single word: "Suche" says nothing about what the list holds.

```tsx
import { useState } from 'react';
import { Search } from './foundation/Design.js';

export default function Example() {
  const [query, setQuery] = useState('');
  return <Search value={query} onChange={setQuery} placeholder="Suche" clearLabel="Leeren" />;
}
```

## Accessibility

- The wrapper is a `role="search"` landmark; the input is named by `placeholder` (`aria-label`).
- The input sets `enterKeyHint="search"` and `autoComplete="off"`; `inputProps` passes further attributes.
- The clear button empties the field and keeps the focus in it; the cancel button empties it, leaves the field and calls `onCancel`.
- Say the result count somewhere a screen reader reaches it (a section head's `count`), so filtering is not silent.

## Keyboard

| Key | Action |
|---|---|
| Tab | Moves into the field, then to the clear and cancel buttons |
| Escape | Clears the field (browser behaviour of `type="search"`) |
| Enter | Closes the keyboard on a phone; the list already shows the result |

## Content

- Placeholder: `<Was> durchsuchen` ("Aufgaben durchsuchen", "Dokumente durchsuchen").
- `clearLabel`: "Suche leeren"; `cancelLabel`: "Abbrechen".

## Anatomy and tokens

Marked on the example Search with a filtered list. Values light / dark.

| # | Part | Element | Tokens it reads |
|---|---|---|---|
| 1 | Box: The filled field with the magnifier | `.ds-search__box` | – |
| 2 | Input: The query; the placeholder says what is searched | `.ds-search__field` | `gap`: `--ds-space-6`, `min-height`: `--ds-search-height`, `padding`: `--ds-space-0`, `padding`: `--ds-target`, `padding`: `--ds-space-12`, `z-index`: `--ds-z-behind`, `border-radius`: `--ds-radius-field`, `background`: `--ds-color-bg-fill`, `box-shadow`: `--ds-border-2`, `box-shadow`: `--ds-color-focus` |

Component tokens:

- `--ds-search-height` = `44px`
- `--ds-search-field` = `36px`

## Props

### Search

The search field over a list, with a clear button; `sticky` keeps it under the top bar.

German search terms: Suche, suchen, Suchfeld, finden, filtern.

| Prop | Type | Default | Description |
|---|---|---|---|
| `value` (required) | `string` |  | The search text (controlled). |
| `onChange` (required) | `(value: string) => void` |  | Called with the new text on every keystroke, and with "" on clear or cancel. |
| `placeholder` (required) | `string` |  | Placeholder as a sentence ("Search documents"); also the field's and the search landmark's name. |
| `clearLabel` (required) | `string` |  | The clear button's name ("Löschen"); the button shows while there is text. |
| `cancelLabel` | `string` |  | Shows a cancel text button while focused (iOS); its word. |
| `onCancel` | `() => void` |  | Called after cancel cleared the text and left the field. |
| `sticky` | `boolean` |  | Sticks to the top of the scrolling page, on the page tone. |
| `onFocus` | `() => void` |  | Called when the field gets focus. |
| `inputProps` | `InputHTMLAttributes<HTMLInputElement>` |  | More attributes for the <input> (name, autoFocus, data-testid); they win over the defaults. |

## Changes

- v1.33.0: `Search` names its `role="search"` landmark with the placeholder; a `Table` wider than its box is a Tab stop (tabindex 0) so a keyboard can scroll it.

All releases: https://platform-upstream.github.io/app-foundation/getting-started/changelog.md

## Related

- [Chips](https://platform-upstream.github.io/app-foundation/components/chips.md)
- [List](https://platform-upstream.github.io/app-foundation/components/list.md)
- [Field](https://platform-upstream.github.io/app-foundation/components/field.md)
- [Empty state](https://platform-upstream.github.io/app-foundation/components/empty-state.md)
- [Lists](https://platform-upstream.github.io/app-foundation/patterns/lists.md)
