// title: Sections whole, columns balanced
import { Group, Row, SectionHead, Stacks } from '@ds/Design';

export default function Example() {
  return (
    <Stacks>
      <section><SectionHead title="Offen" /><Group><Row title="Strom" /><Row title="Offerte" /><Row title="Miete" /><Row title="Steuern" /></Group></section>
      <section><SectionHead title="Erledigt" /><Group><Row title="Heizung" /></Group></section>
      <section><SectionHead title="Später" /><Group><Row title="Vertrag" /></Group></section>
    </Stacks>
  );
}
