// title: A band of figures
// description: Figures side by side, parted by hairlines; on a phone three share a row, four or more go two a row. A figure may carry a tone, a delta and a context line.
import { Amount, StatBand } from '@ds/Design';

export default function Example() {
  return (
    <StatBand
      items={[
        { label: 'Einnahmen', value: <Amount value={7400} unit="CHF" decimals={0} />, tone: 'positive', context: 'Dezember' },
        { label: 'Ausgaben', value: <Amount value={-5120} unit="CHF" decimals={0} />, context: 'Dezember' },
        { label: 'Sparquote', value: '31 %', delta: '+4 % ggü. Vormonat', deltaTone: 'positive' },
      ]}
    />
  );
}
