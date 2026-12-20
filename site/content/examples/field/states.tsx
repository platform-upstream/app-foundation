// title: Label, help, error and end button
// description: Help under the field; an error replaces it and marks the field invalid. action puts a compact button on the field's line.
// cap: none
import { useState } from 'react';
import { Button, Field } from '@ds/Design';
import { toast } from '@ds/toast';

export default function Example() {
  const [name, setName] = useState('');
  return (
    <div className="ds-stack">
      <Field label="Name" value={name} onChange={(e) => setName(e.target.value)} placeholder="z. B. Stromrechnung" help="Erscheint in der Liste." autoComplete="off" />
      <Field label="IBAN" defaultValue="CH00" error="Die Prüfziffer stimmt nicht." />
      <Field label="Gutschein" placeholder="Code" action={<Button size="compact" onClick={() => toast('Gutschein geprüft')}>Prüfen</Button>} />
    </div>
  );
}
