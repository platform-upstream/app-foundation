// title: Inline, open question and stacked
// description: inline beside a figure's label; value null while a yes/no question is open; stacked puts the icon over the word.
import { useState } from 'react';
import { Segment } from '@ds/Design';

export default function Example() {
  const [period, setPeriod] = useState('1j');
  const [paid, setPaid] = useState<string | null>(null);
  const [format, setFormat] = useState('liste');
  return (
    <div className="ds-stack">
      <Segment inline label="Zeitraum" value={period} onChange={setPeriod} options={[{ value: '1m', label: '1M' }, { value: '1j', label: '1J' }, { value: 'max', label: 'Max' }]} />
      <Segment label="Schon zurückbezahlt?" value={paid} onChange={setPaid} options={[{ value: 'ja', label: 'Ja' }, { value: 'nein', label: 'Nein' }]} />
      <Segment stacked label="Darstellung" value={format} onChange={setFormat} options={[{ value: 'liste', label: 'Liste', icon: 'listChecks' }, { value: 'raster', label: 'Raster', icon: 'grid' }, { value: 'kalender', label: 'Kalender', icon: 'calendar' }]} />
    </div>
  );
}
