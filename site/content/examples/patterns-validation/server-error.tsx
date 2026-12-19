// title: A server error at its field
// description: The server's answer becomes a sentence at the field it concerns; a failure without a field comes as an error toast with a way to try again.
import { useState } from 'react';
import { Button, ButtonRow, Field } from '@ds/Design';
import { toast } from '@ds/toast';

export default function Example() {
  const [iban, setIban] = useState('CH00 0000 0000 0000 0000 0');
  const [error, setError] = useState<string | undefined>();
  const [busy, setBusy] = useState(false);
  const save = () => {
    if (busy) return;
    setBusy(true);
    setTimeout(() => {
      setBusy(false);
      // The server answered 422 {"field":"iban","code":"unknown_bank"}: the app writes the sentence
      setError('Zu dieser IBAN kennt die Beispielbank kein Konto. Bitte mit der Rechnung vergleichen.');
    }, 900);
  };
  const saveOffline = () => toast('Konnte nicht speichern', { tone: 'error', detail: 'Keine Verbindung zum Server.', action: { label: 'Erneut versuchen', run: save } });
  return (
    <div className="ds-stack">
      <Field label="IBAN" value={iban} onChange={(e) => { setIban(e.target.value); setError(undefined); }} autoComplete="off" spellCheck={false} error={error} />
      <ButtonRow>
        <Button onClick={saveOffline}>Ohne Verbindung speichern</Button>
        <Button variant="primary" icon="check" busy={busy} onClick={save}>Speichern</Button>
      </ButtonRow>
    </div>
  );
}
