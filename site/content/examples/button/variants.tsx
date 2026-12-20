// title: Variants
// description: The eight variants, in rows by job: each row holds at most one filled button, as a region does. primary once per region; secondary is the default.
import { Button } from '@ds/Design';

export default function Example() {
  return (
    <div className="ds-stack">
      <div className="ds-actions--row">
        <Button variant="primary">Speichern</Button>
        <Button>Abbrechen</Button>
        <Button variant="quiet">Später</Button>
      </div>
      <div className="ds-actions--row">
        <Button variant="ink" icon="check">Erledigt</Button>
        <Button variant="tinted">Als Fokus</Button>
        <Button variant="text">Ändern</Button>
      </div>
      <div className="ds-actions--row">
        <Button variant="danger">Löschen</Button>
        <Button variant="danger-quiet">Entfernen</Button>
      </div>
    </div>
  );
}
