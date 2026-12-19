// title: NumberField for an amount
import { useState } from 'react';
import { NumberField } from '@ds/Design';

export default function Example() {
  const [amount, setAmount] = useState<number | null>(1240.5);
  return <NumberField label="Betrag" unit="CHF" decimals={2} value={amount} onChange={setAmount} />;
}
