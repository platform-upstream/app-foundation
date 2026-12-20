// title: Filler without the thing
import { Group, IconChip, Row } from '@ds/Design';

export default function Example() {
  return (
    <Group label="Neuerungen">
      <Row title="Verbesserungen" subtitle="Diverse Verbesserungen und Fehlerbehebungen für ein noch besseres Erlebnis!" subtitleWrap wrap leadAlign="start" lead={<IconChip icon="zap" color="accent" />} />
    </Group>
  );
}
