// title: SkeletonGroup while a list loads
// description: Rows of a lead chip and two lines, announced by label. The real rows replace them at the same height.
import { useState } from 'react';
import { Button, Group, IconChip, Row, SkeletonGroup } from '@ds/Design';

export default function Example() {
  const [loading, setLoading] = useState(true);
  return (
    <div className="ds-stack">
      <div className="ds-actions--row">
        <Button size="compact" onClick={() => setLoading((l) => !l)}>{loading ? 'Daten zeigen' : 'Laden zeigen'}</Button>
      </div>
      {loading ? <SkeletonGroup rows={3} label="Buchungen werden geladen" /> : (
        <Group>
          <Row lead={<IconChip icon="zap" color={4} />} title="Stromrechnung" subtitle="Energie" value="CHF 1’240.50" />
          <Row lead={<IconChip icon="house" color={2} />} title="Miete Projekt Nord" subtitle="Wohnen" value="CHF 2’100.00" />
          <Row lead={<IconChip icon="cart" color={6} />} title="Acme Markt" subtitle="Einkauf" value="CHF 84.60" />
        </Group>
      )}
    </div>
  );
}
