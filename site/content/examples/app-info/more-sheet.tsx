// title: The versions line at the end of the More sheet
// description: AppInfo is the last thing in the More sheet's extra: one quiet line "Paper 1.58.0 · Fundament v1.45.0", a target high. A tap opens "Über diese App". In an app it reads /version itself; here the version is given.
import { useState } from 'react';
import { Button, Group, Initials, Row, SectionHead } from '@ds/Design';
import { MoreSheet } from '@ds/DesignShell';
import { AppInfo } from '@ds/DesignAppInfo';

const VERSION = {
  version: '1.58.0', commit: '4f2c9e1b7d3a5c8e0f6b2a9d1c7e3f5a8b0d2c4e', foundation: 'v1.45.0', go: 'go1.27.4',
  built: '2026-12-19T16:42:00Z', started: '2026-12-20T07:15:00Z', platform: 'Acme', repo: 'https://github.com/acme/paper', whatsNew: '', facts: [],
};

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <div className="ds-actions--row">
      <Button icon="grid" onClick={() => setOpen(true)}>Mehr</Button>
      <MoreSheet open={open} onClose={() => setOpen(false)} title="Mehr" closeLabel="Schliessen"
        tiles={[{ id: 'belege', label: 'Belege', icon: 'receipt' }, { id: 'archiv', label: 'Archiv', icon: 'archive' }, { id: 'einstellungen', label: 'Einstellungen', icon: 'settings' }]}
        extra={(
          <>
            <SectionHead title="Personen" />
            <Group><Row title="Anna Muster" lead={<Initials name="Anna Muster" />} /></Group>
            <AppInfo name="Paper" info={VERSION} updateAvailable={false} session={{ name: 'Anna Muster' }} push />
          </>
        )} />
    </div>
  );
}
