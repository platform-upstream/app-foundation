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

// What each view lists (a few rows each, as the app would show them)
const ROWS: Record<string, { title: string; subtitle: string; value: string }[]> = {
  alle: [{ title: 'Lohn Dezember', subtitle: 'Acme AG', value: "+6'250.00" }, { title: 'Miete', subtitle: 'Dauerauftrag', value: "−1'850.00" }, { title: 'Bahnbillett', subtitle: 'SBB', value: '−84.60' }],
  ein: [{ title: 'Lohn Dezember', subtitle: 'Acme AG', value: "+6'250.00" }],
  aus: [{ title: 'Miete', subtitle: 'Dauerauftrag', value: "−1'850.00" }, { title: 'Bahnbillett', subtitle: 'SBB', value: '−84.60' }],
  fix: [{ title: 'Miete', subtitle: 'Dauerauftrag', value: "−1'850.00" }],
  steuer: [{ title: 'Steuerrate Dezember', subtitle: 'Kanton', value: '−640.00' }],
  plan: [{ title: 'Ferien Sommer', subtitle: 'Sparziel', value: "2'400.00" }],
};

export default function Example() {
  const [tab, setTab] = useState('alle');
  return (
    <div>
      <Tabs label="Sichten" idBase="buchungen" value={tab} onChange={setTab} items={TABS} />
      <div role="tabpanel" aria-labelledby={`buchungen-${tab}`}>
        <Group>
          {(ROWS[tab] ?? ROWS.alle ?? []).map((r) => <Row key={r.title} title={r.title} subtitle={r.subtitle} value={r.value} />)}
        </Group>
      </div>
    </div>
  );
}
