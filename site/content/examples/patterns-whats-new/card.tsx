// title: A card after an update
// description: One new function: a picture that plays once, a title, three bullets.
import { Button, Row, Group, IconChip } from '@ds/Design';

export default function Example() {
  return (
    <section style={{ display: 'grid', gap: 'var(--ds-space-16)' }} aria-label="Neu in Touren">
      <Group label="Planung">
        <Row title="Karte laden" lead={<IconChip icon="check" color="accent" />} />
        <Row title="Höhen lesen" lead={<IconChip icon="check" color="accent" />} />
        <Row title="Strecke zeichnen" lead={<IconChip icon="check" color="accent" />} />
      </Group>
      <h2 style={{ margin: 0 }}>Schritte beim Planen</h2>
      <ul style={{ display: 'grid', gap: 'var(--ds-space-12)', margin: 0, padding: 0, listStyle: 'none', color: 'var(--ds-color-text-muted)' }}>
        <li><b>Stand</b> zu jedem Schritt</li>
        <li><b>Fehler</b> mit ihrer Ursache</li>
        <li><b>Neustart</b> ab dem offenen Schritt</li>
      </ul>
      <Button variant="primary" block>Weiter</Button>
    </section>
  );
}
