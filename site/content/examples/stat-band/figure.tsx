// title: A figure with its period
// description: Figure puts the label and an inline Segment on one line, the value, a change and a course under it.
import { useState } from 'react';
import { Amount, Figure, Segment, Spark, Trend } from '@ds/Design';

const PERIODS = [
  { value: '1m', label: '1 M' },
  { value: '1y', label: '1 J' },
  { value: 'all', label: 'Alles' },
];

export default function Example() {
  const [period, setPeriod] = useState('1y');
  return (
    <Figure
      label="Nettovermögen"
      tools={<Segment inline label="Zeitraum" value={period} onChange={setPeriod} options={PERIODS} />}
      value={<Amount value={96420.5} unit="CHF" hero />}
      delta={<Trend value={8.4} label="Veränderung" context="seit Dezember 2025" />}
    >
      <Spark values={[3, 4, 3.5, 5, 5.5, 6.2, 7, 8.4, 9.6]} area label="Verlauf 12 Monate" />
    </Figure>
  );
}
