// title: A list that folds
// description: With flush the rows of a Group stand directly in the box, edge to edge.
import { Disclosure, Group, Row } from '@ds/Design';

export default function Example() {
  return (
    <Disclosure title="Montag" summary="2 Aufgaben" flush defaultOpen>
      <Group label="Montag">
        <Row title="Fenster putzen" subtitle="Wohnzimmer" onClick={() => undefined} />
        <Row title="Herd reinigen" subtitle="Küche" onClick={() => undefined} />
      </Group>
    </Disclosure>
  );
}
