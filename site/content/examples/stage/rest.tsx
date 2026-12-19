// title: Inspector with a resting state and two stops
// description: rest shows figures while nothing is chosen; a tap on a room swaps in its details. stops (below 900) makes the grab line a button between the medium and the large height.
import { useState } from 'react';
import { IconChip, Inspector, KeyValue, Stage, StageControls, StatBand, Button } from '@ds/Design';

const ROOMS = [
  { id: 'kueche', label: 'Küche', area: '14 m²' },
  { id: 'bad', label: 'Bad', area: '7 m²' },
];

export default function Example() {
  const [room, setRoom] = useState<string | null>(null);
  const picked = ROOMS.find((r) => r.id === room);
  return (
    <Stage label="Räume Projekt Nord">
      <svg viewBox="0 0 400 260" aria-hidden="true">
        <rect width="400" height="260" fillOpacity=".05" />
        <rect x="60" y="50" width="160" height="160" fillOpacity=".1" />
        <rect x="220" y="50" width="120" height="160" fillOpacity=".06" />
      </svg>
      <StageControls place="top">
        {ROOMS.map((r) => <Button key={r.id} size="compact" className="ds-float" onClick={() => setRoom(r.id)}>{r.label}</Button>)}
      </StageControls>
      <Inspector open={picked != null} onClose={() => setRoom(null)} lead={<IconChip icon="house" color={2} />}
        title={picked?.label ?? ''} subtitle={picked?.area} closeLabel="Schliessen"
        stops={{ grow: 'Panel vergrössern', shrink: 'Panel verkleinern' }}
        rest={{ label: 'Übersicht', children: <StatBand inline items={[{ label: 'Räume', value: '2' }, { label: 'Fläche', value: '21 m²' }]} /> }}>
        <KeyValue dense items={[{ label: 'Fläche', value: picked?.area ?? '' }, { label: 'Fenster', value: '2' }]} />
      </Inspector>
    </Stage>
  );
}
