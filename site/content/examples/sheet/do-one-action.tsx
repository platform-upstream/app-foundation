// title: One action in the foot
// layout: open
import { useState } from 'react';
import { Button, Sheet } from '@ds/Design';

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <div className="ds-actions--row">
      <Button onClick={() => setOpen(true)}>Dokument ablegen</Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Dokument ablegen?" closeLabel="Schliessen" keepMounted
        foot={<Button variant="primary" block onClick={() => setOpen(false)}>In Projekt Nord ablegen</Button>}>
        <p>Die Stromrechnung kommt in die Mappe Projekt Nord.</p>
      </Sheet>
    </div>
  );
}
