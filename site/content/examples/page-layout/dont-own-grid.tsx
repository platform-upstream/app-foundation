// title: CSS columns (.ds-cols--flow)
import { Group, Row, SectionHead } from '@ds/Design';

export default function Example() {
  return (
    <div className="ds-cols ds-cols--flow">
      <section><SectionHead title="Offen" /><Group><Row title="Stromrechnung" /><Row title="Offerte Acme" /><Row title="Miete" /></Group></section>
      <section><SectionHead title="Erledigt" /><Group><Row title="Wartung Heizung" /></Group></section>
      <section><SectionHead title="Später" /><Group><Row title="Vertrag verlängern" /></Group></section>
    </div>
  );
}
