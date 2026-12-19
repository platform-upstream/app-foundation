// title: Sections with titles and a checked choice
// description: sections replaces groups; an entry with checked becomes a menuitemradio with a check before the chosen one.
import { useState } from 'react';
import { ContextMenu } from '@ds/Design';

const ORDERS = [
  { id: 'neu', label: 'Neueste zuerst' },
  { id: 'alt', label: 'Älteste zuerst' },
  { id: 'betrag', label: 'Betrag' },
];

export default function Example() {
  const [order, setOrder] = useState('neu');
  return (
    <div className="ds-actions--row">
      <ContextMenu label="Sortieren und Ansicht" sections={[
        { title: 'Sortieren nach', items: ORDERS.map((o) => ({ label: o.label, checked: order === o.id, onSelect: () => setOrder(o.id) })) },
        { items: [{ label: 'Als Tabelle zeigen', icon: 'grid', onSelect: () => undefined }] },
      ]} />
    </div>
  );
}
