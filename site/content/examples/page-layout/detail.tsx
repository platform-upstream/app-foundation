// title: Detail with a reading column and facts
// description: variant="detail": the main at the reading measure, the facts column 360 to 520 beside it, extra under the facts (a third column on very wide content).
import { Hero, KeyValue, PageLayout, Prose, Status } from '@ds/Design';

export default function Example() {
  return (
    <PageLayout variant="detail"
      main={(
        <>
          <Hero over="Vertrag" title="Wartung Heizung" sub="Acme Service AG" tags={<Status pill tone="positive">Aktiv</Status>} />
          <Prose>
            <p>Jährliche Wartung der Heizung in Projekt Nord, inklusive Anfahrt und Kleinmaterial.</p>
            <p>Kündbar auf Ende Jahr mit drei Monaten Frist.</p>
          </Prose>
        </>
      )}
      aside={<KeyValue label="Eckdaten" items={[{ label: 'Betrag', value: 'CHF 480.00' }, { label: 'Takt', value: 'jährlich' }, { label: 'Nächste Zahlung', value: '1. Mai' }]} />}
      extra={<KeyValue label="Verlauf" dense items={[{ label: '1. Mai 2025', value: 'bezahlt' }, { label: '1. Mai 2024', value: 'bezahlt' }]} />}
    />
  );
}
