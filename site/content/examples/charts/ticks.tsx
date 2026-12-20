// title: Ticks
// description: One bar per value, the last in full colour, beside the words that say it; picked marks the bar the words read out. Pick a day below.
import { useState } from 'react';
import { Group, Row, Segment, Ticks } from '@ds/Design';

const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'] as const;
const RUNS = [3, 5, 2, 6, 4, 0, 5];
const FAILS = [0, 1, 0, 0, 2, 0, 1];

export default function Example() {
  const [day, setDay] = useState<string>('So');
  const picked = DAYS.indexOf(day as (typeof DAYS)[number]);
  return (
    <div className="ds-stack">
      <Group label="Diese Woche">
        <Row title={`${RUNS[picked] ?? 0} Läufe`} subtitle={`am ${day}`} value={<Ticks values={RUNS} tall picked={picked} />} />
        <Row title="4 Fehler" subtitle="in 7 Tagen" value={<Ticks values={FAILS} tone="negative" />} />
      </Group>
      <Segment wide label="Tag" value={day} onChange={setDay} options={DAYS.map((d) => ({ value: d, label: d }))} />
    </div>
  );
}
