// title: Plain, with icon, muted and external
// description: Brand colour by default; muted for the less important one; href with external opens a new tab with an arrow.
import { TextAction } from '@ds/Design';
import { toast } from '@ds/toast';

export default function Example() {
  return (
    <div className="ds-actions--row">
      <TextAction onClick={() => toast('Alle Rechnungen')}>Alle</TextAction>
      <TextAction icon="check" onClick={() => toast('Alle gelesen')}>Alle gelesen</TextAction>
      <TextAction muted onClick={() => toast('Später')}>Später</TextAction>
      <TextAction href="https://example.org" external>Anleitung</TextAction>
    </div>
  );
}
