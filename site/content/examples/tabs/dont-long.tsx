// title: Long labels with numbers inside
import { useState } from 'react';
import { Tabs } from '@ds/Design';

export default function Example() {
  const [tab, setTab] = useState('offen');
  return <Tabs label="Rechnungen" value={tab} onChange={setTab} items={[{ id: 'offen', label: 'Noch offene Rechnungen (4)' }, { id: 'bezahlt', label: 'Bereits bezahlte Rechnungen (31)' }, { id: 'alle', label: 'Alle Rechnungen' }]} />;
}
