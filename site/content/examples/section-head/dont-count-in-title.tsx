// title: The number in the title
import { Group, Row, SectionHead } from '@ds/Design';

export default function Example() {
  return (
    <div>
      <SectionHead title="Konten (2)" />
      <Group>
        <Row title="Privatkonto" />
        <Row title="Sparkonto" />
      </Group>
    </div>
  );
}
