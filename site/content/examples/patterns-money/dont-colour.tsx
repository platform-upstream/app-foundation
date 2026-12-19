// title: Colour alone
import { Amount, Group, Row } from '@ds/Design';

export default function Example() {
  return (
    <Group label="Buchungen">
      <Row title="Bahnbillett" value={<Amount value={84.6} unit="CHF" tone="negative" />} />
      <Row title="Rückerstattung" value={<Amount value={84.6} unit="CHF" tone="positive" />} />
    </Group>
  );
}
