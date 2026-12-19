// title: Menu at a ⋯ button
// description: Groups are parted by a line; the destructive entry stands last, in red. A pick closes the menu and runs onSelect. Shown open under its button here.
// layout: open
import { useState } from 'react';
import { ContextMenu, SectionHead } from '@ds/Design';

export default function Example() {
  const [last, setLast] = useState('–');
  return (
    <div className="ds-stack">
      <SectionHead title="Projekt Nord" count={14} action={
        <ContextMenu label="Aktionen für Projekt Nord" groups={[
          [
            { label: 'Teilen', icon: 'share', onSelect: () => setLast('Teilen') },
            { label: 'Umbenennen', icon: 'pencil', onSelect: () => setLast('Umbenennen') },
            { label: 'Archivieren', icon: 'archive', onSelect: () => setLast('Archivieren') },
          ],
          [{ label: 'Löschen', icon: 'trash', tone: 'negative', onSelect: () => setLast('Löschen') }],
        ]} />
      } />
      {last !== '–' && <p className="ds-muted">{last} gewählt</p>}
    </div>
  );
}
