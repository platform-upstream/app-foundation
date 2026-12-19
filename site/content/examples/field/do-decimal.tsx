// title: inputMode="decimal"
import { Field } from '@ds/Design';

export default function Example() {
  return <Field label="Betrag" unit="CHF" inputMode="decimal" defaultValue="1’240,50" />;
}
