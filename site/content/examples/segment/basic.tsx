// title: Segment
// description: The thumb slides to the chosen option; the view changes at once.
import { useState } from 'react';
import { Segment } from '@ds/Design';

type Period = 'woche' | 'monat' | 'jahr';

export default function Example() {
  const [period, setPeriod] = useState<Period>('monat');
  return (
    <Segment<Period>
      label="Zeitraum"
      value={period}
      onChange={setPeriod}
      options={[{ value: 'woche', label: 'Woche' }, { value: 'monat', label: 'Monat' }, { value: 'jahr', label: 'Jahr' }]}
    />
  );
}
