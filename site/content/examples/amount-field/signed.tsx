// title: A signed amount with currency
// description: The −/+ button says expense or income; a typed minus sets it. The currency button switches between CHF and EUR. "12,345" asks back, "12,3456" is an error, the text stays.
import { useState } from 'react';
import { AmountField } from '@ds/Design';

export default function Example() {
  const [amount, setAmount] = useState<number | null>(-84.6);
  const [currency, setCurrency] = useState('CHF');
  return (
    <AmountField
      large
      signed
      label="Betrag"
      value={amount}
      onChange={setAmount}
      currency={currency}
      currencies={['CHF', 'EUR']}
      onCurrencyChange={setCurrency}
      help="Komma oder Punkt, z. B. 1234,50"
    />
  );
}
