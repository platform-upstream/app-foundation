# First start

> The empty page a new person sees: the real page with one action that fills it, no tour, no sample data, a permission asked when its feature is first used.

Source: https://platform-upstream.github.io/app-foundation/templates/first-start/

**Screen: First start.** The real page, empty, with one action that fills it: no tour, no sample data; a permission is asked when its feature is first used. Live at phone width: https://platform-upstream.github.io/app-foundation/frame/?ex=templates/first-start

```tsx
import { useState } from 'react';
import { AppShell } from './foundation/AppShell.js';
import { Button, EmptyState, Icon, useBreakpoint } from './foundation/Design.js';
import { HeadButton, LargeTitle, Logo, Sidebar, SidebarProfile, TabBar, TopBar, useLargeTitle } from './foundation/DesignShell.js';
import { toast } from './foundation/toast.js';

const NAV = [
  { id: 'start', label: 'Übersicht', icon: 'house' },
  { id: 'rechnungen', label: 'Rechnungen', icon: 'receipt' },
  { id: 'konten', label: 'Konten', icon: 'landmark' },
  { id: 'einstellungen', label: 'Einstellungen', icon: 'settings' },
];

export default function Template() {
  const [current, setCurrent] = useState('rechnungen');
  const { titleRef, collapsed } = useLargeTitle();
  const desk = ['desk', 'split', 'wide'].includes(useBreakpoint());
  const logo = <Logo label="Haushalt"><Icon name="wallet" /></Logo>;
  return (
    <AppShell
      topBar={<TopBar title="Rechnungen" collapsed={collapsed} />}
      nav={<TabBar label="Navigation" current={current} items={NAV.map((n) => ({ ...n, onClick: () => setCurrent(n.id) }))} />}
      sidebar={<Sidebar label="Seiten" brand={{ logo, name: 'Haushalt' }}
        primary={<Button variant="primary" icon="plus" block onClick={() => toast('Rechnung erfassen')}>Rechnung erfassen</Button>}
        sections={[{ id: 'app', items: NAV.map((n) => ({ ...n, current: current === n.id, onClick: () => setCurrent(n.id) })) }]}
        foot={<SidebarProfile name="Anna Muster" detail="Profil und Anzeige" onClick={() => setCurrent('einstellungen')} />} />}
    >
      <LargeTitle ref={titleRef} title="Rechnungen" logo={logo} actions={desk ? undefined : <HeadButton label="Rechnung erfassen" icon="plus" onClick={() => toast('Rechnung erfassen')} />} />
      <div className="ds-content">
        <EmptyState icon="receipt" title="Noch keine Rechnungen"
          text="Erfasse die erste Rechnung oder fotografiere sie. Danach siehst du hier, was wann fällig ist."
          action={<Button variant="tinted" icon="scan" onClick={() => toast('Kamera: erlauben?')}>Rechnung fotografieren</Button>} />
      </div>
    </AppShell>
  );
}
```

## What it shows

- The real list page with its title and navigation, the list replaced by an `EmptyState`.
- One action in the empty state (`tinted`): the fastest way to the first entry.
- The camera permission is asked when the person taps the action, not at the start.

## Adapt it

Write what the page will show once it has entries. Do not fill it with made-up data and do not open a tour.

## Related

- [First start](https://platform-upstream.github.io/app-foundation/patterns/onboarding.md)
- [Empty states](https://platform-upstream.github.io/app-foundation/patterns/empty-states.md)
- [Empty state](https://platform-upstream.github.io/app-foundation/components/empty-state.md)
