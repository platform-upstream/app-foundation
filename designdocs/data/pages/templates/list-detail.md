# List and detail

> A list whose entries open a detail: pushed on a phone with Back named after the list, beside the list from 1024 px with the shown row selected.

Source: https://platform-upstream.github.io/app-foundation/templates/list-detail/

**Screen: List and detail.** One list, two layouts: from 1024 px the detail stands beside the list and the shown row is selected; on a phone a tap pushes the detail with Back named after the list. Live at phone width: https://platform-upstream.github.io/app-foundation/frame/?ex=templates/list-detail

```tsx
import { useState } from 'react';
import { AppShell } from './foundation/AppShell.js';
import { ActionBar, Amount, Button, Group, Hero, Icon, KeyValue, Row, SplitView, Status, TextAction, useBreakpoint } from './foundation/Design.js';
import { HeadButton, LargeTitle, Logo, Sidebar, SidebarProfile, TabBar, TopBar, useLargeTitle } from './foundation/DesignShell.js';
import { toast } from './foundation/toast.js';

const NAV = [
  { id: 'start', label: 'Übersicht', icon: 'house' },
  { id: 'rechnungen', label: 'Rechnungen', icon: 'receipt' },
  { id: 'konten', label: 'Konten', icon: 'landmark' },
  { id: 'einstellungen', label: 'Einstellungen', icon: 'settings' },
];

const BILLS = [
  { id: 'strom', title: 'Stromrechnung', from: 'Acme Energie', due: '31. Dez. 2026', amount: 142.3, open: true },
  { id: 'internet', title: 'Internet und Telefon', from: 'Acme Telecom', due: '12. Jan. 2027', amount: 59.9, open: true },
  { id: 'kasse', title: 'Krankenkasse', from: 'Beispiel Versicherung', due: '30. Nov. 2026', amount: 386.45, open: false },
];

export default function Template() {
  const [current, setCurrent] = useState('rechnungen');
  const [picked, setPicked] = useState('strom');
  const [pushed, setPushed] = useState(false);
  const { titleRef, collapsed } = useLargeTitle();
  const bp = useBreakpoint();
  const split = bp === 'split' || bp === 'wide';
  const logo = <Logo label="Haushalt"><Icon name="wallet" /></Logo>;
  const bill = BILLS.find((b) => b.id === picked) ?? BILLS[0]!;
  const detail = pushed && !split;
  return (
    <AppShell
      topBar={detail
        ? <TopBar mode="bar" title={bill.title} back={{ label: 'Rechnungen', onClick: () => setPushed(false) }} />
        : <TopBar title="Rechnungen" collapsed={collapsed} />}
      nav={detail ? undefined : <TabBar label="Navigation" current={current} items={NAV.map((n) => ({ ...n, onClick: () => setCurrent(n.id) }))} />}
      footer={detail && bill.open ? <ActionBar phoneOnly><Button variant="primary" icon="check" onClick={() => toast('Als bezahlt markiert')}>Als bezahlt markieren</Button></ActionBar> : undefined}
      sidebar={<Sidebar label="Seiten" brand={{ logo, name: 'Haushalt' }}
        sections={[{ id: 'app', items: NAV.map((n) => ({ ...n, current: current === n.id, onClick: () => setCurrent(n.id) })) }]}
        foot={<SidebarProfile name="Anna Muster" detail="Profil und Anzeige" onClick={() => setCurrent('einstellungen')} />} />}
    >
      {!detail && <LargeTitle ref={titleRef} title="Rechnungen" logo={logo} count={BILLS.length} />}
      <div className="ds-content">
        <SplitView label="Gewählte Rechnung" detailOnly={detail}
          list={(
            <Group label="Rechnungen">
              {BILLS.map((b) => (
                <Row key={b.id} title={b.title} subtitle={`Fällig am ${b.due}`} value={<Amount value={-b.amount} unit="CHF" />}
                  selected={split && b.id === picked} onClick={() => { setPicked(b.id); setPushed(true); }} />
              ))}
            </Group>
          )}
          detail={(
            <div className="ds-stack">
              <Hero over="Rechnung" title={bill.title} sub={bill.from}
                tags={bill.open ? <Status pill tone="warning">Offen</Status> : <Status pill tone="positive">Bezahlt</Status>}
                actions={split && bill.open ? <Button variant="primary" icon="check" onClick={() => toast('Als bezahlt markiert')}>Als bezahlt markieren</Button> : undefined} />
              <KeyValue label="Eckdaten" items={[
                { label: 'Betrag', value: <Amount value={bill.amount} unit="CHF" /> },
                { label: 'Fällig am', value: bill.due },
                { label: 'Konto', value: 'Privatkonto' },
              ]} />
              {!split && !detail ? null : <div><TextAction icon="file" onClick={() => toast('Beleg')}>Beleg ansehen</TextAction></div>}
            </div>
          )}
        />
      </div>
    </AppShell>
  );
}
```

## What it shows

- `SplitView` with `detailOnly` while the phone shows the pushed detail; `selected` on the shown row from 1024 px.
- The pushed detail swaps the large title for a `TopBar mode="bar"` with Back and hides the tab bar; its main action sits in the `ActionBar` above it.
- From 1024 px the main action stands in the `Hero`'s actions, beside the title.

## Adapt it

Keep the list's scroll position when the detail closes. A detail that edits opens a sheet or a form page, never inline fields in the hero.

## Related

- [List and detail](https://platform-upstream.github.io/app-foundation/patterns/list-detail.md)
- [Page layout](https://platform-upstream.github.io/app-foundation/components/page-layout.md)
- [Hero](https://platform-upstream.github.io/app-foundation/components/hero.md)
- [List](https://platform-upstream.github.io/app-foundation/templates/list.md)
