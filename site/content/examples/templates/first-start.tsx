// title: First start
// description: The real page, empty, with one action that fills it: no tour, no sample data; a permission is asked when its feature is first used.
import { useState } from 'react';
import { AppShell } from '@ds/AppShell';
import { Button, EmptyState, Icon, useBreakpoint } from '@ds/Design';
import { HeadButton, LargeTitle, Logo, Sidebar, SidebarProfile, TabBar, TopBar, useLargeTitle } from '@ds/DesignShell';
import { toast } from '@ds/toast';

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
