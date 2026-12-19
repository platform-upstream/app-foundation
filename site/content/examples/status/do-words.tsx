// title: State in words and colour
import { Group, Row, Status } from '@ds/Design';

export default function Example() {
  return (
    <Group label="Rechnungen">
      <Row title="Stromrechnung" end={<Status tone="positive">Bezahlt</Status>} />
      <Row title="Internet" end={<Status tone="negative">Überfällig</Status>} />
    </Group>
  );
}
