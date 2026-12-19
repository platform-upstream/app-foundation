// title: A question before every delete
// layout: open
import { useState } from 'react';
import { Button, Sheet } from '@ds/Design';

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <div className="ds-actions--row">
      <Button variant="danger-quiet" icon="trash" onClick={() => setOpen(true)}>Entwurf löschen</Button>
      <Sheet open={open} onClose={() => setOpen(false)} title="Wirklich löschen?" closeLabel="Schliessen" keepMounted
        foot={<Button variant="danger" block onClick={() => setOpen(false)}>Löschen</Button>}>
        <p>Der Entwurf wird gelöscht.</p>
      </Sheet>
    </div>
  );
}
