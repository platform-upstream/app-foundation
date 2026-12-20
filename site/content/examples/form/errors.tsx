// title: Each error under its field
// description: The form after a Speichern with gaps: each error stands under its field, and goes as soon as the field is fixed. Here they come through errors (the answer of a check elsewhere, shown at once); validate works the same way on submit.
import { useState } from 'react';
import { AmountField, Button, ButtonRow, Field, Form, type FormErrors } from '@ds/Design';

export default function Example() {
  const [amount, setAmount] = useState<number | null>(null);
  const [text, setText] = useState('');
  const [saved, setSaved] = useState('');
  const errors: FormErrors = {
    ...(amount == null ? { betrag: 'Bitte einen Betrag eingeben.' } : {}),
    ...(!text.trim() ? { text: 'Bitte sagen, wofür die Buchung ist.' } : {}),
  };
  return (
    <Form aria-label="Neue Buchung" errors={errors} onSubmit={() => setSaved(`Gespeichert: ${text}`)}>
      <AmountField label="Betrag" name="betrag" currency="CHF" value={amount} onChange={setAmount} />
      <Field label="Buchungstext" name="text" value={text} onChange={(e) => setText(e.target.value)} />
      {saved && <p>{saved}</p>}
      <ButtonRow>
        <Button variant="primary" type="submit">Speichern</Button>
      </ButtonRow>
    </Form>
  );
}
