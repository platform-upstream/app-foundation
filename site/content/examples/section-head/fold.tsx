// title: Folding head with a total
// description: fold makes the title a button; the app shows or hides the group. total ends on the amount edge of the rows.
import { useState } from 'react';
import { Amount, Group, Row, SectionHead } from '@ds/Design';

export default function Example() {
  const [open, setOpen] = useState(true);
  return (
    <div>
      <SectionHead
        title="Letzte Buchungen"
        count={3}
        fold={{ open, onToggle: () => setOpen((o) => !o), controls: 'sh-fold-rows' }}
        total={<Amount value={-188.9} />}
        totalTone="negative"
      />
      {open && (
        <div id="sh-fold-rows">
          <Group>
            <Row title="Supermarkt Beispiel" subtitle="Lebensmittel" value={<Amount value={-84.6} />} />
            <Row title="Bahn" subtitle="Mobilität" value={<Amount value={-20.3} />} />
            <Row title="Apotheke Beispiel" subtitle="Gesundheit" value={<Amount value={-84} />} />
          </Group>
        </div>
      )}
    </div>
  );
}
