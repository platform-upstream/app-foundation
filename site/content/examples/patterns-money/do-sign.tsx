// title: Sign and colour together
import { Amount, Group, Row } from '@ds/Design';

export default function Example() {
  return (
    <Group label="Buchungen">
      <Row title="Bahnbillett" value={<Amount value={-84.6} unit="CHF" />} />
      <Row title="Rückerstattung" value={<Amount value={84.6} unit="CHF" tone="positive" signed />} />
    </Group>
  );
}
