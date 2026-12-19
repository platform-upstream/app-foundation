// title: Form actions in a ButtonRow
// description: On a phone the buttons share the width; from the tablet on they stand at the end, as wide as their words.
import { Button, ButtonRow } from '@ds/Design';

export default function Example() {
  return (
    <ButtonRow>
      <Button>Abbrechen</Button>
      <Button variant="primary">Speichern</Button>
    </ButtonRow>
  );
}
