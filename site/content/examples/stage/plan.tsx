// title: Stage with floating controls and an Inspector
// description: The picture fills the stage; controls float at the top and the bottom on their own opaque surface. Details opens the Inspector: at the bottom on a phone, a card at the right from 900.
import { useState } from 'react';
import { Inspector, KeyValue, Segment, Stage, StageControls, SwitchButton, Button } from '@ds/Design';

export default function Example() {
  const [floor, setFloor] = useState('eg');
  const [light, setLight] = useState(true);
  const [open, setOpen] = useState(false);
  return (
    <Stage label="Grundriss Projekt Nord">
      <svg viewBox="0 0 400 260" aria-hidden="true">
        <rect width="400" height="260" fillOpacity=".05" />
        <rect x="40" y="40" width="200" height="180" fillOpacity=".08" />
        <rect x="240" y="40" width="120" height="100" fillOpacity=".12" />
        <rect x="240" y="140" width="120" height="80" fillOpacity=".06" />
      </svg>
      <StageControls place="top">
        <Segment floating label="Geschoss" value={floor} onChange={setFloor} options={[{ value: 'eg', label: 'EG' }, { value: 'og', label: 'OG' }, { value: 'ug', label: 'UG' }]} />
      </StageControls>
      <StageControls place="bottom">
        <SwitchButton floating checked={light} onChange={setLight} icon="sun">Licht</SwitchButton>
        <Button size="compact" className="ds-float" onClick={() => setOpen(true)}>Details</Button>
      </StageControls>
      <Inspector open={open} onClose={() => setOpen(false)} title="Küche" subtitle={`Geschoss ${floor.toUpperCase()}`} closeLabel="Schliessen">
        <KeyValue dense items={[{ label: 'Fläche', value: '14 m²' }, { label: 'Stromkreis', value: 'F12' }]} />
      </Inspector>
    </Stage>
  );
}
