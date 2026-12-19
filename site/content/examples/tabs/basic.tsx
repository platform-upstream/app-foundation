// title: Tabs with a panel
// description: A tablist with arrow keys; the app renders the panel with role="tabpanel" and the tab's id.
import { useState } from 'react';
import { Group, Row, Tabs } from '@ds/Design';

const TABS = [
  { id: 'alle', label: 'Alle', count: 128 },
  { id: 'ein', label: 'Einnahmen' },
  { id: 'aus', label: 'Ausgaben' },
  { id: 'fix', label: 'Fixkosten' },
  { id: 'steuer', label: 'Steuern' },
  { id: 'plan', label: 'Plan' },
];

export default function Example() {
  const [tab, setTab] = useState('alle');
  return (
    <div>
      <Tabs label="Sichten" idBase="buchungen" value={tab} onChange={setTab} items={TABS} />
      <div role="tabpanel" aria-labelledby={`buchungen-${tab}`}>
        <Group>
          <Row title={`Ansicht ${TABS.find((t) => t.id === tab)?.label ?? ''}`} subtitle="Die Liste wechselt sofort." />
        </Group>
      </div>
    </div>
  );
}
