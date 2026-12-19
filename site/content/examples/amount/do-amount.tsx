// title: The number through Amount
import { Amount, Group, Row } from '@ds/Design';

export default function Example() {
  return (
    <Group label="Fixkosten">
      <Row title="Miete" value={<Amount value={-1850} unit="CHF" />} />
      <Row title="Strom" value={<Amount value={-142.3} unit="CHF" />} />
    </Group>
  );
}
