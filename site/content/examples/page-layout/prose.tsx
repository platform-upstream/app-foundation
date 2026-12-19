// title: Prose for running text
// description: 16 px text, the prose line height and paragraph spacing; headings, lists and links inside get the module's look.
import { Prose } from '@ds/Design';

export default function Example() {
  return (
    <Prose>
      <h2>So funktioniert die Ablage</h2>
      <p>Jedes neue Dokument landet zuerst im Eingang. Paper schlägt eine Mappe vor, du bestätigst oder wählst eine andere.</p>
      <ul>
        <li>Rechnungen gehen nach Absender.</li>
        <li>Verträge bekommen eine Erinnerung zur Kündigungsfrist.</li>
      </ul>
      <p>Mehr dazu in der <a href="#hilfe">Hilfe</a>.</p>
    </Prose>
  );
}
