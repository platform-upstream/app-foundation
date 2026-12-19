# Search and filter

> A Search over the list and chips under it filter in place while the person types, the head counts the hits, nothing found names the query and resets it, and the query survives Back and a reload.

Source: https://platform-upstream.github.io/app-foundation/patterns/search-filter/

Search and filters narrow the list that is already on the page. They start no page transition,
open no results page and keep everything else where it was.

**Example: Search, filters and the count.** The list filters while the person types; chips combine with the search; the head counts the hits. With nothing found, the search and the chips stay and one action resets them.

```tsx
import { useState } from 'react';
import { Amount, Chip, ChipRow, EmptyState, Group, Row, Search, SectionHead, TextAction } from './foundation/Design.js';

const BILLS = [
  { title: 'Stromrechnung', from: 'Acme Energie', amount: 1240.5, open: true },
  { title: 'Nebenkosten', from: 'Anna Muster', amount: 480, open: true },
  { title: 'Radio und TV', from: 'Acme Medien', amount: 195.9, open: false },
  { title: 'Wartung Heizung', from: 'Acme Service', amount: 380, open: false },
  { title: 'Gasrechnung', from: 'Acme Energie', amount: 612.25, open: true },
];

export default function Example() {
  const [query, setQuery] = useState('');
  const [openOnly, setOpenOnly] = useState(false);
  const words = query.trim().toLowerCase();
  const hits = BILLS.filter((b) => (!openOnly || b.open) && (!words || `${b.title} ${b.from}`.toLowerCase().includes(words)));
  const reset = () => { setQuery(''); setOpenOnly(false); };
  return (
    <div>
      <Search value={query} onChange={setQuery} placeholder="Rechnungen durchsuchen" clearLabel="Suche leeren" />
      <ChipRow label="Filter">
        <Chip selected={openOnly} count={BILLS.filter((b) => b.open).length} onClick={() => setOpenOnly(!openOnly)}>offen</Chip>
      </ChipRow>
      <SectionHead title={words || openOnly ? 'Treffer' : 'Alle Rechnungen'} count={hits.length} />
      {hits.length ? (
        <Group>
          {hits.map((b) => <Row key={b.title} title={b.title} subtitle={b.from} value={<Amount value={b.amount} unit="CHF" />} />)}
        </Group>
      ) : (
        <EmptyState icon="search" text={words ? `Keine Rechnung passt zu «${query.trim()}»${openOnly ? ' unter den offenen' : ''}.` : 'Keine offene Rechnung.'}
          action={<TextAction onClick={reset}>Suche und Filter zurücksetzen</TextAction>} />
      )}
    </div>
  );
}
```

## Search

- `Search` stands over the list it searches, with a sentence as placeholder ("Rechnungen
  durchsuchen") and a clear button; over a long list it is `sticky`.
- The list filters as the person types (debounced for a server search, about 250 ms), without
  Enter and without a button. A server search keeps the old hits until the new ones are there
  and shows a small cue meanwhile (Patterns, Loading).
- It searches what the row shows (title, second line, amount) and finds parts of words, umlauts
  as typed or as "ae", "oe", "ue".

## Filters

- Chips under the search (`ChipRow`): toggle chips combine with each other and with the search;
  a menu chip opens a `ListSheet` for one of many values. A chip carries its count where it helps.
- A recognised search word (a year, an account) may become a removable chip.
- A period is not a chip: it is a `Segment` over the list (Patterns, Dates and periods).

## Count and nothing found

- The section head counts the hits (`count`) and says it is a result ("Treffer"); a sum in the
  head sums the hits.
- Nothing found: the search and the chips stay; in the list's place an `EmptyState` names the
  query and the filter and offers one action that clears them.

**Do:** The search stays and the way back is one tap.

```tsx
import { EmptyState, Search, TextAction } from './foundation/Design.js';

export default function Example() {
  return (
    <div className="ds-stack">
      <Search value="Heizöl" onChange={() => undefined} placeholder="Belege durchsuchen" clearLabel="Suche leeren" />
      <EmptyState icon="search" text="Kein Beleg passt zu «Heizöl»." action={<TextAction>Suche leeren</TextAction>} />
    </div>
  );
}
```

**Don't:** "Keine Ergebnisse" without the query or a way back.

```tsx
import { EmptyState } from './foundation/Design.js';

export default function Example() {
  return <EmptyState icon="search" text="Keine Ergebnisse." />;
}
```

## Keeping the query

The query and the filters live in the address (`?q=strom&offen=1`): Back from a detail, a reload
and a shared link show the same hits at the same place. Leaving the list for another tab and
coming back keeps them too; only the clear button and the reset action empty them.

## Rules

- MUST `search-filter.in-place` Filter the list in place as the person types; no search button, no results page, no page transition.
- MUST `search-filter.count` Count the hits in the section head while a search or filter is active.
- MUST `search-filter.no-results` With nothing found keep the search and chips and show an `EmptyState` that names the query and offers to clear it.
- MUST `search-filter.keep-query` Keep the query and filters in the address, so Back, a reload and a shared link show the same hits.
- SHOULD `search-filter.chips` Put filters as chips under the search; a choice of many values as a menu chip with a `ListSheet`.
- NEVER `search-filter.no-blank-while-searching` Never empty the list while a server search runs; keep the old hits until the new ones are there.

## Related

- [Search](https://platform-upstream.github.io/app-foundation/components/search.md)
- [Chips](https://platform-upstream.github.io/app-foundation/components/chips.md)
- [Lists](https://platform-upstream.github.io/app-foundation/patterns/lists.md)
- [Empty states](https://platform-upstream.github.io/app-foundation/patterns/empty-states.md)
- [Section head](https://platform-upstream.github.io/app-foundation/components/section-head.md)
