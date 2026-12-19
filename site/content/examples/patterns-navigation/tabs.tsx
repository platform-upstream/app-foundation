// title: Views inside a page
// description: Tabs switch at once and start no page transition; the head and the search stay.
import { useState } from 'react';
import { Tabs } from '@ds/Design';

export default function Example() {
  const [view, setView] = useState('offen');
  return (
    <Tabs
      label="Ansicht"
      value={view}
      onChange={setView}
      items={[
        { id: 'offen', label: 'Offen', count: 4 },
        { id: 'erledigt', label: 'Erledigt', count: 12 },
        { id: 'alle', label: 'Alle' },
      ]}
    />
  );
}
