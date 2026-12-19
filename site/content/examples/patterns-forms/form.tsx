// title: A form column
// description: Labels on top, fields side by side in a FieldRow, the amount in a NumberField, the date in a DatePicker, the actions in a ButtonRow at the end.
import { useState } from 'react';
import { Button, ButtonRow, Field, FieldRow, NumberField, TextArea } from '@ds/Design';
import { DatePicker } from '@ds/DesignForm';

export default function Example() {
  const [name, setName] = useState('Stromrechnung');
  const [amount, setAmount] = useState<number | null>(1240.5);
  const [date, setDate] = useState<string | null>('2026-12-06');
  const [note, setNote] = useState('');
  return (
    <div className="ds-stack">
      <FieldRow>
        <Field label="Name" value={name} onChange={(e) => setName(e.target.value)} autoComplete="off" />
        <NumberField label="Betrag" value={amount} onChange={setAmount} decimals={2} unit="CHF" help="Komma oder Punkt, beides geht." invalidText="Bitte einen Betrag eingeben." />
      </FieldRow>
      <FieldRow>
        <DatePicker label="Fällig am" value={date} onChange={setDate} />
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
