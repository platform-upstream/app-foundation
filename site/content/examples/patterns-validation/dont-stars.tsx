// title: A star on every field
import { Field, FieldRow, NumberField } from '@ds/Design';

export default function Example() {
  return (
    <FieldRow>
      <NumberField label="Betrag *" value={84.6} onChange={() => undefined} decimals={2} unit="CHF" />
      <Field label="Referenz" placeholder="z. B. 2026-118" help="* Pflichtfeld" />
    </FieldRow>
  );
}
