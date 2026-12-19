// title: Amounts in a list
// description: Every figure is an Amount on the amount edge: spending with a real minus, income with a plus and the positive tone. The head carries the sum, written the same way; the currency stands once.
import { Amount, Group, IconChip, Row, SectionHead } from '@ds/Design';

export default function Example() {
  return (
    <div>
      <SectionHead title="Dezember" count={4} total={<Amount value={2462.85} unit="CHF" tone="positive" signed />} />
      <Group>
        <Row lead={<IconChip icon="wallet" color="accent" />} title="Lohn" subtitle="Acme AG" value={<Amount value={6200} tone="positive" signed />} />
        <Row lead={<IconChip icon="house" color={1} />} title="Miete" subtitle="Anna Muster" value={<Amount value={-2100} />} />
        <Row lead={<IconChip icon="zap" color={2} />} title="Stromrechnung" subtitle="Acme Energie" value={<Amount value={-1240.5} />} />
        <Row lead={<IconChip icon="plane" color={4} />} title="Hotel Lissabon" subtitle="Ferien" value={<Amount value={-396.65} alt="−420.00 €" />} />
      </Group>
    </div>
  );
}
