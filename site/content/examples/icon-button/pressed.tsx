// title: Pressed tool and close button
// description: pressed keeps a tool on and announces it; CloseButton is the filled × of an own panel.
import { useState } from 'react';
import { CloseButton, IconButton } from '@ds/Design';
import { toast } from '@ds/toast';

export default function Example() {
  const [grid, setGrid] = useState(true);
  return (
    <div className="ds-actions--row">
      <IconButton icon="grid" label="Raster zeigen" pressed={grid} onClick={() => setGrid((g) => !g)} />
      <CloseButton label="Schliessen" onClick={() => toast('Geschlossen')} />
    </div>
  );
}
