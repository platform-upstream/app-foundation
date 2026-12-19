// title: Error at the field
import { Field, FieldRow } from '@ds/Design';

export default function Example() {
  return (
    <FieldRow>
      <Field label="Name" defaultValue="Projekt Nord" />
      <Field label="Betrag" defaultValue="" inputMode="decimal" unit="CHF" error="Bitte einen Betrag eingeben." />
    </FieldRow>
  );
}
