// title: A noun and the total
import { Amount, Group, Row, SectionHead } from '@ds/Design';

export default function Example() {
  return (
    <div>
      <SectionHead title="Ausgaben" total={<Amount value={55612} decimals={0} unit="CHF" />} />
      <Group>
        <Row title="Wohnen" value={<Amount value={28400} decimals={0} unit="CHF" />} />
        <Row title="Energie" value={<Amount value={4210} decimals={0} unit="CHF" />} />
      </Group>
    </div>
  );
}
