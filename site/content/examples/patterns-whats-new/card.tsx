// title: A slide after an update
// description: One new function: a title, what it is and where, then what one has from it.
import { Button } from '@ds/Design';

export default function Example() {
  return (
    <section style={{ display: 'grid', gap: 'var(--ds-space-16)' }} aria-label="Neu in Touren">
      <h2 style={{ margin: 0 }}>Schritte beim Planen</h2>
      <p style={{ margin: 0, color: 'var(--ds-color-text-muted)' }}>Der Plan einer Tour zeigt jeden Schritt mit seinem Stand. Klappt einer nicht, steht der Grund gleich darunter.</p>
      <Button variant="ink" block>Weiter</Button>
    </section>
  );
}
