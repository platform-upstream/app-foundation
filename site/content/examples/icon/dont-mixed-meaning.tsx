// title: A new glyph for each bill
import { Group, IconChip, Row, Amount } from '@ds/Design';

export default function Example() {
  return (
    <Group label="Rechnungen">
      <Row lead={<IconChip icon="receipt" color={3} />} title="Stromrechnung" subtitle="31. Dez." value={<Amount value={-142.3} />} />
      <Row lead={<IconChip icon="file" color={1} />} title="Zahnarzt" subtitle="8. Jan." value={<Amount value={-86} />} />
      <Row lead={<IconChip icon="fileCheck" color={6} />} title="Versicherung" subtitle="15. Jan." value={<Amount value={-312.4} />} />
    </Group>
  );
}
