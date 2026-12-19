// title: In rows
// description: A Status at the row's end (end), Stamps as tags under the subtitle.
import { CalendarLead, Group, Row, Stamp, Status } from '@ds/Design';
import { toast } from '@ds/toast';

export default function Example() {
  return (
    <Group label="Termine">
      <Row title="Zahnarzt" subtitle={['Fr 09:30', 'Praxis Beispiel']} lead={<CalendarLead month="Dez" day="12" label="12. Dezember" />} end={<Status tone="warning">bald</Status>} onClick={() => toast('Termin')} />
      <Row title="Steuererklärung" subtitle="bis 31. März" lead={<CalendarLead month="Mär" day="31" label="31. März" />} tags={<><Stamp>Haushalt</Stamp><Stamp tone="warning">Frist</Stamp></>} onClick={() => toast('Aufgabe')} />
      <Row title="Supermarkt Beispiel" subtitle="geladen" lead={<CalendarLead month="Dez" day="1" label="1. Dezember" />} end={<Status tone="positive">aktuell</Status>} />
    </Group>
  );
}
