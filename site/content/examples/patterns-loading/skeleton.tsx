// title: Skeleton at the final size
// description: The first load shows grey rows as tall as the real ones; nothing under them moves when the data comes.
import { useState } from 'react';
import { Amount, Button, Group, Row, SectionHead, SkeletonGroup } from '@ds/Design';

export default function Example() {
  const [loading, setLoading] = useState(true);
  return (
    <div className="ds-stack">
      <div className="ds-actions--row">
        <Button size="compact" onClick={() => setLoading(!loading)}>{loading ? 'Daten zeigen' : 'Erneut laden'}</Button>
      </div>
      <div>
        <SectionHead title="Letzte Buchungen" />
        {loading ? (
          <SkeletonGroup rows={3} label="Buchungen werden geladen" />
        ) : (
          <Group>
            <Row title="Stromrechnung" subtitle="Energie" value={<Amount value={-1240.5} unit="CHF" />} />
            <Row title="Gutschrift Projekt Nord" subtitle="Einnahmen" value={<Amount value={3200} unit="CHF" tone="positive" signed />} />
            <Row title="Bahnbillett" subtitle="Mobilität" value={<Amount value={-84.6} unit="CHF" />} />
          </Group>
        )}
      </div>
    </div>
  );
}
