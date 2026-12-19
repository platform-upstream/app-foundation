// title: MoreSheet with tiles
// description: The destinations that have no tab, as tiles (four a row), the profile row on top and app sections under them. A dot marks something new (app colour) or a fault (tone danger, red); a label never breaks inside a word. A tap on a tile closes the sheet.
import { useState } from 'react';
import { Avatar, Button, Group, Row } from '@ds/Design';
import { MoreSheet } from '@ds/DesignShell';

export default function Example() {
  const [open, setOpen] = useState(false);
  const [place, setPlace] = useState('–');
  const tiles = [
    { id: 'vertraege', label: 'Verträge', icon: 'fileCheck' },
    { id: 'belege', label: 'Belege', icon: 'receipt', badge: { count: 2, label: '2 neu' } },
    { id: 'kalender', label: 'Kalender', icon: 'calendar' },
    { id: 'archiv', label: 'Archiv', icon: 'archive', badge: { count: 1, label: 'Neu archiviert', dot: true } },
    { id: 'einstellungen', label: 'Einstellungen', icon: 'settings', badge: { count: 1, label: 'Sync fehlgeschlagen', dot: true, tone: 'danger' as const } },
  ].map((t) => ({ ...t, onClick: () => setPlace(t.label) }));
  return (
    <div className="ds-stack">
      <div className="ds-actions--row">
        <Button icon="grid" onClick={() => setOpen(true)}>Mehr</Button>
      </div>
      {place !== '–' && <p className="ds-muted">{place} geöffnet</p>}
      <MoreSheet open={open} onClose={() => setOpen(false)} title="Mehr" closeLabel="Schliessen" tiles={tiles}
        top={<Group><Row lead={<Avatar name="Anna Muster" />} title="Anna Muster" subtitle="Profil und Anzeige" chevron onClick={() => setPlace('Profil')} /></Group>} />
    </div>
  );
}
