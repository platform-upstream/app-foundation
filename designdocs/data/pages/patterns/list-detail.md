# List and detail

> A list whose entries open a detail; on a phone the detail is pushed in place of the list with Back, from 1024 it stands beside the list in a SplitView and the shown row is selected.

Source: https://platform-upstream.github.io/app-foundation/patterns/list-detail/

Bills, documents, mails, tasks: a list of entries, each with a detail. The same page serves both
sizes; only the arrangement changes, never the content.

**Example: One list, two layouts.** From 1024 the detail stands beside the list and the shown row carries selected. Below, a tap pushes the detail in place of the list, with Back named after the list.

```tsx
import { useState } from 'react';
import { Amount, Group, Hero, KeyValue, Row, SplitView, Status, TextAction, useBreakpoint } from './foundation/Design.js';

const BILLS = [
  { id: 'strom', title: 'Stromrechnung', from: 'Acme Energie', due: '31. Dez. 2026', amount: 1240.5, open: true },
  { id: 'nebenkosten', title: 'Nebenkosten', from: 'Anna Muster', due: '15. Jan. 2027', amount: 480, open: true },
  { id: 'tv', title: 'Radio und TV', from: 'Acme Medien', due: '30. Nov. 2026', amount: 195.9, open: false },
];

export default function Example() {
  const [picked, setPicked] = useState('strom');
  const [pushed, setPushed] = useState(false);
  const bp = useBreakpoint();
  const split = bp === 'split' || bp === 'wide';
  const bill = BILLS.find((b) => b.id === picked) ?? BILLS[0]!;
  return (
    <SplitView label="Gewählte Rechnung" detailOnly={pushed && !split}
      list={(
        <Group label="Rechnungen">
          {BILLS.map((b) => (
            <Row key={b.id} title={b.title} subtitle={`Fällig am ${b.due}`} value={<Amount value={b.amount} unit="CHF" />}
              selected={split && b.id === picked} onClick={() => { setPicked(b.id); setPushed(true); }} />
          ))}
        </Group>
      )}
      detail={(
        <div className="ds-stack">
          {!split && <div><TextAction icon="chevL" onClick={() => setPushed(false)}>Rechnungen</TextAction></div>}
          <Hero over="Rechnung" title={bill.title} sub={bill.from}
            tags={bill.open ? <Status pill tone="warning">Offen</Status> : <Status pill tone="positive">Bezahlt</Status>} />
          <KeyValue label="Eckdaten" items={[
            { label: 'Betrag', value: <Amount value={bill.amount} unit="CHF" /> },
            { label: 'Fällig am', value: bill.due },
            { label: 'Konto', value: 'Privatkonto' },
          ]} />
        </div>
      )}
    />
  );
}
```

## Two layouts

| Width | List | Detail | Selection |
|---|---|---|---|
| phone, tablet (below 1024) | the page | pushed over the list (`detailOnly`), with Back | none; the row opens |
| from 1024 | the left column | beside it (`SplitView`) | the shown row carries `selected` |

- `SplitView` does the columns; the app passes `detailOnly` while a detail is pushed below 1024
  and `selected` on the shown row from 1024 (`useBreakpoint()`).
- From 1024 the first entry (or the last one shown) is open at once; the detail column is never
  empty. Where there is nothing to show, the detail column holds an `EmptyState`.
- A detail that needs a full page (a long form, a stage, a table) is a route of its own, also on
  a desktop: the list row is a link (`href`).

## The detail

- A `Hero` on top: over-line for the kind ("Rechnung"), the title, a sub-line, the state as a
  `Status pill`. Its actions sit in the Hero or the page head, not under the facts.
- Facts in a `KeyValue`, longer text in `Prose`, related entries as a `Group` below.
- `SplitView label` names what the detail shows ("Gewählte Rechnung"), so its region has a name.

## Back and the place

- Back on a phone is named after the list ("Rechnungen"), in the top bar or at the detail's top
  edge, and returns to the same scroll position with the row still in view.
- The detail's address carries the entry's id (`/rechnungen/strom`), so a reload, a shared link
  and the browser's Back land on the same entry, on both widths.
- Moving the focus: after a push, to the detail's title; after Back, to the row that was opened.

## Rules

- MUST `list-detail.two-layouts` Push the detail in place of the list below 1024 and show it beside the list in a `SplitView` from 1024; one page, the same content.
- MUST `list-detail.selected` From 1024 mark the shown entry's row with `selected`; never leave the detail column empty.
- MUST `list-detail.back` Name Back after the list and restore its scroll position; the detail's address carries the entry's id.
- SHOULD `list-detail.focus` Move the focus to the detail's title after a push and back to the opened row after Back.
- SHOULD `list-detail.hero` Start a detail with a `Hero` (kind, title, sub-line, state) and its facts in a `KeyValue`.
- NEVER `list-detail.no-modal` No sheet or dialog for a detail that has its own address or more than a screen of content.

## Related

- [Page layout](https://platform-upstream.github.io/app-foundation/components/page-layout.md)
- [List](https://platform-upstream.github.io/app-foundation/components/list.md)
- [Hero](https://platform-upstream.github.io/app-foundation/components/hero.md)
- [Navigation](https://platform-upstream.github.io/app-foundation/patterns/navigation.md)
- [Lists](https://platform-upstream.github.io/app-foundation/patterns/lists.md)
