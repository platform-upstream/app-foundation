// title: Text action in a section head
import { Group, Row, SectionHead, TextAction } from '@ds/Design';
import { toast } from '@ds/toast';

export default function Example() {
  return (
    <div>
      <SectionHead title="Nächste Zahlungen" count={2} action={<TextAction onClick={() => toast('Verträge')}>Verträge</TextAction>} />
      <Group>
        <Row title="Stromrechnung" subtitle="4. Jan." />
        <Row title="Versicherung" subtitle="1. Feb." />
      </Group>
    </div>
  );
}
