// title: Check on leave and on save
// description: An error appears when a required field is left empty or Save finds it; it goes as soon as the input is right. A failed save also reports with a toast and moves the focus to the first error.
import { useState } from 'react';
import { Button, ButtonRow, Field, FieldRow, NumberField } from '@ds/Design';
import { toast } from '@ds/toast';

type Errors = { name?: string; amount?: string };

function check(name: string, amount: number | null): Errors {
  const errors: Errors = {};
  if (!name.trim()) errors.name = 'Bitte einen Namen eingeben.';
  if (amount == null) errors.amount = 'Bitte einen Betrag eingeben.';
  else if (amount <= 0) errors.amount = 'Der Betrag muss grösser als 0 sein.';
  return errors;
}

export default function Example() {
  const [name, setName] = useState('');
  const [amount, setAmount] = useState<number | null>(null);
  const [shown, setShown] = useState<Record<string, boolean>>({});
  const errors = check(name, amount);
  const show = (key: keyof Errors) => (shown[key] ? errors[key] : undefined);
  const save = () => {
    setShown({ name: true, amount: true });
    const count = Object.keys(errors).length;
    if (count) {
      toast(count === 1 ? 'Bitte das markierte Feld prüfen' : `Bitte ${count} markierte Felder prüfen`, { tone: 'error' });
      document.getElementById(errors.name ? 'val-name' : 'val-amount')?.focus();
      return;
    }
    toast('Rechnung erfasst', { tone: 'success' });
  };
  return (
    <div className="ds-stack">
      <FieldRow>
        <Field id="val-name" label="Name" value={name} onChange={(e) => setName(e.target.value)} onBlur={() => setShown({ ...shown, name: true })} placeholder="z. B. Stromrechnung" autoComplete="off" error={show('name')} />
        <NumberField id="val-amount" label="Betrag" value={amount} onChange={setAmount} onBlur={() => setShown({ ...shown, amount: true })} decimals={2} unit="CHF" error={show('amount')} invalidText="Bitte eine Zahl eingeben, z. B. 84.60." />
      </FieldRow>
      <Field label="Referenz (optional)" placeholder="z. B. 2026-118" autoComplete="off" />
      <ButtonRow>
        <Button variant="primary" icon="check" onClick={save}>Speichern</Button>
      </ButtonRow>
    </div>
  );
}
