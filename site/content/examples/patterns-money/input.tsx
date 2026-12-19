// title: Entering an amount
// description: An AmountField with the currency inside its end and a −/+ button for the direction (a typed minus sets it too). The line under it shows the booking as it will appear.
import { useState } from 'react';
import { Amount, AmountField, Group, Row } from '@ds/Design';

export default function Example() {
  const [amount, setAmount] = useState<number | null>(-84.6);
  return (
    <div className="ds-stack">
      <AmountField label="Betrag" signed value={amount} onChange={setAmount} currency="CHF" help="Komma oder Punkt, beides geht." />
      <Group label="Vorschau">
        <Row title="Wird gebucht als" value={amount == null ? '–' : <Amount value={amount} unit="CHF" tone={amount > 0 ? 'positive' : undefined} signed={amount > 0} />} />
      </Group>
    </div>
  );
}
