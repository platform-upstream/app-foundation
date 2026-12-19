// title: Short words, counts apart
import { useState } from 'react';
import { Tabs } from '@ds/Design';

export default function Example() {
  const [tab, setTab] = useState('offen');
  return <Tabs label="Rechnungen" value={tab} onChange={setTab} items={[{ id: 'offen', label: 'Offen', count: 4 }, { id: 'bezahlt', label: 'Bezahlt', count: 31 }, { id: 'alle', label: 'Alle' }]} />;
}
