// title: A sheet with one main action
// description: The × in the head cancels; the foot holds one full-width main action on a phone.
import { useState } from 'react';
import { Button, Field, Sheet } from '@ds/Design';
import { toast } from '@ds/toast';

export default function Example() {
  const [open, setOpen] = useState(false);
  const [name, setName] = useState('');
  const save = () => {
    setOpen(false);
    toast('Projekt angelegt', { tone: 'success' });
  };
  return (
    <>
      <Button icon="plus" onClick={() => setOpen(true)}>Neues Projekt</Button>
      <Sheet
        open={open}
        onClose={() => setOpen(false)}
        title="Neues Projekt"
        closeLabel="Schliessen"
        foot={<Button variant="primary" block disabled={!name.trim()} onClick={save}>Anlegen</Button>}
      >
        <Field label="Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Projekt Nord" />
      </Sheet>
    </>
  );
}
