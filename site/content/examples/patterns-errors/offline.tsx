// title: Offline, the old content stays
// description: A Banner above the list says the state and what still works; the rows from the last load stay readable.
import { Amount, Banner, Group, Row, SectionHead } from '@ds/Design';

export default function Example() {
  return (
    <div className="ds-stack">
      <Banner tone="warning" icon="alert">Offline. Stand von heute, 08:12. Änderungen werden gesendet, sobald die Verbindung zurück ist.</Banner>
      <div>
        <SectionHead title="Konten" count={2} />
        <Group>
          <Row title="Privatkonto" subtitle="Beispielbank" value={<Amount value={8240.1} unit="CHF" />} />
          <Row title="Sparkonto" subtitle="Beispielbank" value={<Amount value={21500} unit="CHF" />} />
        </Group>
      </div>
    </div>
  );
}
