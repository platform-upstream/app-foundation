// title: FieldRow and TextArea
// description: Fields in a FieldRow share their top edge; a help text under one moves nothing. One under the other on a phone.
import { Field, FieldRow, TextArea } from '@ds/Design';

export default function Example() {
  return (
    <div className="ds-stack">
      <FieldRow>
        <Field label="Betrag" unit="CHF" inputMode="decimal" defaultValue="84.60" />
        <Field label="Datum" inputMode="numeric" placeholder="TT.MM.JJJJ" help="Tag, Monat und Jahr, z. B. 06.12.2026" />
      </FieldRow>
      <FieldRow>
        <Field label="Vorname" defaultValue="Anna" autoComplete="given-name" />
        <Field label="Nachname" defaultValue="Muster" autoComplete="family-name" />
      </FieldRow>
      <TextArea label="Notiz" rows={4} placeholder="Was soll man später noch wissen?" />
    </div>
  );
}
