// title: A single choice that wraps
// description: single makes the row a radiogroup; wrap breaks it into lines inside a box.
import { useState } from 'react';
import { Chip, ChipRow } from '@ds/Design';

export default function Example() {
  const [size, setSize] = useState('mittel');
  return (
    <div className="ds-pane">
      <ChipRow label="Grösse" wrap single>
        {['klein', 'mittel', 'gross', 'sehr gross'].map((v) => <Chip key={v} selected={size === v} onClick={() => setSize(v)}>{v}</Chip>)}
      </ChipRow>
    </div>
  );
}
