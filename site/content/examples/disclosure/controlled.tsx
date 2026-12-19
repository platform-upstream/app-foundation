// title: Controlled
// description: open and onToggle let the app hold the state, here a button that opens it from outside.
import { useState } from 'react';
import { Button, Disclosure } from '@ds/Design';

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <div className="ds-stack">
      <div className="ds-actions--row">
        <Button size="compact" onClick={() => setOpen((o) => !o)}>{open ? 'Details schliessen' : 'Details zeigen'}</Button>
      </div>
      <Disclosure icon="info" title="Details zur Buchung" summary="Referenz und Konto" open={open} onToggle={setOpen}>
        <p>Referenz 2026-1204, belastet auf dem Privatkonto.</p>
      </Disclosure>
    </div>
  );
}
