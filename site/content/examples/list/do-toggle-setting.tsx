// title: An option as a toggle
import { useState } from 'react';
import { Group, Row } from '@ds/Design';

export default function Example() {
  const [on, setOn] = useState(true);
  return (
    <Group label="Optionen">
      <Row title="Vor Fälligkeit erinnern" subtitle="3 Tage vorher" toggle={{ checked: on, onChange: setOn }} />
    </Group>
  );
}
