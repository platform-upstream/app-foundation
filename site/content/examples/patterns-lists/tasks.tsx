// title: Tasks and options
// description: Row check is a task (struck through when done); Row toggle turns an option on or off. Ticking keeps the row where it is.
import { useState } from 'react';
import { Group, Row, SectionHead } from '@ds/Design';

export default function Example() {
  const [done, setDone] = useState<Record<string, boolean>>({ offerte: true });
  const [remind, setRemind] = useState(true);
  const tick = (id: string) => (checked: boolean) => setDone({ ...done, [id]: checked });
  return (
    <div>
      <SectionHead title="Projekt Nord" count={3} />
      <Group>
        <Row title="Offerte einholen" check={{ checked: !!done.offerte, onChange: tick('offerte') }} />
        <Row title="Termin mit Anna Muster" subtitle="Dienstag, 14:00" check={{ checked: !!done.termin, onChange: tick('termin') }} />
        <Row title="Pläne ablegen" check={{ checked: !!done.plaene, onChange: tick('plaene') }} />
      </Group>
      <Group>
        <Row title="Erinnern vor Fälligkeit" subtitle="3 Tage vorher" toggle={{ checked: remind, onChange: setRemind }} />
      </Group>
    </div>
  );
}
