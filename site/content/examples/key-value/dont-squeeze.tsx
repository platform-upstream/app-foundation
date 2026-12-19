// title: A long value squeezed beside its label
import { KeyValue } from '@ds/Design';

export default function Example() {
  return (
    <KeyValue items={[
      { label: 'Leitung', value: 'Anna Muster' },
      { label: 'Ziel', value: 'Neue Startseite, Shop und Hilfe in einem Auftritt bis Ende Januar' },
    ]} />
  );
}
