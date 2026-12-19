// title: Rows in a group
// description: A lead in the 44 column, a subtitle (an array joins with " · "), a value with its meta, and the show-all row with more.
import { Amount, Group, IconChip, Row } from '@ds/Design';
import { toast } from '@ds/toast';

export default function Example() {
  return (
    <Group label="Rechnungen">
      <Row
        title="Stromrechnung Dezember"
        subtitle={['Energie Nord', 'fällig 4. Jan.']}
        lead={<IconChip icon="zap" color={3} />}
        value={<Amount value={-142.3} unit="CHF" />}
        meta="in 3 Tagen"
        metaTone="warning"
        onClick={() => toast('Stromrechnung')}
      />
      <Row
        title="Internet und Telefon"
        subtitle={['Acme Telecom', 'monatlich']}
        lead={<IconChip icon="tv" color={5} />}
        value={<Amount value={-59.9} unit="CHF" />}
        meta="12. Jan."
        onClick={() => toast('Internet')}
      />
      <Row
        title="Gutschrift Nebenkosten"
        subtitle="Projekt Nord"
        lead={<IconChip icon="receipt" color={1} />}
        value={<Amount value={64.2} unit="CHF" tone="positive" signed />}
        meta="gestern"
        onClick={() => toast('Gutschrift')}
      />
      <Row title="Alle 24 Rechnungen" more onClick={() => toast('Alle Rechnungen')} />
    </Group>
  );
}
