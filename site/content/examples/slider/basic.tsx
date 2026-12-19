// title: Slider with a saved value
// description: onChange follows every move; onCommit runs once when the gesture ends, the place to save.
import { useState } from 'react';
import { Slider } from '@ds/Design';
import { toast } from '@ds/toast';

export default function Example() {
  const [share, setShare] = useState(50);
  return (
    <Slider
      label="Anteil für mich"
      value={share}
      min={0}
      max={100}
      step={5}
      onChange={setShare}
      onCommit={(v) => toast(`Gespeichert: ${v} %`)}
      format={(v) => `${v} %`}
      help={`${share} % der Ausgabe`}
    />
  );
}
