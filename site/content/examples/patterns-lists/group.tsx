// title: A section head and its box
// description: The head names the box and carries the count and the sum; rows share one text edge and one amount edge.
import { Amount, Group, IconChip, Row, SectionHead } from '@ds/Design';

export default function Example() {
  return (
    <div>
      <SectionHead title="Offene Rechnungen" count={3} total={<Amount value={1916.4} unit="CHF" />} />
      <Group>
        <Row lead={<IconChip icon="zap" color={2} />} title="Stromrechnung" subtitle="Fällig am 31. Dez." value={<Amount value={1240.5} unit="CHF" />} href="#strom" />
        <Row lead={<IconChip icon="house" color={1} />} title="Nebenkosten" subtitle="Fällig am 15. Jan." value={<Amount value={480} unit="CHF" />} href="#nebenkosten" />
        <Row lead={<IconChip icon="tv" color={5} />} title="Radio und TV" subtitle="Fällig am 31. Jan." value={<Amount value={195.9} unit="CHF" />} href="#tv" />
      </Group>
    </div>
  );
}
