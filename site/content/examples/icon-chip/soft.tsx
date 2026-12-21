// title: Soft chips in a long list
// description: The colour thin and the icon in its dark tone, so the titles lead where many tiles stand under each other.
import { Group, IconChip, Row } from '@ds/Design';

export default function Example() {
  return (
    <Group label="Agenda">
      <Row title="Zahnarzt" subtitle={['Fr 09:30', 'Praxis Beispiel']} lead={<IconChip icon="heart" color={4} soft />} />
      <Row title="Paket abholen" subtitle={['Fr 16:00', 'Post Beispielstrasse']} lead={<IconChip icon="basket" color={2} soft />} />
      <Row title="Elternabend" subtitle={['Mo 19:00', 'Schule Beispiel']} lead={<IconChip icon="users" color={5} soft />} />
      <Row title="Heizung entlüften" subtitle="Haus" lead={<IconChip icon="flame" color={3} soft />} />
    </Group>
  );
}
