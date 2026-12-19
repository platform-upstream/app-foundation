// title: CSS columns of its own (columns: 2)
import { Group, Row, SectionHead } from '@ds/Design';

export default function Example() {
  return (
    <div style={{ columns: 2, columnGap: 16 }}>
      <section><SectionHead title="Offen" /><Group><Row title="Strom" /><Row title="Offerte" /><Row title="Miete" /><Row title="Steuern" /></Group></section>
      <section><SectionHead title="Erledigt" /><Group><Row title="Heizung" /></Group></section>
      <section><SectionHead title="Später" /><Group><Row title="Vertrag" /></Group></section>
    </div>
  );
}
