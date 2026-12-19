// title: State as a coloured dot only
import { Group, Row, Status } from '@ds/Design';

export default function Example() {
  return (
    <Group label="Rechnungen">
      <Row title="Stromrechnung" end={<Status tone="positive">{' '}</Status>} />
      <Row title="Internet" end={<Status tone="negative">{' '}</Status>} />
    </Group>
  );
}
