// title: Info sheet without a foot
// description: An explanation that needs more room than an InfoTip. The × is the way out; no foot, no "OK" button.
import { useState } from 'react';
import { Button, Prose, Sheet } from '@ds/Design';

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <div className="ds-actions--row">
      <Button icon="info" onClick={() => setOpen(true)}>So wird zugeordnet</Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="So wird zugeordnet" closeLabel="Schliessen">
        <Prose>
          <p>Paper liest Absender, Betrag und Datum jedes Dokuments und schlägt eine Mappe vor.</p>
          <p>Abgelegt wird erst, wenn du den Vorschlag bestätigst. Bis dahin bleibt das Dokument im Eingang.</p>
        </Prose>
      </Sheet>
    </div>
  );
}
