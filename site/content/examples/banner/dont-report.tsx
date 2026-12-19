// title: A banner as a report of an action
import { Banner, Group, Row } from '@ds/Design';

export default function Example() {
  return (
    <div>
      <Banner tone="positive">Gespeichert.</Banner>
      <Banner tone="positive">Rechnung gesendet.</Banner>
      <Group>
        <Row title="Stromrechnung März" value="CHF 1’240.50" />
      </Group>
    </div>
  );
}
