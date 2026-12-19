// title: Number in count
import { useState } from 'react';
import { Segment } from '@ds/Design';

export default function Example() {
  const [hints, setHints] = useState('alle');
  return <Segment label="Hinweise" value={hints} onChange={setHints} options={[{ value: 'alle', label: 'Alle', count: 2 }, { value: 'achtung', label: 'Achtung', count: 1 }, { value: 'gut', label: 'Gut zu wissen', count: 1 }]} />;
}
