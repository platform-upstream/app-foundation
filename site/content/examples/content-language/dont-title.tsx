// title: A sentence as a title
import { Amount, Group, Row, SectionHead } from '@ds/Design';

export default function Example() {
  return (
    <div>
      <SectionHead title="Deine Ausgaben auf einen Blick!" />
      <Group>
        <Row title="Wohnen" value={<Amount value={28400} decimals={0} unit="CHF" />} />
        <Row title="Energie" value={<Amount value={4210} decimals={0} unit="CHF" />} />
      </Group>
    </div>
  );
}
