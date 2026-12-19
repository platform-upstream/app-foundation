// title: Also on long press and right click
// description: target wires the same menu to an element: long press on touch, right click, Shift+F10 and the menu key. The ⋯ button stays as the visible way in.
import { useRef, useState } from 'react';
import { ContextMenu } from '@ds/Design';

export default function Example() {
  const card = useRef<HTMLDivElement>(null);
  const [state, setState] = useState('Offen');
  return (
    <div ref={card} className="ds-pane" tabIndex={0} aria-label="Stromrechnung März">
      <div className="ds-actions--row">
        <span>Stromrechnung März · CHF 1’240.50 · {state}</span>
        <ContextMenu label="Aktionen für Stromrechnung März" target={card} groups={[
          [
            { label: 'Als bezahlt markieren', icon: 'check', onSelect: () => setState('Bezahlt') },
            { label: 'Erinnern', icon: 'bell', onSelect: () => setState('Erinnerung gesetzt') },
          ],
          [{ label: 'Löschen', icon: 'trash', tone: 'negative', onSelect: () => setState('Gelöscht') }],
        ]} />
      </div>
    </div>
  );
}
