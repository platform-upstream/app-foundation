// title: Error at the field
import { Field, FieldRow, NumberField } from '@ds/Design';

export default function Example() {
  return (
    <FieldRow>
      <Field label="Name" defaultValue="Projekt Nord" />
      <NumberField label="Betrag" value={null} onChange={() => undefined} decimals={2} unit="CHF" error="Bitte einen Betrag eingeben." />
    </FieldRow>
  );
}
