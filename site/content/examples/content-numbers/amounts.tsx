// title: Amounts
// description: Apostrophe grouping, a real minus, a currency code before the number, a symbol after it.
import { Amount, Group, Row } from '@ds/Design';

export default function Example() {
  return (
    <Group>
      <Row title="Kontostand" value={<Amount value={81446.2} unit="CHF" />} />
      <Row title="Bahnbillett" value={<Amount value={-84.6} unit="CHF" />} />
      <Row title="Gutschrift" value={<Amount value={1240.5} unit="CHF" tone="positive" signed />} />
      <Row title="Hotel in Lyon" value={<Amount value={84.6} unit="€" />} />
      <Row title="Aufgaben" value={<Amount value={12} decimals={0} unit="offen" />} />
    </Group>
  );
}
