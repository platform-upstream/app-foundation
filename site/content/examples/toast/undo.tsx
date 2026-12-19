// title: Delete at once, undo in the toast
// description: The row goes at once; the toast's action puts it back. An action keeps the toast 7 s and dismisses it before it runs.
import { useState } from 'react';
import { toast } from '@ds/toast';
import { Group, Row, IconButton } from '@ds/Design';

const START = ['Stromrechnung März', 'Mietvertrag Projekt Nord', 'Offerte Acme'];

export default function Example() {
  const [items, setItems] = useState(START);
  const remove = (title: string) => {
    const before = items;
    setItems(items.filter((t) => t !== title));
    toast(`«${title}» gelöscht`, { action: { label: 'Rückgängig', run: () => setItems(before) } });
  };
  return (
    <Group>
      {items.map((t) => (
        <Row key={t} title={t} endAction={<IconButton icon="trash" label={`${t} löschen`} onClick={() => remove(t)} />} />
      ))}
      {items.length === 0 && <Row title="Alles gelöscht" subtitle="Rückgängig im Toast" />}
    </Group>
  );
}
