// title: "Über diese App"
// description: Versions, the commit linked to its page, build and live time, the platform, the session and push, the app's own facts from the signed-in route, the device's storage with "Cache leeren", the app's links (what's new, with a dot) and "Kopieren" for a bug report. A newer build on the server shows "Neue Version bereit" with "Neu laden" on top.
import { useState } from 'react';
import { Button } from '@ds/Design';
import { AppInfoSheet } from '@ds/DesignAppInfo';

const VERSION = {
  version: '1.59.0', commit: '4f2c9e1b7d3a5c8e0f6b2a9d1c7e3f5a8b0d2c4e', foundation: 'v1.45.0', go: 'go1.27.4',
  built: '2026-12-19T16:42:00Z', started: '2026-12-20T07:15:00Z', platform: 'Acme', repo: 'https://github.com/acme/paper', whatsNew: '/whats-new.json',
  facts: [
    { label: 'Schema', value: '42', kind: 'number' },
    { label: 'Datenbank', value: '48213504', kind: 'bytes' },
    { label: 'Letzter Abruf', value: '2026-12-20T13:05:00Z', kind: 'time' },
  ],
};

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <div className="ds-actions--row">
      <Button icon="info" onClick={() => setOpen(true)}>Über diese App</Button>
      <AppInfoSheet open={open} onClose={() => setOpen(false)} name="Paper" info={VERSION} updateAvailable
        session={{ name: 'Anna Muster', email: 'anna@example.org', expires: '2026-12-21T07:15:00Z' }} push
        links={[{ label: 'Was ist neu', icon: 'gift', badge: { count: 1, label: 'Neues seit dem letzten Besuch', dot: true }, onSelect: () => setOpen(false) }]} />
    </div>
  );
}
