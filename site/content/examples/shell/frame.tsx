// title: The shell around a page
// description: The parts on a phone: the TopBar with Back and a head button, the page between them, the TabBar docked at the bottom. In an app AppShell holds them (the page scrolls between the bars); from 900 the Sidebar replaces the TabBar.
// layout: app
// cap: none
import { useState } from 'react';
import { Group, IconChip, Row } from '@ds/Design';
import { HeadButton, TabBar, TopBar, type TabItem } from '@ds/DesignShell';
import { toast } from '@ds/toast';

export default function Example() {
  const [current, setCurrent] = useState('mappen');
  const tab = (id: string, label: string, icon: string, extra: Partial<TabItem> = {}): TabItem => ({ id, label, icon, onClick: () => setCurrent(id), ...extra });
  return (
    <div>
      <TopBar mode="bar" title="Projekt Nord" back={{ label: 'Mappen', onClick: () => setCurrent('mappen') }}
        actions={<HeadButton label="Suchen" icon="search" onClick={() => toast('Suchen')} />} />
      <div className="ds-content">
        <Group label="Dokumente">
          <Row title="Stromrechnung" subtitle={['EW Nord', 'Dezember']} lead={<IconChip icon="zap" color={3} />} onClick={() => toast('Stromrechnung')} />
          <Row title="Mietvertrag" subtitle="Anna Muster" lead={<IconChip icon="house" color={1} />} onClick={() => toast('Mietvertrag')} />
        </Group>
      </div>
      <TabBar label="Bereiche" variant="docked" current={current} items={[
        tab('heute', 'Heute', 'house'),
        tab('eingang', 'Eingang', 'inbox', { badge: { count: 3, label: '3 neu' } }),
        tab('mappen', 'Mappen', 'folder'),
        tab('suche', 'Suche', 'search'),
      ]} />
    </div>
  );
}
