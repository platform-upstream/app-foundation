// title: Section head over its group
// description: Title, count and one text action at the end; the head belongs to the box under it.
import { Amount, Group, IconChip, Row, SectionHead, TextAction } from '@ds/Design';
import { toast } from '@ds/toast';

export default function Example() {
  return (
    <div>
      <SectionHead title="Offene Rechnungen" count={2} action={<TextAction onClick={() => toast('Alle')}>Alle</TextAction>} />
      <Group>
        <Row title="Stromrechnung Dezember" subtitle="Energie Nord" lead={<IconChip icon="zap" color={3} />} value={<Amount value={-142.3} unit="CHF" />} meta="in 3 Tagen" onClick={() => toast('Stromrechnung')} />
        <Row title="Internet und Telefon" subtitle="Acme Telecom" lead={<IconChip icon="tv" color={5} />} value={<Amount value={-59.9} unit="CHF" />} meta="12. Jan." onClick={() => toast('Internet')} />
      </Group>
    </div>
  );
}
