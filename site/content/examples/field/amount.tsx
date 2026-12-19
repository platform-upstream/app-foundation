// title: Amount with NumberField
// description: A number in, a number out: "1’240,50", "1'240.50" and "1240.5" read alike; on blur the field shows 1’240.50.
import { useState } from 'react';
import { NumberField } from '@ds/Design';

export default function Example() {
  const [amount, setAmount] = useState<number | null>(1240.5);
  return (
    <NumberField
      label="Betrag"
      unit="CHF"
      decimals={2}
      value={amount}
      onChange={setAmount}
      invalidText="Bitte einen Betrag wie 1’240.50 angeben."
    />
  );
}
