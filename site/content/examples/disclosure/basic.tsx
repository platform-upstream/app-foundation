// title: A disclosure alone
// description: Icon chip, title and a summary that says what is inside while closed; the chevron turns when it opens.
import { Disclosure } from '@ds/Design';

export default function Example() {
  return (
    <Disclosure icon="book" title="Grundlagen und Grenzen" summary="Annahmen, Quellen und was die Rechnung nicht kann">
      <p>Die Rechnung nimmt die Beträge der letzten zwölf Monate und rechnet sie in heutigen Werten weiter. Einmalige Zahlungen zählen nicht mit.</p>
    </Disclosure>
  );
}
