// title: Many changes at once
// description: Grouped by the new category; the unsure one stands apart and is not chosen.
import { useState } from 'react';
import { Button } from '@ds/Design';
import { ChangeList, sureChanges, type Change } from '@ds/DesignAi';

const CHANGES: Change[] = [
  { id: 'a', title: 'Acme Markt', value: '−84.60', from: 'Sonstiges', to: 'Lebensmittel', reason: '14 frühere Buchungen gleich' },
  { id: 'b', title: 'Hofladen Beispiel', value: '−31.20', from: 'Sonstiges', to: 'Lebensmittel', reason: '3 frühere Buchungen gleich' },
  { id: 'c', title: 'Kartenzahlung 4711', value: '−49.00', from: 'Sonstiges', to: 'Freizeit', reason: 'Nur der Betrag passt', unsure: true },
];

export default function Example() {
  const [selected, setSelected] = useState(() => sureChanges(CHANGES));
  return (
    <div className="ds-stack">
      <ChangeList changes={CHANGES} selected={selected} onChange={setSelected} />
      <Button variant="primary" disabled={selected.size === 0}>{selected.size === 1 ? '1 Änderung übernehmen' : `${selected.size} Änderungen übernehmen`}</Button>
    </div>
  );
}
