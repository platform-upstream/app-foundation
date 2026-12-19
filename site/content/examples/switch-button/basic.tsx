// title: Switch buttons
// description: The whole button switches; the switch at its end shows the state. size="compact" for a row end or tool row.
import { useState } from 'react';
import { SwitchButton } from '@ds/Design';

export default function Example() {
  const [furnished, setFurnished] = useState(true);
  const [lines, setLines] = useState(false);
  return (
    <div className="ds-actions--row">
      <SwitchButton checked={furnished} onChange={setFurnished}>Möbliert</SwitchButton>
      <SwitchButton checked={lines} onChange={setLines} size="compact">Leitungen</SwitchButton>
    </div>
  );
}
