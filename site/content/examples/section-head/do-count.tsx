// title: The number in count
import { Group, Row, SectionHead } from '@ds/Design';

export default function Example() {
  return (
    <div>
      <SectionHead title="Konten" count={2} />
      <Group>
        <Row title="Privatkonto" />
        <Row title="Sparkonto" />
      </Group>
    </div>
  );
}
