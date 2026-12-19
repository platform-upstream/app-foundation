// title: KiPlace while the AI works and when it is done
// description: busy shows the light edge and busyText; done, the children stay as the way in. The button only toggles the demo state.
import { useState } from 'react';
import { Button, KiPlace } from '@ds/Design';

export default function Example() {
  const [busy, setBusy] = useState(true);
  return (
    <div className="ds-stack">
      <KiPlace busy={busy} busyText={busy ? 'Paper liest 3 neue Dokumente …' : undefined} onClick={() => setBusy(false)}>3 Vorschläge zum Ablegen</KiPlace>
      <div className="ds-actions--row">
        <Button size="compact" onClick={() => setBusy((b) => !b)}>{busy ? 'Fertig zeigen' : 'Arbeit zeigen'}</Button>
      </div>
    </div>
  );
}
