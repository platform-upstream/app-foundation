// title: Actions, end button and check button
// description: actions puts text actions on a line under the row; endAction is one small button beside it; checkButton is a round check of its own while the row still opens.
import { useState } from 'react';
import { Button, Group, PageLead, Row, Stamp, TextAction } from '@ds/Design';
import { toast } from '@ds/toast';

export default function Example() {
  const [done, setDone] = useState(false);
  return (
    <Group label="Eingang">
      <Row
        title="Stromrechnung Dezember"
        subtitle={['12.12.', 'Energie Nord']}
        lead={<PageLead />}
        onClick={() => toast('Dokument')}
        actions={<><TextAction onClick={() => toast('Bezahlt')}>Bezahlt</TextAction><TextAction muted onClick={() => toast('Ausgeblendet')}>Nicht für mich</TextAction></>}
      />
      <Row
        title="Mietvertrag Nachtrag"
        subtitle={['11.12.', 'Projekt Nord']}
        lead={<PageLead />}
        onClick={() => toast('Dokument')}
        endAction={<Button size="small" onClick={() => toast('Abgelegt')}>Ablegen</Button>}
      />
      <Row
        title="Steuererklärung abgeben"
        subtitle="bis 31. März"
        checkButton={{ done, onToggle: setDone, label: 'Steuererklärung erledigt', ring: 'warning' }}
        tags={<Stamp tone="warning">Frist</Stamp>}
        onClick={() => toast('Aufgabe')}
      />
    </Group>
  );
}
