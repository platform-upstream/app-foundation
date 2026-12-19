// title: A period of its own
// description: Two date fields side by side with the phone's picker; values as YYYY-MM-DD, checked when the second is left.
import { useState } from 'react';
import { Field, FieldRow } from '@ds/Design';

export default function Example() {
  const [from, setFrom] = useState('2026-12-01');
  const [to, setTo] = useState('2026-12-31');
  const [left, setLeft] = useState(false);
  const wrong = left && from && to && to < from;
  return (
    <FieldRow>
      <Field label="Von" type="date" value={from} onChange={(e) => setFrom(e.target.value)} />
      <Field label="Bis" type="date" value={to} min={from} onChange={(e) => setTo(e.target.value)} onBlur={() => setLeft(true)}
        error={wrong ? 'Das Ende liegt vor dem Anfang. Bitte ein späteres Datum wählen.' : undefined} />
    </FieldRow>
  );
}
