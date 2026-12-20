// title: The thing and the place
import { Group, IconChip, Row } from '@ds/Design';

export default function Example() {
  return (
    <Group label="Neuerungen">
      <Row title="Karten fürs Funkloch" subtitle="Lade die Karte einer Tour vorab aufs Handy und sieh vorher, wie viel Platz sie braucht." subtitleWrap wrap leadAlign="start" lead={<IconChip icon="upload" color="accent" />} />
    </Group>
  );
}
