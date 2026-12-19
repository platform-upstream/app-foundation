// title: Act at once, undo in the toast
// description: Archiving is reversible: the row goes at once and the toast names it and offers Rückgängig for 7 s. No question first.
import { useState } from 'react';
import { toast } from '@ds/toast';
import { Group, IconButton, Row, SectionHead } from '@ds/Design';

const START = ['Offerte Acme', 'Stromrechnung November', 'Mietvertrag Projekt Nord'];

export default function Example() {
  const [items, setItems] = useState(START);
  const archive = (title: string) => {
    const before = items;
    setItems(items.filter((t) => t !== title));
    toast(`«${title}» archiviert`, { action: { label: 'Rückgängig', run: () => setItems(before) } });
  };
  return (
    <div>
      <SectionHead title="Eingang" count={items.length} />
      <Group>
        {items.map((t) => (
          <Row key={t} title={t} endAction={<IconButton icon="archive" label={`${t} archivieren`} onClick={() => archive(t)} />} />
        ))}
        {items.length === 0 && <Row title="Alles archiviert" subtitle="Rückgängig im Toast" />}
      </Group>
    </div>
  );
}
