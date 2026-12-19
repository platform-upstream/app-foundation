// title: ListSheet, several choices
// description: multiple keeps the sheet open on each tap; doneLabel puts the one action in the foot.
import { useState } from 'react';
import { Button, ListSheet } from '@ds/Design';

const OPTIONS = [
  { value: 'offen', label: 'Offen' },
  { value: 'bezahlt', label: 'Bezahlt' },
  { value: 'gemahnt', label: 'Gemahnt', hint: 'Mindestens eine Mahnung erhalten' },
  { value: 'archiv', label: 'Archiviert' },
];

export default function Example() {
  const [open, setOpen] = useState(false);
  const [value, setValue] = useState<string[]>(['offen', 'gemahnt']);
  return (
    <div className="ds-actions--row">
      <Button icon="sliders" onClick={() => setOpen(true)}>Status ({value.length})</Button>
      <ListSheet open={open} onClose={() => setOpen(false)} title="Status" closeLabel="Schliessen" multiple doneLabel="Fertig"
        options={OPTIONS} value={value} onChange={(v) => setValue(Array.isArray(v) ? v : [v])} />
    </div>
  );
}
