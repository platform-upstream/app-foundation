// title: The state as a pill in tags
import { Hero, Status } from '@ds/Design';

export default function Example() {
  return <Hero over="Aufgabe · Projekt Nord" title="Steuererklärung abgeben" sub="Frist Freitag, 12. März" tags={<Status pill tone="warning" icon="clock">2 Tage</Status>} />;
}
