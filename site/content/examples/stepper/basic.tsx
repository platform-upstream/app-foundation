// title: Stepper with a unit
// description: text writes the value with its unit; the buttons turn off at min and max.
import { useState } from 'react';
import { Stepper } from '@ds/Design';

export default function Example() {
  const [count, setCount] = useState(4);
  return (
    <Stepper label="Portionen" value={count} min={1} max={12} onChange={setCount} less="Eine Portion weniger" more="Eine Portion mehr" text={(v) => (v === 1 ? '1 Portion' : `${v} Portionen`)} />
  );
}
