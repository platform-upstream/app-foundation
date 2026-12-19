// title: Delete with undo
import { toast } from '@ds/toast';
import { Button } from '@ds/Design';

export default function Example() {
  return (
    <div className="ds-actions--row">
      <Button variant="danger-quiet" icon="trash" onClick={() => toast('Entwurf gelöscht', { action: { label: 'Rückgängig', run: () => toast('Entwurf wiederhergestellt') } })}>Entwurf löschen</Button>
    </div>
  );
}
