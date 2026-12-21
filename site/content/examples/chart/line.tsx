// title: A course to read
// description: Drag sideways, hover or use the arrow keys: the figure above follows. The gap in spring has no values.
import { useState } from 'react';
import { Amount, Figure } from '@ds/Design';
import { LineChart, type ChartReading } from '@ds/DesignChart';

const VALUES = [18200, 18450, 18390, 18900, null, null, 19600, 19480, 20100, 20900, 20750, 21400, 22150];
const POINTS = VALUES.map((value, i) => ({ date: new Date(2025, 11 + i, 1), value }));
const day = (d: Date) => d.toLocaleDateString('de-CH', { day: 'numeric', month: 'long', year: 'numeric' });

export default function Example() {
  const [read, setRead] = useState<ChartReading | null>(null);
  return (
    <Figure label="Vermögen" value={<Amount value={read?.value ?? 22150} unit="CHF" hero decimals={0} />} delta={read ? day(read.date) : 'in 12 Monaten'}>
      <LineChart label="Vermögen" points={POINTS} area onRead={setRead} />
    </Figure>
  );
}
