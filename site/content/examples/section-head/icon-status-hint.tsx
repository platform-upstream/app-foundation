// title: Icon, status, info and hint
// description: A symbol before the title, a Status in the title line, an InfoTip after it and a muted hint under it; the head keeps its height.
import { Group, InfoTip, Row, SectionHead, Status } from '@ds/Design';

export default function Example() {
  return (
    <div>
      <SectionHead
        title="Abgleich"
        icon="refresh"
        status={<Status tone="positive">live</Status>}
        info={<InfoTip label="Was ist der Abgleich?" title="Abgleich">Neue Buchungen kommen alle 15 Minuten von der Bank.</InfoTip>}
        hint="zuletzt vor 4 Minuten"
      />
      <Group>
        <Row title="Privatkonto" subtitle="18 neue Buchungen" />
        <Row title="Sparkonto" subtitle="keine neuen Buchungen" />
      </Group>
    </div>
  );
}
