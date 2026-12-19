// title: Several in one box
// description: A DisclosureGroup shares one box with separators; defaultOpen opens one at the start.
import { Disclosure, DisclosureGroup } from '@ds/Design';

export default function Example() {
  return (
    <DisclosureGroup label="Fragen">
      <Disclosure icon="help" title="Wie wird gerundet?" summary="Auf ganze Franken" defaultOpen>
        <p>Beträge werden erst in der Summe gerundet, nie pro Buchung.</p>
      </Disclosure>
      <Disclosure icon="shield" title="Was ist versichert?" summary="Hausrat und Haftpflicht">
        <p>Hausrat bis CHF 80’000, Haftpflicht bis CHF 5 Mio.</p>
      </Disclosure>
      <Disclosure icon="clock" title="Wann kommt die Abrechnung?">
        <p>Jeweils am ersten Werktag des Monats.</p>
      </Disclosure>
    </DisclosureGroup>
  );
}
