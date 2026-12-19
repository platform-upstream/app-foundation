// title: The needed instruction behind an i
import { Field, InfoTip } from '@ds/Design';

export default function Example() {
  return (
    <div className="ds-stack">
      <div className="ds-actions--row">
        <span>Referenznummer</span>
        <InfoTip label="Hilfe zur Referenznummer">27 Ziffern, unten rechts auf dem Einzahlungsschein.</InfoTip>
      </div>
      <Field label="Referenznummer" />
    </div>
  );
}
