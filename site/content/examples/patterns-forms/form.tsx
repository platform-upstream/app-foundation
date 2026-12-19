// title: A form column
// description: Labels on top, fields side by side in a FieldRow, help under its field, the actions in a ButtonRow at the end.
import { useState } from 'react';
import { Button, ButtonRow, Field, FieldRow, TextArea } from '@ds/Design';

export default function Example() {
  const [name, setName] = useState('Stromrechnung');
  const [amount, setAmount] = useState('1’240.50');
  const [date, setDate] = useState('06.12.2026');
  const [note, setNote] = useState('');
  return (
    <div className="ds-stack">
      <FieldRow>
        <Field label="Name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
        <Field label="Betrag" value={amount} onChange={(e) => setAmount(e.target.value)} inputMode="decimal" unit="CHF" help="Komma oder Punkt, beides geht." />
      </FieldRow>
      <FieldRow>
        <Field label="Fällig am" value={date} onChange={(e) => setDate(e.target.value)} inputMode="numeric" help="Tag, Monat und Jahr" />
        <Field label="Referenz" placeholder="z. B. 2026-118" />
      </FieldRow>
      <TextArea label="Notiz" value={note} onChange={(e) => setNote(e.target.value)} rows={3} />
      <ButtonRow>
        <Button>Abbrechen</Button>
        <Button variant="primary" icon="check">Speichern</Button>
      </ButtonRow>
    </div>
  );
}
