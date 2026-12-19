// title: Multiple choice
// description: Row select is a checkbox with the check at its end; the lead stays and a chosen title is not struck through.
import { useState } from 'react';
import { Group, IconChip, Row } from '@ds/Design';

const CATEGORIES = [
  { id: 'essen', label: 'Lebensmittel', icon: 'basket', color: 3 },
  { id: 'mobil', label: 'Mobilität', icon: 'ticket', color: 4 },
  { id: 'wohnen', label: 'Wohnen', icon: 'house', color: 6 },
] as const;

export default function Example() {
  const [picked, setPicked] = useState<string[]>(['essen']);
  const flip = (id: string) => setPicked((p) => (p.includes(id) ? p.filter((x) => x !== id) : [...p, id]));
  return (
    <Group label="Kategorien">
      {CATEGORIES.map((c) => (
        <Row key={c.id} lead={<IconChip icon={c.icon} color={c.color} />} title={c.label} select={{ selected: picked.includes(c.id), onChange: () => flip(c.id) }} />
      ))}
    </Group>
  );
}
