// title: Also on long press and right click
// description: target wires the same menu to an element: long press on touch, right click, Shift+F10 and the menu key. The ⋯ button stays as the visible way in.
import { useRef, useState } from 'react';
import { Amount, ContextMenu, Group, Row } from '@ds/Design';

export default function Example() {
  const card = useRef<HTMLDivElement>(null);
  const [state, setState] = useState('Offen');
  const menu = (
    <ContextMenu label="Aktionen für Stromrechnung März" target={card} groups={[
      [
        { label: 'Als bezahlt markieren', icon: 'check', onSelect: () => setState('Bezahlt') },
        { label: 'Erinnern', icon: 'bell', onSelect: () => setState('Erinnerung gesetzt') },
      ],
      [{ label: 'Löschen', icon: 'trash', tone: 'negative', onSelect: () => setState('Gelöscht') }],
    ]} />
  );
  return (
    <div ref={card} tabIndex={0} aria-label="Stromrechnung März">
      <Group label="Rechnung">
        <Row title="Stromrechnung März" subtitle={state} value={<Amount value={-1240.5} />} endAction={menu} />
      </Group>
    </div>
  );
}
