// title: Cancel and OK in the foot
// layout: open
import { useState } from 'react';
import { Button, ButtonRow, Sheet } from '@ds/Design';

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <div className="ds-actions--row">
      <Button onClick={() => setOpen(true)}>Dokument ablegen</Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Dokument ablegen?" closeLabel="Schliessen" keepMounted
        foot={<ButtonRow><Button onClick={() => setOpen(false)}>Abbrechen</Button><Button variant="primary" onClick={() => setOpen(false)}>OK</Button></ButtonRow>}>
        <p>Die Stromrechnung kommt in die Mappe Projekt Nord.</p>
      </Sheet>
    </div>
  );
}
