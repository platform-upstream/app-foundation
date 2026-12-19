// title: FieldRow and TextArea
// description: Fields in a FieldRow share their top edge; a help text under one moves nothing. One under the other on a phone.
import { Field, FieldRow, NumberField, TextArea } from '@ds/Design';

export default function Example() {
  return (
    <div className="ds-stack">
      <FieldRow>
        <NumberField label="Betrag" unit="CHF" decimals={2} value={84.6} onChange={() => undefined} />
        <Field label="Datum" type="date" defaultValue="2026-12-06" />
      </FieldRow>
      <FieldRow>
        <Field label="Vorname" defaultValue="Anna" autoComplete="given-name" />
        <Field label="Nachname" defaultValue="Muster" autoComplete="family-name" />
      </FieldRow>
      <TextArea label="Notiz" rows={4} placeholder="Was soll man später noch wissen?" />
    </div>
  );
}
