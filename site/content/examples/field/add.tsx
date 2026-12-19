// title: AddField
// description: Enter or the button adds the trimmed text and empties the field; the button is off while the field is empty. optimistic takes the next entry at once.
import { useState } from 'react';
import { AddField, Group, Row } from '@ds/Design';

export default function Example() {
  const [items, setItems] = useState(['Milch', 'Brot']);
  return (
    <div className="ds-stack">
      <AddField label="Einkauf" placeholder="Was fehlt?" addLabel="Hinzufügen" optimistic onAdd={(text) => setItems((xs) => [...xs, text])} />
      <Group>
        {items.map((item, i) => <Row key={`${item}-${i}`} title={item} />)}
      </Group>
    </div>
  );
}
