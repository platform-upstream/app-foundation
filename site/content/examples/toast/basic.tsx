// title: toast() after an action
// description: One call from anywhere: a plain report, one with a second line, an error (role alert, stays longer). The app mounts <Toasts> once.
import { toast } from '@ds/toast';
import { Button } from '@ds/Design';

export default function Example() {
  return (
    <div className="ds-actions--row">
      <Button onClick={() => toast('Gespeichert')}>Speichern</Button>
      <Button onClick={() => toast('Rechnung gesendet', { tone: 'success', detail: 'An Anna Muster' })}>Senden</Button>
      <Button onClick={() => toast('Konnte nicht laden', { tone: 'error', detail: 'Der Server antwortet nicht.' })}>Fehler zeigen</Button>
    </div>
  );
}
