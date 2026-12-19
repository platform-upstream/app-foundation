// title: A count with its unit
import { useState } from 'react';
import { Stepper } from '@ds/Design';

export default function Example() {
  const [people, setPeople] = useState(2);
  return <Stepper label="Personen" value={people} min={1} max={8} onChange={setPeople} less="Eine Person weniger" more="Eine Person mehr" text={(v) => (v === 1 ? '1 Person' : `${v} Personen`)} />;
}
