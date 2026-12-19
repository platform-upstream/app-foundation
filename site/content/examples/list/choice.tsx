// title: Single choice
// description: Group choice makes the rows a radio group; each Row option shows a check at its end. A disabled option says why in its subtitle.
import { useState } from 'react';
import { Group, Row } from '@ds/Design';

export default function Example() {
  const [view, setView] = useState<string | null>('liste');
  return (
    <Group choice={{ value: view, onChange: setView, label: 'Ansicht' }}>
      <Row option="liste" title="Liste" subtitle="Zeilen untereinander" />
      <Row option="kacheln" title="Kacheln" subtitle="Bilder im Raster" />
      <Row option="tabelle" title="Tabelle" subtitle="Erst ab Tablet-Breite" disabled />
    </Group>
  );
}
