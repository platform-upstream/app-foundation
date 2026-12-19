// title: Figures while they load
// description: StatBand loading keeps the band's height; the values land in place.
import { useState } from 'react';
import { Amount, Button, StatBand } from '@ds/Design';

export default function Example() {
  const [loading, setLoading] = useState(true);
  return (
    <div className="ds-stack">
      <div className="ds-actions--row">
        <Button size="compact" onClick={() => setLoading(!loading)}>{loading ? 'Daten zeigen' : 'Erneut laden'}</Button>
      </div>
      <StatBand
        loading={loading}
        items={[
          { label: 'Ausgaben', value: <Amount value={5561.2} unit="CHF" />, context: 'im Dezember' },
          { label: 'Einnahmen', value: <Amount value={8120} unit="CHF" />, context: 'im Dezember' },
        ]}
      />
    </div>
  );
}
