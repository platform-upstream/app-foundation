// title: Stacks: boxes of different height in balanced columns
// description: As many columns as keep 420 each; every section goes under the column that ends highest, so no hole opens under a short box. One column on a phone.
import { Group, Row, SectionHead, Stacks } from '@ds/Design';

export default function Example() {
  return (
    <Stacks label="Übersicht">
      <section>
        <SectionHead title="Heute" count={3} />
        <Group>
          <Row title="Offerte Acme prüfen" />
          <Row title="Stromrechnung bezahlen" />
          <Row title="Termin Projekt Nord" />
        </Group>
      </section>
      <section>
        <SectionHead title="Eingang" count={1} />
        <Group>
          <Row title="Mietvertrag Projekt Nord" />
        </Group>
      </section>
      <section>
        <SectionHead title="Später" count={2} />
        <Group>
          <Row title="Wartung Heizung" />
          <Row title="Vertrag verlängern" />
        </Group>
      </section>
    </Stacks>
  );
}
