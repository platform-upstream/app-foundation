// title: The row at the top of the More sheet
// description: Bold with a dot while an update with features is unseen; the newest title under it.
import { Group, IconChip, Row } from '@ds/Design';

export default function Example() {
  return (
    <Group label="Neuigkeiten">
      <Row title="Neu in Touren" subtitle="Höhenprofil und Karten fürs Funkloch" lead={<IconChip icon="gift" color="accent" />} unread chevron onClick={() => {}} />
    </Group>
  );
}
