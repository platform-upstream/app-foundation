// title: Check and toggle rows
// description: check is a task (the title is struck through when done); toggle switches an option on or off. The whole row is the target.
import { useState } from 'react';
import { Group, Row } from '@ds/Design';

export default function Example() {
  const [done, setDone] = useState({ beleg: true, frist: false });
  const [remind, setRemind] = useState(true);
  const [file, setFile] = useState(false);
  return (
    <div className="ds-stack">
      <Group label="Aufgaben">
        <Row title="Beleg hochladen" subtitle="Stromrechnung Dezember" check={{ checked: done.beleg, onChange: (c) => setDone((d) => ({ ...d, beleg: c })) }} />
        <Row title="Frist eintragen" subtitle="bis 31. März" check={{ checked: done.frist, onChange: (c) => setDone((d) => ({ ...d, frist: c })) }} />
      </Group>
      <Group label="Optionen">
        <Row title="Vor Fälligkeit erinnern" subtitle="3 Tage vorher" toggle={{ checked: remind, onChange: setRemind }} />
        <Row title="Automatisch ablegen" toggle={{ checked: file, onChange: setFile }} />
      </Group>
    </div>
  );
}
