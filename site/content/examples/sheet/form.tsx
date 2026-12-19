// title: Form sheet with one main action
// description: The head holds the mark, the title, one line under it and the ×; the foot one filled, full-width action. On a phone the sheet is docked at the bottom, from 744 a centred dialog.
import { useState } from 'react';
import { Button, Field, IconChip, Sheet } from '@ds/Design';

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <div className="ds-actions--row">
      <Button variant="primary" icon="plus" onClick={() => setOpen(true)}>Neue Mappe</Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Neue Mappe" subtitle="Für Projekt Nord" lead={<IconChip icon="folder" color={3} />} closeLabel="Schliessen"
        foot={<Button variant="primary" block onClick={() => setOpen(false)}>Mappe anlegen</Button>}>
        <div className="ds-stack">
          <Field label="Name" defaultValue="Verträge 2026" />
          <Field label="Notiz" help="Erscheint unter dem Namen in der Liste." />
        </div>
      </Sheet>
    </div>
  );
}
