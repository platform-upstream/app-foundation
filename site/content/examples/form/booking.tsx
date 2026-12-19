// title: A form with its own check
// description: validate returns errors by field name (here plain code; a zod schema goes through formErrors). Speichern with gaps shows each error under its field and focuses the first; an amount that is no number blocks too.
import { useState } from 'react';
import { AmountField, Button, ButtonRow, Form } from '@ds/Design';
import { CheckboxField } from '@ds/DesignForm';

export default function Example() {
  const [amount, setAmount] = useState<number | null>(null);
  const [done, setDone] = useState(false);
  const [saved, setSaved] = useState('');
  return (
    <Form
      aria-label="Buchung"
      validate={() => ({
        ...(amount == null ? { betrag: 'Bitte einen Betrag eingeben.' } : {}),
        ...(!done ? { vollstaendig: 'Bitte bestätigen.' } : {}),
      })}
      onSubmit={() => setSaved(`Gespeichert: ${amount}`)}>
      <AmountField label="Betrag" name="betrag" currency="CHF" value={amount} onChange={setAmount} />
      <CheckboxField label="Beleg ist vollständig" name="vollstaendig" checked={done} onChange={setDone} />
      {saved && <p>{saved}</p>}
      <ButtonRow>
        <Button variant="primary" type="submit">Speichern</Button>
      </ButtonRow>
    </Form>
  );
}
