// title: Error only above the form
import { Banner, Field, FieldRow, NumberField } from '@ds/Design';

export default function Example() {
  return (
    <div className="ds-stack">
      <Banner tone="negative" icon="alert">Das Formular enthält Fehler.</Banner>
      <FieldRow>
        <Field label="Name" defaultValue="Projekt Nord" />
        <NumberField label="Betrag" value={null} onChange={() => undefined} decimals={2} unit="CHF" />
      </FieldRow>
    </div>
  );
}
