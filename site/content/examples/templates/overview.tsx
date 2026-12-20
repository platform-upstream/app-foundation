// title: Overview
// description: The start page: what needs attention first (open bills as figures), then the latest entries and the accounts beside them from 1024 px.
import { useState } from 'react';
import { AppShell } from '@ds/AppShell';
import { Amount, Button, Group, Icon, IconChip, PageLayout, Row, SectionHead, Spark, StatBand, useBreakpoint } from '@ds/Design';
import { HeadButton, LargeTitle, Logo, Sidebar, SidebarProfile, TabBar, TopBar, useLargeTitle } from '@ds/DesignShell';
import { toast } from '@ds/toast';

const NAV = [
  { id: 'start', label: 'Übersicht', icon: 'house' },
  { id: 'rechnungen', label: 'Rechnungen', icon: 'receipt' },
  { id: 'konten', label: 'Konten', icon: 'landmark' },
  { id: 'einstellungen', label: 'Einstellungen', icon: 'settings' },
];

export default function Template() {
  const [current, setCurrent] = useState('start');
  const { titleRef, collapsed } = useLargeTitle();
  const desk = ['desk', 'split', 'wide'].includes(useBreakpoint());
  const logo = <Logo label="Haushalt"><Icon name="wallet" /></Logo>;
  return (
    <AppShell
      topBar={<TopBar title="Übersicht" collapsed={collapsed} />}
      nav={<TabBar label="Navigation" current={current} items={NAV.map((n) => ({ ...n, onClick: () => setCurrent(n.id) }))} />}
      sidebar={<Sidebar label="Seiten" brand={{ logo, name: 'Haushalt' }}
        primary={<Button variant="primary" icon="plus" block onClick={() => toast('Rechnung erfassen')}>Rechnung erfassen</Button>}
        sections={[{ id: 'app', items: NAV.map((n) => ({ ...n, current: current === n.id, onClick: () => setCurrent(n.id) })) }]}
        foot={<SidebarProfile name="Anna Muster" detail="Profil und Anzeige" onClick={() => setCurrent('einstellungen')} />} />}
    >
      <LargeTitle ref={titleRef} title="Übersicht" logo={logo} subtitle="Dezember 2026" actions={desk ? undefined : <HeadButton label="Rechnung erfassen" icon="plus" onClick={() => toast('Rechnung erfassen')} />} />
      <div className="ds-content">
        <StatBand items={[
          { label: 'Offen', icon: 'receipt', value: <Amount value={2052.2} unit="CHF" />, context: '3 Rechnungen', onClick: () => setCurrent('rechnungen') },
          { label: 'Bezahlt', icon: 'checkCircle', value: <Amount value={5012.2} unit="CHF" />, context: '9 Rechnungen', onClick: () => setCurrent('rechnungen'), aside: <Spark values={[3800, 4200, 3900, 4700, 5012]} /> },
          { label: 'Nächste Fälligkeit', icon: 'calendar', value: '31. Dez.', context: 'Stromrechnung' },
        ]} />
        <PageLayout
          main={(
            <section>
              <SectionHead title="Bald fällig" action={<Button variant="quiet" size="compact" onClick={() => setCurrent('rechnungen')}>Alle</Button>} />
              <Group label="Bald fällig">
                <Row lead={<IconChip icon="zap" color={3} />} title="Stromrechnung" subtitle="Fällig am 31. Dez." value={<Amount value={-142.3} unit="CHF" />} onClick={() => toast('Stromrechnung')} />
                <Row lead={<IconChip icon="tv" color={6} />} title="Internet und Telefon" subtitle="Fällig am 12. Jan." value={<Amount value={-59.9} unit="CHF" />} onClick={() => toast('Internet und Telefon')} />
                <Row lead={<IconChip icon="house" color={1} />} title="Miete Januar" subtitle="Fällig am 1. Jan." value={<Amount value={-1850} unit="CHF" />} onClick={() => toast('Miete')} />
              </Group>
            </section>
          )}
          aside={(
            <section>
              <SectionHead title="Konten" />
              <Group label="Konten">
                <Row lead={<IconChip icon="landmark" color={5} />} title="Privatkonto" subtitle="Beispielbank" value={<Amount value={8420.75} unit="CHF" />} />
                <Row lead={<IconChip icon="piggy" color={2} />} title="Sparkonto" subtitle="Beispielbank" value={<Amount value={24000} unit="CHF" />} />
              </Group>
            </section>
          )}
        />
      </div>
    </AppShell>
  );
}
