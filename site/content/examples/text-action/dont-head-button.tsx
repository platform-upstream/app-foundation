// title: A filled button in a section head
import { Button, Group, Row, SectionHead } from '@ds/Design';

export default function Example() {
  return (
    <div>
      <SectionHead title="Nächste Zahlungen" count={2} action={<Button variant="primary" size="compact">Verträge</Button>} />
      <Group>
        <Row title="Stromrechnung" subtitle="4. Jan." />
        <Row title="Versicherung" subtitle="1. Feb." />
      </Group>
    </div>
  );
}
