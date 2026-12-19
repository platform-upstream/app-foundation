// title: Delete with undo
// layout: open
import { toast } from '@ds/toast';
import { Button } from '@ds/Design';

export default function Example() {
  return (
    <div className="ds-stack">
      <div className="ds-actions--row">
        <Button variant="danger-quiet" icon="trash" onClick={() => toast('Entwurf gelöscht', { action: { label: 'Rückgängig', run: () => toast('Entwurf wiederhergestellt') } })}>Entwurf löschen</Button>
      </div>
      {/* What the press puts on screen (drawn here; the app only calls toast()) */}
      <div className="ds-toast" data-tone="info" inert><span>Entwurf gelöscht</span><button type="button">Rückgängig</button></div>
    </div>
  );
}
