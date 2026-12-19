// title: An amount in a form row
// description: Without sign and in the field's normal size, beside a date.
import { useState } from 'react';
import { AmountField, FieldRow } from '@ds/Design';
import { DatePicker } from '@ds/DesignForm';

export default function Example() {
  const [amount, setAmount] = useState<number | null>(null);
  const [date, setDate] = useState<string | null>('2026-12-06');
  return (
    <FieldRow>
      <AmountField label="Rückerstattung" currency="CHF" value={amount} onChange={setAmount} placeholder="0.00" />
      <DatePicker label="Datum" value={date} onChange={setDate} />
    </FieldRow>
  );
}
