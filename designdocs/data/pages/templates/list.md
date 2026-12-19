# List

> A list screen to start from: the app shell, a large title with the main action, search with filter chips, rows grouped by month, the empty search.

Source: https://platform-upstream.github.io/app-foundation/templates/list/

**Screen: List with search and filter.** The app shell (sidebar from 900 px, tab bar below), a large title with the main action, a search with filter chips, rows grouped by month with amounts. Live at phone width: https://platform-upstream.github.io/app-foundation/frame/?ex=templates/list

```tsx
import { useState } from 'react';
import { AppShell } from './foundation/AppShell.js';
import { Amount, Button, Chip, ChipRow, EmptyState, Group, Icon, IconChip, MonthHead, Row, Search, useBreakpoint } from './foundation/Design.js';
import { HeadButton, LargeTitle, Logo, Sidebar, SidebarProfile, TabBar, TopBar, useLargeTitle } from './foundation/DesignShell.js';
import { toast } from './foundation/toast.js';

const NAV = [
  { id: 'start', label: 'Übersicht', icon: 'house' },
  { id: 'rechnungen', label: 'Rechnungen', icon: 'receipt' },
  { id: 'konten', label: 'Konten', icon: 'landmark' },
  { id: 'einstellungen', label: 'Einstellungen', icon: 'settings' },
];

const BILLS = [
  { id: 1, month: 'Dezember 2026', title: 'Stromrechnung', from: 'Acme Energie', icon: 'zap', color: 3, amount: -142.3, open: true },
  { id: 2, month: 'Dezember 2026', title: 'Internet und Telefon', from: 'Acme Telecom', icon: 'tv', color: 6, amount: -59.9, open: true },
  { id: 3, month: 'Dezember 2026', title: 'Gutschrift Nebenkosten', from: 'Projekt Nord', icon: 'piggy', color: 2, amount: 64.2, open: false },
  { id: 4, month: 'November 2026', title: 'Krankenkasse', from: 'Beispiel Versicherung', icon: 'shield', color: 5, amount: -386.45, open: false },
  { id: 5, month: 'November 2026', title: 'Miete', from: 'Anna Muster', icon: 'house', color: 1, amount: -1850, open: false },
] as const;

export default function Template() {
  const [current, setCurrent] = useState('rechnungen');
  const [query, setQuery] = useState('');
  const [onlyOpen, setOnlyOpen] = useState(false);
  const { titleRef, collapsed } = useLargeTitle();
  const desk = ['desk', 'split', 'wide'].includes(useBreakpoint());
  const logo = <Logo label="Haushalt"><Icon name="wallet" /></Logo>;
  const shown = BILLS.filter((b) => (!onlyOpen || b.open) && `${b.title} ${b.from}`.toLowerCase().includes(query.toLowerCase()));
  const months = [...new Set(shown.map((b) => b.month))];
  const add = () => toast('Neue Rechnung');
  return (
    <AppShell
      topBar={<TopBar title="Rechnungen" collapsed={collapsed} />}
      nav={<TabBar label="Navigation" current={current} items={NAV.map((n) => ({ ...n, onClick: () => setCurrent(n.id) }))} />}
      sidebar={<Sidebar label="Seiten" brand={{ logo, name: 'Haushalt' }}
        primary={<Button variant="primary" icon="plus" block onClick={add}>Rechnung erfassen</Button>}
        sections={[{ id: 'app', items: NAV.map((n) => ({ ...n, current: current === n.id, onClick: () => setCurrent(n.id) })) }]}
        foot={<SidebarProfile name="Anna Muster" detail="Profil und Anzeige" onClick={() => setCurrent('einstellungen')} />} />}
    >
      <LargeTitle ref={titleRef} title="Rechnungen" logo={logo} count={BILLS.length}
        actions={desk ? undefined : <HeadButton label="Rechnung erfassen" icon="plus" onClick={add} />} />
      <div className="ds-content">
        <Search value={query} onChange={setQuery} placeholder="Rechnungen durchsuchen" clearLabel="Suche leeren" sticky />
        <ChipRow label="Filter">
          <Chip selected={!onlyOpen} onClick={() => setOnlyOpen(false)}>Alle</Chip>
          <Chip selected={onlyOpen} onClick={() => setOnlyOpen(true)}>Offen</Chip>
        </ChipRow>
        {months.map((m) => (
          <section key={m}>
            <MonthHead title={m} count={shown.filter((b) => b.month === m).length} />
            <Group label={m}>
              {shown.filter((b) => b.month === m).map((b) => (
                <Row key={b.id} lead={<IconChip icon={b.icon} color={b.color} />} title={b.title} subtitle={b.from}
                  value={<Amount value={b.amount} unit="CHF" tone={b.amount > 0 ? 'positive' : undefined} signed={b.amount > 0} />}
                  onClick={() => toast(b.title)} />
              ))}
            </Group>
          </section>
        ))}
        {shown.length === 0 && <EmptyState icon="search" title="Keine Rechnung gefunden" text={`Keine Rechnung passt zu «${query}».`} action={<Button onClick={() => setQuery('')}>Suche leeren</Button>} />}
      </div>
    </AppShell>
  );
}
```

## What it shows

- The shell from the `pwa-shell` and `design` modules: a sidebar from 900 px with the main action
  on top, below it a tab bar and the action as a head button beside the large title.
- A sticky `Search` and a `ChipRow` that filter in place; the count stays in the title.
- `MonthHead` over each month's `Group`; amounts with `Amount` (credits signed and green).
- No result: an `EmptyState` that says what was searched and offers to clear it.

## Adapt it

Replace the rows and the destinations; keep one main action and the search above the list.
A row that opens a detail pushes it on a phone and shows it beside the list from 1024 px: start
from the [List and detail](https://platform-upstream.github.io/app-foundation/templates/list-detail.md) template.

## Related

- [Lists](https://platform-upstream.github.io/app-foundation/patterns/lists.md)
- [Search and filter](https://platform-upstream.github.io/app-foundation/patterns/search-filter.md)
- [List](https://platform-upstream.github.io/app-foundation/components/list.md)
- [Search](https://platform-upstream.github.io/app-foundation/components/search.md)
- [App shell](https://platform-upstream.github.io/app-foundation/components/shell.md)
