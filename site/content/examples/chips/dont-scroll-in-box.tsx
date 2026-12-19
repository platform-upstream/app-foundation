// title: A scrolling row in a box
import { useState } from 'react';
import { Chip, ChipRow } from '@ds/Design';

const DAYS = ['Mo', 'Di', 'Mi', 'Do', 'Fr', 'Sa', 'So'];

export default function Example() {
  const [days, setDays] = useState<string[]>(['Mo', 'Mi']);
  const toggle = (d: string) => setDays((xs) => (xs.includes(d) ? xs.filter((x) => x !== d) : [...xs, d]));
  return (
    <div className="ds-pane">
      <ChipRow label="Arbeitstage">
        {DAYS.map((d) => <Chip key={d} selected={days.includes(d)} onClick={() => toggle(d)}>{d}</Chip>)}
      </ChipRow>
    </div>
  );
}
