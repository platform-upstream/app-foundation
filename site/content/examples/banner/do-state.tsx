// title: A lasting state above the list it concerns
import { Banner, Group, Row } from '@ds/Design';

export default function Example() {
  return (
    <div>
      <Banner tone="warning">Offline. Die Liste zeigt den Stand von 08:14.</Banner>
      <Group>
        <Row title="Stromrechnung März" value="CHF 1’240.50" />
        <Row title="Offerte Acme" value="CHF 380.00" />
      </Group>
    </div>
  );
}
