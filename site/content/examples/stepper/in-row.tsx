// title: In a section head and a row end
// description: The stepper fits a section head's action and a row's end.
import { useState } from 'react';
import { Group, Row, SectionHead, Stepper } from '@ds/Design';

export default function Example() {
  const [portions, setPortions] = useState(2);
  const [nights, setNights] = useState(3);
  return (
    <div>
      <SectionHead title="Zutaten" action={<Stepper label="Portionen" value={portions} min={1} max={12} onChange={setPortions} less="Eine Portion weniger" more="Eine Portion mehr" />} />
      <Group>
        <Row title="Mehl" value={`${portions * 125} g`} />
        <Row title="Übernachtungen" end={<Stepper label="Nächte" value={nights} min={1} max={14} onChange={setNights} less="Eine Nacht weniger" more="Eine Nacht mehr" />} />
      </Group>
    </div>
  );
}
