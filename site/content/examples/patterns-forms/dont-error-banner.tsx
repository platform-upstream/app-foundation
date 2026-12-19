// title: Error only above the form
import { Banner, Field, FieldRow } from '@ds/Design';

export default function Example() {
  return (
    <div className="ds-stack">
      <Banner tone="negative" icon="alert">Das Formular enthält Fehler.</Banner>
      <FieldRow>
        <Field label="Name" defaultValue="Projekt Nord" />
        <Field label="Betrag" defaultValue="" inputMode="decimal" unit="CHF" />
      </FieldRow>
    </div>
  );
}
