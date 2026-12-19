// title: InfoTip in a section head
// description: The i button opens a short note at the button; a second tap, Escape or a tap outside closes it.
import { Group, Row, SectionHead, InfoTip } from '@ds/Design';

export default function Example() {
  return (
    <div>
      <SectionHead title="Wiederholen" info={<InfoTip label="Was heisst Wiederholen?" title="Wiederholen">Legt die Ausgabe nach dem Speichern im gewählten Takt neu an.</InfoTip>} />
      <Group>
        <Row title="Monatlich" subtitle="Am 1. jedes Monats" />
      </Group>
    </div>
  );
}
