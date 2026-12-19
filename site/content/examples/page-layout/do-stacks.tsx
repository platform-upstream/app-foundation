// title: Sections whole, columns balanced
import { Group, Row, SectionHead, Stacks } from '@ds/Design';

export default function Example() {
  return (
    <Stacks>
      <section><SectionHead title="Offen" /><Group><Row title="Stromrechnung" /><Row title="Offerte Acme" /><Row title="Miete" /></Group></section>
      <section><SectionHead title="Erledigt" /><Group><Row title="Wartung Heizung" /></Group></section>
      <section><SectionHead title="Später" /><Group><Row title="Vertrag verlängern" /></Group></section>
    </Stacks>
  );
}
