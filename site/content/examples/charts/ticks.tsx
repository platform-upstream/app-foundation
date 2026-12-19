// title: Ticks
// description: One bar per value, the last in full colour; picked marks the bar the value beside it reads out. Tap a day to pick it.
import { useState } from 'react';
import { Segment, Ticks } from '@ds/Design';

const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'] as const;
const RUNS = [3, 5, 2, 6, 4, 0, 5];

export default function Example() {
  const [day, setDay] = useState<string>('So');
  const picked = DAYS.indexOf(day as (typeof DAYS)[number]);
  return (
    <div className="ds-pane ds-stack">
      <p>{RUNS[picked] ?? 0} Läufe am {day}</p>
      <Ticks values={RUNS} tall picked={picked} />
      <Segment wide label="Tag" value={day} onChange={setDay} options={DAYS.map((d) => ({ value: d, label: d }))} />
      <Ticks values={[0, 1, 0, 0, 2, 0, 1]} tone="negative" />
    </div>
  );
}
