// title: Sizes, icon and busy
// description: The default height for page heads and forms; compact and small inside lists, heads and tiles. busy keeps the width.
import { useState } from 'react';
import { Button } from '@ds/Design';

export default function Example() {
  const [busy, setBusy] = useState(false);
  const send = () => {
    setBusy(true);
    setTimeout(() => setBusy(false), 1600);
  };
  return (
    <div className="ds-actions--row">
      <Button variant="primary" icon="send" busy={busy} onClick={send}>Senden</Button>
      <Button size="compact" icon="plus">Neu</Button>
      <Button size="small">Bezahlt</Button>
    </div>
  );
}
