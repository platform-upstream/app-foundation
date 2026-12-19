// title: Overview with a side column
// description: `PageLayout` with `main` and `aside`. From the split breakpoint (content at least 820 wide) the aside stands at the right, 360 wide; below it follows the main.
import { Group, KeyValue, PageLayout, Row, SectionHead } from '@ds/Design';

export default function Example() {
  return (
    <PageLayout
      main={(
        <section>
          <SectionHead title="Offen" count={3} />
          <Group>
            <Row title="Stromrechnung März" subtitle="Fällig am 31. März" value="CHF 1’240.50" />
            <Row title="Offerte Acme" subtitle="Fällig am 4. April" value="CHF 380.00" />
            <Row title="Miete Projekt Nord" subtitle="Fällig am 1. April" value="CHF 2’100.00" />
          </Group>
        </section>
      )}
      aside={(
        <section>
          <SectionHead title="Diesen Monat" />
          <KeyValue items={[{ label: 'Offen', value: 'CHF 3’720.50' }, { label: 'Bezahlt', value: 'CHF 5’012.20' }]} />
        </section>
      )}
    />
  );
}
