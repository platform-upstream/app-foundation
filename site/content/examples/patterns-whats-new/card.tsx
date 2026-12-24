// title: A slide after an update
// description: One new function: a title and three steps that light up along with its picture.
import { Button } from '@ds/Design';

const STEPS = ['Du öffnest den Plan einer Tour', 'Jeder Schritt zeigt seinen Stand', 'Ein Fehler nennt gleich die Ursache'];

export default function Example() {
  return (
    <section style={{ display: 'grid', gap: 'var(--ds-space-16)' }} aria-label="Neu in Touren">
      <h2 style={{ margin: 0 }}>Schritte beim Planen</h2>
      <ol style={{ display: 'grid', gap: 'var(--ds-space-12)', margin: 0, paddingInlineStart: 'var(--ds-space-20)', color: 'var(--ds-color-text-muted)' }}>
        {STEPS.map((s, n) => <li key={s} style={n === 0 ? { color: 'var(--ds-color-text)' } : undefined}>{s}</li>)}
      </ol>
      <Button variant="ink" block>Weiter</Button>
    </section>
  );
}
