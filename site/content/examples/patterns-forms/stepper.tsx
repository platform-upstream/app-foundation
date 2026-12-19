// title: A count with a unit
// description: Months, portions or people take a Stepper at the row's end; the value is written with its unit.
import { useState } from 'react';
import { Group, Row, Stepper } from '@ds/Design';

export default function Example() {
  const [months, setMonths] = useState(12);
  return (
    <Group>
      <Row
        title="Laufzeit"
        subtitle="Monatliche Rate"
        end={<Stepper label="Laufzeit" value={months} min={1} max={60} onChange={setMonths} less="Ein Monat weniger" more="Ein Monat mehr" text={(v) => `${v} Mt.`} />}
      />
    </Group>
  );
}
