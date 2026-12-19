// title: Bare selects in a filter row
// description: No label line, help or error; the label is spoken. Same height, border and chevron.
import { useState } from 'react';
import { Select } from '@ds/Design';

export default function Example() {
  const [room, setRoom] = useState('alle');
  const [kind, setKind] = useState('alle');
  return (
    <div className="ds-actions--row">
      <Select bare label="Raum" value={room} onChange={(e) => setRoom(e.target.value)}>
        <option value="alle">Alle Räume</option>
        <option value="kueche">Küche</option>
        <option value="bad">Bad</option>
      </Select>
      <Select bare label="Art" value={kind} onChange={(e) => setKind(e.target.value)}>
        <option value="alle">Alle Arten</option>
        <option value="foto">Fotos</option>
        <option value="plan">Pläne</option>
      </Select>
    </div>
  );
}
