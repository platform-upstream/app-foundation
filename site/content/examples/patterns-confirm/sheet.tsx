// title: Ask once for what cannot be undone
// description: The sheet names what goes and what follows; the danger button repeats the verb and the object. The × is the way out. Shown open in place here; the button opens it over the page.
// layout: open
import { useState } from 'react';
import { toast } from '@ds/toast';
import { Button, ButtonRow, Sheet } from '@ds/Design';

export default function Example() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <ButtonRow align="start">
        <Button variant="danger-quiet" icon="trash" onClick={() => setOpen(true)}>Projekt löschen</Button>
      </ButtonRow>
      <Sheet open={open} onClose={() => setOpen(false)} title="Projekt Nord löschen?" closeLabel="Schliessen" keepMounted
        foot={<Button variant="danger" block onClick={() => { setOpen(false); toast('Projekt Nord gelöscht'); }}>Projekt löschen</Button>}>
        <p>Die 38 Belege und 12 Aufgaben des Projekts werden endgültig gelöscht. Das lässt sich nicht rückgängig machen.</p>
      </Sheet>
    </>
  );
}
