// title: Outline chips everywhere
import { Amount, Group, IconChip, Row } from '@ds/Design';

export default function Example() {
  return (
    <Group label="Ausgaben">
      <Row title="Miete" subtitle="bezahlt" lead={<IconChip icon="house" color={6} outline />} value={<Amount value={-1850} />} />
      <Row title="Strom" subtitle="bezahlt" lead={<IconChip icon="zap" color={3} outline />} value={<Amount value={-142.3} />} />
      <Row title="Versicherung" subtitle="geplant" lead={<IconChip icon="shield" color="neutral" outline />} value={<Amount value={-412.3} />} />
    </Group>
  );
}
