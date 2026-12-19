// title: A busy button
// description: The spinner replaces the icon, the words and the width stay; a second press does nothing; the result arrives as a toast.
import { useState } from 'react';
import { Button } from '@ds/Design';
import { toast } from '@ds/toast';

export default function Example() {
  const [busy, setBusy] = useState(false);
  const send = () => {
    if (busy) return;
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      toast('Rechnung gesendet', { tone: 'success' });
    }, 1600);
  };
  return (
    <div className="ds-actions--row">
      <Button variant="primary" icon="send" busy={busy} onClick={send}>Rechnung senden</Button>
    </div>
  );
}
