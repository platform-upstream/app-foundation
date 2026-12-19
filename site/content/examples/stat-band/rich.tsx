// title: Icons, charts, a link and an action
// description: icon before the label, aside for a small chart, href or onClick opens the figure's list, action is one control beside it; loading keeps the band's height.
import { useState } from 'react';
import { Button, Spark, StatBand, Ticks } from '@ds/Design';
import { toast } from '@ds/toast';

export default function Example() {
  const [loading, setLoading] = useState(false);
  const reload = () => {
    setLoading(true);
    setTimeout(() => setLoading(false), 1600);
  };
  return (
    <div className="ds-stack">
      <StatBand
        loading={loading}
        items={[
          { label: 'Läufe', icon: 'refresh', value: '42', context: 'heute', aside: <Ticks values={[3, 5, 2, 6, 4, 7, 5]} />, onClick: () => toast('Läufe') },
          { label: 'Vorfälle', icon: 'alert', value: '0', context: 'offen · 0 in 7 Tagen', aside: <Ticks values={[0, 1, 0, 0, 2, 0, 0]} /> },
          { label: 'Speicher', icon: 'database', value: '71 %', delta: '+3 % seit gestern', deltaTone: 'negative', aside: <Spark values={[52, 60, 58, 66, 71]} />, action: <Button size="small" onClick={() => toast('Geleert')}>Leeren</Button>, wide: true },
        ]}
      />
      <div className="ds-actions--row">
        <Button size="compact" icon="refresh" busy={loading} onClick={reload}>Neu laden</Button>
      </div>
    </div>
  );
}
