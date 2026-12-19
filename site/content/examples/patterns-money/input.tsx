// title: Entering an amount
// description: The amount in a NumberField with the currency inside its end; the direction is a choice, not a typed minus. The line under it shows the booking as it will appear.
import { useState } from 'react';
import { Amount, FieldRow, Group, NumberField, Row, Segment } from '@ds/Design';

export default function Example() {
  const [kind, setKind] = useState('out');
  const [amount, setAmount] = useState<number | null>(84.6);
  const value = amount == null ? null : kind === 'out' ? -Math.abs(amount) : Math.abs(amount);
  return (
    <div className="ds-stack">
      <Segment label="Art" value={kind} onChange={setKind} options={[{ value: 'out', label: 'Ausgabe' }, { value: 'in', label: 'Einnahme' }]} />
      <FieldRow>
        <NumberField label="Betrag" value={amount} onChange={setAmount} decimals={2} unit="CHF" help="Komma oder Punkt, beides geht." invalidText="Bitte einen Betrag eingeben, z. B. 84.60." />
      </FieldRow>
      <Group label="Vorschau">
        <Row title="Wird gebucht als" value={value == null ? '–' : <Amount value={value} unit="CHF" tone={value > 0 ? 'positive' : undefined} signed={value > 0} />} />
      </Group>
    </div>
  );
}
