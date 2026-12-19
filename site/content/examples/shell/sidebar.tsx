// title: Sidebar with brand, sections and profile
// description: The desktop navigation (from 900 px; below it the tab bar takes over, so this preview is empty on a narrow window). The chosen entry's pill slides to the next one.
import { useState } from 'react';
import { Button, Icon } from '@ds/Design';
import { Logo, Sidebar, SidebarProfile, type SidebarItem, type SidebarSection } from '@ds/DesignShell';

export default function Example() {
  const [current, setCurrent] = useState('heute');
  const item = (id: string, label: string, icon: string, extra: Partial<SidebarItem> = {}): SidebarItem => ({ id, label, icon, current: current === id, onClick: () => setCurrent(id), ...extra });
  const sections: SidebarSection[] = [
    { id: 'main', items: [item('heute', 'Heute', 'house'), item('eingang', 'Eingang', 'inbox', { count: 3, countLabel: '3 neue Dokumente' }), item('mappen', 'Mappen', 'folder')] },
    { id: 'mehr', title: 'Mehr', collapsible: true, items: [item('vertraege', 'Verträge', 'fileCheck', { dot: { label: 'Frist läuft ab', tone: 'warning' } }), item('archiv', 'Archiv', 'archive'), item('einstellungen', 'Einstellungen', 'settings')] },
  ];
  return (
    <Sidebar label="Seiten" brand={{ logo: <Logo small><Icon name="inbox" /></Logo>, name: 'Paper' }}
      primary={<Button variant="primary" icon="scan" block>Scannen</Button>}
      sections={sections}
      foot={<SidebarProfile name="Anna Muster" detail="Profil und Anzeige" onClick={() => setCurrent('einstellungen')} />} />
  );
}
