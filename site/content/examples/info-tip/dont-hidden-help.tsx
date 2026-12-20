// title: The needed instruction behind an i
import { Field, InfoTip } from '@ds/Design';

export default function Example() {
  return <Field label={<>Referenznummer <InfoTip label="Hilfe zur Referenznummer">27 Ziffern, unten rechts auf dem Einzahlungsschein.</InfoTip></>} />;
}
