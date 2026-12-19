// title: The number as a string
import { Group, Row } from '@ds/Design';

export default function Example() {
  return (
    <Group label="Fixkosten">
      <Row title="Miete" value="-1850 CHF" />
      <Row title="Strom" value="-142.3 CHF" />
    </Group>
  );
}
