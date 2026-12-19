// title: Recent relative, older absolute
// description: What happened today or yesterday reads relative; older dates and every due date are written out, with the weekday where it helps.
import { Group, Row, SectionHead, Status } from '@ds/Design';

export default function Example() {
  return (
    <div>
      <SectionHead title="Verlauf" />
      <Group>
        <Row title="Beleg hochgeladen" subtitle="Stromrechnung" meta="vor 5 Min." />
        <Row title="Zahlung ausgeführt" subtitle="Miete Projekt Nord" meta="gestern, 18:40" />
        <Row title="Rechnung erfasst" subtitle="Nebenkosten" meta="4. Dez. 2026" />
        <Row title="Wartung Heizung" subtitle="Fällig am Montag, 4. Jan. 2027" end={<Status tone="warning">in 16 Tagen</Status>} />
      </Group>
    </div>
  );
}
