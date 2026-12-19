// title: In a section head and a row end
// description: The stepper fits a section head's action and a row's end.
import { useState } from 'react';
import { Group, Row, SectionHead, Stepper } from '@ds/Design';

export default function Example() {
  const [portions, setPortions] = useState(2);
  const [eggs, setEggs] = useState(2);
  return (
    <div>
      <SectionHead title="Zutaten" action={<Stepper label="Portionen" text={(n) => `${n} Port.`} value={portions} min={1} max={12} onChange={setPortions} less="Eine Portion weniger" more="Eine Portion mehr" />} />
      <Group>
        <Row title="Mehl" value={`${portions * 125} g`} />
        <Row title="Eier" end={<Stepper label="Eier" value={eggs} min={0} max={12} onChange={setEggs} less="Ein Ei weniger" more="Ein Ei mehr" />} />
      </Group>
    </div>
  );
}
