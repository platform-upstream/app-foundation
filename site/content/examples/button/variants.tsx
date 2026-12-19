// title: Variants
// description: The eight variants. primary once per region; secondary is the default.
import { Button } from '@ds/Design';

export default function Example() {
  return (
    <div className="ds-actions--row">
      <Button variant="primary">Speichern</Button>
      <Button>Abbrechen</Button>
      <Button variant="tinted">Als Fokus</Button>
      <Button variant="ink" icon="check">Erledigt</Button>
      <Button variant="quiet">Später</Button>
      <Button variant="text">Ändern</Button>
      <Button variant="danger">Löschen</Button>
      <Button variant="danger-quiet">Entfernen</Button>
    </div>
  );
}
